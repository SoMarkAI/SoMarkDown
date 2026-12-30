// Allows brackets without a counterpart in the description of an image: ![Interval [0, 1)](url "text")
// Markdown shows such an image as plain text or as a link. The standard rule still goes first,
// so this one only reads what is not an image otherwise.

const skipSpaces = (src, pos, max) => {
    while (pos < max && /[ \t\n]/.test(src[pos])) pos++;
    return pos;
};

// Reads (url "title"), starting at the opening parenthesis
const readTarget = (state, start) => {
    const { src, posMax: max, md } = state;
    const { parseLinkDestination, parseLinkTitle } = md.helpers;

    let pos = skipSpaces(src, start + 1, max);
    const destination = parseLinkDestination(src, pos, max);
    if (!destination.ok) return null;

    const href = md.normalizeLink(destination.str);
    if (!href || !md.validateLink(href)) return null;

    let title = '';
    const titleStart = skipSpaces(src, destination.pos, max);
    pos = titleStart;
    if (titleStart > destination.pos && titleStart < max) {
        const result = parseLinkTitle(src, titleStart, max);
        if (result.ok) {
            title = result.str;
            pos = skipSpaces(src, result.pos, max);
        }
    }

    return pos < max && src[pos] === ')' ? { href, title, end: pos + 1 } : null;
};

const isWholeLine = ({ src, pos, posMax }, end) => (
    /(?:^|\n)[ \t]*$/.test(src.slice(Math.max(0, src.lastIndexOf('\n', pos)), pos)) &&
    /^[ \t]*(?:\n|$)/.test(src.slice(end, posMax))
);

const findImage = (state) => {
    const { src, pos: start, posMax: max } = state;
    let openBrackets = 0;
    let firstLink = null;

    for (let pos = start + 2; pos < max; pos++) {
        const char = src[pos];

        if (char === '\\') {
            pos++;
        } else if (char === '!' && src[pos + 1] === '[') {
            break; // The next image
        } else if (char === '[') {
            openBrackets++;
        } else if (char === ']') {
            const isLink = openBrackets > 0;
            if (isLink) openBrackets--;

            const target = src[pos + 1] === '(' ? readTarget(state, pos + 1) : null;
            if (!target) continue;

            const image = { ...target, labelEnd: pos };
            // No link starts here, so this can only be the end of the image
            if (!isLink) return image;

            firstLink ??= image;
            pos = target.end - 1;
        }
    }

    if (!firstLink) return null;

    // `![a [b](url)` is an image, but `Wow![1] See [docs](url)` is text with a link
    const isUnclosed = state.md.helpers.parseLinkLabel(state, start + 1, false) < 0;
    return isUnclosed || isWholeLine(state, firstLink.end) ? firstLink : null;
};

const imgBracketsPlugin = (md) => {
    md.inline.ruler.after('image', 'image_brackets', (state, silent) => {
        if (!state.src.startsWith('![', state.pos)) return false;

        const image = findImage(state);
        if (!image) return false;

        if (!silent) {
            const content = state.src.slice(state.pos + 2, image.labelEnd);
            const children = [];
            md.inline.parse(content, md, state.env, children);

            const token = state.push('image', 'img', 0);
            token.attrs = [['src', image.href], ['alt', '']];
            if (image.title) token.attrs.push(['title', image.title]);
            token.children = children;
            token.content = content;
        }

        state.pos = image.end;
        return true;
    });
};

export default imgBracketsPlugin;
