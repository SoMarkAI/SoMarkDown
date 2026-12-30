import protectTableMath from './protect-math.js';
import { pushBlocks } from '../../utils/markdown.js';

const TABLE_TAG = /<(\/?)table(?=[\s/>])[^>]*>/gi;

// Browsers write these characters as entities when they return the HTML of a cell
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&nbsp;': '\u00a0' };
const decodeEntities = text => text.replace(/&(?:lt|gt|amp|nbsp);/g, entity => ENTITIES[entity]);

// A backslash belongs to the character after it, not to the entity: `\>` was written, not `\&gt;`
const restoreEscapes = text => text.replace(/(\\+)(&(?:lt|gt|amp);)/g, (match, backslashes, entity) => (
    backslashes.length % 2 === 1 ? backslashes + ENTITIES[entity] : match
));

// Entities have no meaning in Markdown code, where they would be shown as they are
const CODE_TOKENS = ['code_inline', 'code_block', 'fence'];
const decodeCode = (tokens) => {
    tokens.forEach((token) => {
        // Tables inside a cell have decoded their own code already
        if (CODE_TOKENS.includes(token.type) && !token.meta?.decoded) {
            token.content = decodeEntities(token.content);
            token.meta = { ...token.meta, decoded: true };
        }
        if (token.children) decodeCode(token.children);
    });
};

// Finds the closing tag of the table that starts on this line. Tables can contain other tables.
const readTable = (state, startLine, endLine) => {
    const lines = [];
    let depth = 0;
    let firstEnd = null;

    for (let line = startLine; line < endLine; line++) {
        const text = state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);

        for (const match of text.matchAll(TABLE_TAG)) {
            depth += match[1] ? -1 : 1;
            if (!match[1] || (depth > 0 && firstEnd)) continue;

            const position = match.index + match[0].length;
            const end = {
                content: [...lines, text.slice(0, position)].join('\n'),
                nextLine: line + 1,
                textAfter: text.slice(position)
            };
            if (depth <= 0) return end;
            // Used when the tags do not match, for example because a cell only mentions a <table>
            firstEnd = end;
        }
        lines.push(text);
    }
    return firstEnd;
};

const createHtmlTablePlugin = (parseTable) => (md) => {
    md.block.ruler.before('html_block', 'html_table', (state, startLine, endLine, silent) => {
        const start = state.bMarks[startLine] + state.tShift[startLine];
        const max = state.eMarks[startLine];
        const lineText = state.src.slice(start, max);

        if (!/^<table/i.test(lineText)) {
            return false;
        }

        const source = readTable(state, startLine, endLine);
        if (!source) {
            return false;
        }

        const { content, nextLine, textAfter } = source;

        if (silent) {
            return true;
        }

        const protectedMath = protectTableMath(content, state.md.utils.unescapeAll);
        const table = parseTable(protectedMath.html);
        if (!table) {
            return false;
        }

        const tokenTableOpen = state.push('table_open', 'table', 1);
        tokenTableOpen.map = [startLine, nextLine];

        Array.from(table.attributes).forEach(attr => {
            tokenTableOpen.attrs = tokenTableOpen.attrs || [];
            tokenTableOpen.attrs.push([attr.name, attr.value]);
        });

        const processRow = (tr) => {
            const trTokenOpen = state.push('tr_open', 'tr', 1);
            Array.from(tr.attributes).forEach(attr => {
                trTokenOpen.attrs = trTokenOpen.attrs || [];
                trTokenOpen.attrs.push([attr.name, attr.value]);
            });

            Array.from(tr.children).forEach(cell => {
                const tagName = cell.tagName.toLowerCase();
                if (tagName === 'td' || tagName === 'th') {
                    const cellTokenOpen = state.push(tagName + '_open', tagName, 1);

                    Array.from(cell.attributes).forEach(attr => {
                        cellTokenOpen.attrs = cellTokenOpen.attrs || [];
                        cellTokenOpen.attrs.push([attr.name, attr.value]);
                    });

                    const cellContent = protectedMath.restore(restoreEscapes(cell.innerHTML));
                    const { inTableCell } = state.env;
                    state.env.inTableCell = true;
                    const cellTokens = state.md.parse(cellContent, state.env);
                    state.env.inTableCell = inTableCell;
                    decodeCode(cellTokens);

                    cellTokens.forEach(t => {
                        if (t.type === 'inline') {
                            t.content = '';
                        }
                        state.tokens.push(t);
                    });

                    state.push(tagName + '_close', tagName, -1);
                }
            });

            state.push('tr_close', 'tr', -1);
        };

        Array.from(table.children).forEach(child => {
            const tagName = child.tagName.toLowerCase();

            if (tagName === 'thead' || tagName === 'tbody' || tagName === 'tfoot') {
                const tokenOpen = state.push(tagName + '_open', tagName, 1);
                Array.from(child.attributes).forEach(attr => {
                    tokenOpen.attrs = tokenOpen.attrs || [];
                    tokenOpen.attrs.push([attr.name, attr.value]);
                });

                Array.from(child.children).forEach(grandChild => {
                    if (grandChild.tagName === 'TR') {
                        processRow(grandChild);
                    }
                });

                state.push(tagName + '_close', tagName, -1);
            } else if (tagName === 'tr') {
                processRow(child);
            }
        });

        state.push('table_close', 'table', -1);
        if (textAfter.trim()) {
            pushBlocks(state, textAfter, nextLine - 1);
        }
        state.line = nextLine;
        return true;
    });
};

export default createHtmlTablePlugin;
