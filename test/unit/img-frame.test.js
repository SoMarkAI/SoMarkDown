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
});
