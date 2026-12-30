import { parseHTML } from 'linkedom';
import SoMarkDown from '../../src/index.js';

const render = (markdown, config) => new SoMarkDown(config).render(markdown).trim();
const documentFor = (markdown, config) => parseHTML(`<div>${render(markdown, config)}</div>`).document;
const cell = (content) => documentFor(`<table><tr><td>${content}</td></tr></table>`).querySelector('td');

describe('Handwriting', () => {
    test.each([
        ['姓名：<hw>张三</hw>。', '姓名：<span class="handwriting">张三</span>。'],
        ['<hw>**甲**<s>A</s>B</hw>', '<span class="handwriting"><strong>甲</strong><s>A</s>B</span>'],
        ['<s>A</s><hw>B</hw>', '<s>A</s><span class="handwriting">B</span>'],
        ['<u><hw>答案</hw></u>', '<u><span class="handwriting">答案</span></u>'],
        ['<hw>甲█乙</hw>', '<span class="handwriting">甲█乙</span>'],
        ['<HW data-id="1" onclick="x()">甲</HW>', '<span class="handwriting" data-id="1">甲</span>'],
        ['<hw>`</hw>`</hw>', '<span class="handwriting"><code>&lt;/hw&gt;</code></span>'],
        ['<hw>甲<hw>乙</hw>丙</hw>', '<span class="handwriting">甲<span class="handwriting">乙</span>丙</span>']
    ])('%s', (markdown, html) => {
        expect(render(markdown)).toBe(`<p>${html}</p>`);
    });

    test('can contain formulas', () => {
        expect(documentFor('<hw>$x<1$</hw>').querySelector('.handwriting annotation').textContent).toBe('x<1');
    });

    test('works in headings, list items and table cells', () => {
        const document = documentFor('# <hw>标题</hw>\n\n- <hw>内容</hw>');

        expect(document.querySelector('h1').id).toBe(encodeURIComponent('标题'));
        expect(document.querySelector('h1 > .handwriting').textContent).toBe('标题');
        expect(document.querySelector('li > .handwriting').textContent).toBe('内容');
        expect(cell('<hw>85</hw>').querySelector('.handwriting').textContent).toBe('85');
    });

    test('needs a closing tag, and is not read in code', () => {
        expect(render('甲<hw>乙')).toBe('<p>甲<hw>乙</p>');
        expect(render('`<hw>甲</hw>`')).toBe('<p><code>&lt;hw&gt;甲&lt;/hw&gt;</code></p>');
        expect(render('甲<hwx>乙</hwx>')).toBe('<p>甲<hwx>乙</hwx></p>');
    });

    test('does not mix with emphasis that ends inside it', () => {
        expect(render('**甲<hw>乙**丙</hw>')).toBe('<p>**甲<span class="handwriting">乙**丙</span></p>');
    });

    test('can have paragraphs when the tags are on lines of their own', () => {
        expect(render('<hw>\n甲\n\n乙\n</hw>')).toBe('<div class="handwriting">\n<p>甲</p>\n<p>乙</p>\n</div>');
    });
});

describe('Handwritten displayed formulas', () => {
    test.each([
        ['<hw>$$x=1$$</hw>', null],
        ['<hw>$$\nx=1\n$$</hw>', null],
        ['<hw>\n$$x=1$$\n</hw>', null],
        ['<hw>$$x=1$$(1)</hw>', '(1)']
    ])('%j is handwritten as a whole', (markdown, number) => {
        const block = documentFor(markdown).querySelector('p.katex-block');

        expect(block.classList.contains('handwriting')).toBe(true);
        expect(block.querySelector('annotation').textContent.trim()).toBe('x=1');
        expect(block.querySelector('.equation-number')?.textContent ?? null).toBe(number);
    });

    test('can have a printed number', () => {
        const block = documentFor('<hw>$$x=1$$</hw>......(2)').querySelector('p.numbered-equation');

        expect(block.classList.contains('handwriting')).toBe(false);
        expect(block.querySelector('.equation-body.handwriting .katex')).not.toBeNull();
        expect(block.querySelector('.equation-number').textContent).toBe('......(2)');
    });

    test('are separate from other text after them', () => {
        const document = documentFor('<hw>$$x=1$$</hw> 其中\n\n下一段');

        expect(Array.from(document.querySelectorAll('p')).slice(1).map(p => p.textContent)).toEqual(['其中', '下一段']);
    });

    test('are not paragraphs inside a paragraph', () => {
        const document = documentFor('答：<hw>$$x=1$$</hw> 完');

        expect(document.querySelectorAll('p')).toHaveLength(1);
        expect(document.querySelector('p > .handwriting > span.katex-block')).not.toBeNull();
    });
});

describe('Unclear text', () => {
    test('keeps its position', () => {
        expect(render('温度为<unclear data-bbox="1,2,3,4"></unclear>℃')).toBe(
            '<p>温度为<span class="unclear" data-bbox="1,2,3,4"></span>℃</p>');
        expect(render('<hw>甲<unclear></unclear></hw>')).toBe(
            '<p><span class="handwriting">甲<span class="unclear"></span></span></p>');
        expect(render('<unclear></unclear>')).toBe('<p><span class="unclear"></span></p>');
    });
});

describe('Footnotes', () => {
    test('are Markdown and can have empty lines', () => {
        expect(render('<footnote>1 **甲**\n\n乙</footnote>\n<footnote>2 丙</footnote>\n正文')).toBe([
            '<div class="footnote">', '<p>1 <strong>甲</strong></p>', '<p>乙</p>', '</div>',
            '<div class="footnote">', '<p>2 丙</p>', '</div>', '<p>正文</p>'
        ].join('\n'));
    });

    test('can follow a paragraph directly or be part of it', () => {
        expect(render('正文\n<footnote>1 甲</footnote>')).toBe(
            '<p>正文</p>\n<div class="footnote">\n<p>1 甲</p>\n</div>');
        expect(render('正文<footnote>1 甲</footnote>')).toBe('<p>正文<span class="footnote">1 甲</span></p>');
    });

    test('do not swallow the document without a closing tag', () => {
        expect(render('<footnote>1 甲\n\n乙')).toBe('<p><footnote>1 甲</p>\n<p>乙</p>');
    });
});

describe('Stamps', () => {
    test('show every line on its own', () => {
        expect(render('<stamp>某某公司\n\n1. 合同**专用**章\n- 甲</stamp>')).toBe([
            '<div class="stamp">', '<p>某某公司</p>', '<p>1. 合同<strong>专用</strong>章</p>', '<p>- 甲</p>', '</div>'
        ].join('\n'));
        expect(render('盖章：<stamp>甲\n乙</stamp>')).toBe('<p>盖章：<span class="stamp">甲<br>\n乙</span></p>');
    });

    test('work in table cells', () => {
        expect(cell('<stamp>甲<br>乙</stamp>').querySelector('div.stamp > p').innerHTML).toBe('甲<br>乙');
        expect(cell('盖章：<stamp>甲<br>乙</stamp>').querySelector('p > span.stamp').innerHTML).toBe('甲<br>乙');
    });

    test('can follow each other on a line', () => {
        expect(documentFor('<stamp>甲</stamp><stamp>乙</stamp>').querySelectorAll('div.stamp')).toHaveLength(2);
    });

    test('are kept in list items', () => {
        const document = documentFor('- 甲\n\n  <stamp>乙\n  丙</stamp>\n- 丁');

        expect(document.querySelectorAll('li')).toHaveLength(2);
        expect(document.querySelectorAll('li .stamp p')).toHaveLength(2);
    });
});

test('blocks have the line numbers of the document', () => {
    const document = documentFor([
        '<footnote>1 甲', '', '乙</footnote>', '<stamp>丙', '丁</stamp> 戊', '', '<hw>$$x$$</hw>'
    ].join('\n'), { lineNumbers: { enable: true } });
    const lines = Array.from(document.querySelectorAll('.line'), node => [node.textContent.trim().slice(0, 1), node.dataset.line]);

    expect(lines).toEqual([
        ['1', '0'], ['1', '0'], ['乙', '2'], ['丙', '3'], ['丙', '3'], ['丁', '4'], ['戊', '4'], ['x', '6']
    ]);
});
