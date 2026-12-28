// Reads an <img> tag standing on its own as a Markdown image, so that both are shown the same way:
// <img src="url" alt="understanding" title="text recognized in the image" data-bbox="...">

const ATTR = /\s+([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^"'=<>`\s]+)))?/;
const IMG_TAG = new RegExp(`^<img((?:${ATTR.source})*)\\s*/?>$`, 'i');
const ENTITY = /&(?:#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi;

const parseImgTag = (html, unescapeAll) => {
    const match = html.match(IMG_TAG);
    if (!match) return null;

    const attrs = new Map();
    for (const [, name, double, single, unquoted] of match[1].matchAll(new RegExp(ATTR.source, 'g'))) {
        const key = name.toLowerCase();
        // As in browsers, the first one is used when an attribute is repeated
        if (attrs.has(key)) continue;
        // Only entities are decoded, a backslash has no special meaning in HTML
        attrs.set(key, (double ?? single ?? unquoted ?? '').replace(ENTITY, entity => unescapeAll(entity)));
    }
    return attrs;
};

const htmlImgPlugin = (md) => {
    md.block.ruler.before('html_block', 'html_img', (state, startLine, endLine, silent) => {
        if (!md.options.html || state.sCount[startLine] - state.blkIndent >= 4) return false;

        const start = state.bMarks[startLine] + state.tShift[startLine];
        if (!/^<img\s/i.test(state.src.slice(start, start + 5))) return false;

        // Like other HTML, it ends at a blank line
        let nextLine = startLine + 1;
        while (nextLine < endLine && !state.isEmpty(nextLine) && state.sCount[nextLine] >= state.blkIndent) {
            nextLine++;
        }

        const html = state.getLines(startLine, nextLine, state.blkIndent, false).trim();
        const attrs = parseImgTag(html, md.utils.unescapeAll);
        if (!attrs) return false;

        // Without results there is nothing to show, so the HTML is kept as it is
        const alt = attrs.get('alt') || '';
        if (!alt.trim() && !(attrs.get('title') || '').trim()) return false;

        if (silent) return true;

        const text = new state.Token('text', '', 0);
        text.content = alt;

        const image = new state.Token('image', 'img', 0);
        image.attrs = [...attrs.set('alt', alt)];
        image.children = [text];
        image.content = alt;
        image.meta = { html: true };

        const map = [startLine, nextLine];
        state.push('paragraph_open', 'p', 1).map = map;
        const inline = state.push('inline', '', 0);
        inline.map = map;
        inline.content = ''; // Already parsed
        inline.children = [image];
        state.push('paragraph_close', 'p', -1);

        state.line = nextLine;
        return true;
    });
};

export default htmlImgPlugin;
