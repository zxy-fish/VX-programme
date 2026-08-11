const cloudConfig = require("../config/cloud");
const localTaskStore = require("./task-store");

const PENDING_KEY = "suishou-list.cloud.pending.v1";
const SYNC_META_KEY = "suishou-list.cloud.meta.v1";
const CLOUD_PAGE_SIZE = 20;

function defaultStorage() {
  if (typeof wx === "undefined") {
    throw new Error("微信存储接口不可用，请传入存储适配器");
  }

  return wx;
}

function defaultCloud() {
  if (typeof wx === "undefined") {
    return null;
  }

  return wx.cloud || null;
}

function createTaskService(options = {}) {
  const config = options.config || cloudConfig;
  const localStore = options.localStore || localTaskStore;
  const storage = options.storage || null;
  const cloud = options.cloud === undefined ? defaultCloud() : options.cloud;
  const now = options.now || Date.now;
  const logger = options.logger || console;
  let lastSyncError = null;

  function getStorage() {
    return storage || defaultStorage();
  }

  function readValue(key, fallback) {
    try {
      const value = getStorage().getStorageSync(key);
      return value === undefined || value === null ? fallback : value;
    } catch (error) {
      logger.warn(`读取同步数据失败：${key}`, error);
      return fallback;
    }
  }

  function writeValue(key, value) {
    getStorage().setStorageSync(key, value);
  }

  function readPending() {
    const pending = readValue(PENDING_KEY, []);
    if (!Array.isArray(pending)) {
      return [];
    }

    return pending.filter(
      (operation) =>
        operation &&
        typeof operation.id === "string" &&
        (operation.type === "upsert" || operation.type === "remove")
    );
  }

  function readMeta() {
    const meta = readValue(SYNC_META_KEY, {});
    return meta && typeof meta === "object" ? meta : {};
  }

  function rememberKnownIds(ids) {
    const meta = readMeta();
    const knownIds = new Set(Array.isArray(meta.knownIds) ? meta.knownIds : []);
    ids.forEach((id) => knownIds.add(id));
    writeValue(SYNC_META_KEY, {
      ...meta,
      knownIds: Array.from(knownIds),
      lastSyncedAt: now()
    });
  }

  function queueMutation(id, type) {
    const pending = readPending().filter((operation) => operation.id !== id);
    pending.push({ id, type, queuedAt: now() });
    writeValue(PENDING_KEY, pending);
  }

  function isCloudEnabled() {
    return Boolean(
      config.enabled &&
        cloud &&
        typeof cloud.database === "function"
    );
  }

  function getCollection() {
    if (!isCloudEnabled()) {
      return null;
    }

    return cloud.database().collection(config.collectionName || "tasks");
  }

  function toCloudData(task) {
    return {
      title: task.title,
      category: task.category,
      dueDate: task.dueDate,
      completed: task.completed,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      completedAt: task.completedAt,
      schemaVersion: 1
    };
  }

  function fromCloudData(document) {
    return localStore.normalizeTask({
      ...document,
      id: document._id
    });
  }

  async function upsertCloudTask(collection, task) {
    await collection.doc(task.id).set({ data: toCloudData(task) });
  }

  async function flushPending(collection) {
    const pending = readPending();
    if (pending.length === 0) {
      return;
    }

    const tasksById = new Map(
      localStore.loadTasks(getStorage()).map((task) => [task.id, task])
    );
    const remaining = [];
    const completedIds = [];
    let firstError = null;

    for (const operation of pending) {
      try {
        if (operation.type === "remove") {
          await collection.doc(operation.id).remove();
        } else {
          const task = tasksById.get(operation.id);
          if (task) {
            await upsertCloudTask(collection, task);
          } else {
            await collection.doc(operation.id).remove();
          }
        }
        completedIds.push(operation.id);
      } catch (error) {
        remaining.push(operation);
        firstError = firstError || error;
      }
    }

    writeValue(PENDING_KEY, remaining);
    if (completedIds.length > 0) {
      rememberKnownIds(completedIds);
    }

    if (firstError) {
      throw firstError;
    }
  }

  async function fetchCloudTasks(collection) {
    const documents = [];
    let offset = 0;

    while (true) {
      const result = await collection
        .skip(offset)
        .limit(CLOUD_PAGE_SIZE)
        .get();
      const page = Array.isArray(result.data) ? result.data : [];
      documents.push(...page);

      if (page.length < CLOUD_PAGE_SIZE) {
        break;
      }
      offset += page.length;
    }

    return documents.map(fromCloudData).filter(Boolean);
  }

  async function synchronize() {
    const collection = getCollection();
    if (!collection) {
      return localStore.loadTasks(getStorage());
    }

    await flushPending(collection);

    const localTasks = localStore.loadTasks(getStorage());
    const cloudTasks = await fetchCloudTasks(collection);
    const localById = new Map(localTasks.map((task) => [task.id, task]));
    const cloudById = new Map(cloudTasks.map((task) => [task.id, task]));
    const meta = readMeta();
    const knownIds = new Set(Array.isArray(meta.knownIds) ? meta.knownIds : []);
    const allIds = new Set([...localById.keys(), ...cloudById.keys()]);
    const merged = [];

    for (const id of allIds) {
      const localTask = localById.get(id);
      const cloudTask = cloudById.get(id);

      if (localTask && cloudTask) {
        if (localTask.updatedAt > cloudTask.updatedAt) {
          await upsertCloudTask(collection, localTask);
          merged.push(localTask);
        } else {
          merged.push(cloudTask);
        }
        continue;
      }

      if (localTask) {
        if (!knownIds.has(id)) {
          await upsertCloudTask(collection, localTask);
          merged.push(localTask);
        }
        continue;
      }

      if (cloudTask) {
        merged.push(cloudTask);
      }
    }

    const saved = localStore.saveTasks(merged, getStorage());
    writeValue(SYNC_META_KEY, {
      knownIds: saved.map((task) => task.id),
      lastSyncedAt: now()
    });
    lastSyncError = null;
    return saved;
  }

  async function loadTasks() {
    try {
      return await synchronize();
    } catch (error) {
      lastSyncError = error;
      logger.warn("云同步失败，继续使用本地任务", error);
      return localStore.loadTasks(getStorage());
    }
  }

  async function syncMutation() {
    const collection = getCollection();
    if (!collection) {
      return;
    }

    try {
      await flushPending(collection);
      lastSyncError = null;
    } catch (error) {
      lastSyncError = error;
      logger.warn("任务已保存在本地，将在网络恢复后同步", error);
    }
  }

  async function findTask(id) {
    const tasks = await loadTasks();
    return tasks.find((task) => task.id === id) || null;
  }

  async function createTask(input) {
    const task = localStore.createTask(input, getStorage());
    queueMutation(task.id, "upsert");
    await syncMutation();
    return task;
  }

  async function updateTask(id, changes) {
    const task = localStore.updateTask(id, changes, getStorage());
    queueMutation(task.id, "upsert");
    await syncMutation();
    return task;
  }

  async function toggleTask(id) {
    const task = localStore.toggleTask(id, getStorage());
    queueMutation(task.id, "upsert");
    await syncMutation();
    return task;
  }

  async function removeTask(id) {
    const removed = localStore.removeTask(id, getStorage());
    if (!removed) {
      return false;
    }

    queueMutation(id, "remove");
    await syncMutation();
    return true;
  }

  function getCategories() {
    return localStore.loadCategories(getStorage());
  }

  function createCategory(name) {
    return localStore.createCategory(name, getStorage());
  }

  async function syncCategoryTaskChanges(result) {
    result.changedTasks.forEach((task) => queueMutation(task.id, "upsert"));
    if (result.changedTasks.length > 0) {
      await syncMutation();
    }
    return result.categories;
  }

  async function renameCategory(currentName, nextName) {
    const result = localStore.renameCategory(currentName, nextName, getStorage());
    return syncCategoryTaskChanges(result);
  }

  async function removeCategory(name) {
    const result = localStore.removeCategory(name, getStorage());
    return syncCategoryTaskChanges(result);
  }

  function moveCategory(name, direction) {
    return localStore.moveCategory(name, direction, getStorage());
  }

  return {
    CATEGORIES: localStore.CATEGORIES,
    INBOX_CATEGORY: localStore.INBOX_CATEGORY,
    createCategory,
    createTask,
    findTask,
    getCategories,
    getLastSyncError: () => lastSyncError,
    isCloudEnabled,
    loadTasks,
    moveCategory,
    removeCategory,
    removeTask,
    renameCategory,
    synchronize,
    toggleTask,
    updateTask
  };
}

const defaultService = createTaskService();

module.exports = {
  ...defaultService,
  CLOUD_PAGE_SIZE,
  PENDING_KEY,
  SYNC_META_KEY,
  createTaskService
};
