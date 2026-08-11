# GitHub 与线上同步指南

这里的“同步”有两种含义：

1. **代码同步**：把项目代码放在 GitHub，在不同电脑之间协作和备份。
2. **任务数据同步**：让用户在不同手机上看到同一份任务，需要云数据库。

二者相互独立。把代码上传 GitHub 不会自动同步小程序里的任务数据。

## 一、把代码同步到 GitHub

### 方案 A：GitHub CLI，推荐

在 PowerShell 中进入项目目录：

```powershell
cd "C:\Users\张欣宇\Documents\ChatGPT\软件\suishou-list"
git init -b main
git add .
git commit -m "feat: initialize suishou list mini program"
```

安装并登录 GitHub CLI 后：

```powershell
gh auth login
gh repo create suishou-list --private --source=. --remote=origin --push
```

这会创建私有仓库、配置 `origin` 并推送 `main` 分支。

### 方案 B：通过 GitHub 网站创建仓库

1. 打开 <https://github.com/new>。
2. 仓库名填写 `suishou-list`。
3. 第一版建议选择 **Private**。
4. 不要勾选自动生成 README、`.gitignore` 或 License，因为本地已经存在这些文件。
5. 创建仓库后复制仓库 HTTPS 地址。
6. 在项目目录运行：

```powershell
git init -b main
git add .
git commit -m "feat: initialize suishou list mini program"
git remote add origin https://github.com/<你的用户名>/suishou-list.git
git remote -v
git push -u origin main
```

把 `<你的用户名>` 替换为真实 GitHub 用户名。

### 日常同步

每完成一个小功能：

```powershell
git status
git add .
git commit -m "feat: describe the completed feature"
git pull --rebase
git push
```

在另一台电脑首次下载：

```powershell
git clone https://github.com/<你的用户名>/suishou-list.git
cd suishou-list
```

后续更新：

```powershell
git pull --rebase
```

### 不能上传的内容

- 微信小程序 AppSecret
- OpenAI 或其他服务的 API Key
- GitHub Personal Access Token
- 数据库密码和生产环境密钥
- 包含真实用户数据的导出文件

项目已经忽略 `project.private.config.json`。AppID 不是服务端密钥，但仍建议将真正的 AppSecret 仅保存在安全的服务端或云函数环境变量中。

## 二、让任务数据跨设备同步

当前 `v0.1` 使用 `wx.setStorageSync`：数据只保存在当前微信设备的小程序本地空间，卸载、清理数据或更换设备后不能保证保留。

`v0.2` 已实现微信云开发 CloudBase 适配：

```text
小程序页面
   ↓
task-store 接口
   ├── 本地存储：离线缓存和首次迁移
   └── 云数据库：跨设备主数据
```

### 开通前提

1. 注册微信小程序并取得正式 AppID。
2. 在微信开发者工具中为项目开通云开发环境。
3. 记录云环境 ID。
4. 在云开发控制台创建 `tasks` 集合。

### 初始化云环境

项目已经在 `miniprogram/app.js` 的 `onLaunch` 中初始化云开发。把环境 ID 写入 `miniprogram/config/cloud.js` 后，云同步会自动启用：

```javascript
const envId = "你的云环境ID";

module.exports = Object.freeze({
  enabled: Boolean(envId),
  envId,
  collectionName: "tasks"
});
```

不要把 AppSecret 写进小程序客户端。初始化云开发只需要环境 ID。

### 云端任务字段

```javascript
{
  _id: "task_1786440000000_abc123",
  _openid: "创建用户的微信身份",
  title: "完成小程序首页",
  category: "学习",
  dueDate: "2026-08-12",
  completed: false,
  createdAt: 1786440000000,
  updatedAt: 1786440000000,
  completedAt: null
}
```

### 数据权限

第一版云同步应把 `tasks` 集合设置为 **仅创建者可读写**。不要为了方便调试把生产集合设置成“所有用户可读写”。

至少使用两个不同微信账号验证：

- A 创建的任务，B 无法读取。
- B 无法修改或删除 A 的任务。
- 同一账号在两台设备能看到相同任务。

### 本地数据迁移

首次启用云同步时，`miniprogram/utils/task-service.js` 会自动：

1. 读取本地 `suishou-list.tasks.v1`。
2. 使用原任务 ID 作为云文档 `_id`，逐条幂等写入云数据库。
3. 记录已同步任务 ID，用于识别其他设备执行的删除。
4. 以后以云数据库为主，本地存储作为缓存和离线队列。
5. 通过 `updatedAt` 处理冲突，更新时间较新的记录优先。

如果迁移中途失败，程序不会删除本地任务；下次进入时会继续迁移，并通过固定的云文档 `_id` 防止重复。

## 推荐实施顺序

1. 完成本地 `v0.1` 并在真机验证。
2. 上传到 Private GitHub 仓库。
3. 注册正式 AppID 并开通云开发环境。
4. 新建独立的 `cloud-sync` 开发分支。
5. 实现异步云数据层和本地迁移（已完成）。
6. 用两个微信账号验证权限后再合并到 `main`。
