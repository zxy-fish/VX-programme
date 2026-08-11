const {
  INBOX_CATEGORY,
  createCategory,
  getCategories,
  loadTasks,
  moveCategory,
  removeCategory,
  renameCategory
} = require("../../utils/task-service");

const CATEGORY_COLORS = [
  "#78958a",
  "#4d7ea8",
  "#7a68a6",
  "#c77b57",
  "#4f9477",
  "#b08b3e",
  "#a46375",
  "#687b9b"
];

Page({
  data: {
    categories: [],
    draftName: "",
    editingName: "",
    submitting: false
  },

  onShow() {
    this.refresh();
  },

  async refresh() {
    const tasks = await loadTasks();
    const counts = tasks.reduce((result, task) => {
      result[task.category] = (result[task.category] || 0) + 1;
      return result;
    }, {});
    const categories = getCategories();

    this.setData({
      categories: categories.map((name, index) => ({
        name,
        count: counts[name] || 0,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        locked: name === INBOX_CATEGORY,
        canMoveUp: index > 1,
        canMoveDown: index > 0 && index < categories.length - 1
      }))
    });
  },

  handleDraftInput(event) {
    this.setData({ draftName: event.detail.value });
  },

  handleStartRename(event) {
    const name = event.currentTarget.dataset.name;
    this.setData({ editingName: name, draftName: name });
  },

  handleCancelEdit() {
    this.setData({ editingName: "", draftName: "" });
  },

  async handleSubmit() {
    if (this.data.submitting) {
      return;
    }

    this.setData({ submitting: true });
    try {
      if (this.data.editingName) {
        await renameCategory(this.data.editingName, this.data.draftName);
        wx.showToast({ title: "分类已更新", icon: "success" });
      } else {
        createCategory(this.data.draftName);
        wx.showToast({ title: "分类已创建", icon: "success" });
      }
      this.setData({ editingName: "", draftName: "" });
      await this.refresh();
    } catch (error) {
      wx.showToast({ title: error.message || "操作失败", icon: "none" });
    } finally {
      this.setData({ submitting: false });
    }
  },

  handleDelete(event) {
    const name = event.currentTarget.dataset.name;
    const count = Number(event.currentTarget.dataset.count || 0);

    wx.showModal({
      title: `删除“${name}”？`,
      content: count > 0
        ? `其中 ${count} 项任务会移入收集箱。`
        : "删除后无法恢复这个分类。",
      confirmText: "删除",
      confirmColor: "#bd3b3b",
      success: async (result) => {
        if (!result.confirm) {
          return;
        }
        try {
          await removeCategory(name);
          wx.showToast({ title: "已移入收集箱", icon: "success" });
          await this.refresh();
        } catch (error) {
          wx.showToast({ title: error.message || "删除失败", icon: "none" });
        }
      }
    });
  },

  handleMove(event) {
    const { name, direction } = event.currentTarget.dataset;
    moveCategory(name, direction);
    this.refresh();
  }
});
