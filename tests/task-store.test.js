const test = require("node:test");
const assert = require("node:assert/strict");

const {
  DEFAULT_CATEGORIES,
  INBOX_CATEGORY,
  STORAGE_KEY,
  createCategory,
  createTask,
  findTask,
  loadCategories,
  loadTasks,
  moveCategory,
  removeCategory,
  removeTask,
  renameCategory,
  toggleTask,
  updateTask
} = require("../miniprogram/utils/task-store");

function createMemoryStorage(initialValue) {
  const values = new Map();
  if (initialValue !== undefined) {
    values.set(STORAGE_KEY, initialValue);
  }

  return {
    getStorageSync(key) {
      return values.get(key);
    },
    setStorageSync(key, value) {
      values.set(key, structuredClone(value));
    }
  };
}

test("空存储返回空任务列表", () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadTasks(storage), []);
});

test("创建、读取和编辑任务", () => {
  const storage = createMemoryStorage();
  const created = createTask(
    {
      title: "  完成需求说明  ",
      category: "学习",
      dueDate: "2026-08-12"
    },
    storage
  );

  assert.equal(created.title, "完成需求说明");
  assert.equal(loadTasks(storage).length, 1);

  const updated = updateTask(created.id, { title: "完成小程序需求说明" }, storage);
  assert.equal(updated.title, "完成小程序需求说明");
  assert.equal(findTask(created.id, storage).title, "完成小程序需求说明");
});

test("完成状态可切换，并记录完成时间", () => {
  const storage = createMemoryStorage();
  const created = createTask({ title: "测试任务", category: "其他" }, storage);

  const completed = toggleTask(created.id, storage);
  assert.equal(completed.completed, true);
  assert.equal(typeof completed.completedAt, "number");

  const reopened = toggleTask(created.id, storage);
  assert.equal(reopened.completed, false);
  assert.equal(reopened.completedAt, null);
});

test("删除任务后不再返回该任务", () => {
  const storage = createMemoryStorage();
  const created = createTask({ title: "待删除任务", category: "生活" }, storage);

  assert.equal(removeTask(created.id, storage), true);
  assert.equal(removeTask(created.id, storage), false);
  assert.deepEqual(loadTasks(storage), []);
});

test("忽略损坏数据，保留自定义分类且拒绝空标题", () => {
  const storage = createMemoryStorage([
    null,
    { id: "broken", title: "" },
    {
      id: "valid",
      title: "正常任务",
      category: "未知分类",
      completed: false,
      createdAt: 1
    }
  ]);

  const tasks = loadTasks(storage);
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].category, "未知分类");
  assert.throws(() => createTask({ title: "   " }, storage), /标题不能为空/);
});

test("分类可以创建、排序和重命名", () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadCategories(storage), DEFAULT_CATEGORIES);

  createCategory("毕业论文", storage);
  const task = createTask({ title: "修改摘要", category: "毕业论文" }, storage);
  const renamed = renameCategory("毕业论文", "论文", storage);

  assert.equal(renamed.categories.includes("论文"), true);
  assert.equal(findTask(task.id, storage).category, "论文");
  assert.equal(moveCategory("论文", "up", storage).includes("论文"), true);
});

test("删除分类后任务自动移入收集箱", () => {
  const storage = createMemoryStorage();
  createCategory("旅行", storage);
  const task = createTask({ title: "订酒店", category: "旅行" }, storage);

  const result = removeCategory("旅行", storage);

  assert.equal(result.categories.includes("旅行"), false);
  assert.equal(findTask(task.id, storage).category, INBOX_CATEGORY);
  assert.throws(() => removeCategory(INBOX_CATEGORY, storage), /不能删除/);
});

test("任务支持明确选择无日期", () => {
  const storage = createMemoryStorage();
  const task = createTask({ title: "以后再做", dueDate: "" }, storage);
  assert.equal(task.dueDate, "");
});
