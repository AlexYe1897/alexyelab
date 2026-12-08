# AlexYeLab 项目上下文（公开版）

> 文档核对日期：2026-11-11，以当前工作区源码为准。本轮维护基线为 `main` 分支的 `2b0a809`；提交与上线状态需分别核对 Git 和生产环境，不沿用历史工作区描述。
>
> Mac 验证环境：Node 26.9.0 / npm 11.19.1，本轮本地验证已通过。Windows 旧验证环境 Node 22.14.0 / npm 10.9.2 仅作历史参考，不满足当前依赖链的最低要求。生产构建环境尚未确认，本轮只保留本地修改，不推送或部署。
>
> 本文是迁移后新增的公开交接文档，不是早期仓库原本就存在的文件。完整历史交接仅作本地参考；本文有意不记录主机、账户、实际服务器路径、部署入口、生产拓扑和安全配置等运维细节。

## 0. 阅读规则与信息优先级

本文使用三种状态：

- **当前有效**：已经落在仓库中，或由项目所有者确认正在使用。
- **历史废弃**：讨论或使用过，但当前不应恢复。
- **计划中**：尚未实现，不能当作现有能力。

发生冲突时按以下顺序判断：

1. 当前仓库代码与构建结果；
2. 线上站点的实际行为；
3. 本文；
4. `README.md`、内容文章和旧记录。

`README.md` 与本文已按当前源码同步；旧版 README 的“项目无详情页、SEO 尚不完整、没有暗色主题或动画”等描述只作历史记录，不再代表当前状态。项目正文面向读者介绍实践过程，不应代替源码或私有生产配置。

## 1. 项目定位与目标

AlexYeLab 是 Alex Ye 的个人技术网站，主要用于：

- 发布 AI、LLM、多模态、算法和工程实践文章；
- 展示个人项目及项目实施记录；
- 作为长期可维护、轻量且有个人辨识度的技术主页。

网站不是 SaaS 或后台系统。当前采用完全静态输出，优先考虑阅读体验、性能、SEO、移动端适配和低维护成本。当前内容量较少：4 篇 Blog、3 个 Projects。

## 2. 当前技术栈

**当前有效：**

- Astro 7（当前构建实际为 static；`astro.config.mjs` 未显式配置 `output`，使用当前默认静态输出行为；锁定安装版本 7.3.8，暂保留 7.3 修复线）
- TypeScript 6，Astro strict 配置
- Tailwind CSS 4，通过 `@tailwindcss/vite`
- Astro Content Collections（Blog 与 Projects）
- Astro ClientRouter，用于站内短淡入淡出过渡
- Shiki（Astro 内置 Markdown 代码高亮）
- `@astrojs/markdown-satteri` 0.4.3、Sätteri 0.10.5 与 KaTeX 0.19.1，用于 Markdown 与构建时公式渲染
- `@astrojs/sitemap`、`@astrojs/rss`
- `subset-font`，构建时生成中文字体子集
- Prettier + `prettier-plugin-astro`
- Node.js 要求 `>=22.19.0`

Astro 7.3.8 的间接依赖链 `unifont` → `undici` 8.x 要求 Node.js `>=22.19.0`，项目与锁文件的最低要求已据此同步，不能只按 Astro 本身的要求沿用旧的 Node 22.12 基线。Astro 7.4.x 要求更高的 Node.js `>=22.23.4`，本轮仍未升级；生产发布前必须先确认构建环境满足当前最低要求。依赖审计当前报告 0 个已知漏洞。Typography 的间接依赖 `postcss-selector-parser` 使用兼容 6.x 的安全补丁覆盖，后续升级时应重新评估覆盖是否仍有必要，而不是盲目强制跨主版本更新。

没有 React/Vue/Svelte、数据库、CMS 后台或运行时 Astro 服务。生产站点只需提供构建后的静态文件。

## 3. 主要目录与核心文件

```text
src/
├─ assets/
│  ├─ font-source/           # 中文可变字体源文件，供构建子集
│  └─ logo.svg               # AY 融合标志的正式矢量源稿
├─ components/               # 导航、首页、卡片、TOC、搜索、代码块增强等
├─ content/
│  ├─ blog/                  # Markdown 博客
│  └─ projects/              # Markdown 项目内容
├─ content.config.ts          # 两个 Content Collection 的 schema
├─ layouts/Layout.astro      # 全站 head、SEO、主题初始化、导航、页脚、页面过渡
├─ pages/                    # Astro 路由
├─ styles/global.css         # 设计 token、字体、主题、全局组件样式
└─ utils/                    # 阅读时长/字数、字号偏好与 tag slug 规则

public/
├─ fonts/                    # 拉丁字体、代码字体及许可文件
├─ images/home-earth.webp    # 首页地球视觉素材
├─ favicon.svg / favicon.ico # AY 浏览器图标；SVG 支持深浅配色偏好
└─ og-default.png            # 默认社交分享图

scripts/build-fonts.mjs      # 扫描 src 中文字符并生成字体子集
scripts/check-built-site.mjs # 检查静态页面、引用、公式、字体与分享图
tests/                      # 数学公式、内容交互与字号偏好的本地回归
astro.config.mjs             # site、sitemap、Tailwind、Shiki
package.json                 # 脚本、Node 版本和依赖
AGENTS.md / CLAUDE.md        # 本地开发及 Astro 文档约定
```

关键组件职责：

- `Navbar.astro`：桌面/移动导航、当前页状态、移动菜单、非首页主题切换。
- `Hero.astro`、`HomeBackground.astro`：首页标题、入口、星空和地球。
- `BlogCard.astro`、`ProjectCard.astro`：列表与首页预览卡片。
- `ExpandableSearch.astro`：图标展开式实时搜索，查询词同步到 `?q=`。
- `TableOfContents.astro`：桌面端 h2/h3 目录、编号、当前章节跟随和内部滚动。
- `CodeBlockEnhancer.astro`：代码语言栏与复制按钮。
- `ArticleImageViewer.astro`：Blog/Projects 正文图片的大图弹层、缩放与原图入口，页面切换前清理状态。
- `BackToTop.astro`：详情页返回顶部按钮。
- `ReadingFontControls.astro`：阅读时间旁的轻量字号加减按钮、悬停/键盘提示与浏览器偏好记忆。
- `DisplayTitleText.astro`：标题中中英文/数字的字重呈现。
- `About.astro`：About 各内容段、桌面侧边导航和分段背景色逻辑。

## 4. 当前功能状态

### Blog

**当前有效：**

- `/blog` 按发布日期倒序展示非草稿文章。
- 卡片展示分类、日期、字数、摘要和标签，整张卡片可点击。
- 搜索覆盖标题、摘要、分类和标签；多个词采用 AND 匹配；查询写入 URL 并可恢复。
- `/blog/[slug]` 提供文章元信息、阅读字数/时间、标签、Markdown 正文、代码增强、TOC、上一篇/下一篇和返回顶部。
- 阅读时间旁提供 A− / A+ 字号按钮，不显示独立工具条；悬停或键盘聚焦时显示“字体减小 / 字体增加”提示，Escape 可关闭提示。手机保持紧凑排列与足够点击区域，阅读时间和按钮一起换行。字号范围为默认的 85%–125%，每次调整 5%，当前不显示比例或单独的恢复默认按钮。设置保存在浏览器，刷新和切换文章后继续生效；正文与章节标题一起调整，导航、页面主标题、TOC 与代码块保持原字号。浏览器存储不可用时仍可在当前页面调整。
- `draft: true` 在本地开发与正式构建中均被过滤，当前没有独立草稿预览。`pubDate` 只参与展示与排序，不提供定时发布。
- 搜索只匹配上述元信息，不检索正文；当前未配置 MDX 或最后更新时间字段。
- Blog 与 Projects 正文已支持 `$...$` 行内公式和 `$$` 独立公式。沿用 Sätteri 的原生数学语法解析，由 `src/utils/markdown-math.mjs` 在构建时调用 KaTeX，输出 HTML 与 MathML；样式和字体本地部署，不依赖 CDN 或浏览器端公式脚本。长公式限制在自身区域内横向滚动，支持键盘聚焦，并随正文的字号和主题变化。代码中的公式文本不转换；KaTeX 非法公式会使构建报错，保持 `trust: false`。
- 当前未启用分页，内容少时保持单页列表。

### Projects

**当前有效：**

- `/projects` 从 Projects Collection 读取非草稿项目，按 `order` 排序。
- 搜索覆盖标题、描述、标签和中英文状态文本；查询写入 URL。
- 响应式卡片为 1/2/3 列，列表卡片整张可点击。
- `/projects/[slug]` 包含状态、标签、可选网站/仓库链接、Markdown 正文、代码增强、TOC 和返回顶部。
- 首页按 `order` 排序后，只取第一个 `featured: true` 且非草稿的项目；多个精选项目不会全部展示在首页。
- 项目草稿同样不生成本地或生产详情页，搜索不检索 Markdown 正文。

### Tags

**当前有效：**

- Tags 目前只聚合 Blog，不聚合 Projects。
- 标签由作者填写 `tags`，不是从正文自动推断；同一篇文章应避免重复填写相同标签。
- `/tags` 显示全部标签及文章数，`/tags/[tag]` 显示对应文章。
- `src/utils/tags.ts` 执行 NFKC、空白归一化和小写化；对特殊字符生成稳定映射，并用短哈希避免重复 slug。
- Tag 页面在主导航中归属于“博客”状态。

### 阅读辅助、SEO 与可访问性

**当前有效：**

- TOC 只收集 h2/h3，自动编号，仅在大屏显示，长目录可内部滚动并跟随当前章节。
- 代码块保留具体语言名称，提供复制按钮。
- Blog 与 Projects 的普通正文图片可点击放大，桌面悬停或键盘聚焦时在右下角渐显放大图标；弹层支持相对适应窗口尺寸的 100%–400% 缩放、原图新标签页与关闭后恢复阅读位置。图片已有链接时保留原行为，装饰图和 `data-no-zoom` 图片可排除，HTML 图片可通过 `data-full-src` 显式指定大图。手机放大后可在图片区域滑动，不拦截浏览器原生缩放，未新增依赖。
- 正文宽表格在自身区域横向滚动，数字和英文不强制拆开，避免窄屏或放大字号时挤碎单元格。
- 详情页在滚动超过约 600px 后显示返回顶部。
- 正式站点为 `https://alexyelab.com`。
- Layout 统一输出 title、description、canonical、Open Graph、Twitter Card 和 JSON-LD。
- 自动生成 sitemap、`robots.txt` 和 Blog RSS（`/rss.xml`）。
- 404 使用 `noindex, nofollow`。
- 已有 skip link、`focus-visible`、语义化 main、`aria-current`、移动菜单 inert/aria 状态及 `prefers-reduced-motion` 兼容。
- 搜索查询保留页面历史状态；TOC 使用 Astro 导航处理章节链接，并在页面切换前清理目录相关监听器与动画帧。

## 5. 当前视觉设计与交互方向

**当前有效：**

- 总体语言：极简但不空洞、柔和现代、轻科技感、适量图标、自然过渡。
- 主强调色为深绿/蓝绿，暗色中使用较亮的薄荷绿。
- 已选用 AY 几何融合标志，导航以 SVG 内联呈现，默认分享图使用同一造型；更换标志时需同步浏览器图标和分享图。设计过程稿保留在 `design/brand/`，不作为网站正式路由。
- 字体组合为 Google Sans Flex、构建生成的 Noto Sans SC 中文子集和 JetBrains Mono。
- 首页固定暗色，其他页面支持亮/暗主题，选择保存在 `alexyelab-theme`。
- 首页使用深色太空视觉、确定性分布星点和地球素材；减少动态效果开启时停止动画。
- About 的章节导航激活逻辑与背景色逻辑保持分离。
- 小控件以 180–240ms 非线性缓动为主，About 背景色采用较慢过渡。移动搜索按钮保持原位，输入区域在标题下方平滑展开和收起。
- 内页主要背景、文字与标签采用约 240ms 主题颜色过渡；背景渐变图像及浏览器主题栏颜色不保证连续插值。
- About 侧边导航支持淡入淡出；隐藏时立即禁用交互与键盘访问。动效兼容“减少动态效果”设置。
- 页面切换为短暂淡入淡出，不使用长遮罩或明显退场动画。

设计调整应先在真实页面和手机宽度查看，再小步调整颜色、间距、字重和动效。

## 6. 本地开发与 Mac 环境

先准备满足 `package.json` 要求的 Node.js 与 npm，再安装依赖和构建；已经具备合适环境时无需为了本文切换版本：

```bash
npm ci
npm run build
```

注意：

- 仓库当前没有 `.nvmrc`，以 `package.json` 的 `engines.node >=22.19.0` 为准。
- 2026-11-11 本机为 Node 26.9.0 / npm 11.19.1，已通过本轮验证。不推定本机与生产构建环境使用同一版本，生产构建环境需确认满足 `>=22.19.0` 后才可部署。
- `package-lock.json` 此前混合使用 `registry.npmmirror.com` 和 `registry.npmjs.org`；2026-11-11 维护后，当前记录的依赖下载地址均使用官方 `registry.npmjs.org`，以锁文件实际内容为准。
- `npm run build` 会依次执行中文字体子集构建、`astro check` 和静态构建。
- `npm run validate` 依次运行全部 15 项本地测试、构建与静态产物检查；6 项公式测试仍可单独使用 `npm run test:math`。`npm run test:build` 只检查已有 `dist/`，使用前需完成构建。
- `public/fonts/noto-sans-sc-site.woff2` 是生成物且被 `.gitignore` 忽略。
- `scripts/build-fonts.mjs` 使用 Node 路径 API，可跨 Windows/macOS。
- 迁移阶段 Mac 验证曾得到字体子集 578 个字符、约 154 KiB；该数字仅为历史参考，字符数和体积会随源码与内容变化，不应作为固定验收值。
- 2026-11-11 本地验证：15 项测试通过，Astro 检查 0 error / 0 warning / 0 hint，22 个页面构建成功；产物检查覆盖 690 个本地引用、219 个公式和 59 个公式字体引用，分享图为真实 1200×630 PNG。计数随内容变化；重复正文主标题仅作为非阻塞内容提示。此前已检查窄屏搜索、主题切换、移动菜单与 About 导航，以及文章字号上下限、刷新记忆、跨文章切换、键盘操作、亮暗主题和 320/390px 布局；不代表真实设备或生产环境已全部验收。

当前内容集合读取 `.md` 文件，默认由内容 ID 生成路由。示例均直接放在 Blog/Projects 目录下，以文件名对应 URL；已发布内容改名会改变链接。写作时按 schema 填写 frontmatter，正文从 h2 开始可避免重复主标题。具体模板见 `README.md`。

开发服务器会读取内容变更，但中文字体子集只在启动脚本与正式构建前生成。新增中文内容后，应重新运行相应流程更新字形。正式站点仍需重新构建并发布静态产物，不会因为本地加入 Markdown 就自行更新。

按仓库 `AGENTS.md` 的要求，开发服务器使用后台模式：

```bash
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev logs
npm run astro -- dev stop
```

如更改页面、组件、路由、内容集合或 Tailwind，应先查看 `AGENTS.md` 列出的 Astro 官方指南。

## 7. Git 与发布边界

**当前有效：**

- 主分支为 `main`。
- 常规流程：本地小步修改 → `npm run validate` → 检查 `git diff` / `git status` → 提交 → 推送。
- 本轮生产 Node.js 版本尚未确认，仅保留本地修改，不推送或部署；后续发布前须确认生产构建环境满足 `>=22.19.0`。
- 当前仓库没有 `.github/workflows`，不依赖仓库内的 GitHub Actions 发布流程。
- 当前已有 Node 测试与静态产物检查脚本，覆盖公式、搜索生命周期与历史状态、标签去重、字号偏好和产物完整性；尚无真实浏览器测试套件或 CI 工作流，本地验证不等于自动化浏览器交互回归。
- 正式构建产物为 `dist/` 中的静态文件，由仓库外部的发布环境提供给用户。
- 生产环境的主机、账户、路径、入口、网络拓扑、凭据和安全配置不应记录在公开仓库中。
- 不提交 `.env`、日志、`dist`、`.astro`、`node_modules` 和生成的中文字体。
- 完整 `PROJECT_CONTEXT.md` 是本地私有历史参考，不属于公开内容；当前未跟踪，并由本地 Git 排除规则忽略。该本地规则不会随克隆传播，不应依赖它保护新的私有文件；提交前应检查暂存内容。
- `draft: true` 只影响网站输出，不保护公开 GitHub 中的 Markdown 源文；私有信息不应放进内容目录，即使标为草稿。

## 8. 重要技术决策

**当前有效：**

1. **静态站点而不是运行时 SSR**：内容型个人网站无需常驻 Astro 服务。
2. **Projects 也使用 Content Collections**：Blog 与 Projects 共用 Markdown 内容模型、详情页、TOC 和 SEO。
3. **首页固定暗色，内页支持双主题**：首页暗色锁定不是主题切换故障。
4. **中文字体构建时子集化**：在保留字体观感的同时控制下载体积。
5. **少量原生客户端脚本**：搜索、主题、TOC、代码复制和动画无需引入大型前端框架。
6. **Tag slug 自定义规范化**：避免大小写、Unicode、特殊字符和重复 slug 导致路由冲突。
7. **TOC 桌面显示、移动隐藏**：移动屏幕优先正文空间。
8. **不提前分页**：现有内容量较少，文章数量明显增长后再评估。

## 9. 历史废弃方案：不要恢复

- 早期纯白/纯黑、强横线、强边框的视觉方案。
- 首页多色流体渐变、呼吸式大面积渐变和波纹背景。
- 首页 `PERSONAL AI LAB` 小标题。
- 将 About 章节高亮、滚动导航和背景色完全绑定的实现。
- TOC 占满页面高度。
- Projects 列表卡片统一显示“查看项目”。
- 独立 `projects.js` 静态项目数据。
- 将 Bash/Shell/Zsh 都显示为笼统“命令行”。
- 为少量内容保留无用分页/历史组件。
- 将历史 README、内容文章或旧部署经验当作当前生产配置。

## 10. 已知项目注意事项

- **文档同步**：README、本文与项目正文已更新；后续功能变更仍需同步相关描述，以代码和构建结果为准。
- **字体首屏轻微切换**：子集和系统字体回退已降低影响，不要为消除轻微切换而放弃当前字体观感。
- **首页移动端结构较固定**：继续增加首页内容前，应重做流式布局而不是叠加绝对定位。
- **About 滚动逻辑曾反复调整**：修改观察器或阈值时，需分别测试点击、慢滚、快速滚到底和短视口。
- **页面过渡白闪**：改动 ClientRouter 或主题初始化时需重新检查。
- **内容文章可能落后于当前实现**：文章不应作为开发或发布配置的唯一依据。
- **写作边界**：草稿不能本地预览，未来日期不会延迟发布，搜索不覆盖正文；不要把计划中的能力当作已实现功能。
- **字体缓存**：生成的中文字库使用固定文件名，内容更新后需确认托管环境能刷新缓存，不能未经核验便长期缓存不更新。
- **生产环境验收**：深链访问、404 HTTP 状态码、缓存与压缩、真实手机 Safari 和加载表现仍需在实际环境确认。

## 11. 当前 TODO

**计划中，但未承诺全部实施：**

- 继续扩充真实 Blog 内容；目前已有 KV Cache、本地模型部署、Taming the Titans 阅读笔记和机器学习与 PyTorch 入门记录四篇文章。Taming the Titans 已在 2026-12-08 同步为第 2—8 节及附录 A 的完善版，文件为 `2026-10-14-taming-titans.md`；中文页面标题保留，旧中文网址生成静态跳转页。
- 完善其余两个项目的正文和真实进度，避免示例感。
- 增加仅开发环境可用的草稿预览，正式构建仍过滤草稿；按实际需求评估可选更新时间字段。
- 持续运行已有本地测试与产物检查，逐步补充真实浏览器的搜索、目录历史、主题和移动菜单回归；按需接入不连接生产凭据的 CI 检查。
- 在 Mac、iPhone/Safari 和正式站点重新进行响应式、字体、主题、页面过渡和横向溢出检查。
- 持续同步公开文档和项目文章，不将敏感运维细节写入公开内容。
- 内容明显增多后再评估 Blog 分页、分类导航或更完整的内容检索。
- 后续按真实效果小步调整颜色、字重、间距和动效。
- 可选：增加 `.nvmrc`，便于统一 Node 版本。

当前没有计划引入数据库、评论系统、管理后台、分析脚本、重型动画库或前端框架，除非项目所有者明确提出。

## 12. 后续开发优先级

1. **写作体验与内容完善**：补本地草稿预览，用真实长文检验图片、宽表格和长代码；项目进度由所有者确认，不编造成果。
2. **自动化质量检查**：维护已有测试和产物检查，按风险增加真实浏览器交互回归；按需接入 CI，不恢复历史生产发布方案。
3. **真实设备与正式站点验收**：重点是首页移动布局、中文字体与缓存、页面过渡、主题首屏、Safari、深链和 404。
4. **文档维护与视觉细调**：保持公开文档、正文与实现一致；基于真实页面反馈小步调整，内容增多后再评估分页/分类。

## 13. 开发协作偏好

- 默认使用中文沟通，先说清“会改变什么效果”，再落代码。
- 大调整先给方案，小步实施；每完成一段查看实际效果，不一次重做全站。
- 当前代码和用户刚确认的视觉优先，不因追求“最佳实践”擅自改变已满意部分。
- 修改要全局一致，但只触及任务范围；保留用户未要求改动的文件和内容。
- 优先图标和紧凑交互，但移动端必须清楚、可点且不拥挤。
- 动效要可感知但不抢注意力，必须兼容 `prefers-reduced-motion`。
- 字体观感很重要，不要随意更换当前字体组合。
- 不编造项目成果、经历或线上数据；内容应克制、真实。
- 尽量复用现有组件、token 和工具函数，避免为同一逻辑建立第二套实现。
- 非必要不增加依赖；涉及 Astro 能力时优先查官方文档。
- 每次代码修改后至少运行 `npm run build`，报告错误、警告和验证范围。
- 不提交、不回显密码、Token、Secret、私钥、服务器凭据或真实 `.env`。

## 14. 公开仓库验证清单

### Git 与运行环境

```bash
git status --short
git branch --show-current
git log -1 --oneline
node -v
npm -v
npm ci
npm run validate
git status --short
```

预期：确认实际分支与 `package.json` 要求（Node 至少 22.19.0），构建 0 错误/0 警告。记录构建前已有改动，再比较构建后状态，不把既有工作区修改误认为构建产生的变更。

### 必查文件

- `package.json`、`package-lock.json`：Node 要求、实际依赖、脚本和锁文件下载地址。
- `astro.config.mjs`、`tsconfig.json`：正式域名、集成、当前默认静态输出行为和严格类型。
- `src/layouts/Layout.astro`：SEO、主题初始化、ClientRouter、全局结构。
- `src/styles/global.css`：设计 token、亮暗主题和字体策略。
- `src/content.config.ts`：Blog/Projects schema。
- `src/pages/blog/[slug].astro`、`src/pages/projects/[slug].astro`：详情页能力。
- `src/components/TableOfContents.astro`：编号、激活、内部滚动和高度。
- `src/components/HomeBackground.astro`、`Hero.astro`、`src/pages/index.astro`：首页布局与动效。
- `src/components/Navbar.astro`、`About.astro`：导航、主题、About 滚动逻辑。
- `src/utils/tags.ts`、`reading.ts`、`reading-font.ts`：slug、阅读统计与字号偏好校验。
- `src/components/ReadingFontControls.astro`：字号调整范围、存储降级与页面切换清理。
- `scripts/build-fonts.mjs`：字体子集生成。
- `scripts/check-built-site.mjs`：产物 metadata、站内引用与锚点、公式、字体和分享图格式。
- `tests/markdown-math.test.mjs`、`tests/content-interactions.test.mjs`、`tests/reading-font.test.mjs`：本地公式、交互脚本与字号偏好回归。
- `README.md`、本文与项目正文：确认功能、写作流程、开发环境和计划描述与实现一致，且无私有运维信息。

### 本地页面验证

至少检查：`/`、`/about`、`/blog`、博客详情页、`/projects`、项目详情页、`/tags`、`/rss.xml`、`/robots.txt` 和不存在的路径。分别测试桌面/手机宽度、亮暗主题、搜索 URL、移动菜单、TOC、代码复制、文章字号与偏好记忆、返回顶部和减少动态效果。

公开内容检查应覆盖 README、本文以及所有非草稿与草稿 Markdown，不能只检查交接文档。上线验收还需另行确认实际发布版本、深链与 404 状态码、资源缓存刷新、压缩和真实设备表现；无法从仓库验证的项目保留为待环境确认。
