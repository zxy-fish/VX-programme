const cloudConfig = require("./config/cloud");

App({
  onLaunch() {
    if (!cloudConfig.enabled) {
      return;
    }

    if (!wx.cloud) {
      console.warn("当前微信基础库不支持云开发，继续使用本地存储");
      return;
    }

    const options = { traceUser: true };
    if (cloudConfig.envId) {
      options.env = cloudConfig.envId;
    }

    try {
      wx.cloud.init(options);
      this.globalData.cloudReady = true;
    } catch (error) {
      console.warn("云开发初始化失败，继续使用本地存储", error);
    }
  },

  globalData: {
    appName: "随手清单",
    cloudReady: false
  }
});
