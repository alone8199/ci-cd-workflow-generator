# 手动推送到 GitHub（Windows 手把手版）

项目文件：`cicd-workflow-generator.zip`（含完整 .git 历史，已在沙盒 commit 好，commit cde5b3d）

## 第 1 步：下载并解压

1. 从沙盒文件列表下载 `cicd-workflow-generator.zip`
2. 放到桌面，右键 → 全部解压 → 解压到 `C:\Users\123456\Desktop\cicd-workflow-generator`
3. 解压出来应该有 `package.json`、`src/`、`README.md` 等，还带一个隐藏的 `.git` 文件夹（有它就能直接 push）

## 第 2 步：创建 GitHub 空仓库（网页）

1. 浏览器打开 https://github.com/new （用 simimasai111 登录）
2. Repository name 填：`ci-cd-workflow-generator`
3. 可见性选 Public
4. 不要勾选 "Add a README file"、"Add .gitignore"、"Choose a license"（本地文件里都有了）
5. 点绿色 Create repository
6. 创建后停在那个页面上，等第 3 步用

## 第 3 步：选一种推送方式（三选一）

### 方式 A：网页拖拽上传（最省事，不用装任何东西）

1. 打开解压出来的文件夹，先删掉里面的 `.git` 文件夹：
   - 文件资源管理器 → 顶部「查看」→ 勾选「隐藏的项目」
   - 这时能看到 `.git`，选中按 Delete 删除
2. 回到第 2 步创建好的空仓库页面
3. 页面中部有 "…or push an existing repository" 和 "uploading an existing file"，点后者
4. 把 `cicd-workflow-generator` 文件夹**整个拖进**上传区域（子目录结构会自动保留）
5. 底部 Commit message 填 `feat: initial commit`
6. 点 Commit changes，等进度条走完
7. 刷新页面，文件列表出现就成功了

> 网页上传单次上限 100 个文件。删掉 .git 后约 52 个，没问题。

### 方式 B：git 命令行（推荐，以后更新方便）

1. 没装 Git 的话先装：https://git-scm.com/download/win → 一路 Next
2. 开始菜单搜索「Git Bash」打开
3. 输入以下命令（一行一行来）：

```
cd ~/Desktop/cicd-workflow-generator
git status
git remote add origin https://github.com/simimasai111/ci-cd-workflow-generator.git
git push -u origin main
```

4. 第一次 push 会弹登录框：
   - Username：`simimasai111`
   - Password：填 **token**（`ghp_` 开头那串，不是 GitHub 账号密码）
5. 看到 `main -> main` 和 `To https://github.com/...` 就是成功

以后每次改完代码，在 Git Bash 里：

```
git add -A
git commit -m "改了什么"
git push
```

### 方式 C：GitHub Desktop（图形化，适合不喜欢命令行的）

1. 下载安装：https://desktop.github.com
2. 登录 simimasai111 账号
3. File → Add local repository → 选择 `C:\Users\123456\Desktop\cicd-workflow-generator`
   （本地有 .git，GitHub Desktop 会直接识别为已有仓库）
4. 点 **Publish repository** → 名字确认 `ci-cd-workflow-generator` → Publish
5. 之后在 GitHub Desktop 里写提交说明 → 点 Commit → 点 Push origin

## 常见问题

| 问题 | 解决 |
|---|---|
| push 超时 / 连不上 GitHub | 国内访问 GitHub 不稳定，开代理后执行：`git config --global http.proxy http://127.0.0.1:7890` 和 `git config --global https.proxy http://127.0.0.1:7890`（7890 是 Clash 默认端口，换成你实际的）；不想用代理了就 `git config --global --unset http.proxy` |
| 登录框报 401 / 403 | token 过期了，去 https://github.com/settings/tokens 重新生成（勾选 repo 权限），用它当密码再试 |
| 网页上传卡住 | 文件数超过 100 会失败；删掉 .git 再传，或改用方式 B |
| 提示 remote origin already exists | 执行 `git remote set-url origin https://github.com/simimasai111/ci-cd-workflow-generator.git` |

## 推送成功之后

1. 打开 https://github.com/simimasai111/ci-cd-workflow-generator 确认文件都在
2. 想接 EdgeOne 自动部署 → 看 `DEPLOY.md` 的「方式 B：连接 GitHub 仓库」
3. 强烈建议把聊天里出现过的 token 去 https://github.com/settings/tokens 换掉（Revoke 旧的再生成新的）
