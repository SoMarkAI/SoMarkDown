// Blanks to fill in are written as <blank></blank>, see tag.js, or as 5 underscores: `Name: _____`.
// In Markdown, underscores would make the text between two blanks bold,
// and turn a blank on its own line into a horizontal rule.

import blankTagPlugin from './tag.js';
import { wrapRule } from '../../utils/markdown.js';

const MIN_LENGTH = 5;
const BLANK_LINE = new RegExp(`^_{${MIN_LENGTH},}\\s*$`);

const fillBlankPlugin = (md) => {
    md.use(blankTagPlugin);

    md.inline.ruler.before('emphasis', 'fill_blank', (state, silent) => {
        const { src, pos, posMax } = state;
        if (src[pos] !== '_') return false;

        // The first underscore may be behind us already, when it is escaped: `\_____`
        let start = pos;
        while (src[start - 1] === '_') start--;
        let end = pos;
        while (end < posMax && src[end] === '_') end++;
        if (end - start < MIN_LENGTH) return false;

        if (!silent) state.pending += src.slice(pos, end);
        state.pos = end;
        return true;
    });

    // A horizontal rule makes no sense in list items and table cells, so there it is a blank as well
    wrapRule(md.block.ruler, 'hr', hr => (state, startLine, endLine, silent) => {
        const inListItem = state.listIndent >= 0 && state.sCount[startLine] >= state.blkIndent;

        if (inListItem || state.env.inTableCell) {
            const start = state.bMarks[startLine] + state.tShift[startLine];
            if (BLANK_LINE.test(state.src.slice(start, state.eMarks[startLine]))) return false;
        }
        return hr(state, startLine, endLine, silent);
    });
};

export default fillBlankPlugin;
