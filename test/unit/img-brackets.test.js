import SoMarkDown from '../../src/index.js';

describe('Image Brackets Plugin', () => {
    const render = (md, config) => new SoMarkDown(config).render(md);
    const count = (html, text) => html.split(text).length - 1;

    test.each([
        'Interval [0, 1)',
        'Interval (0, 1]',
        'a ] b',
        'a [ b',
        '[a',
        'a]b[c',
        'a ] b [ c',
        'a [[ b ] c',
        'a [b] c [d',
        'a `] b',
        'a\n[b\nc] d]'
    ])('reads an image whose description is %j', (text) => {
        const html = render(`![${text}](img.png "Hello")`);

        expect(html).toMatch(/^<div class="img-frame"/);
        expect(html).toContain('<img src="img.png"');
        expect(html).toContain(`<div class="img-result-content">${text}</div>`);
        expect(html).toContain('<div class="img-result-content">Hello</div>');
        expect(html).not.toContain('<a ');
    });

    test('reads brackets in the recognized text as well', () => {
        const html = render('![a ] b [ c](img.png "[1] x ] [ y](z)\n[ ] w")');

        expect(html).toContain('<div class="img-result-content">a ] b [ c</div>');
        expect(html).toContain('<div class="img-result-content">[1] x ] [ y](z)\n[ ] w</div>');
    });

    test('shows the same as escaped brackets', () => {
        const results = md => render(md).match(/<details[\s\S]*<\/details>/)[0];

        expect(results('![a ] b [ c](img.png "x")')).toBe(results('![a \\] b \\[ c](img.png "x")'));
    });

    test('reads every image', () => {
        const html = render('![a [ b](1.png)\n\n![c ] d](2.png)\n\n![e](3.png)');

        expect(count(html, 'class="img-frame"')).toBe(3);
    });

    test('keeps images on the same line apart', () => {
        const html = render('![a ] b](1.png) and ![c [ d](2.png), ![e](3.png)');

        expect(html).toBe(
            '<p><img src="1.png" alt="a ] b"> and <img src="2.png" alt="c [ d">, <img src="3.png" alt="e"></p>\n'
        );
    });

    test.each([
        ['with a caption', image => `: Figure [1\n\n${image}`],
        ['in a loose list', image => `- ${image}\n\n- Text`],
        ['in a blockquote', image => `> ${image}`],
        ['in an HTML table', image => `<table><tr><td>${image}</td></tr></table>`]
    ])('reads images %s', (_, wrap) => {
        const html = render(wrap('![a ] b [ c](img.png "x")'));

        expect(count(html, 'img-frame')).toBe(1);
        expect(html).toContain('<div class="img-result-content">a ] b [ c</div>');
    });

    test('reads images in links and Markdown tables', () => {
        expect(render('[![a ] b](img.png)](url)')).toBe('<p><a href="url"><img src="img.png" alt="a ] b"></a></p>\n');
        expect(render('| h |\n|---|\n| ![a [ b](img.png) |')).toContain('<td><img src="img.png" alt="a [ b"></td>');
    });

    test('works without image frames', () => {
        expect(render('![a [ b](img.png "x")', { imgDescEnabled: false })).toBe(
            '<p><img src="img.png" alt="a [ b" title="x"></p>\n'
        );
    });

    test.each([
        ['links after an exclamation mark', 'Wow![1] See [docs](url)', '<p>Wow![1] See <a href="url">docs</a></p>\n'],
        ['images after brackets', '![todo] ![a](img.png)', '<p>![todo] <img src="img.png" alt="a"></p>\n'],
        ['escaped images', '!\\[a [b](url)', '<p>![a <a href="url">b</a></p>\n'],
        ['text without an address', '![a ] b]() ![c ] d](x y)', '<p>![a ] b]() ![c ] d](x y)</p>\n'],
        ['unsafe addresses', '![a ] b](javascript:alert(1))', '<p>![a ] b](javascript:alert(1))</p>\n'],
        ['code', '`![a ] b](img.png)`', '<p><code>![a ] b](img.png)</code></p>\n']
    ])('does not change %s', (_, md, html) => {
        expect(render(md)).toBe(html);
    });
});
