# Paper Lab Cloudflare Demo

这是一个可以部署到 Cloudflare Pages 的论文网站示例。

功能：

- 前端页面：搜索论文、收藏论文、AI 总结
- 后端 API：Cloudflare Pages Functions
- 数据库：Cloudflare D1
- 外部 API：Semantic Scholar、DeepSeek
- 密钥：通过 Cloudflare 环境变量/Secrets 保存，不放前端

## 目录结构

```text
paper-cloudflare-demo/
  public/              # 前端静态页面
  functions/api/       # Cloudflare Pages Functions 后端
  schema.sql           # D1 数据库表
  wrangler.toml        # Cloudflare 配置
  package.json
```

## 本地预览

安装依赖：

```bash
npm install
```

启动：

```bash
npm run dev
```

如果你还没有配置 D1，本地收藏功能会提示 `DB is not configured`，这是正常的。

## 部署到 Cloudflare Pages

1. 把这个目录上传到 GitHub 仓库。

2. 打开 Cloudflare：

```text
Workers & Pages -> Create application -> Pages -> Connect to Git
```

3. 选择 GitHub 仓库，配置：

```text
Framework preset: None
Build command: 留空
Build output directory: public
Root directory: paper-cloudflare-demo
```

如果仓库根目录就是本项目，则 `Root directory` 留空。

## 创建 D1 数据库

本地登录 Cloudflare：

```bash
npx wrangler login
```

创建数据库：

```bash
npx wrangler d1 create paper-demo-db
```

命令会返回一个 `database_id`。把它填入 `wrangler.toml`：

```toml
[[d1_databases]]
binding = "DB"
database_name = "paper-demo-db"
database_id = "你的 database_id"
```

初始化表：

```bash
npx wrangler d1 execute paper-demo-db --remote --file=./schema.sql
```

然后在 Cloudflare Pages 项目的设置里绑定 D1：

```text
Settings -> Functions -> D1 database bindings
Variable name: DB
Database: paper-demo-db
```

## 配置 API Key

在 Cloudflare Pages 项目里：

```text
Settings -> Environment variables
```

添加：

```text
DEEPSEEK_API_KEY=你的 DeepSeek key
SEMANTIC_SCHOLAR_API_KEY=你的 Semantic Scholar key
```

`SEMANTIC_SCHOLAR_API_KEY` 可选；没有 key 时也能低频调用 Semantic Scholar。

`DEEPSEEK_API_KEY` 不配置时，AI 总结按钮会返回演示文字。

## 协作流程

推荐：

```text
main 分支：正式部署
feature/xxx 分支：每个人自己的功能
Pull Request：讨论和合并代码
Cloudflare Pages：自动生成预览链接
```

每次 push 到 GitHub 后，Cloudflare Pages 会自动部署。

## 注意

- 不要把 DeepSeek/Semantic Scholar API Key 写进 `public/app.js`。
- 前端只能调用 `/api/...`，真正访问第三方 API 的逻辑在 `functions/api/...`。
- D1 适合存论文元数据；如果以后要存 PDF，建议加 Cloudflare R2。
