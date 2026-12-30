// Helpers for writing markdown-it plugins

/**
 * Parses text as blocks of their own, for example the text that follows a closing tag on the same line.
 * @param {object} state Block parser state, the blocks are added after its current tokens
 * @param {string} text
 * @param {number} line Line of the document that the text starts on, counted from 0
 */
export const pushBlocks = (state, text, line) => {
    const tokens = [];
    state.md.block.parse(text, state.md, state.env, tokens);

    tokens.forEach((token) => {
        if (token.map) token.map = token.map.map(number => number + line);
        token.level += state.level;
        state.tokens.push(token);
    });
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
