// Helpers for writing markdown-it plugins

/**
 * Parses text as blocks of their own, for example the text that follows a closing tag on the same line.
 * @param {object} state Block parser state, the blocks are added after its current tokens
 * @param {string} text
 * @param {number} line Line of the document that the text starts on, counted from 0
 * @returns {object[]} The tokens that were added
 */
export const pushBlocks = (state, text, line) => {
    const tokens = [];
    state.md.block.parse(text, state.md, state.env, tokens);

    tokens.forEach((token) => {
        if (token.map) token.map = token.map.map(number => number + line);
        token.level += state.level;
        state.tokens.push(token);
    });
    return tokens;
};

const ATTRIBUTES = '((?:\\s(?:[^>"\']|"[^"]*"|\'[^\']*\')*)?)';
const DATA_ATTRIBUTE = /\s(data-[\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

// Matches an opening tag, its attributes are the last group
export const openTagPattern = tagNames => `<(${tagNames})${ATTRIBUTES}>`;

/**
 * Copies attributes such as data-bbox="1,2,3,4" from an opening tag to a token.
 * @param {object} token
 * @param {string} attributes
 */
export const copyDataAttributes = (token, attributes) => {
    for (const [, name, double, single, unquoted] of attributes.matchAll(DATA_ATTRIBUTE)) {
        token.attrSet(name.toLowerCase(), double ?? single ?? unquoted);
    }
};

// Finds the closing tag on the same level, tags in code or formulas do not count
const findClosingTag = (state, start, tagName) => {
    const closeTag = new RegExp(`</${tagName}\\s*>`, 'iy');
    const { pos } = state;
    let end = null;

    state.pos = start;
    while (!end && state.pos < state.posMax) {
        closeTag.lastIndex = state.pos;
        const match = closeTag.exec(state.src);
        if (match && closeTag.lastIndex <= state.posMax) {
            end = { start: match.index, end: closeTag.lastIndex };
        } else {
            state.md.inline.skipToken(state);
        }
    }
    state.pos = pos;
    return end;
};

/**
 * Reads the element that starts at the current position of a paragraph.
 * @param {object} state Inline parser state
 * @param {RegExp} openTag Sticky, made from `openTagPattern`
 * @returns {object|null} Its positions in the text, or null when there is no such element
 */
export const readInlineElement = (state, openTag) => {
    if (state.src[state.pos] !== '<') return null;

    openTag.lastIndex = state.pos;
    const match = openTag.exec(state.src);
    if (!match) return null;

    const tagName = match[1].toLowerCase();
    const contentStart = state.pos + match[0].length;
    const closeTag = findClosingTag(state, contentStart, tagName);
    if (!closeTag) return null;

    return { tagName, attributes: match[2], contentStart, contentEnd: closeTag.start, end: closeTag.end };
};

/**
 * Adds an element from `readInlineElement` as a <span>. Its content is Markdown.
 * @param {object} state Inline parser state
 * @param {object} element
 * @param {string} className Also the start of the names of the tokens
 * @returns {object[]} The tokens that were added
 */
export const pushInlineElement = (state, { attributes, contentStart, contentEnd }, className) => {
    const { pos, posMax } = state;

    const open = state.push(`${className}_open`, 'span', 1);
    open.attrSet('class', className);
    copyDataAttributes(open, attributes);
    const start = state.tokens.length - 1;

    state.pos = contentStart;
    state.posMax = contentEnd;
    state.md.inline.tokenize(state);
    state.pos = pos;
    state.posMax = posMax;

    state.push(`${className}_close`, 'span', -1);
    return state.tokens.slice(start);
};

/**
 * Creates a function that reads an element at the start of a line, up to its closing tag.
 * Empty lines do not end it.
 * @param {string} tagName
 * @returns {function(object, number, number): (object|null)} Returns null when there is no such element.
 *     When `isClosed` is false, the content goes on to the end of the document or list item.
 */
export const createElementReader = (tagName) => {
    const openTag = new RegExp(`^${openTagPattern(tagName)}`, 'i');
    const closeTag = new RegExp(`</${tagName}\\s*>`, 'i');

    return (state, startLine, endLine) => {
        const indent = state.sCount[startLine];
        if (indent - state.blkIndent >= 4) return null;

        const start = state.bMarks[startLine] + state.tShift[startLine];
        if (state.src[start] !== '<') return null;

        const open = state.src.slice(start, state.eMarks[startLine]).match(openTag);
        if (!open) return null;

        const lines = [state.src.slice(start + open[0].length, state.eMarks[startLine])];
        let close = lines[0].match(closeTag);
        let nextLine = startLine + 1;
        while (!close && nextLine < endLine) {
            // A line with less indentation ends the list item that the element is in
            if (!state.isEmpty(nextLine) && state.sCount[nextLine] < state.blkIndent) break;

            const line = state.getLines(nextLine, nextLine + 1, indent, false);
            close = line.match(closeTag);
            lines.push(line);
            nextLine++;
        }

        let textAfter = '';
        if (close) {
            const lastLine = lines.pop();
            lines.push(lastLine.slice(0, close.index));
            textAfter = lastLine.slice(close.index + close[0].length).trim();
        }

        return { attributes: open[2], content: lines.join('\n'), nextLine, isClosed: Boolean(close), textAfter };
    };
};

/**
 * Replaces a rule of markdown-it with one that can still call the original rule.
 * @param {object} ruler
 * @param {string} name
 * @param {function(function): function} wrap Receives the original rule and returns the new one
 */
export const wrapRule = (ruler, name, wrap) => {
    const { fn, alt } = ruler.__rules__.find(rule => rule.name === name);
    ruler.at(name, wrap(fn), { alt });
};
