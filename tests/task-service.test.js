const test = require("node:test");
const assert = require("node:assert/strict");

const localTaskStore = require("../miniprogram/utils/task-store");
const {
  PENDING_KEY,
  createTaskService
} = require("../miniprogram/utils/task-service");

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function createMemoryStorage() {
  const values = new Map();

  return {
    getStorageSync(key) {
      return clone(values.get(key));
    },
    setStorageSync(key, value) {
      values.set(key, clone(value));
    }
  };
}

function createFakeCloud(initialDocuments = []) {
  const documents = new Map(
    initialDocuments.map((document) => [document._id, clone(document)])
  );
  const state = { failWrites: false };

  const collection = {
    doc(id) {
      return {
        async set({ data }) {
          if (state.failWrites) {
            throw new Error("offline");
          }
          documents.set(id, { _id: id, ...clone(data) });
          return { stats: { updated: 1 } };
        },
        async remove() {
          if (state.failWrites) {
            throw new Error("offline");
          }
          const removed = documents.delete(id) ? 1 : 0;
          return { stats: { removed } };
        }
      };
    },
    skip(offset) {
      return {
        limit(limit) {
          return {
            async get() {
              return {
                data: Array.from(documents.values())
                  .slice(offset, offset + limit)
                  .map(clone)
              };
            }
          };
        }
      };
    }
  };

  return {
    cloud: {
      database() {
        return {
          collection() {
            return collection;
          }
        };
      }
    },
    documents,
    state
  };
}

function cloudConfig(enabled = true) {
  return { enabled, collectionName: "tasks" };
}

test("云同步关闭时继续使用本地任务", async () => {
  const storage = createMemoryStorage();
  const service = createTaskService({
    storage,
    cloud: null,
    config: cloudConfig(false)
  });

  await service.createTask({ title: "本地任务", category: "其他" });
  const tasks = await service.loadTasks();

  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].title, "本地任务");
});

test("首次同步把已有本地任务迁移到云端", async () => {
  const storage = createMemoryStorage();
  const localTask = localTaskStore.createTask(
    { title: "待迁移", category: "学习" },
    storage
  );
  const fake = createFakeCloud();
  const service = createTaskService({
    storage,
    cloud: fake.cloud,
    config: cloudConfig()
  });

  const tasks = await service.synchronize();

  assert.equal(tasks.length, 1);
  assert.equal(fake.documents.get(localTask.id).title, "待迁移");
});

test("更新时间较新的云端任务覆盖本地缓存", async () => {
  const storage = createMemoryStorage();
  localTaskStore.saveTasks(
    [
      {
        id: "task_shared",
        title: "本地旧标题",
        category: "工作",
        dueDate: "2026-08-11",
        completed: false,
        createdAt: 10,
        updatedAt: 20,
        completedAt: null
      }
    ],
    storage
  );
  const fake = createFakeCloud([
    {
      _id: "task_shared",
      title: "云端新标题",
      category: "工作",
      dueDate: "2026-08-11",
      completed: false,
      createdAt: 10,
      updatedAt: 30,
      completedAt: null
    }
  ]);
  const service = createTaskService({
    storage,
    cloud: fake.cloud,
    config: cloudConfig()
  });

  const tasks = await service.synchronize();

  assert.equal(tasks[0].title, "云端新标题");
  assert.equal(localTaskStore.loadTasks(storage)[0].updatedAt, 30);
});

test("离线修改进入队列并在网络恢复后重试", async () => {
  const storage = createMemoryStorage();
  const fake = createFakeCloud();
  fake.state.failWrites = true;
  const service = createTaskService({
    storage,
    cloud: fake.cloud,
    config: cloudConfig(),
    logger: { warn() {} }
  });

  const task = await service.createTask({ title: "离线任务", category: "生活" });
  assert.equal(storage.getStorageSync(PENDING_KEY).length, 1);
  assert.equal(service.getLastSyncError().message, "offline");

  fake.state.failWrites = false;
  await service.synchronize();

  assert.equal(storage.getStorageSync(PENDING_KEY).length, 0);
  assert.equal(fake.documents.get(task.id).title, "离线任务");
});

test("已同步任务在另一设备删除后会从本地缓存移除", async () => {
  const storage = createMemoryStorage();
  const localTask = localTaskStore.createTask(
    { title: "稍后删除", category: "其他" },
    storage
  );
  const fake = createFakeCloud();
  const service = createTaskService({
    storage,
    cloud: fake.cloud,
    config: cloudConfig()
  });

  await service.synchronize();
  fake.documents.delete(localTask.id);
  const tasks = await service.synchronize();

  assert.deepEqual(tasks, []);
  assert.deepEqual(localTaskStore.loadTasks(storage), []);
});

test("分类改名会更新本地任务并同步到云端", async () => {
  const storage = createMemoryStorage();
  const fake = createFakeCloud();
  const service = createTaskService({
    storage,
    cloud: fake.cloud,
    config: cloudConfig()
  });

  service.createCategory("论文");
  const task = await service.createTask({ title: "修改摘要", category: "论文" });
  await service.renameCategory("论文", "毕业论文");

  assert.equal(localTaskStore.findTask(task.id, storage).category, "毕业论文");
  assert.equal(fake.documents.get(task.id).category, "毕业论文");
});
