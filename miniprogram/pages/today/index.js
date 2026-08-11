const { formatTodayHeading, todayKey } = require("../../utils/date");
const { loadTasks, toggleTask } = require("../../utils/task-store");

Page({
  data: {
    dateHeading: "",
    pendingTasks: [],
    completedTasks: [],
    totalCount: 0,
    isEmpty: true
  },

  onLoad() {
    this.setData({ dateHeading: formatTodayHeading() });
  },

  onShow() {
    this.refreshTasks();
  },

  refreshTasks() {
    const today = todayKey();
    const todayTasks = loadTasks().filter((task) => task.dueDate === today);
    const pendingTasks = todayTasks.filter((task) => !task.completed);
    const completedTasks = todayTasks.filter((task) => task.completed);

    this.setData({
      pendingTasks,
      completedTasks,
      totalCount: todayTasks.length,
      isEmpty: todayTasks.length === 0
    });
  },

  handleAdd() {
    wx.navigateTo({ url: "/pages/task-edit/index" });
  },

  handleEdit(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/task-edit/index?id=${encodeURIComponent(id)}` });
  },

  handleToggle(event) {
    const { id } = event.currentTarget.dataset;

    try {
      toggleTask(id);
      this.refreshTasks();
    } catch (error) {
      wx.showToast({ title: error.message || "操作失败", icon: "none" });
    }
  }
});

