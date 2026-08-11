const { todayKey } = require("./date");

const STORAGE_KEY = "suishou-list.tasks.v1";
const CATEGORY_STORAGE_KEY = "suishou-list.categories.v1";
const INBOX_CATEGORY = "收集箱";
const DEFAULT_CATEGORIES = [INBOX_CATEGORY, "工作", "学习", "生活", "健康", "购物"];
const CATEGORIES = DEFAULT_CATEGORIES;
const MAX_CATEGORIES = 20;
const MAX_CATEGORY_NAME_LENGTH = 12;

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

function normalizeCategoryName(value) {
  const name = String(value || "").trim().replace(/\s+/g, " ");
  if (name === "其他") {
    return INBOX_CATEGORY;
  }
  return name.slice(0, MAX_CATEGORY_NAME_LENGTH);
}

function validateCategoryName(value) {
  const rawName = String(value || "").trim().replace(/\s+/g, " ");
  if (!rawName) {
    throw new Error("请输入分类名称");
  }
  if (rawName.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new Error(`分类名称不能超过 ${MAX_CATEGORY_NAME_LENGTH} 个字`);
  }
  return normalizeCategoryName(rawName);
}

function uniqueCategories(categories) {
  const result = [];
  categories.forEach((category) => {
    const name = normalizeCategoryName(
      category && typeof category === "object" ? category.name : category
    );
    if (name && !result.includes(name)) {
      result.push(name);
    }
  });
  return [INBOX_CATEGORY, ...result.filter((name) => name !== INBOX_CATEGORY)];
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
    category: normalizeCategoryName(task.category) || INBOX_CATEGORY,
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

function loadCategories(storage = defaultStorage()) {
  let storedCategories = null;

  try {
    const stored = storage.getStorageSync(CATEGORY_STORAGE_KEY);
    if (Array.isArray(stored) && stored.length > 0) {
      storedCategories = stored;
    }
  } catch (error) {
    console.error("读取分类失败", error);
  }

  const taskCategories = loadTasks(storage).map((task) => task.category);
  return uniqueCategories([
    ...(storedCategories || DEFAULT_CATEGORIES),
    ...taskCategories
  ]);
}

function saveCategories(categories, storage = defaultStorage()) {
  const normalized = uniqueCategories(categories);
  storage.setStorageSync(CATEGORY_STORAGE_KEY, normalized);
  return normalized;
}

function createCategory(name, storage = defaultStorage()) {
  const categoryName = validateCategoryName(name);
  const categories = loadCategories(storage);

  if (categories.includes(categoryName)) {
    throw new Error("这个分类已经存在");
  }
  if (categories.length >= MAX_CATEGORIES) {
    throw new Error(`最多创建 ${MAX_CATEGORIES} 个分类`);
  }

  return saveCategories([...categories, categoryName], storage);
}

function renameCategory(currentName, nextName, storage = defaultStorage()) {
  const sourceName = normalizeCategoryName(currentName);
  const targetName = validateCategoryName(nextName);
  const categories = loadCategories(storage);

  if (sourceName === INBOX_CATEGORY) {
    throw new Error("收集箱不能重命名");
  }
  if (!categories.includes(sourceName)) {
    throw new Error("没有找到这个分类");
  }
  if (sourceName !== targetName && categories.includes(targetName)) {
    throw new Error("这个分类已经存在");
  }

  const changedTasks = loadTasks(storage)
    .filter((task) => task.category === sourceName)
    .map((task) => ({ ...task, category: targetName, updatedAt: Date.now() }));
  const changedById = new Map(changedTasks.map((task) => [task.id, task]));
  if (changedTasks.length > 0) {
    saveTasks(
      loadTasks(storage).map((task) => changedById.get(task.id) || task),
      storage
    );
  }

  return {
    categories: saveCategories(
      categories.map((category) => (category === sourceName ? targetName : category)),
      storage
    ),
    changedTasks
  };
}

function removeCategory(name, storage = defaultStorage()) {
  const categoryName = normalizeCategoryName(name);
  const categories = loadCategories(storage);

  if (categoryName === INBOX_CATEGORY) {
    throw new Error("收集箱不能删除");
  }
  if (!categories.includes(categoryName)) {
    return { categories, changedTasks: [] };
  }

  const changedTasks = loadTasks(storage)
    .filter((task) => task.category === categoryName)
    .map((task) => ({ ...task, category: INBOX_CATEGORY, updatedAt: Date.now() }));
  const changedById = new Map(changedTasks.map((task) => [task.id, task]));
  if (changedTasks.length > 0) {
    saveTasks(
      loadTasks(storage).map((task) => changedById.get(task.id) || task),
      storage
    );
  }

  return {
    categories: saveCategories(
      categories.filter((category) => category !== categoryName),
      storage
    ),
    changedTasks
  };
}

function moveCategory(name, direction, storage = defaultStorage()) {
  const categoryName = normalizeCategoryName(name);
  const categories = loadCategories(storage);
  const currentIndex = categories.indexOf(categoryName);

  if (currentIndex <= 0) {
    return categories;
  }

  const offset = direction === "up" ? -1 : direction === "down" ? 1 : 0;
  const targetIndex = Math.max(1, Math.min(categories.length - 1, currentIndex + offset));
  if (targetIndex === currentIndex) {
    return categories;
  }

  const reordered = [...categories];
  [reordered[currentIndex], reordered[targetIndex]] = [
    reordered[targetIndex],
    reordered[currentIndex]
  ];
  return saveCategories(reordered, storage);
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
    dueDate: Object.prototype.hasOwnProperty.call(input, "dueDate")
      ? input.dueDate
      : todayKey(),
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
  CATEGORY_STORAGE_KEY,
  CATEGORIES,
  DEFAULT_CATEGORIES,
  INBOX_CATEGORY,
  STORAGE_KEY,
  compareTasks,
  createCategory,
  createTask,
  findTask,
  loadCategories,
  loadTasks,
  moveCategory,
  normalizeCategoryName,
  normalizeTask,
  removeCategory,
  removeTask,
  renameCategory,
  saveCategories,
  saveTasks,
  toggleTask,
  updateTask
};
