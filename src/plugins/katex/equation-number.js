// The number of a displayed formula is written after it, optionally with a dotted line between them:
// $$...$$(1), $$...$$......(1) or $$...$$......1

const DOTS = '(?:\\.{3,}|…+)';
const IN_PARENTHESES = '[(（][^()（）\\s]{1,20}[)）]';
const EQUATION_NUMBER = new RegExp(`^(?:(${DOTS})?\\s*(${IN_PARENTHESES})|(${DOTS})\\s*([^\\s.…]\\S{0,19}))$`);

/**
 * @param {string} text Text after the closing `$$`
 * @returns {{number: string, hasLeader: boolean}|null} null when the text is not a number
 */
export const parseEquationNumber = (text) => {
    const match = text.trim().match(EQUATION_NUMBER);
    if (!match) return null;

    const [, dots, inParentheses, dotsOnly, bare] = match;
    return { number: inParentheses || bare, hasLeader: Boolean(dots || dotsOnly) };
};
