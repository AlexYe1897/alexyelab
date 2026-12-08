# Alex Ye Lab

[Alex Ye Lab](https://alexyelab.com) 是一个使用 Astro 构建的个人技术网站，用于发布技术文章、记录项目实践并介绍当前关注的学习方向。

项目采用内容优先的静态站点架构。Blog 与 Projects 都由 Astro Content Collections 管理，页面在构建阶段生成，不依赖数据库、CMS 后台或常驻 Astro 服务。当前设计重点是阅读体验、响应式布局、SEO、可访问性和低维护成本。

## 当前功能

### 首页与全站体验

- 首页 Hero、最新文章和精选项目入口
- 首页固定暗色视觉，内页支持亮色/暗色主题并记住用户选择
- 桌面导航、移动菜单和当前页面状态
- Astro ClientRouter 提供轻量页面切换效果
- 自定义 404 页面
- 响应式布局与 `prefers-reduced-motion` 支持
- 移动搜索平滑展开、菜单与小控件的非线性缓动，以及内页主要颜色的主题过渡
- Google Sans Flex、Noto Sans SC 中文子集和 JetBrains Mono 字体组合
- 自定义 AY 融合标志，统一用于导航、浏览器图标和默认社交分享图

### Blog

- Markdown 文章与 Content Collection schema 校验
- 草稿过滤和按发布日期倒序排列
- 基于标题、摘要、分类和标签的本地实时搜索
- 多关键词 AND 匹配，搜索词同步到 `?q=` 并可从 URL 恢复
- 静态文章详情路由 `/blog/[slug]`
- 分类、发布日期、字数和预计阅读时间
- 标签目录 `/tags` 与标签文章页 `/tags/[tag]`
- Shiki 语法高亮、代码语言栏和复制按钮
- 正文配图点击放大，支持缩放、查看原图与键盘关闭；Blog 和 Projects 共用
- KaTeX 构建时数学公式渲染，支持行内公式、独立公式和矩阵；长公式可在自身区域横向滚动
- 桌面端 h2/h3 文章目录、当前章节跟随和上一篇/下一篇导航
- 阅读时间旁提供轻量 A− / A+ 字号按钮，悬停或键盘聚焦时显示提示；可按 5% 步长调整至默认的 85%–125%，浏览器记住选择，正文与章节标题同步调整，导航与代码块字号保持不变
- 详情页返回顶部按钮

### Projects

- Markdown 项目内容与独立的 Content Collection schema
- 草稿过滤、手动排序、精选项目和计划/进行中/已完成状态
- 基于标题、描述、标签和状态的本地实时搜索
- 静态项目详情路由 `/projects/[slug]`
- 可选的网站与源码链接
- Markdown 正文、代码块增强、桌面端目录和返回顶部按钮

### SEO 与发布内容

- 页面级 title、description 和 canonical URL
- Open Graph 与 Twitter Card metadata
- WebSite、WebPage、AboutPage、CollectionPage、BlogPosting 和 CreativeWork JSON-LD
- 自动生成 Sitemap
- `robots.txt`
- Blog RSS：[`/rss.xml`](https://alexyelab.com/rss.xml)
- 404 页面使用 `noindex, nofollow`

## 技术栈

- [Astro 7](https://astro.build/)：页面、静态路由、Content Collections 与客户端页面过渡
- [Tailwind CSS 4](https://tailwindcss.com/)：布局、响应式设计与全局样式系统
- [Tailwind CSS Typography](https://github.com/tailwindlabs/tailwindcss-typography)：Markdown 正文排版
- [Shiki](https://shiki.style/)：Markdown 代码高亮
- TypeScript 6：严格类型检查与内容 schema
- [`@astrojs/sitemap`](https://docs.astro.build/en/guides/integrations-guide/sitemap/) 与 [`@astrojs/rss`](https://docs.astro.build/en/recipes/rss/)
- [`subset-font`](https://github.com/Munter/subset-font)：构建时生成站点所需的中文字体子集
- [KaTeX](https://katex.org/)：配合 Astro 7 的 Sätteri Markdown 引擎生成公式 HTML 与可访问的 MathML，样式及字体本地部署，无需浏览器端公式脚本

项目没有引入 React、Vue 或 Svelte。搜索、主题、移动菜单、目录跟随和代码复制等交互使用少量原生 JavaScript 实现。

当前锁定版本为 Astro 7.3.8、`@astrojs/markdown-satteri` 0.4.3、Sätteri 0.10.5 和 KaTeX 0.19.1，具体安装结果以 `package-lock.json` 为准。Astro 暂保留 7.3 修复线，但其间接依赖链 `unifont` → `undici` 8.x 要求 Node.js `>=22.19.0`，因此项目最低要求已同步提高到 `>=22.19.0`，不能只按 Astro 本身的版本要求判断。Astro 7.4.x 要求更高的 Node.js `>=22.23.4`，本轮未升级。

`astro.config.mjs` 当前未显式设置 `output`，实际构建使用 Astro 当前默认的静态输出行为，产物生成到 `dist/`。

## 项目结构

```text
.
├─ public/
│  ├─ fonts/                     # 站点字体与字体许可
│  ├─ images/                    # 首页视觉资源
│  ├─ favicon.ico
│  ├─ favicon.svg
│  └─ og-default.png             # 默认社交分享图
├─ scripts/
│  ├─ build-fonts.mjs            # 扫描源码并生成中文字体子集
│  └─ check-built-site.mjs       # 静态产物、站内引用、公式与分享图检查
├─ tests/                       # 数学公式、搜索历史、标签去重与字号偏好回归
├─ src/
│  ├─ assets/
│  │  ├─ font-source/            # 中文字体源文件
│  │  └─ logo.svg                # AY 标志的正式矢量源稿
│  ├─ components/                # 导航、卡片、搜索、TOC 等组件
│  ├─ content/
│  │  ├─ blog/                   # Blog Markdown 内容
│  │  └─ projects/               # Projects Markdown 内容
│  ├─ layouts/
│  │  └─ Layout.astro            # 全站结构、SEO、主题与页面过渡
│  ├─ pages/
│  │  ├─ blog/                   # Blog 列表与详情路由
│  │  ├─ projects/               # Projects 详情路由
│  │  ├─ tags/                   # 标签目录与标签文章路由
│  │  ├─ 404.astro
│  │  ├─ about.astro
│  │  ├─ index.astro
│  │  ├─ projects.astro
│  │  ├─ robots.txt.ts
│  │  └─ rss.xml.ts
│  ├─ styles/
│  │  └─ global.css              # 字体、主题 token 与全局组件样式
│  ├─ utils/                     # 阅读统计、字号偏好与标签 slug 工具
│  └─ content.config.ts          # Blog 与 Projects collection schema
├─ astro.config.mjs
├─ package.json
├─ PROJECT_CONTEXT_PUBLIC.md    # 公开架构、决策与维护上下文
└─ tsconfig.json
```

## 内容管理

Blog 和 Projects 从各自目录读取 `.md` 文件，使用内容 ID 生成详情页 URL。当前示例直接以文件名对应 URL，例如 `src/content/blog/kv-cache.md` 对应 `/blog/kv-cache`。建议直接在对应目录下使用小写英文、数字和短横线命名；已发布文件改名会改变链接。

现有 Blog 文件名均使用简短英文，已有日期前缀继续保留；页面标题仍可使用中文。Taming the Titans 笔记更新后的文件为 `2026-10-14-taming-titans.md`，页面显示日期已更新为 `2026-12-08`，文件名前缀保留首次发布时的日期。旧中文网址通过 `astro.config.mjs` 保留跳转。当前静态构建生成的是 HTML 自动跳转页，不代表服务器已配置 HTTP 301，参见 [Astro 重定向说明](https://docs.astro.build/en/guides/routing/#configured-redirects)。

新增或修改内容时，Astro 会根据 [`src/content.config.ts`](src/content.config.ts) 校验 frontmatter。下面示例中的字段除标注“可选”外均需填写，日期使用 `YYYY-MM-DD` 格式。

Blog frontmatter：

```yaml
---
title: '文章标题'
description: '文章摘要'
pubDate: '2026-09-22'
tags:
  - Astro
category: 'Web'
draft: false
---
```

Projects frontmatter：

```yaml
---
title: '项目名称'
description: '项目简介'
tags:
  - Astro
status: 'in-progress' # planned | in-progress | completed
featured: true
order: 1
repository: 'https://github.com/example/repository' # 可选
website: 'https://example.com' # 可选
draft: false
---
```

### 写作与预览

1. 将文章保存到 `src/content/blog/`，项目介绍保存到 `src/content/projects/`，填写对应的 frontmatter。
2. 正文使用普通 Markdown。页面会根据 `title` 显示主标题，正文建议从 `##` 开始；桌面目录只收集 `##` 和 `###`。
3. 启动开发服务器后，新增或修改内容会被读取并刷新页面，无需手动修改卡片或路由代码。
4. 当前 `draft: true` 的内容在开发和生产环境中都会被过滤，不生成详情页。本地检查排版需临时设为 `false`；未准备发布时，应在提交或构建发布前恢复为 `true`。独立的本地草稿预览尚未实现。
5. 发布前运行 `npm run validate`，再检查本地生产预览。正式站点是静态文件，新增 Markdown 仍需重新构建并发布 `dist/` 才会上线。

需要注意：

- `tags` 由作者填写，系统不会根据正文自动生成标签。同一篇文章请避免重复填写同一个标签；标签目录只聚合非草稿 Blog，不聚合 Projects。
- Blog 搜索只匹配标题、摘要、分类和标签，Projects 搜索只匹配标题、描述、标签和状态；当前均不检索正文。
- `pubDate` 用于日期展示与排序，不提供定时发布；未来日期配合 `draft: false` 也会被构建出来。
- 首页只展示最新的一篇非草稿文章，以及按 `order` 排序后第一个非草稿精选项目；`featured: true` 不保证所有精选项目都出现在首页。
- 当前未配置 MDX，也没有最后更新时间字段。
- 中文字体子集在开发服务器启动前和正式构建前生成。持续开发时新增的字形可能先使用系统回退字体；重新运行启动或构建流程会更新子集。
- `draft` 只控制网站展示，不是保密机制。Markdown 一旦提交到公开 GitHub 仓库，正文仍可被读取。

内容量仍较少，因此 Blog 暂未启用分页。

### 文章图片与代码附件

文章保存在 `src/content/blog/`，配套图片和可下载代码按文章单独放在 `public/blog-assets/`。例如 `2026-11-13-machine-learning-p1.md` 的资源组织为：

```text
public/blog-assets/machine-learning-p1/
├─ images/                              # 文章图片
├─ code/                                # 原始 Python 脚本
└─ machine-learning-p1-examples.zip      # 保留 code/、images/ 与使用说明的完整示例
```

`public/` 中的文件会原样复制到站点根目录，Markdown 链接不要包含 `public/` 前缀，也不要使用本机桌面路径，参见 [Astro 图片文档](https://docs.astro.build/en/guides/images/#images-in-markdown-files)：

```markdown
![回归损失示意图](/blog-assets/machine-learning-p1/images/regression-loss.png)

[查看或保存 Python 源码](/blog-assets/machine-learning-p1/code/linear_regression_demo.py)

[下载完整示例（ZIP）](/blog-assets/machine-learning-p1/machine-learning-p1-examples.zip)
```

正文中使用带 `python` 语言标记的围栏代码块，可获得语法高亮和复制按钮；网站只展示代码，不执行脚本。单独的 `.py` 链接可用于查看或另存源码，具体打开行为取决于浏览器与托管环境。需要运行完整示例时，优先下载 ZIP 并按其中的 README 操作，保留 `code/` 与 `images/` 的相对目录关系。

下一篇文章使用自己的稳定资源目录；已发布的资源路径不要随意改动。提交或发布内容时，将 Markdown 与对应的图片、代码和 ZIP 一起纳入，避免上线后出现缺图或附件失效。

普通正文图片会自动提供大图查看，无需改 Markdown 写法。桌面悬停或键盘聚焦时，图片右下角会平滑浮出放大图标，整张图都可点击。打开后可以相对适应窗口尺寸按 50% 步长放大至 400%、恢复适应窗口，或在新标签页查看原图；手机放大后可滑动查看细节，按关闭按钮、Escape 或点遮罩返回原阅读位置。已有链接的图片保留原链接行为；`data-no-zoom` 可用于排除不需要放大的 HTML 图片，需要单独指定大图时可在 HTML 图片上设置 `data-full-src`。

### 数学公式

Blog 和 Projects 正文共用公式渲染。行内公式写成 `$x_1 = 2$`；独立公式的 `$$` 分隔符各占一行，例如：

```text
$$
X = \begin{bmatrix}
1 & 2 \\
3 & 4
\end{bmatrix}
$$
```

公式随正文字号缩放，并适配深浅主题。长公式只在公式区域横向滚动，可触摸拖动或聚焦后使用方向键；代码块中的公式文本不参与渲染。普通文字中的美元符号可写成 `\$`，避免被识别为公式分隔符。

支持 KaTeX 的数学语法，不是完整 LaTeX 文档编译器；不支持的命令或公式语法错误会在构建时提示，不会悄悄发布错误公式。渲染保持 `trust: false`，不允许公式插入外部图片或任意 HTML。

公式插件位于 `src/utils/markdown-math.mjs`。执行 `npm run test:math` 可核对行内公式、矩阵、代码保护、错误处理及当前阅读笔记的回归样例。

## 本地开发

### 环境要求

- Node.js `>=22.19.0`
- npm（随受支持的 Node.js 版本安装）

迁移后的 Mac 环境已使用 Node.js 26.9.0、npm 11.19.1 完成安装、开发服务器和正式构建验证；2026-11-11 本轮完整本地验证也已通过。仓库未提供 `.nvmrc`，实际最低要求以 `package.json` 的 `engines` 为准，不假定生产环境与本机版本相同。服务器 Node.js 版本尚未确认，部署前必须确认生产构建环境满足 `>=22.19.0`；本轮仅保留本地修改，不推送或部署。

### 安装依赖

```sh
npm ci
```

`package-lock.json` 此前混合使用 `registry.npmmirror.com` 和 `registry.npmjs.org`；2026-11-11 维护后，当前记录的依赖下载地址均使用官方 `registry.npmjs.org`，以锁文件实际内容为准。

### 启动开发服务器

按照仓库开发约定，使用 Astro 后台模式：

```sh
npm run dev -- --background
```

查看状态、日志或停止后台服务器：

```sh
npm run astro -- dev status
npm run astro -- dev logs
npm run astro -- dev stop
```

### 检查与构建

完整本地验证：

```sh
npm run validate
```

该命令依次执行 `npm run test`、`npm run build` 和 `npm run test:build`。当前 15 项测试覆盖数学公式、搜索生命周期与历史状态、标签去重、文章字号偏好校验；原有 6 项公式测试仍可单独通过 `npm run test:math` 运行。

也可以分别执行检查与构建：

```sh
npm run check
npm run build
npm run test:build
```

`npm run build` 会依次执行：

1. 扫描 `src/` 中使用的中文字符并生成字体子集；
2. 运行 `astro check`；
3. 执行 Astro 静态构建。

`npm run test:build` 读取已有 `dist/`，检查页面 metadata、canonical、站内资源与锚点、公式及 MathML、公式字体引用和分享图 PNG 格式，不会重新构建。2026-11-11 本地验证得到 22 个页面、690 个本地引用、219 个公式和 59 个公式字体引用；Astro 检查 0 错误、0 警告、0 hint。这些计数会随内容变化，且不代表已完成浏览器交互或生产环境验收。重复正文主标题会作为非阻塞内容提示，不会自动改写文章。

本轮依赖审计报告 0 个已知漏洞。`package.json` 对 Typography 的间接依赖 `postcss-selector-parser` 设置了兼容 6.x 的安全补丁覆盖；后续升级应核对是否仍需保留覆盖，并重新验证，不以强制跨主版本升级代替兼容性检查。

生成的 `public/fonts/noto-sans-sc-site.woff2`、Astro 缓存和 `dist/` 均不会提交到 Git。

构建完成后可在本地预览：

```sh
npm run preview
```

停止本地预览：

```sh
npm run astro -- preview stop
```

## 部署

配置的正式站点地址为 [https://alexyelab.com](https://alexyelab.com)。构建环境运行 `npm ci` 和 `npm run build`，托管环境只需提供 `dist/` 中的静态文件，不需要常驻 Astro 服务。

生产发布由仓库外的环境配置负责。仓库当前不包含 GitHub Actions 检查或发布工作流，也不能仅凭本地构建成功确认线上已经更新。

当前发布前置条件：先确认生产构建环境的 Node.js 满足 `>=22.19.0`，再决定推送或部署；服务器版本未核实前，本轮修改仅保留在本地。

公开内容只记录架构和通用开发流程，不提供服务器账户、实际目录、部署入口、生产拓扑、凭据或具体安全配置。原始完整交接文档仅保留为本地历史参考，公开维护上下文使用 `PROJECT_CONTEXT_PUBLIC.md`；提交前应检查暂存内容，避免将私有记录或环境文件加入仓库。

## 当前边界与后续方向

当前没有数据库、评论系统、管理后台、分析脚本、Blog 分页或前端框架。下一阶段主要关注：

- 扩充真实 Blog 内容；
- 完善项目正文和实际进度；
- 增加仅开发环境可用的草稿预览，再按需要评估可选更新时间字段；
- 持续运行已有本地回归与产物检查，再补充真实浏览器交互回归；按需接入不依赖生产凭据的 CI 检查；
- 在真实 iPhone/Safari 和正式站点继续检查响应式、主题、字体与页面过渡；
- 内容明显增多后，再评估分页、分类导航或更完整的检索能力。

发布前还需在实际托管环境核验文章深链、404 HTTP 状态码、缓存与压缩，以及内容更新后的中文字体刷新。上述检查不能由本地构建结果代替，本文不声明已完成生产环境验收。

更完整的公开架构、技术决策和维护注意事项见 [`PROJECT_CONTEXT_PUBLIC.md`](PROJECT_CONTEXT_PUBLIC.md)。
