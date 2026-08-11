const { formatTodayHeading, todayKey } = require("../../utils/date");
const { loadTasks, toggleTask } = require("../../utils/task-service");

Page({
  data: {
    dateHeading: "",
    pendingTasks: [],
    completedTasks: [],
    totalCount: 0,
    isEmpty: true,
    syncing: false
  },

  onLoad() {
    this.setData({ dateHeading: formatTodayHeading() });
  },

  onShow() {
    this.refreshTasks();
  },

  async refreshTasks() {
    this.setData({ syncing: true });

    try {
      const today = todayKey();
      const todayTasks = (await loadTasks()).filter((task) => task.dueDate === today);
      const pendingTasks = todayTasks.filter((task) => !task.completed);
      const completedTasks = todayTasks.filter((task) => task.completed);

      this.setData({
        pendingTasks,
        completedTasks,
        totalCount: todayTasks.length,
        isEmpty: todayTasks.length === 0
      });
    } finally {
      this.setData({ syncing: false });
    }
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
