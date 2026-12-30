import SoMarkDown from '../../src/index.js';

const render = (markdown) => new SoMarkDown().render(markdown).trim();
const items = (html) => html.match(/<li[^>]*>/g);

describe('Numbers of ordered lists', () => {
    test('are kept when some are left out', () => {
        expect(render('3. a\n5. b\n6. c')).toBe(
            '<ol start="3">\n<li>a</li>\n<li value="5">b</li>\n<li>c</li>\n</ol>');
    });

    test('still count up when they do not increase', () => {
        expect(items(render('1. a\n1. b\n1. c'))).toEqual(['<li>', '<li>', '<li>']);
        expect(items(render('57. a\n1. b'))).toEqual(['<li>', '<li>']);
    });

    test('are shown with a parenthesis when written with one', () => {
        expect(items(render('1) a\n2) b\n4) c'))).toEqual([
            '<li style="list-style-type: &quot;1) &quot;">',
            '<li style="list-style-type: &quot;2) &quot;">',
            '<li value="4" style="list-style-type: &quot;4) &quot;">'
        ]);
    });

    test('are separate in nested lists', () => {
        const html = render('1. a\n   1. b\n   3. c\n   - d\n2. e\n4. f');

        expect(items(html)).toEqual(['<li>', '<li>', '<li value="3">', '<li>', '<li>', '<li value="4">']);
    });

    test('are kept in table cells', () => {
        expect(items(render('<table><tr><td>\n1. a\n3. b\n</td></tr></table>'))).toEqual(['<li>', '<li value="3">']);
    });
});
