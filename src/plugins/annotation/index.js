// Tags that say what a piece of a scanned or photographed document is:
//   <hw>...</hw>              written by hand
//   <unclear></unclear>       text that cannot be recognized
//   <stamp>...</stamp>        text of a stamp or seal, line by line
//   <footnote>...</footnote>  footnote at the bottom of a page

import { parseEquationNumber } from '../katex/equation-number.js';
import {
    copyDataAttributes,
    createElementReader,
    openTagPattern,
    pushBlocks,
    pushInlineElement,
    readInlineElement
} from '../../utils/markdown.js';

const CLASS_NAMES = { hw: 'handwriting', unclear: 'unclear', stamp: 'stamp', footnote: 'footnote' };
const OPEN_TAG = new RegExp(openTagPattern(Object.keys(CLASS_NAMES).join('|')), 'iy');

const BLOCK_RULE_OPTIONS = { alt: ['paragraph', 'reference', 'blockquote', 'list'] };

const annotationPlugin = (md) => {
    // Inside a paragraph, the content of all tags is Markdown
    md.inline.ruler.before('autolink', 'annotation', (state, silent) => {
        const element = readInlineElement(state, OPEN_TAG);
        if (!element) return false;

        if (!silent) {
            const tokens = pushInlineElement(state, element, CLASS_NAMES[element.tagName]);
            if (element.tagName === 'stamp') {
                tokens.forEach((token) => {
                    if (token.type === 'softbreak') token.type = 'hardbreak';
                });
            }
        }
        state.pos = element.end;
        return true;
    });

    const addBlockRule = (tagName, render, accepts = () => true) => {
        const readElement = createElementReader(tagName);

        md.block.ruler.before('html_block', `${CLASS_NAMES[tagName]}_block`, (state, startLine, endLine, silent) => {
            const element = readElement(state, startLine, endLine);
            if (!element?.isClosed || !accepts(element.content)) return false;
            if (silent) return true;

            const { attributes, nextLine, textAfter } = element;
            const open = new state.Token(`${CLASS_NAMES[tagName]}_open`, 'div', 1);
            open.block = true;
            open.map = [startLine, nextLine];
            open.attrSet('class', CLASS_NAMES[tagName]);
            copyDataAttributes(open, attributes);

            const isTextUsed = render(state, element, open, startLine);
            if (textAfter && !isTextUsed) pushBlocks(state, textAfter, nextLine - 1);

            state.line = nextLine;
            return true;
        }, BLOCK_RULE_OPTIONS);
    };

    const pushContainer = (state, open, pushContent) => {
        open.level = state.level;
        state.tokens.push(open);
        state.level++;
        pushContent();
        state.push(open.type.replace('_open', '_close'), open.tag, -1);
    };

    addBlockRule('footnote', (state, { content }, open, startLine) => {
        pushContainer(state, open, () => pushBlocks(state, content, startLine));
    });

    // Every line of a stamp is a line of its own, whatever it looks like: `1.` does not start a list
    addBlockRule('stamp', (state, { content }, open, startLine) => {
        pushContainer(state, open, () => {
            content.split('\n').forEach((line, i) => {
                if (!line.trim()) return;

                const map = [startLine + i, startLine + i + 1];
                state.push('paragraph_open', 'p', 1).map = map;
                const inline = state.push('inline', '', 0);
                inline.content = line.trim();
                inline.map = map;
                inline.children = [];
                state.push('paragraph_close', 'p', -1);
            });
        });
    });

    // Displayed formulas are blocks, so they need this. Other handwriting is part of a paragraph.
    addBlockRule('hw', (state, { content, textAfter }, open, startLine) => {
        const contentStart = state.tokens.length;
        const tokens = pushBlocks(state, content, startLine);

        if (tokens.length === 1 && tokens[0].type === 'math_block') {
            const [formula] = tokens;
            // A number after the closing tag is printed: <hw>$$...$$</hw>(1)
            const equationNumber = !formula.meta?.equationNumber && parseEquationNumber(textAfter);
            formula.map = open.map;
            if (equationNumber) {
                formula.meta = { ...formula.meta, equationNumber, formulaClass: CLASS_NAMES.hw };
            } else {
                formula.attrJoin('class', CLASS_NAMES.hw);
            }
            return Boolean(equationNumber);
        }

        state.tokens.length = contentStart;
        pushContainer(state, open, () => {
            tokens.forEach((token) => {
                token.level++;
                state.tokens.push(token);
            });
        });
        return false;
    }, content => /^\s*(?:\$\$|\n)/.test(content));
};

export default annotationPlugin;
