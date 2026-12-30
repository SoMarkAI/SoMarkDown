export default {
    // Enable HTML tags in source
    html: true,

    // Use '/' to close single tags (<br />).
    // This is only for full CommonMark compatibility.
    xhtmlOut: false,

    // Convert '\n' in paragraphs into <br>
    breaks: false,

    // CSS language prefix for fenced blocks. Can be useful for external highlighters.
    langPrefix: 'language-',

    // Autoconvert URL-like text to links
    linkify: true,

    // Enable some language-neutral replacement + quotes beautification, such as (c) → © and ... → …
    // Off by default, because it changes what was written: option (C) of a question would become ©
    // For the full list of replacements, see https://github.com/markdown-it/markdown-it/blob/master/lib/rules_core/replacements.mjs
    typographer: false,

    // Whether to display the analysis results of images in a frame:
    // ![understanding](url "text recognized in the image") or
    // <img src="url" alt="understanding" title="text recognized in the image">
    imgDescEnabled: true,

    // Labels used in the frame
    imgDescLabels: {
        frame: '图片解析',
        understanding: '图片理解',
        ocr: '图内文字识别'
    },
    
    // Plugin specific configs
    katex: {
        throwOnError: false,
        errorColor: '#cc0000',
        enableBareBlocks: true,
        enableMathBlockInHtml: true,
        enableMathInlineInHtml: true,
        strict: 'ignore',
        trust: true
    },

    // Plugin TOC configuration
    toc: {
        includeLevel: [1, 2, 3] // Max level to include in TOC
    },

    // Plugin SmilesDrawer configuration
    smiles: {
        disableColors: false,  // Whether to disable color in SMILES rendering
        width: 150,
        height: 150
    },

    // Plugin Mermaid configuration
    mermaid: {
        instance: null,  // Mermaid 13 or later. Without it, diagrams are shown as source code
        theme: { light: 'default', dark: 'dark' },  // Mermaid themes, or the name of one theme for both
        config: {}  // Other Mermaid options, see https://mermaid.js.org/config/configuration.html
    },

    // Plugin Line Numbers configuration
    lineNumbers: {
        enable: false,  // Whether to enable line numbers
        nested: true    // Whether to enable line numbers in nested blocks
    }
};
