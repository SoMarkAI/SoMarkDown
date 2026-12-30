// Shows the source of chemical structures in <chemmd>...</chemmd>. They are not drawn yet.

import { createElementReader, openTagPattern, pushBlocks } from '../../utils/markdown.js';

const readChemmd = createElementReader('chemmd');
const CHEMMD = new RegExp(`${openTagPattern('chemmd')}([\\s\\S]*?)</chemmd\\s*>`, 'iy');

const chemmdPlugin = (md) => {
    // Line breaks in table cells are written as <br>
    const getSource = (content, env) => (
        env.inTableCell ? content.replace(/<br\s*\/?>\n?/gi, '\n') : content
    );

    md.block.ruler.before('html_block', 'chemmd_block', (state, startLine, endLine, silent) => {
        const element = readChemmd(state, startLine, endLine);
        if (!element) return false;
        if (silent) return true;

        const { content, nextLine, textAfter } = element;
        const token = state.push('fence', 'code', 0);
        token.block = true;
        token.info = 'chemmd';
        token.content = `${getSource(content, state.env).replace(/^(?:[ \t]*\n)+/, '').trimEnd()}\n`;
        token.map = [startLine, nextLine];

        if (textAfter) pushBlocks(state, textAfter, nextLine - 1);

        state.line = nextLine;
        return true;
    }, { alt: ['paragraph', 'reference', 'blockquote', 'list'] });

    md.inline.ruler.before('autolink', 'chemmd', (state, silent) => {
        CHEMMD.lastIndex = state.pos;
        const match = CHEMMD.exec(state.src);
        if (!match || CHEMMD.lastIndex > state.posMax) return false;

        if (!silent) {
            const token = state.push('code_inline', 'code', 0);
            token.attrSet('class', 'chemmd');
            token.content = getSource(match[3], state.env).trim();
        }
        state.pos = CHEMMD.lastIndex;
        return true;
    });
};

export default chemmdPlugin;
