# 随手清单

一个从零开始构建的原生微信小程序。`v0.1` 使用微信本地存储，不需要服务器，适合作为第一个完整软件项目。

## 当前功能

- 新建、编辑和删除任务
- 标记完成或恢复待办
- 为任务设置日期和固定分类
- 查看今天的任务
- 查看并筛选全部任务
- 使用 `wx.setStorageSync` 在本机持久保存数据

## 项目结构

```text
suishou-list/
├── miniprogram/                小程序源码
│   ├── pages/                  页面
│   ├── utils/date.js           日期工具
│   └── utils/task-store.js     本地任务数据层
├── tests/                      Node 数据层测试
├── docs/                       产品和同步文档
├── project.config.json         微信开发者工具配置
└── package.json                本地检查命令
```

## 在微信开发者工具中运行

1. 安装并打开微信开发者工具。
2. 选择“导入项目”。
3. 项目目录选择本仓库根目录 `suishou-list`，不要只选择 `miniprogram`。
4. 初次预览可保留 `project.config.json` 中的 `touristappid`；需要真机、云开发或上传体验版时，改成你自己的小程序 AppID。
5. 点击“编译”，然后用“预览”在手机微信中测试。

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

- `v0.1`：本地任务清单
- `v0.2`：CloudBase 云数据库和数据迁移
- `v0.3`：共享清单
- `v0.4`：订阅消息提醒
- `v0.5`：自然语言创建任务

