# CareerDeck

面向大学生的 AI 简历工具：选择模板、结构化编辑、A4 实时预览、AI 润色、JD 匹配，支持 PDF / Word 导出。

- 线上地址：https://www.careerdeckapp.cn
- 产品设计与迭代记录：见 [DESIGN.md](DESIGN.md) 与 [CHANGELOG.md](CHANGELOG.md)

## 技术栈

Next.js 16（App Router）+ React 19 + TypeScript，Drizzle ORM + PostgreSQL（可选），AI 服务端代理（DeepSeek / 通义 / OpenAI / 自定义），Vitest 测试。

## 本地运行

准备：Node.js 20.9+（推荐 22 LTS）和 npm。

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量（可选）
#    Windows: copy .env.example .env.local
#    macOS/Linux: cp .env.example .env.local
#    按文件内注释填写需要的值

# 3. 启动开发服务器
npm run dev
```

浏览器打开 http://localhost:3000 。

不配置 `.env.local` 也能启动并浏览简历编辑器；未配置数据库时，账号、邀请码、AI 调用记录等依赖数据库的功能会保持关闭。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 本地开发 |
| `npm run build` | 生产构建 |
| `npm run start` | 启动生产构建 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm test` | 运行 Vitest 测试 |
| `npm run verify` | 完整自检（旧站归档校验 + 类型 + Lint + 测试 + 构建 + 预览校验） |
| `npm run admin:hash` | 生成管理员密码哈希 |
| `npm run db:migrate` | 执行数据库迁移 |

## 目录结构

```
app/                     Next.js 路由（首页、编辑器、模板库、控制台、邀请、反馈、后台、API）
components/              通用 UI 组件
features/resume-studio/  简历工作室核心（状态、渲染、模板、主题、导入导出、AI 润色、JD 匹配）
lib/                     数据库、AI Provider、鉴权与业务工具
data/                    内置模板与静态数据
drizzle/                 数据库 schema 与迁移
public/                  站点静态资源
promo/                   产品宣传素材
docs/                    部署、设计与交接文档
legacy/static-site/      早期静态版网站（已归档，仅作参考）
scripts/                 部署检查、迁移、预览校验等脚本
```

## 团队协作

1. 先 `git clone` 仓库，按上面的步骤装好依赖。
2. 不要直接改 `main`，先建自己的分支：`git switch -c feature/你的功能`。
3. 提交并推送：`git add` → `git commit -m "说明"` → `git push -u origin feature/你的功能`。
4. 在 GitHub 上发起 Pull Request，由负责人合并。
5. 同步队友的改动：`git switch main && git pull`。

## 注意

- 不要提交 `.env.local`、数据库连接串、AI API Key 等机密信息，仓库只保留 `.env.example`。
- `node_modules/`、`.next/`、`.pnpm-store/`、本地日志等已在 `.gitignore` 中排除。
- 线上部署使用 Vercel；部署前需要的环境变量见 [PUBLIC_DEPLOYMENT_CHECKLIST.md](PUBLIC_DEPLOYMENT_CHECKLIST.md)。
