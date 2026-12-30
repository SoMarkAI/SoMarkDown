// Shows [ ] and [x] as checkboxes, anywhere in a text: `- [x] Done` or `Gender: [x] male [ ] female`.
// [x](url) is still a link.

import { wrapRule } from '../../utils/markdown.js';

const CHECKBOX = /\[([ xX])\]/y;

const checkboxPlugin = (md) => {
    md.inline.ruler.after('link', 'checkbox', (state, silent) => {
        CHECKBOX.lastIndex = state.pos;
        const match = CHECKBOX.exec(state.src);
        if (!match || CHECKBOX.lastIndex > state.posMax) return false;

        if (!silent) {
            const token = state.push('checkbox', 'input', 0);
            token.markup = match[0];
            token.attrs = [['type', 'checkbox'], ['class', 'checkbox'], ['disabled', '']];
            if (match[1] !== ' ') token.attrSet('checked', '');
        }
        state.pos = CHECKBOX.lastIndex;
        return true;
    });

    // `[x]: text` would define a link with the name x, and not be shown at all
    wrapRule(md.block.ruler, 'reference', reference => (state, startLine, endLine, silent) => {
        const start = state.bMarks[startLine] + state.tShift[startLine];
        if (/^\[x\]:/i.test(state.src.slice(start, start + 4))) return false;
        return reference(state, startLine, endLine, silent);
    });

    // A checkbox takes the place of the bullet. Numbers are still needed.
    md.core.ruler.after('inline', 'checkbox_items', ({ tokens }) => {
        const lists = [];

        tokens.forEach((token, i) => {
            if (token.type === 'bullet_list_open' || token.type === 'ordered_list_open') {
                lists.push(token.type);
            } else if (token.type === 'bullet_list_close' || token.type === 'ordered_list_close') {
                lists.pop();
            } else if (token.type === 'list_item_open' && lists.at(-1) === 'bullet_list_open'
                && tokens[i + 1].type === 'paragraph_open' && tokens[i + 2].children[0]?.type === 'checkbox') {
                token.attrJoin('class', 'checkbox-item');
            }
        });
    });
};

export default checkboxPlugin;
