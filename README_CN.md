<div align="center">
<h1>SoMarkDown</h1>

[English](./README.md) ｜ 中文

[![NPM version](https://img.shields.io/npm/v/somarkdown.svg?style=flat)](https://www.npmjs.org/package/somarkdown)
[![GitHub](https://img.shields.io/github/license/SoMarkAI/SoMarkDown)](https://github.com/SoMarkAI/SoMarkDown/blob/master/LICENSE)
<a href="https://github.com/SoMarkAI/SoMarkDown/pulls"><img src="https://img.shields.io/badge/PR-welcome-55EB99.svg"></a>

在线体验：https://somark.ai/smd/

![SoMarkDown Viewer Preview](docs/assets/screenshot.shadow.png)
<span style="font-size: 12px; color: gray;">此为 [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer) 界面</span>

</div>

SoMarkDown 是 Markdown 的超集，基于[markdown-it](https://github.com/markdown-it/markdown-it)开发，添加了对专业渲染方案的支持，如数学公式、化学结构式（SMILES）、代码语法高亮等。

SoMarkDown 的创立目标是为了给专业用户提供一个强大而灵活的 Markdown 渲染解决方案的同时，为 LLM 提供一个简洁、无歧义、易解析的 Markdown 标准。SoMarkDown 也是 [SoMark](https://somark.ai/) 文档智能解析产品的解析结果目标协议。

## 最新动态

### 🎉 2026-12-31：SoMarkDown 2.0.0 正式发布

真实的页面不只有整齐的文字，还有手写、涂改、勾选和印章。SoMarkDown 2.0 把这些内容都写成纯文本，并按照页面上的样子显示扫描文档、试卷和表单。

![一份带有手写、修改、勾选和印章的实验报告，左边是源码](docs/assets/v2-overview.png)

- **✍️ 手写内容**: 用 `<hw>` 标出手写的文字和公式，用 `<unclear></unclear>` 标出无法辨认的内容。
- **☑️ 表单和试卷**: 复选框 `[ ]` 和 `[x]` 可以写在文字中的任何位置，`_____` 表示填空，题号按原文显示。
- **🔖 印章和脚注**: `<stamp>` 和 `<footnote>`，也可以写在表格里。
- **🔢 公式编号**: `$$E = mc^2$$(1)`，还可以加上引导线。
- **〰️ 多层下划线**: 每嵌套一层 `<u>` 就多一条线，层数不限。
- **🖼️ 图片占位**: 没有地址的 `<img>` 表示这里有一张图片。

![新语法的写法和显示效果](docs/assets/v2-syntax.png)

全部改动和从 1.x 升级时的注意事项见[发布说明](https://github.com/SoMarkAI/SoMarkDown/releases/tag/v2.0.0)。[SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer) 和 [gradio_somarkdown 1.0.0](https://github.com/SoMarkAI/gradio_somarkdown/releases/tag/v1.0.0) 也已支持新语法。

**🧬 特性：**
- **Markdown 超集**: 基于 CommonMark 规范，兼容标准 Markdown，少数规则针对中文和文档识别内容做了调整。
- **段落映射**: 自动注入行号属性，实现类似 VSCode 中 Markdown 的同步滚动和映射跳转必须。
- **高速渲染**: 基于 markdown-it 优化，渲染速度快，支持大文档渲染。
- **多主题**: 内置多种主题支持（亮色、暗色、学术风格）。
- **通用性**: 支持浏览器和 Node 服务端渲染。

**✨ 特色组件：**
- **📐 数学公式**: 集成 [KaTeX](https://katex.org/) 支持 LaTeX 数学公式，包含 `mhchem` 化学方程式扩展。HTML 表格单元格保留 `$...$` 和 `$$...$$` 中的 LaTeX 原文（包括 `<`、`>`、`&`），并保留内嵌 HTML；行内公式也支持放在 `<span>`、`<strong>` 等标签内部。
- **🧪 化学结构**: 集成 [SmilesDrawer](https://github.com/reymond-group/smilesDrawer) 渲染 SMILES 字符串。并创新支持 Latex 和 SMILES 的语法合并，极大扩展了化学结构式的表达能力。
- **🎨 代码高亮**: 通过 [highlight.js](https://highlightjs.org/) 自动检测并高亮代码块。
- **📊 Mermaid 图表**: 支持流程图、时序图等 [Mermaid](https://mermaid.js.org/) 图表，可以写在 `<mermaid>` 标签或 `mermaid` 代码块中。Mermaid 不打包在内，SoMarkDown 仍保持轻量。
- **📑 目录生成**: 自动生成目录 (TOC)。
- **🖼️ 图片理解**: 对于图片支持图片理解的展示。
- **🏷️ Caption**: 支持图和表的 Caption 的表达。

严格来说 SoMarkDown 是一个编译器，将符合语法的字符串编译为 HTML。如何展示和可视化编辑，我们也开发了 [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer) 编辑器来完成这个工作。我们还提供了 Gradio 插件 [gradio-somarkdown](https://github.com/SoMarkAI/gradio_somarkdown)，可以替代 Gradio 中的 Markdown 组件。

## 安装

通过 npm 安装：

```bash
npm install somarkdown
```

如果在浏览器中引用，可以通过 CDN 引入：

```html
<script src="https://cdn.jsdelivr.net/npm/somarkdown/dist/somarkdown.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/somarkdown/dist/somarkdown.css">
```

从源码编译：

```bash
git clone https://github.com/SoMarkAI/SoMarkDown.git
cd somarkdown
npm install
npm run build
```

## 使用方法

### 基本用法

> 如果想在浏览器中查看渲染效果，可以使用 [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer)，也可以在线体验：https://somark.ai/smd 。

在代码中的使用示例：

```javascript
import SoMarkDown from 'somarkdown';
import 'somarkdown/dist/somarkdown.css'; // 引入基础样式

const somarkdown = new SoMarkDown({
  lineNumbers: {
    enable: true
  }
});

const markdown = `
# SoMarkDown Demo

## Math
$$ E = mc^2 $$

Inline: $e^{i\\pi} + 1 = 0$

## Chemical Structure
$$\\smiles{CC(=O)Oc1ccccc1C(=O)O}$$

## Chemistry (mhchem)
$$ \\ce{CO2 + C -> 2 CO} $$
`;

const html = somarkdown.render(markdown);
console.log(html);
```

### 配置

你可以向构造函数传递配置对象：

```javascript
const config = {
  linkify: true,     // 自动将类似 URL 的文本转换为链接
  typographer: true, // 启用一些语言中立的替换 + 引号美化（默认关闭）
  
  // 核心功能配置
  // 是否在图片下方显示图片描述和图内识别出的文字：
  // ![图片描述](图片地址 "识别出的文字") 或 <img src="图片地址" alt="图片描述" title="识别出的文字">
  imgDescEnabled: true,
  imgDescLabels: {   // 这些内容的标题
    frame: '图片解析',
    understanding: '图片理解',
    ocr: '图内文字识别'
  },
  lineNumbers: {
    enable: true,    // 启用源码行号注入（用于双向同步）
    nested: true     // 是否为嵌套块（如列表项、引用）注入行号
  },

  // 插件配置
  katex: {
    throwOnError: false,
    errorColor: '#cc0000'
  },
  toc: {
    includeLevel: [1, 2, 3]  // 要包含在 TOC 中的标题级别
  },
  smiles: {
    disableColors: false,  // 是否禁用 SMILES 渲染中的颜色
    width: 300,
    height: 200
  },
  mermaid: {
    instance: mermaid,  // Mermaid 13 或更高版本，见下方「Mermaid 图表」
    theme: { light: 'default', dark: 'dark' },  // 亮色和暗色模式下的 Mermaid 主题
    config: {}          // 其他 Mermaid 配置，原样传入
  }
};

const somarkdown = new SoMarkDown(config);
```

完整的config配置请参考 `src/core/config.js`

### Mermaid 图表

图表有两种写法，渲染结果相同：

````markdown
<mermaid>
graph LR
  A[Markdown] --> B[HTML]
</mermaid>

```mermaid
graph LR
  A[Markdown] --> B[HTML]
```
````

SoMarkDown 不包含 Mermaid。请安装 13 或更高版本，传入配置，并使用 `renderAsync()` 渲染：

```bash
npm install mermaid
```

```javascript
import mermaid from 'mermaid';
import SoMarkDown from 'somarkdown';

const somarkdown = new SoMarkDown({
  mermaid: { instance: mermaid }
});

const html = await somarkdown.renderAsync(markdown);
```

- `theme` 设置亮色和暗色模式下的 [Mermaid 主题](https://mermaid.js.org/config/theming.html)。每张图会按两种主题各画一次，由容器上的主题 class 决定显示哪一张。如果两种模式使用同一个主题，可以只写一个名称，例如 `theme: 'neutral'`。
- `config` 可以传入其他任意 [Mermaid 配置](https://mermaid.js.org/config/configuration.html)，例如 `{ flowchart: { curve: 'basis' } }`。
- 不传 `instance` 时，图表显示为源码。
- 如果只想展示图表的源码，请给代码块使用其他语言标识，例如 `text`。

## 主题

SoMarkDown 自带内置主题，可以通过`somarkdown.css`引入，并在容器class上添加`theme-light`、`theme-dark`、`theme-academic`来切换主题：
1. 亮色主题 (light)：默认主题，适用于一般阅读。
2. 暗色主题 (dark)：专为低光照环境设计，颜色深，对比度高。
3. 学术风格主题 (academic)：专为学术论文设计，颜色对比强，字体大。

## API 参考

### `new SoMarkDown(config)`

创建一个新实例。

### `render(src: string): string`

将 Markdown 源码渲染为 HTML 字符串。

### `renderAsync(src: string): Promise<string>`

与 `render()` 相同，但会先加载文档中的图表所需的 Mermaid 资源。文档包含 Mermaid 图表时请使用此方法：资源加载完成之前，`render()` 会将图表显示为源码。

## 许可证

MIT

## 微信交流群
<img src="./docs/assets/wechat.png" width="100">
