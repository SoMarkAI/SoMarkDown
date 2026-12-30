import SoMarkDown from '../../src/index.js';

const render = (markdown) => new SoMarkDown().render(markdown).trim();

describe('Blanks to fill in', () => {
    test.each([
        ['two blanks around text', '_____是首都，最大的城市是_____。'],
        ['blanks in parentheses', '填空（_____）与（_____）'],
        ['more than 5 underscores', 'Name: ________, date: ________.']
    ])('%s are kept as they are', (_description, markdown) => {
        expect(render(markdown)).toBe(`<p>${markdown}</p>`);
    });

    test('work with an escaped first underscore', () => {
        expect(render('\\_____是首都，最大的城市是\\_____。')).toBe('<p>_____是首都，最大的城市是_____。</p>');
        expect(render('\\_____')).toBe('<p>_____</p>');
    });

    test('can stand alone in list items', () => {
        expect(render('1. _____\n2. _____')).toBe('<ol>\n<li>_____</li>\n<li>_____</li>\n</ol>');
        expect(render('- text\n\n  _____')).not.toContain('<hr>');
    });

    test.each(['_____', '\\_____'])('can stand alone in table cells: %s', (blank) => {
        const html = render(`<table><tr><td>${blank}</td><td>${blank}<br>${blank}</td></tr></table>`);

        expect(html).not.toMatch(/<hr>|<em>|<strong>/);
        expect(html).toContain('<p>_____</p>');
        expect(html).toContain('<p>_____<br>_____</p>');
    });

    test('are horizontal rules on a line of their own elsewhere', () => {
        expect(render('_____')).toBe('<hr>');
        expect(render('1. text\n_____')).toBe('<ol>\n<li>text</li>\n</ol>\n<hr>');
        expect(render('<table><tr><td>1</td></tr></table>\n\n_____')).toMatch(/<hr>$/);
    });

    test('do not change other uses of underscores', () => {
        expect(render('_a_ __b__ ___c___')).toBe(
            '<p><em>a</em> <strong>b</strong> <em><strong>c</strong></em></p>');
        expect(render('1. ___')).toBe('<ol>\n<li>\n<hr>\n</li>\n</ol>');
        expect(render('`_____`')).toBe('<p><code>_____</code></p>');
    });
});
