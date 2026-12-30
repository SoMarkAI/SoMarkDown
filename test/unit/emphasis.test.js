import SoMarkDown from '../../src/index.js';

const render = (markdown) => new SoMarkDown().render(markdown).trim();

describe('Emphasis next to Chinese punctuation', () => {
    test.each([
        ['这是**重点：**后面的文字', '这是<strong>重点：</strong>后面的文字'],
        ['见**“甲”**一节，**注意：**请', '见<strong>“甲”</strong>一节，<strong>注意：</strong>请'],
        ['答案**<u>甲</u>**乙', '答案<strong><u>甲</u></strong>乙'],
        ['这是*（重点）*后面', '这是<em>（重点）</em>后面'],
        ['这是==重点：==后面', '这是<mark>重点：</mark>后面'],
        ['这是~~重点：~~后面', '这是<s>重点：</s>后面']
    ])('%s', (markdown, html) => {
        expect(render(markdown)).toBe(`<p>${html}</p>`);
    });

    test('other text follows CommonMark', () => {
        expect(render('a**"b"**c')).toBe('<p>a**&quot;b&quot;**c</p>');
        expect(render('2 * 3 * 4')).toBe('<p>2 * 3 * 4</p>');
        expect(render('user_name_x')).toBe('<p>user_name_x</p>');
    });
});

describe('Superscript and subscript', () => {
    test('can be written with marks or tags', () => {
        const html = '<p>x<sup>2</sup> H<sub>2</sub>O</p>';

        expect(render('x^2^ H~2~O')).toBe(html);
        expect(render('x<sup>2</sup> H<sub>2</sub>O')).toBe(html);
    });

    test('tags can contain spaces and other syntax', () => {
        expect(render('x<sup>a **b**</sup>')).toBe('<p>x<sup>a <strong>b</strong></sup></p>');
        expect(render('<sub>a</sub> b')).toBe('<p><sub>a</sub> b</p>');
        expect(render('<table><tr><td>x<sup>2</sup></td></tr></table>')).toContain('<p>x<sup>2</sup></p>');
    });
});

describe('Typographic replacements', () => {
    const text = '选项(C) ...... "a" 5\'-AUG--GCC-3\' +-1 (((....)))';

    test('are off by default, so that the text stays as it was written', () => {
        expect(render(text)).toBe(`<p>${text.replaceAll('"', '&quot;')}</p>`);
    });

    test('can be turned on', () => {
        expect(new SoMarkDown({ typographer: true }).render('(c) ...').trim()).toBe('<p>© …</p>');
    });
});
