import MarkdownIt from 'markdown-it';
import markdownItSup from 'markdown-it-sup';
import markdownItSub from 'markdown-it-sub';
import markdownItMark from 'markdown-it-mark';
import markdownItCjkFriendly from 'markdown-it-cjk-friendly';
import defaultConfig from './config.js';
import { 
    katexPlugin, 
    tocPlugin, 
    codeHighlightPlugin,
    captionPlugin,
    imgBracketsPlugin,
    imgFramePlugin,
    mermaidPlugin,
    createDiagramDrawer,
    lineNumbersPlugin,
    htmlTablePlugin,
    fillBlankPlugin,
    listNumbersPlugin,
    annotationPlugin,
    checkboxPlugin,
    chemmdPlugin,
    cellMarksPlugin
} from '../plugins/index.js';
import initDom from '../utils/dom.js';
import { isObject } from '../utils/helpers.js';

// Setting some options of a plugin keeps the defaults of the others.
// Other values, such as `smiles: false`, are used as they are.
const mergeOptions = (defaults, options) => (
    isObject(options ?? {}) ? { ...defaults, ...options } : options
);

class SoMarkDown {
    constructor(config = {}) {
        this.config = { 
            ...defaultConfig, 
            ...config,
            imgDescLabels: mergeOptions(defaultConfig.imgDescLabels, config.imgDescLabels),
            katex: mergeOptions(defaultConfig.katex, config.katex),
            toc: mergeOptions(defaultConfig.toc, config.toc),
            smiles: mergeOptions(defaultConfig.smiles, config.smiles),
            mermaid: mergeOptions(defaultConfig.mermaid, config.mermaid),
            lineNumbers: {
                ...defaultConfig.lineNumbers,
                ...(config.lineNumbers || {})
            }
        };
        
        // Initialize DOM environment (needed for internal processing and Node tests)
        initDom();

        // Initialize MarkdownIt
        this.md = new MarkdownIt(this.config);

        // Register Plugins
        
        // 1. Highlight
        this.md.use(codeHighlightPlugin);

        // 2. Katex (with Smiles macro + replacement)
        this.md.use(katexPlugin, {
            ...this.config.katex,
            smiles: this.config.smiles
        });

        // 3. TOC
        this.md.use(tocPlugin, this.config.toc);

        // 4. Mermaid (before Caption, which can add a caption to diagrams)
        this.diagramDrawer = createDiagramDrawer(this.config.mermaid);
        this.md.use(mermaidPlugin, this.diagramDrawer);

        // 5. Caption
        this.md.use(captionPlugin);

        // 6. Image Frame (Image Understanding and OCR)
        this.md.use(imgBracketsPlugin);
        this.md.use(imgFramePlugin, {
            enable: this.config.imgDescEnabled,
            labels: this.config.imgDescLabels
        });

        // 7. Sup/Sub
        this.md.use(markdownItSup);
        this.md.use(markdownItSub);
        this.md.use(markdownItMark);

        // 8. Bold text next to Chinese, Japanese and Korean punctuation: **重点：**后面的文字
        this.md.use(markdownItCjkFriendly);

        // 9. Blanks to fill in
        this.md.use(fillBlankPlugin);

        // 10. Numbers of ordered lists
        this.md.use(listNumbersPlugin);

        // 11. Handwriting, unclear text, stamps and footnotes
        this.md.use(annotationPlugin);

        // 12. Checkboxes
        this.md.use(checkboxPlugin);

        // 13. Source of chemical structures
        this.md.use(chemmdPlugin);

        // 14. Table cells that contain only a mark, such as `-`
        this.md.use(cellMarksPlugin);

        // 15. Line Numbers
        this.md.use(lineNumbersPlugin);

        // 16. HTML Table (Custom Block Parsing)
        this.md.use(htmlTablePlugin);

        // Smiles handled inside the KaTeX plugin
    }

    createEnv() {
        // Pass config to env for the lineNumbersPlugin
        return { 
            lineNumbers: this.config.lineNumbers.enable,
            lineNumbersOptions: {
                nested: this.config.lineNumbers.nested
            }
        };
    }

    render(src) {
        return this.md.render(src, this.createEnv());
    }

    // Same as render(), but first loads the parts of Mermaid that the diagrams in the document need
    renderAsync(src) {
        return new Promise((resolve) => {
            const env = this.createEnv();
            const tokens = this.md.parse(src, env);

            resolve(this.diagramDrawer.prepare(tokens).then(() => (
                this.md.renderer.render(tokens, this.md.options, env)
            )));
        });
    }
}

export default SoMarkDown;
