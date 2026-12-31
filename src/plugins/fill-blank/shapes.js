// What a blank to fill in looks like on the page. The other shapes are characters, such as the
// brackets in `(<blank></blank>)`, so they are part of the text around the blank.
export const SHAPES = ['line', 'none', 'box', 'circle', 'grid'];

// Texts often mix brackets of full and half width
const CLOSING_BRACKETS = {
    '(': ')）', '（': ')）',
    '[': ']］', '［': ']］',
    '{': '}｝', '｛': '}｝',
    '【': '】', '〔': '〕'
};

/**
 * Between brackets, blanks usually have no line: `(    )`.
 * @param {string} before Text before the blank
 * @param {string} after Text after the blank
 * @returns {boolean} Whether the blank is all there is between two brackets
 */
export const isBetweenBrackets = (before, after) => {
    const closing = CLOSING_BRACKETS[before.trimEnd().at(-1)];
    const next = after.trimStart().replace(/^\\/, '')[0]; // The bracket may be escaped: `\]`
    return Boolean(closing && next && closing.includes(next));
};
