// Draws Mermaid diagrams, written as <mermaid>...</mermaid> or as a code block with the language
// `mermaid`. Mermaid is not part of this package, it has to be passed in as `mermaid.instance`.

const OPEN_TAG = /^<mermaid(?:\s(?:[^>"']|"[^"]*"|'[^']*')*)?>/i;
const CLOSE_TAG = /<\/mermaid\s*>/i;

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&amp;': '&' };

const isMermaidFence = (token) => (
    token.type === 'fence' && token.info.trim().split(/\s+/)[0].toLowerCase() === 'mermaid'
);

// The closing line is not part of the content, and it is missing while a document is still being written
const isClosedFence = ({ content, map }) => (
    /^$|\n$/.test(content) && map[1] - map[0] === content.split('\n').length + 1
);

// Text inside HTML tags may be escaped, which Mermaid does not understand in arrows such as `--&gt;`.
// Quotes stay escaped, because they would end the label they are in.
const getSource = (token) => (
    token.content.replace(/&(?:lt|gt|amp);/g, entity => ENTITIES[entity]).trimEnd()
);

/**
 * Draws diagrams with the Mermaid that was passed in.
 * @param {object|false} options The `mermaid` part of the config
 * @returns {{prepare: function, draw: function}}
 */
export const createDiagramDrawer = (options) => {
    const { instance, theme, config } = options || {};

    const canDraw = typeof instance?.renderSync === 'function';
    if (instance && !canDraw) {
        console.warn('[SoMarkDown] `mermaid.instance` needs Mermaid 13 or later, diagrams are shown as source code.');
    }

    const { light, dark } = typeof theme === 'string'
        ? { light: theme, dark: theme }
        : { light: 'default', dark: 'dark', ...theme };
    const configs = [...new Set([light, dark])].map(name => ({ ...config, theme: name }));

    return {
        // Loads what the diagrams need. Errors in a diagram are reported when it is drawn.
        prepare(tokens) {
            if (!canDraw) return Promise.resolve();

            const sources = tokens.filter(token => token.type === 'mermaid').map(getSource);
            return Promise.all(sources.flatMap(source => (
                configs.map(config => instance.prepare(source, { config }).catch(() => {}))
            )));
        },

        // Returns one drawing, or a light and a dark one. Returns null when Mermaid is not ready.
        draw(source) {
            if (!canDraw || !source) return null;

            try {
                const [light, dark] = configs.map(config => instance.renderSync(source, { config }));
                // A diagram that sets its own theme looks the same in both
                return !dark || dark.svg === light.svg ? [light] : [light, dark];
            } catch (error) {
                if (error.code === 'NOT_LOADED') return null;
                throw error;
            }
        }
    };
};

const mermaidPlugin = (md, drawer) => {
    const { escapeHtml } = md.utils;

    md.block.ruler.before('html_block', 'mermaid', (state, startLine, endLine, silent) => {
        const indent = state.sCount[startLine];
        if (indent - state.blkIndent >= 4) return false;

        const start = state.bMarks[startLine] + state.tShift[startLine];
        const openTag = state.src.slice(start, state.eMarks[startLine]).match(OPEN_TAG);
        if (!openTag) return false;
        if (silent) return true;

        const lines = [state.src.slice(start + openTag[0].length, state.eMarks[startLine])];
        let closeTag = lines[0].match(CLOSE_TAG);
        let nextLine = startLine + 1;
        while (!closeTag && nextLine < endLine) {
            // A line with less indentation ends the list item that the diagram is in
            if (!state.isEmpty(nextLine) && state.sCount[nextLine] < state.blkIndent) break;

            const line = state.getLines(nextLine, nextLine + 1, indent, false);
            closeTag = line.match(CLOSE_TAG);
            lines.push(line);
            nextLine++;
        }

        let textAfter = '';
        if (closeTag) {
            const lastLine = lines.pop();
            lines.push(lastLine.slice(0, closeTag.index));
            textAfter = lastLine.slice(closeTag.index + closeTag[0].length).trim();
        }

        // Without a closing tag the document is still being written, so the source is shown as code
        const token = closeTag ? state.push('mermaid', '', 0) : state.push('fence', 'code', 0);
        token.block = true;
        token.info = closeTag ? '' : 'mermaid';
        token.content = `${lines.join('\n').replace(/^(?:[ \t]*\n)+/, '').trimEnd()}\n`;
        token.map = [startLine, nextLine];

        if (textAfter) {
            const map = [nextLine - 1, nextLine];
            state.push('paragraph_open', 'p', 1).map = map;
            const inline = state.push('inline', '', 0);
            inline.content = textAfter;
            inline.map = map;
            inline.children = [];
            state.push('paragraph_close', 'p', -1);
        }

        state.line = nextLine;
        return true;
    }, { alt: ['paragraph', 'reference', 'blockquote', 'list'] });

    // From here on both ways of writing a diagram are the same, except for how the source is shown
    md.core.ruler.after('block', 'mermaid_fence', (state) => {
        state.tokens.forEach((token) => {
            if (isMermaidFence(token) && isClosedFence(token)) token.type = 'mermaid';
        });
    });

    md.renderer.rules.mermaid = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        const source = getSource(token);

        let drawings;
        try {
            drawings = drawer.draw(source);
        } catch (error) {
            token.attrJoin('class', 'mermaid-error');
            return `<div${self.renderAttrs(token)}>` +
                `<div class="mermaid-error-message">${escapeHtml(error.shortMessage || String(error))}</div>` +
                `<pre>${escapeHtml(source)}</pre></div>\n`;
        }

        if (!drawings) {
            if (token.info) return self.rules.fence(tokens, idx, options, env, self);
            // Pages can draw these themselves with `mermaid.run()`
            token.attrJoin('class', 'mermaid');
            return `<pre${self.renderAttrs(token)}>${escapeHtml(source)}</pre>\n`;
        }

        // With two drawings, the theme of the container decides which one is visible
        const classNames = drawings.length > 1 ? [' class="mermaid-light"', ' class="mermaid-dark"'] : [''];
        token.attrJoin('class', 'mermaid-diagram');
        return `<div${self.renderAttrs(token)}>` +
            drawings.map(({ svg, width }, i) => `<div${classNames[i]} style="width:${width}px">${svg}</div>`).join('') +
            '</div>\n';
    };
};

export default mermaidPlugin;
