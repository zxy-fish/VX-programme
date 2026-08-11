const { formatDisplayDate } = require("../../utils/date");
const { getCategories, loadTasks, toggleTask } = require("../../utils/task-service");

const ALL_CATEGORIES = "全部分类";

const FILTERS = [
  { value: "all", label: "全部" },
  { value: "pending", label: "待完成" },
  { value: "completed", label: "已完成" }
];

Page({
  data: {
    filters: FILTERS,
    activeFilter: "all",
    categories: [ALL_CATEGORIES],
    activeCategory: ALL_CATEGORIES,
    tasks: [],
    visibleTasks: [],
    isEmpty: true,
    syncing: false
  },

  onShow() {
    this.refreshTasks();
  },

  async refreshTasks() {
    this.setData({ syncing: true });

    try {
      const tasks = (await loadTasks()).map((task) => ({
        ...task,
        displayDate: formatDisplayDate(task.dueDate)
      }));
      const categories = [ALL_CATEGORIES, ...getCategories()];
      const activeCategory = categories.includes(this.data.activeCategory)
        ? this.data.activeCategory
        : ALL_CATEGORIES;

      this.setData({ tasks, categories, activeCategory }, () => this.applyFilter());
    } finally {
      this.setData({ syncing: false });
    }
  },

  applyFilter() {
    const { activeCategory, activeFilter, tasks } = this.data;
    let visibleTasks = tasks;

    if (activeFilter === "pending") {
      visibleTasks = tasks.filter((task) => !task.completed);
    } else if (activeFilter === "completed") {
      visibleTasks = tasks.filter((task) => task.completed);
    }

    if (activeCategory !== ALL_CATEGORIES) {
      visibleTasks = visibleTasks.filter((task) => task.category === activeCategory);
    }

    this.setData({
      visibleTasks,
      isEmpty: visibleTasks.length === 0
    });
  },

  handleFilter(event) {
    this.setData({ activeFilter: event.currentTarget.dataset.value }, () => this.applyFilter());
  },

  handleCategoryFilter(event) {
    this.setData({ activeCategory: event.currentTarget.dataset.name }, () => this.applyFilter());
  },

  handleManageCategories() {
    wx.navigateTo({ url: "/pages/categories/index" });
  },

  handleAdd() {
    wx.navigateTo({ url: "/pages/task-edit/index" });
  },

  handleEdit(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/task-edit/index?id=${encodeURIComponent(id)}` });
  },

  async handleToggle(event) {
    const { id } = event.currentTarget.dataset;

    try {
      await toggleTask(id);
      await this.refreshTasks();
    } catch (error) {
      wx.showToast({ title: error.message || "操作失败", icon: "none" });
    }
  }
});
