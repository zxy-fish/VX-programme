const { todayKey } = require("../../utils/date");
const {
  CATEGORIES,
  createTask,
  findTask,
  removeTask,
  updateTask
} = require("../../utils/task-service");

Page({
  data: {
    taskId: "",
    isEditing: false,
    title: "",
    dueDate: "",
    categories: CATEGORIES,
    categoryIndex: 3,
    saving: false
  },

  async onLoad(options) {
    const taskId = options.id ? decodeURIComponent(options.id) : "";

    if (!taskId) {
      this.setData({ dueDate: todayKey() });
      return;
    }

    const task = await findTask(taskId);
    if (!task) {
      wx.showToast({ title: "任务不存在", icon: "none" });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }

    const categoryIndex = Math.max(0, CATEGORIES.indexOf(task.category));
    this.setData({
      taskId,
      isEditing: true,
      title: task.title,
      dueDate: task.dueDate || todayKey(),
      categoryIndex
    });
    wx.setNavigationBarTitle({ title: "编辑任务" });
  },

  handleTitleInput(event) {
    this.setData({ title: event.detail.value });
  },

  handleDateChange(event) {
    this.setData({ dueDate: event.detail.value });
  },

  handleCategoryChange(event) {
    this.setData({ categoryIndex: Number(event.detail.value) });
  },

  async handleSave() {
    const title = this.data.title.trim();
    if (!title) {
      wx.showToast({ title: "请输入任务标题", icon: "none" });
      return;
    }

    if (this.data.saving) {
      return;
    }

    this.setData({ saving: true });

    try {
      const input = {
        title,
        dueDate: this.data.dueDate,
        category: this.data.categories[this.data.categoryIndex]
      };

      if (this.data.isEditing) {
        await updateTask(this.data.taskId, input);
      } else {
        await createTask(input);
      }

      wx.showToast({ title: "已保存", icon: "success" });
      setTimeout(() => wx.navigateBack(), 350);
    } catch (error) {
      this.setData({ saving: false });
      wx.showToast({ title: error.message || "保存失败", icon: "none" });
    }
  },

  handleDelete() {
    wx.showModal({
      title: "删除任务？",
      content: "删除后无法恢复。",
      confirmText: "删除",
      confirmColor: "#bd3b3b",
      success: async (result) => {
        if (!result.confirm) {
          return;
        }

        try {
          await removeTask(this.data.taskId);
          wx.showToast({ title: "已删除", icon: "success" });
          setTimeout(() => wx.navigateBack(), 350);
        } catch (error) {
          wx.showToast({ title: error.message || "删除失败", icon: "none" });
        }
      }
    });
  }
});
