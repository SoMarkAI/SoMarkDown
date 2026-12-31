// Tags cannot be used in formulas, so there a blank is a command:
//   $\frac{\blank{}}{5}$, $\frac{\blank{3}}{5}$ or, with a shape, $\frac{\blank[box]{}}{5}$

import { isBetweenBrackets } from './shapes.js';

const SPACES = String.raw`(?:\s|~|\\[ ,:;!]|\\q?quad)*`;
const SIZES = String.raw`(?:\\(?:right|[bB]igg?r?))?`;
const COMMAND = new RegExp(String.raw`${SPACES}\\blank\s*(?:\[[^\]]*\]\s*)?$`);
const BEFORE_BRACKET = new RegExp(`^${SPACES}${SIZES}`);
const GROUP_START = /(?:^|[^\\]){$/;

// The first value is for a blank with an answer, the second one for an empty blank.
// All of them are as high as a line of text. The \rule keeps the line away from a fraction bar below it.
const LATEX = {
    line: [
        '\\underline{\\,\\mathstrut{#1}\\,}\\rule[-0.55em]{0pt}{0.55em}',
        '\\underline{\\mathstrut\\hspace{2.2em}}\\rule[-0.55em]{0pt}{0.55em}'
    ],
    none: ['\\,\\mathstrut{#1}\\,', '\\mathstrut\\hspace{1.6em}'],
    box: ['\\boxed{\\vphantom{0}{#1}}', '\\boxed{\\vphantom{0}\\hspace{0.65em}}'],
    circle: ['\\boxed{\\vphantom{0}{#1}}', '\\boxed{\\vphantom{0}\\hspace{0.65em}}']
};

const isInBrackets = (start, end) => {
    const source = start.loc?.lexer.input;
    if (!source || source !== end.loc?.lexer.input) return false;

    const before = source.slice(0, start.loc.start).replace(COMMAND, '');
    // `{` starts a group, only `\{` is a bracket
    return !GROUP_START.test(before) && isBetweenBrackets(before, source.slice(end.loc.end).replace(BEFORE_BRACKET, ''));
};

// The tokens of an argument are in reverse order, as on the stack that Katex takes them from
const blankMacro = (context) => {
    context.consumeSpaces();
    let name = '';
    if (context.future().text === '[') {
        context.popToken();
        name = context.consumeArg([']']).tokens.reverse().map(({ text }) => text).join('').trim();
    }
    const { tokens, start, end } = context.consumeArg();

    const shape = Object.hasOwn(LATEX, name) ? name : (isInBrackets(start, end) ? 'none' : 'line');
    const isEmpty = tokens.every(({ text }) => text === ' ');
    if (!isEmpty) {
        // Put the answer back, it takes the place of #1
        if (start !== end) context.pushToken(end);
        context.pushTokens(tokens);
        if (start !== end) context.pushToken(start);
    }
    return `{\\htmlClass{formula-blank formula-blank-${shape}}{${LATEX[shape][isEmpty ? 1 : 0]}}}`;
};

export default blankMacro;
