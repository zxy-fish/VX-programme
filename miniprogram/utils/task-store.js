const { todayKey } = require("./date");

const STORAGE_KEY = "suishou-list.tasks.v1";
const CATEGORIES = ["工作", "学习", "生活", "其他"];

function createId(now = Date.now()) {
  const random = Math.random().toString(36).slice(2, 8);
  return `task_${now}_${random}`;
}

function defaultStorage() {
  if (typeof wx === "undefined") {
    throw new Error("微信存储接口不可用，请传入存储适配器");
  }

  return wx;
}

function normalizeTask(task) {
  if (!task || typeof task !== "object") {
    return null;
  }

  const title = String(task.title || "").trim();
  if (!task.id || !title) {
    return null;
  }

  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate || "")
    ? task.dueDate
    : "";

  const createdAt = Number(task.createdAt) || Date.now();

  return {
    id: String(task.id),
    title: title.slice(0, 100),
    category: CATEGORIES.includes(task.category) ? task.category : "其他",
    dueDate,
    completed: Boolean(task.completed),
    createdAt,
    updatedAt: Number(task.updatedAt) || createdAt,
    completedAt: task.completed ? Number(task.completedAt) || Date.now() : null
  };
}

function compareTasks(left, right) {
  if (left.completed !== right.completed) {
    return left.completed ? 1 : -1;
  }

  if (left.dueDate !== right.dueDate) {
    if (!left.dueDate) return 1;
    if (!right.dueDate) return -1;
    return left.dueDate.localeCompare(right.dueDate);
  }

  return right.createdAt - left.createdAt;
}

function loadTasks(storage = defaultStorage()) {
  try {
    const stored = storage.getStorageSync(STORAGE_KEY);
    if (!Array.isArray(stored)) {
      return [];
    }

    return stored.map(normalizeTask).filter(Boolean).sort(compareTasks);
  } catch (error) {
    console.error("读取任务失败", error);
    return [];
  }
}

function saveTasks(tasks, storage = defaultStorage()) {
  const normalized = tasks.map(normalizeTask).filter(Boolean).sort(compareTasks);
  storage.setStorageSync(STORAGE_KEY, normalized);
  return normalized;
}

function findTask(id, storage = defaultStorage()) {
  return loadTasks(storage).find((task) => task.id === id) || null;
}

function createTask(input, storage = defaultStorage()) {
  const now = Date.now();
  const task = normalizeTask({
    id: createId(now),
    title: input.title,
    category: input.category,
    dueDate: input.dueDate || todayKey(),
    completed: false,
    createdAt: now,
    updatedAt: now,
    completedAt: null
  });

  if (!task) {
    throw new Error("任务标题不能为空");
  }

  saveTasks([...loadTasks(storage), task], storage);
  return task;
}

function updateTask(id, changes, storage = defaultStorage()) {
  const tasks = loadTasks(storage);
  const index = tasks.findIndex((task) => task.id === id);

  if (index === -1) {
    throw new Error("没有找到要更新的任务");
  }

  const updated = normalizeTask({
    ...tasks[index],
    ...changes,
    id,
    updatedAt: Date.now()
  });
  if (!updated) {
    throw new Error("任务标题不能为空");
  }

  tasks[index] = updated;
  saveTasks(tasks, storage);
  return updated;
}

function toggleTask(id, storage = defaultStorage()) {
  const task = findTask(id, storage);
  if (!task) {
    throw new Error("没有找到要更新的任务");
  }

  const completed = !task.completed;
  return updateTask(
    id,
    {
      completed,
      completedAt: completed ? Date.now() : null
    },
    storage
  );
}

function removeTask(id, storage = defaultStorage()) {
  const tasks = loadTasks(storage);
  const remaining = tasks.filter((task) => task.id !== id);

  if (remaining.length === tasks.length) {
    return false;
  }

  saveTasks(remaining, storage);
  return true;
}

module.exports = {
  CATEGORIES,
  STORAGE_KEY,
  compareTasks,
  createTask,
  findTask,
  loadTasks,
  normalizeTask,
  removeTask,
  saveTasks,
  toggleTask,
  updateTask
};
