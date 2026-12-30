<div align="center">
<h1>SoMarkDown</h1>

English ｜ [中文](./README_CN.md)

[![NPM version](https://img.shields.io/npm/v/somarkdown.svg?style=flat)](https://www.npmjs.org/package/somarkdown)
[![GitHub](https://img.shields.io/github/license/SoMarkAI/SoMarkDown)](https://github.com/SoMarkAI/SoMarkDown/blob/master/LICENSE)
<a href="https://github.com/SoMarkAI/SoMarkDown/pulls"><img src="https://img.shields.io/badge/PR-welcome-55EB99.svg"></a>

Quick Try: https://somark.ai/smd/

![SoMarkDown Viewer Preview](docs/assets/screenshot.shadow.png)
<span style="font-size: 12px; color: gray;">This is [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer) screenshot</span>

</div>

SoMarkDown is a Markdown superset built upon [markdown-it](https://github.com/markdown-it/markdown-it), providing enhanced support for professional rendering capabilities including mathematical formulas, chemical structures (SMILES), code syntax highlighting, and more.

SoMarkDown was established with the dual objective of delivering a powerful and flexible Markdown rendering solution for professional users while providing LLMs with a concise, unambiguous, and easily parsable Markdown standard. SoMarkDown also serves as the target protocol for parsing results in the [SoMark](https://somark.ai/) document intelligence parsing product.

## News

### 🎉 2026-12-31: SoMarkDown 2.0.0 is released

Real pages are more than clean text. People write on them, cross things out, tick boxes and put stamps on them. SoMarkDown 2.0 writes all of this as plain text, and shows scanned documents, exams and forms the way they look on the page.

![A lab report with handwriting, corrections, checkboxes and a stamp, next to its source](docs/assets/v2-overview.png)

- **✍️ Handwriting**: `<hw>` shows text and formulas in handwriting, and `<unclear></unclear>` marks what nobody can read.
- **☑️ Forms and exams**: checkboxes `[ ]` and `[x]` anywhere in a text, blanks to fill in `_____`, and question numbers that stay as they were written.
- **🔖 Stamps and footnotes**: `<stamp>` and `<footnote>`, also inside tables.
- **🔢 Equation numbers**: `$$E = mc^2$$(1)`, with an optional dotted line.
- **〰️ Underlines with any number of lines**: every nested `<u>` adds one.
- **🖼️ Image placeholders**: `<img>` without an address marks the place of a picture.

![The new syntax and what it looks like](docs/assets/v2-syntax.png)

Read the [release notes](https://github.com/SoMarkAI/SoMarkDown/releases/tag/v2.0.0) for all changes. They also list what to check when you upgrade from 1.x. [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer) and [gradio_somarkdown 1.0.0](https://github.com/SoMarkAI/gradio_somarkdown/releases/tag/v1.0.0) support the new syntax as well.

**🧬 Key Features:**
- **Markdown Superset**: Based on the CommonMark specification and compatible with standard Markdown, with a few rules adjusted for Chinese text and for content recognized from documents.
- **Paragraph Mapping**: Automatic injection of line number attributes, enabling essential functionalities like synchronized scrolling and mapping navigation similar to VSCode's Markdown implementation.
- **High-Speed Rendering**: Optimized based on markdown-it, delivering fast rendering performance with support for large document processing.
- **Multiple Themes**: Built-in support for various themes (light, dark, academic style).
- **Universal Compatibility**: Supports both browser and Node.js server-side rendering.

**✨ Specialized Components:**
- **📐 Mathematical Formulas**: Integrated [KaTeX](https://katex.org/) support for LaTeX mathematical expressions, including `mhchem` chemical equation extensions. HTML table cells preserve the original LaTeX in `$...$` and `$$...$$`, including `<`, `>` and `&`, alongside embedded HTML. Inline formulas also work inside tags such as `<span>` and `<strong>`.
- **🧪 Chemical Structures**: Integrated [SmilesDrawer](https://github.com/reymond-group/smilesDrawer) for rendering SMILES strings. Innovatively supports syntax merging between LaTeX and SMILES, significantly expanding chemical structure expression capabilities.
- **🎨 Code Syntax Highlighting**: Automatic detection and highlighting of code blocks through [highlight.js](https://highlightjs.org/).
- **📊 Mermaid Diagrams**: Flowcharts, sequence diagrams and other [Mermaid](https://mermaid.js.org/) diagrams, written in a `<mermaid>` tag or a `mermaid` code block. Mermaid is not bundled, so the package stays small.
- **📑 Table of Contents Generation**: Automatic generation of table of contents (TOC).
- **🖼️ Image Understanding**: Support for image comprehension and display.
- **🏷️ Caption Support**: Support for figure and table caption expressions.

Strictly speaking, SoMarkDown is a compiler that compiles syntax-compliant strings into HTML. To handle display and visual editing, we have also developed the [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer) editor to handle these tasks. We also provide the Gradio plugin [gradio-somarkdown](https://github.com/SoMarkAI/gradio_somarkdown), which can replace the Markdown component in Gradio.

## Installation

Install via npm:

```bash
npm install somarkdown
```

For browser usage, include via CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/somarkdown/dist/somarkdown.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/somarkdown/dist/somarkdown.css">
```

Build from source:

```bash
git clone https://github.com/SoMarkAI/SoMarkDown.git
cd somarkdown
npm install
npm run build
```

## Usage

### Basic Usage

> To see the rendered result in a browser, use [SoMarkDownViewer](https://github.com/SoMarkAI/SoMarkDownViewer), or try it online at https://somark.ai/smd.

Usage example in code:

```javascript
import SoMarkDown from 'somarkdown';
import 'somarkdown/dist/somarkdown.css'; // Import base styles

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

### Configuration

You can pass a configuration object to the constructor:

```javascript
const config = {
  linkify: true,     // Automatically convert URL-like text to links
  typographer: true, // Enable language-neutral replacements + quotes beautification (off by default)
  
  // Core functionality configuration
  // Whether to display the description of an image and the text recognized in it below the image:
  // ![description](url "recognized text") or <img src="url" alt="description" title="recognized text">
  imgDescEnabled: true,
  imgDescLabels: {   // Labels of these results, in Chinese by default
    frame: 'Image Analysis',
    understanding: 'Image Understanding',
    ocr: 'Image OCR'
  },
  lineNumbers: {
    enable: true,    // Enable source code line number injection (for bidirectional synchronization)
    nested: true     // Whether to inject line numbers for nested blocks (list items, quotes, etc.)
  },

  // Plugin configuration
  katex: {
    throwOnError: false,
    errorColor: '#cc0000'
  },
  toc: {
    includeLevel: [1, 2, 3]  // Heading levels to include in TOC
  },
  smiles: {
    disableColors: false,  // Whether to disable colors in SMILES rendering
    width: 300,
    height: 200
  },
  mermaid: {
    instance: mermaid,  // Mermaid 13 or later, see "Mermaid Diagrams" below
    theme: { light: 'default', dark: 'dark' },  // Mermaid themes for light and dark mode
    config: {}          // Other Mermaid options, passed on unchanged
  }
};

const somarkdown = new SoMarkDown(config);
```

Full configuration options are available in `src/core/config.js`.

### Mermaid Diagrams

A diagram can be written in two ways, which give the same result:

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

SoMarkDown does not include Mermaid. Install version 13 or later, pass it in, and render with `renderAsync()`:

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

- `theme` sets the [Mermaid themes](https://mermaid.js.org/config/theming.html) for light and dark mode. Each diagram is drawn in both, and the theme class of the container decides which one is visible. Use a single name, such as `theme: 'neutral'`, to have the same drawing in both modes.
- `config` takes any other [Mermaid option](https://mermaid.js.org/config/configuration.html), for example `{ flowchart: { curve: 'basis' } }`.
- Without `instance`, diagrams are shown as source code.
- To show the source of a diagram instead of drawing it, use another language for the code block, such as `text`.

## Themes

SoMarkDown includes built-in themes that can be imported via `somarkdown.css`. Apply theme classes to containers:
- `theme-light`: Light theme (default), suitable for general reading.
- `theme-dark`: Dark theme designed for low-light environments, featuring deep colors and high contrast.
- `theme-academic`: Academic-style theme optimized for research papers, with strong color contrast and larger fonts.

## API Reference

### `new SoMarkDown(config)`

Creates a new instance.

### `render(src: string): string`

Renders Markdown source code to HTML string.

### `renderAsync(src: string): Promise<string>`

Same as `render()`, but first loads the parts of Mermaid that the diagrams in the document need. Use it for documents with Mermaid diagrams: `render()` shows a diagram as source code until those parts have been loaded.

## License

MIT

## WeChat Group
<img src="./docs/assets/wechat.png" width="100">
