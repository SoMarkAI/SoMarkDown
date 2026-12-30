// Table cells often contain nothing but a mark, such as `-` for "no value" or `+` for a positive result.
// In Markdown, a mark on its own line starts an empty list,
// or turns the line above it into a heading. In table cells it is shown as it was written.

import { wrapRule } from '../../utils/markdown.js';

const SPACES = '(?:\\s|&nbsp;|&#160;)*';
const LONE_LIST_MARKER = new RegExp(`^(?:[-+*]|\\d{1,9}[.)])${SPACES}(?:$|<br[\\s/>])`, 'i');
const LONE_UNDERLINE = /^[-=]\s*$/;

const readLine = (state, line) => state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);

const cellMarksPlugin = (md) => {
    wrapRule(md.block.ruler, 'list', list => (state, startLine, endLine, silent) => {
        // In silent mode, the line may be the next item of a list, which can be empty
        if (!silent && state.env.inTableCell && LONE_LIST_MARKER.test(readLine(state, startLine))) return false;
        return list(state, startLine, endLine, silent);
    });

    wrapRule(md.block.ruler, 'lheading', heading => (state, startLine, endLine, silent) => {
        const tokenCount = state.tokens.length;
        if (!heading(state, startLine, endLine, silent)) return false;
        if (!state.env.inTableCell || !LONE_UNDERLINE.test(readLine(state, state.line - 1))) return true;

        // Undo the heading, the lines become a paragraph
        state.tokens.length = tokenCount;
        state.line = startLine;
        return false;
    });
};

export default cellMarksPlugin;
