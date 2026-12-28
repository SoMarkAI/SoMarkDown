// Shows the analysis results of an image in a frame below it. The results are
// stored in the image itself: ![understanding](url "text recognized in the image")
// or <img src="url" alt="understanding" title="text recognized in the image">

import htmlImgPlugin from './html-img.js';

const RESULT_TYPES = ['understanding', 'ocr'];

const findClose = (tokens, start, type) => {
    for (let i = start; i < tokens.length; i++) {
        if (tokens[i].type === type) return i;
    }
    return -1;
};

const imgFramePlugin = (md, options = {}) => {
    // Default to enabled if not specified or explicitly true
    const enabled = options.enable !== false;

    if (!enabled) return;

    md.use(htmlImgPlugin);

    const labels = options.labels || {};
    const { escapeHtml, unescapeAll } = md.utils;

    const getResults = (image) => ({
        // The content is the source text in Markdown, and already decoded in HTML
        understanding: (image.meta?.html ? image.content : unescapeAll(image.content || '')).trim(),
        ocr: (image.attrGet('title') || '').trim()
    });

    // <details> can be opened and closed without any script
    md.renderer.rules.img_results = (tokens, idx) => {
        const results = tokens[idx].meta;

        return RESULT_TYPES.filter(type => results[type]).map(type => (
            `<details class="img-result" data-img-result="${type}" open>` +
            `<summary>${escapeHtml(labels[type] || '')}</summary>` +
            `<div class="img-result-content">${escapeHtml(results[type])}</div>` +
            '</details>\n'
        )).join('');
    };

    md.core.ruler.push('img_frame', (state) => {
        const tokens = state.tokens;

        for (let i = 0; i < tokens.length; i++) {
            const open = tokens[i];
            const isParagraph = open.type === 'paragraph_open';

            // Figures are created by captionPlugin. Paragraphs in tight lists are not rendered.
            if ((!isParagraph && open.type !== 'figure_open') || open.hidden) continue;

            const inline = tokens[i + 1];
            if (!inline || inline.type !== 'inline') continue;

            const children = inline.children || [];
            const image = children[0];
            if (children.length !== 1 || image.type !== 'image') continue;

            const results = getResults(image);
            if (!results.understanding && !results.ocr) continue;

            const closeIndex = findClose(tokens, i + 2, isParagraph ? 'paragraph_close' : 'figure_close');
            if (closeIndex === -1) continue;

            // Cells of HTML tables are parsed on their own first, so their images are already done
            if (tokens[closeIndex - 1].type === 'img_results') continue;

            // <details> is not allowed inside <p>
            if (isParagraph) {
                open.tag = 'div';
                tokens[closeIndex].tag = 'div';
            }

            open.attrJoin('class', 'img-frame');
            if (labels.frame) open.attrSet('data-label', labels.frame);

            // The recognized text is shown in the frame, so it is not needed as a tooltip
            image.attrs = image.attrs.filter(([name]) => name !== 'title');

            const resultsToken = new state.Token('img_results', '', 0);
            resultsToken.block = true;
            resultsToken.meta = results;
            tokens.splice(closeIndex, 0, resultsToken);
        }
    });
};

export default imgFramePlugin;
