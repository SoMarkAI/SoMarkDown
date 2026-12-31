// <blank>...</blank> is a place to fill in, its content is what was filled in:
//   The capital of France is <blank><hw>Paris</hw></blank>.   a line
//   The answer is (<blank><hw>B</hw></blank>)                 no line, the brackets are enough
//   3 <blank shape="circle"></blank> 5                        line, none, box, circle or grid

import { isBetweenBrackets, SHAPES } from './shapes.js';
import { openTagPattern, pushInlineElement, readInlineElement, wrapRule } from '../../utils/markdown.js';

const OPEN_TAG = new RegExp(openTagPattern('blank'), 'iy');
const SHAPE = /\sshape\s*=\s*["']?([\w-]+)/i;

const BRACKET_WITH_BLANK = /\[\s*<blank[\s>]/iy;
const ENDS_WITH_BLANK = /<\/blank\s*>\s*$/i;
const CELL_TOKENS = ['td_open', 'th_open'];

const readShape = (attributes) => {
    const shape = attributes.match(SHAPE)?.[1].toLowerCase();
    return SHAPES.includes(shape) ? shape : null;
};

const isOnlyBlank = (tokens) => {
    const content = tokens.filter(({ type, content: text }) => (
        type !== 'softbreak' && (type !== 'text' || text.trim())
    ));
    const [first] = content;
    if (first?.type !== 'blank_open') return false;

    const end = content.findIndex(({ type, level }) => type === 'blank_close' && level === first.level);
    return end === content.length - 1;
};

// Puts every character into a cell of its own
const splitIntoCells = (tokens, Token) => {
    const wrap = (content) => {
        const open = new Token('blank_cell_open', 'span', 1);
        open.attrSet('class', 'blank-cell');
        return [open, ...content, new Token('blank_cell_close', 'span', -1)];
    };

    return tokens.flatMap((token, i) => {
        if (token.type === 'text') {
            return Array.from(token.content.replace(/\s/g, '')).flatMap((character) => {
                const text = new Token('text', '', 0);
                text.content = character;
                return wrap([text]);
            });
        }
        if (token.type === 'math_inline' || token.type === 'code_inline') return wrap([token]);

        // <unclear></unclear> stands for a character as well
        if (token.type === 'unclear_open' && tokens[i + 1].type === 'unclear_close') return wrap([token, tokens[i + 1]]);
        if (token.type === 'unclear_close' && tokens[i - 1].type === 'unclear_open') return [];
        return [token];
    });
};

const blankTagPlugin = (md) => {
    md.inline.ruler.before('autolink', 'blank', (state, silent) => {
        const element = readInlineElement(state, OPEN_TAG);
        if (!element) return false;

        if (!silent) {
            const { src, pos } = state;
            const { attributes, contentStart, contentEnd, end } = element;
            const isEmpty = !md.utils.unescapeAll(src.slice(contentStart, contentEnd)).trim(); // Also &nbsp;
            const [open] = pushInlineElement(state, isEmpty ? { ...element, contentEnd: contentStart } : element, 'blank');

            const shape = readShape(attributes);
            open.meta = { shape: shape ?? (isBetweenBrackets(src.slice(0, pos), src.slice(end)) ? 'none' : null) };
        }
        state.pos = element.end;
        return true;
    });

    // A tag on a line of its own starts a block of HTML, but the content of a blank is Markdown
    wrapRule(md.block.ruler, 'html_block', htmlBlock => (state, startLine, endLine, silent) => {
        OPEN_TAG.lastIndex = state.bMarks[startLine] + state.tShift[startLine];
        if (OPEN_TAG.test(state.src)) return false;
        return htmlBlock(state, startLine, endLine, silent);
    });

    // The borders of a table cell are enough as well, so a blank that fills a cell has no line
    md.core.ruler.after('text_join', 'blank_shapes', ({ tokens, env, Token }) => {
        tokens.forEach((token, i) => {
            if (token.type !== 'inline' || !token.children.some(({ type }) => type === 'blank_open')) return;

            const isWholeCell = CELL_TOKENS.includes(tokens[i - 1]?.type) || (env.inTableCell && tokens.length === 3);
            const defaultShape = isWholeCell && isOnlyBlank(token.children) ? 'none' : 'line';

            for (let start = 0; start < token.children.length; start++) {
                const open = token.children[start];
                // Cells of HTML tables are parsed first, so their blanks have a shape already
                if (open.type !== 'blank_open' || !open.meta) continue;

                const shape = open.meta.shape ?? defaultShape;
                open.attrJoin('class', `blank-${shape}`);
                open.meta = null;

                if (shape === 'grid') {
                    const end = token.children.findIndex(({ type, level }, index) => (
                        index > start && type === 'blank_close' && level === open.level
                    ));
                    const content = token.children.slice(start + 1, end);
                    token.children.splice(start + 1, content.length, ...splitIntoCells(content, Token));
                }
            }
        });
    });

    // The score of a question often follows its brackets: `[<blank></blank>](2 points)` is not a link
    wrapRule(md.inline.ruler, 'link', link => (state, silent) => {
        BRACKET_WITH_BLANK.lastIndex = state.pos;
        if (BRACKET_WITH_BLANK.test(state.src)) {
            const end = state.md.helpers.parseLinkLabel(state, state.pos, true);
            if (end >= 0 && ENDS_WITH_BLANK.test(state.src.slice(state.pos, end))) return false;
        }
        return link(state, silent);
    });

    // `[<blank></blank>]: text` would define a link, and not be shown at all
    wrapRule(md.block.ruler, 'reference', reference => (state, startLine, endLine, silent) => {
        BRACKET_WITH_BLANK.lastIndex = state.bMarks[startLine] + state.tShift[startLine];
        if (BRACKET_WITH_BLANK.test(state.src)) return false;
        return reference(state, startLine, endLine, silent);
    });
};

export default blankTagPlugin;
