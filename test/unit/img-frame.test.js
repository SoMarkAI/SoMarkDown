import SoMarkDown from '../../src/index.js';

describe('Image Frame Plugin', () => {
    const render = (md, config) => new SoMarkDown(config).render(md);
    const result = (type, label, content) => (
        `<details class="img-result" data-img-result="${type}" open><summary>${label}</summary>` +
        `<div class="img-result-content">${content}</div></details>`
    );

    test('shows the image understanding below the image', () => {
        expect(render('![A cat](img.png)')).toBe(
            '<div class="img-frame" data-label="图片解析"><img src="img.png" alt="A cat">' +
            `${result('understanding', '图片理解', 'A cat')}\n</div>\n`
        );
    });

    test('shows the text recognized in the image after the understanding', () => {
        const html = render('![A cat](img.png "Hello World")');

        expect(html).toContain(
            `${result('understanding', '图片理解', 'A cat')}\n${result('ocr', '图内文字识别', 'Hello World')}`
        );
        expect(html).not.toContain('title=');
    });

    test('shows only the recognized text when there is no understanding', () => {
        const html = render('![](img.png "Hello")');

        expect(html).toContain(result('ocr', '图内文字识别', 'Hello'));
        expect(html).not.toContain('data-img-result="understanding"');
    });

    test('does not add a frame when there are no results', () => {
        expect(render('![](img.png)')).toBe('<p><img src="img.png" alt=""></p>\n');
    });

    test.each([
        ['below', '![A cat](img.png "Hello")\n\n: Figure 1'],
        ['above', ': Figure 1\n\n![A cat](img.png "Hello")']
    ])('shows the results after the caption written %s the image', (_, md) => {
        const html = render(md);

        expect(html).toMatch(/^<figure class="img-frame" data-label="图片解析">/);
        expect(html).toMatch(/<\/figcaption>\s*<details[^>]*"understanding"[\s\S]*<details[^>]*"ocr"[\s\S]*<\/details>\s*<\/figure>\s*$/);
    });

    test('shows the results as plain text', () => {
        const html = render('![\\[1\\] a < b \\\\alpha](img.png "say \\"hi\\" <b>x</b>")');

        expect(html).toContain('<div class="img-result-content">[1] a &lt; b \\alpha</div>');
        expect(html).toContain('<div class="img-result-content">say &quot;hi&quot; &lt;b&gt;x&lt;/b&gt;</div>');
    });

    test('uses custom labels and keeps the other defaults', () => {
        const html = render('![A cat](img.png "Hello")', {
            imgDescLabels: { frame: 'Image "Analysis"', ocr: 'Image OCR' }
        });

        expect(html).toContain('data-label="Image &quot;Analysis&quot;"');
        expect(html).toContain('<summary>图片理解</summary>');
        expect(html).toContain('<summary>Image OCR</summary>');
    });

    test('keeps the source line of the image', () => {
        const html = render('Text\n\n![A cat](img.png)', { lineNumbers: { enable: true } });

        expect(html).toContain('<div class="img-frame line" data-label="图片解析" data-line="2">');
    });

    test('adds a frame to every image', () => {
        expect(render('![a](1.png)\n\n![b](2.png)\n\n> ![c](3.png)').match(/class="img-frame"/g)).toHaveLength(3);
    });

    test.each([
        ['an image', '![A cat](img.png "Hello")'],
        ['an image with a caption', ': Figure 1\n\n![A cat](img.png "Hello")'],
        ['an image in a nested table', '<table><tr><td>![A cat](img.png "Hello")</td></tr></table>']
    ])('shows the results once for %s in an HTML table', (_, content) => {
        const html = render(`<table><tr><td>\n\n${content}\n\n</td></tr></table>`);

        expect(html.match(/data-img-result="understanding"/g)).toHaveLength(1);
        expect(html.match(/data-img-result="ocr"/g)).toHaveLength(1);
        expect(html).toContain('class="img-frame"');
    });

    test.each([
        ['images with text around them', 'Some text ![alt](img.png "title") more text'],
        ['images in tight lists', '- ![alt](img.png "title")']
    ])('does not change %s', (_, md) => {
        const html = render(md);

        expect(html).not.toContain('img-frame');
        expect(html).not.toContain('<details');
        expect(html).toContain('<img src="img.png" alt="alt" title="title">');
    });

    test('does not change images when disabled', () => {
        expect(render('![alt](img.png "title")', { imgDescEnabled: false })).toBe(
            '<p><img src="img.png" alt="alt" title="title"></p>\n'
        );
    });

    describe('<img> tags', () => {
        const lines = { lineNumbers: { enable: true } };

        test.each([
            ['alone', image => image],
            ['with a caption above', image => `: Figure 1\n\n${image}`],
            ['with a caption below', image => `${image}\n\n: Figure 1`],
            ['in a blockquote', image => `> ${image}`],
            ['in a loose list', image => `- ${image}\n\n- Text`],
            ['in a tight list', image => `- ${image}\n- Text`],
            ['in an HTML table', image => `<table><tr><td>\n\n${image}\n\n</td></tr></table>`]
        ])('are shown like Markdown images %s', (_, wrap) => {
            const html = render(wrap('<img src="img.png" alt="A cat" title="Hello">'), lines);

            expect(html).toBe(render(wrap('![A cat](img.png "Hello")'), lines));
        });

        test('keep their other attributes', () => {
            const html = render('<img data-bbox="[10, 20, 300, 400]" src="a.png?x=1&amp;y=2" alt="A cat" title="Hello" width=200 hidden />');

            expect(html).toContain(
                '<img data-bbox="[10, 20, 300, 400]" src="a.png?x=1&amp;y=2" alt="A cat" width="200" hidden="">'
            );
            expect(html).toContain(result('ocr', '图内文字识别', 'Hello'));
        });

        test('show only the results they have', () => {
            const html = render('<img src="img.png" title="Hello">');

            expect(html).toContain(result('ocr', '图内文字识别', 'Hello'));
            expect(html).not.toContain('data-img-result="understanding"');
        });

        test('show the results as plain text', () => {
            const html = render('<img src="img.png" alt="$a < b$ and \\[1\\] **x**" title=\'&lt;b&gt; "hi" &amp;amp; $$x$$\'>');

            expect(html).toContain('<div class="img-result-content">$a &lt; b$ and \\[1\\] **x**</div>');
            expect(html).toContain('<div class="img-result-content">&lt;b&gt; &quot;hi&quot; &amp;amp; $$x$$</div>');
            expect(html).not.toContain('katex');
        });

        test('can span several lines', () => {
            const html = render('Text\n\n<img\n  src="img.png"\n  alt="A cat"\n  title="Line 1\nLine 2&#10;&#10;Line 3"\n>\n\nMore', lines);

            expect(html).toContain('<div class="img-frame line" data-label="图片解析" data-line="2">');
            expect(html).toContain(result('ocr', '图内文字识别', 'Line 1\nLine 2\n\nLine 3'));
            expect(html).toContain('data-line="9" class="line">More</p>');
        });

        test.each([
            ['without results', '<img src="img.png" alt="" data-bbox="1,2,3,4">'],
            ['followed by text', '<img src="img.png" alt="A cat">\nText'],
            ['inside other HTML', '<div>\n<img src="img.png" alt="A cat">\n</div>']
        ])('are not changed %s', (_, html) => {
            expect(render(html)).toBe(html);
        });

        test('are not changed when disabled', () => {
            const html = '<img src="img.png" alt="A cat" title="Hello">';

            expect(render(html, { imgDescEnabled: false })).toBe(html);
        });

        test('are not read when HTML is disabled', () => {
            expect(render('<img src="img.png" alt="A cat">', { html: false })).not.toContain('<img');
        });
    });
});
