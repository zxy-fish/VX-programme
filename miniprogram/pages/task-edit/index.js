const {
  addDaysKey,
  formatEditorDate,
  todayKey,
  weekendKey
} = require("../../utils/date");
const {
  INBOX_CATEGORY,
  createTask,
  findTask,
  getCategories,
  loadTasks,
  removeTask,
  updateTask
} = require("../../utils/task-service");

function buildDateOptions(referenceDate = new Date()) {
  const today = todayKey();
  const weekend = weekendKey(referenceDate);

  return [
    { label: "今天", value: today },
    { label: "明天", value: addDaysKey(1, referenceDate) },
    {
      label: weekend === today ? "下周末" : "周末",
      value: weekend === today ? addDaysKey(7, referenceDate) : weekend
    },
    { label: "无日期", value: "" }
  ];
}

Page({
  data: {
    taskId: "",
    isEditing: false,
    ready: false,
    title: "",
    dueDate: "",
    dueDateText: "",
    pickerDate: "",
    dateOptions: [],
    categories: [],
    selectedCategory: INBOX_CATEGORY,
    saving: false
  },

  async onLoad(options) {
    const taskId = options.id ? decodeURIComponent(options.id) : "";
    let task = null;

    if (taskId) {
      task = await findTask(taskId);
      if (!task) {
        wx.showToast({ title: "任务不存在", icon: "none" });
        setTimeout(() => wx.navigateBack(), 600);
        return;
      }
    } else {
      await loadTasks();
    }

    const dueDate = task ? task.dueDate : todayKey();
    const categories = getCategories();
    const selectedCategory = task && categories.includes(task.category)
      ? task.category
      : INBOX_CATEGORY;

    this.setData({
      taskId,
      isEditing: Boolean(task),
      title: task ? task.title : "",
      dueDate,
      dueDateText: formatEditorDate(dueDate),
      pickerDate: dueDate || todayKey(),
      dateOptions: buildDateOptions(),
      categories,
      selectedCategory,
      ready: true
    });

    if (task) {
      wx.setNavigationBarTitle({ title: "编辑任务" });
    }
  },

  onShow() {
    if (!this.data.ready) {
      return;
    }
    this.refreshCategories();
  },

  async refreshCategories() {
    const categories = getCategories();
    let selectedCategory = this.data.selectedCategory;

    if (this.data.isEditing) {
      const task = await findTask(this.data.taskId);
      if (task) {
        selectedCategory = task.category;
      }
    }

    if (!categories.includes(selectedCategory)) {
      selectedCategory = INBOX_CATEGORY;
    }
    this.setData({ categories, selectedCategory });
  },

  handleTitleInput(event) {
    this.setData({ title: event.detail.value });
  },

  setDueDate(dueDate) {
    this.setData({
      dueDate,
      dueDateText: formatEditorDate(dueDate),
      pickerDate: dueDate || todayKey()
    });
  },

  handleQuickDate(event) {
    this.setDueDate(event.currentTarget.dataset.value || "");
  },

  handleDateChange(event) {
    this.setDueDate(event.detail.value);
  },

  handleCategorySelect(event) {
    this.setData({ selectedCategory: event.currentTarget.dataset.name });
  },

  handleManageCategories() {
    wx.navigateTo({ url: "/pages/categories/index" });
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
        category: this.data.selectedCategory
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
