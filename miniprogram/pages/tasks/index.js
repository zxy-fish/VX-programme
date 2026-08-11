const { formatDisplayDate } = require("../../utils/date");
const { loadTasks, toggleTask } = require("../../utils/task-store");

const FILTERS = [
  { value: "all", label: "全部" },
  { value: "pending", label: "待完成" },
  { value: "completed", label: "已完成" }
];

Page({
  data: {
    filters: FILTERS,
    activeFilter: "all",
    tasks: [],
    visibleTasks: [],
    isEmpty: true
  },

  onShow() {
    this.refreshTasks();
  },

  refreshTasks() {
    const tasks = loadTasks().map((task) => ({
      ...task,
      displayDate: formatDisplayDate(task.dueDate)
    }));

    this.setData({ tasks }, () => this.applyFilter());
  },

  applyFilter() {
    const { activeFilter, tasks } = this.data;
    let visibleTasks = tasks;

    if (activeFilter === "pending") {
      visibleTasks = tasks.filter((task) => !task.completed);
    } else if (activeFilter === "completed") {
      visibleTasks = tasks.filter((task) => task.completed);
    }

    this.setData({
      visibleTasks,
      isEmpty: visibleTasks.length === 0
    });
  },

  handleFilter(event) {
    this.setData({ activeFilter: event.currentTarget.dataset.value }, () => this.applyFilter());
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

