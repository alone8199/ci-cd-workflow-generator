# EdgeOne Pages 部署指南

本项目是纯前端 SPA（Vite + React），构建产物在 `dist/`，可以直接静态托管在 EdgeOne Pages。

## 三种部署方式（任选其一）

### 方式 A：用 EdgeOne CLI 部署（最快）

适合：你已经在本机装了 Node.js，想一条命令搞定。

```bash
# 1. 安装 CLI（≥ 1.2.30）
npm install -g edgeone@latest

# 2. 登录（国内站 / 国际站二选一）
edgeone login --site china      # 国内站：console.cloud.tencent.com
edgeone login --site global     # 国际站：console.intl.cloud.tencent.com
# → 浏览器自动弹出，登录 / 注册后回到终端

# 3. 在项目根目录执行
cd /path/to/ci-cd-workflow-generator
edgeone pages deploy -n cicd-workflow-generator
```

CLI 会自动检测 Vite 框架、运行 `npm install` 和 `npm run build`、上传 `dist/`。
部署成功后控制台会输出 `EDGEONE_DEPLOY_URL`，那就是访问链接。

如果浏览器没弹出 / 卡在登录页：

```bash
# 改用 token 登录：在 EdgeOne 控制台 → Pages → 设置 → API Token → 创建并复制
edgeone pages deploy -n cicd-workflow-generator -t <your-token>
```

### 方式 B：连接 GitHub 仓库自动部署（推荐，CI/CD 一体化）

适合：仓库已经在 GitHub 上（即将创建），希望 push 即部署。

1. 推送代码到 GitHub（见 `GITHUB_SETUP.md` 或下面的 GitHub 部分）。
2. 打开 [EdgeOne Pages 控制台](https://console.cloud.tencent.com/edgeone/pages)（国际站 [console.intl.cloud.tencent.com](https://console.intl.cloud.tencent.com/edgeone/pages)）。
3. 点击「**新建项目**」→ 选择「**导入 Git 仓库**」。
4. 授权 GitHub → 选择 `simimasai111/ci-cd-workflow-generator`。
5. 配置：
   - **Framework Preset**：选择 `Vite`（自动识别也可）
   - **Build Command**：`npm run build`
   - **Output Directory**：`dist`
   - **Node Version**：20
6. 点击「**部署**」。

之后每次 `git push` 都会自动触发重新部署。

### 方式 C：控制台手动上传 dist

适合：不想装 CLI、只想传一次。

```bash
# 本地先构建
npm install
npm run build
# → 生成 dist/ 目录
```

1. 打开 EdgeOne Pages 控制台 → 新建项目。
2. 选择「**直接上传**」。
3. 拖入整个 `dist/` 文件夹。
4. 部署完成，得到访问 URL。

---

## 常见问题

| 问题 | 解决 |
|---|---|
| 访问链接打不开 / 401 | 预览链接有有效期，长期访问需要绑定已备案的自定义域名 |
| 部署后刷新页面 404 | 本项目是 SPA，路由都在前端；EdgeOne Pages 默认会处理 history fallback，如果出问题在控制台「重写规则」添加 `/* → /index.html (200)` |
| 国内访问慢 | 绑定备案域名；或在控制台开启「中国大陆加速」（需备案） |
| 构建失败 | 检查 Node 版本 ≥ 18，`package.json` 里的 build 脚本是 `tsc -b && vite build` |

## 环境变量（如需）

本项目**不依赖任何后端 / API key**，完全离线可用，部署到 EdgeOne 不需要配置环境变量。

## 部署后验证

部署成功后访问链接，应该看到：
- 打开即空白工作区（"My Workflow"，0 triggers / 0 jobs）
- 顶部可切换 7 个平台
- 右侧实时代码面板输出对应的 YAML / Jenkinsfile
- 暗色模式 + 中英双语切换正常
