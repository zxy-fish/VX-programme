# 随手清单

一个从零开始构建的原生微信小程序。`v0.2` 已加入可选的微信 CloudBase 云同步，同时保留本地缓存和离线降级。

## 当前功能

- 新建、编辑和删除任务
- 标记完成或恢复待办
- 使用今天、明天、周末等快捷日期，也可选择其他日期或不设日期
- 新建、改名、排序和删除自定义分类，删除分类时任务自动移入收集箱
- 查看今天的任务
- 查看并筛选全部任务
- 使用 `wx.setStorageSync` 在本机持久保存数据
- 使用 CloudBase 在同一微信账号的不同设备间同步任务
- 首次启用时迁移本地任务，离线操作在网络恢复后重试

## 项目结构

```text
suishou-list/
├── miniprogram/                小程序源码
│   ├── pages/                  页面
│   ├── config/cloud.js         云开发开关和环境配置
│   ├── utils/date.js           日期工具
│   ├── utils/task-store.js     本地任务数据层
│   └── utils/task-service.js   云同步、迁移和离线队列
├── tests/                      Node 数据层测试
├── docs/                       产品和同步文档
├── preview/index.html          项目内交互预览页
├── project.config.json         微信开发者工具配置
└── package.json                本地检查命令
```

## 在微信开发者工具中运行

1. 安装并打开微信开发者工具。
2. 选择“导入项目”。
3. 项目目录选择本仓库根目录 `suishou-list`，不要只选择 `miniprogram`。
4. 初次预览可保留 `project.config.json` 中的 `touristappid`；需要真机、云开发或上传体验版时，改成你自己的小程序 AppID。
5. 点击“编译”，然后用“预览”在手机微信中测试。

## 启用跨设备云同步

1. 在 `project.config.json` 中填入正式小程序 AppID。
2. 在微信开发者工具中开通云开发，并选定一个默认环境。
3. 在云数据库中新建 `tasks` 集合。
4. 将集合权限设置为 **仅创建者可读写**。
5. 把环境 ID 填入 `miniprogram/config/cloud.js` 的 `envId`；填写后云同步会自动启用。
6. 重新编译；已有本地任务会自动迁移到云端。

环境 ID 不是 AppSecret。不要把 AppSecret、API Key 或数据库管理密钥写入本项目。

## 本地检查

项目不依赖第三方 npm 包，只需要 Node.js 18 或更高版本：

```powershell
npm test
npm run check
```

## 上传 GitHub 与线上同步

- [GitHub 上传和日常代码同步](docs/github-and-cloud-sync.md#一把代码同步到-github)
- [把任务数据升级为云端跨设备同步](docs/github-and-cloud-sync.md#二让任务数据跨设备同步)

建议第一版先建立一个 **Private** GitHub 仓库。不要提交密码、AppSecret、API Key 或生产环境密钥。

## 版本路线

- `v0.1`：本地任务清单（已完成）
- `v0.2`：CloudBase 云数据库和数据迁移（代码已完成，需配置云环境）
- `v0.3`：共享清单
- `v0.4`：订阅消息提醒
- `v0.5`：自然语言创建任务
