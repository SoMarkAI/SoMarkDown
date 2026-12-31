import { parseHTML } from 'linkedom';
import SoMarkDown from '../../src/index.js';

const render = (markdown, config) => new SoMarkDown(config).render(markdown).trim();
const documentFor = markdown => parseHTML(`<div>${render(markdown)}</div>`).document;
const shapesIn = markdown => Array.from(documentFor(markdown).querySelectorAll('.blank'), ({ className }) => (
    className.replace('blank blank-', '')
));
const cell = content => `<table><tr><td>${content}</td></tr></table>`;

describe('<blank>', () => {
    test.each([
        ['首都是<blank></blank>。', '首都是<span class="blank blank-line"></span>。'],
        ['首都是<blank><hw>北京</hw></blank>。',
            '首都是<span class="blank blank-line"><span class="handwriting">北京</span></span>。'],
        ['<blank><hw><s>上海</s>北京</hw></blank>',
            '<span class="blank blank-line"><span class="handwriting"><s>上海</s>北京</span></span>'],
        ['<blank><hw><unclear></unclear></hw></blank>',
            '<span class="blank blank-line"><span class="handwriting"><span class="unclear"></span></span></span>'],
        ['<blank>**甲**</blank>', '<span class="blank blank-line"><strong>甲</strong></span>'],
        ['<BLANK data-bbox="1,2,3,4" onclick="x()"></BLANK>',
            '<span class="blank blank-line" data-bbox="1,2,3,4"></span>']
    ])('%s', (markdown, html) => {
        expect(render(markdown)).toBe(`<p>${html}</p>`);
    });

    test.each([' ', '　', '&nbsp;', '\n'])('is empty when it contains only spaces: %j', (spaces) => {
        expect(render(`甲<blank>${spaces}</blank>`)).toBe('<p>甲<span class="blank blank-line"></span></p>');
        expect(documentFor(cell(`<blank>${spaces}</blank>`)).querySelector('.blank').childNodes).toHaveLength(0);
    });

    test('can contain formulas', () => {
        expect(documentFor('<blank><hw>$x<1$</hw></blank>').querySelector('.blank annotation').textContent).toBe('x<1');
    });

    test('can start and end on lines of their own', () => {
        expect(render('<blank>\n<hw>甲</hw>\n</blank>')).toBe(
            '<p><span class="blank blank-line">\n<span class="handwriting">甲</span>\n</span></p>');
    });

    test('needs a closing tag, and is not read in code', () => {
        expect(render('甲<blank>乙')).toBe('<p>甲<blank>乙</p>');
        expect(render('`<blank></blank>`')).toBe('<p><code>&lt;blank&gt;&lt;/blank&gt;</code></p>');
    });
});

describe('The shape of a blank', () => {
    test.each(['line', 'none', 'box', 'circle', 'grid'])('can be %s', (shape) => {
        expect(shapesIn(`3<blank shape="${shape}"></blank>5`)).toEqual([shape]);
        expect(shapesIn(`(<blank data-id="1" shape='${shape}'></blank>)`)).toEqual([shape]);
        expect(shapesIn(cell(`<blank shape="${shape}"></blank>`))).toEqual([shape]);
    });

    test('is the default one when the name is unknown', () => {
        expect(shapesIn('3<blank shape="star"></blank>5（<blank shape="star"></blank>）')).toEqual(['line', 'none']);
        expect(shapesIn('3<blank data-shape="box"></blank>5')).toEqual(['line']);
    });

    test.each([
        '（<blank></blank>）', '(<blank></blank>)', '[<blank></blank>]', '［<blank></blank>］', '【<blank></blank>】',
        '〔<blank></blank>〕', '{<blank></blank>}', '(<blank><hw>B</hw></blank>）', '（　<blank></blank> ）', '\\[<blank></blank>\\]'
    ])('has no line between brackets: %s', (markdown) => {
        expect(shapesIn(`答案${markdown}。`)).toEqual(['none']);
    });

    test.each([
        ['《<blank></blank>》', ['line']],
        ['“<blank></blank>”', ['line']],
        ['（<blank></blank>，<blank></blank>）', ['line', 'line']],
        ['（<blank></blank>cm）', ['line']],
        ['（<blank></blank>】', ['line']]
    ])('is a line elsewhere: %s', (markdown, shapes) => {
        expect(shapesIn(markdown)).toEqual(shapes);
    });

    test('has no line when the blank fills a table cell', () => {
        expect(shapesIn(cell('<blank></blank>'))).toEqual(['none']);
        expect(shapesIn(cell(' <blank><hw>甲</hw></blank> '))).toEqual(['none']);
        expect(shapesIn('| 甲 |\n|---|\n| <blank></blank> |\n| <blank></blank> 元 |')).toEqual(['none', 'line']);
        expect(shapesIn(cell('<blank></blank> 元'))).toEqual(['line']);
        expect(shapesIn(cell('<blank></blank><br><blank></blank>'))).toEqual(['line', 'line']);
        expect(shapesIn(cell('<blank></blank>\n\n<blank></blank>'))).toEqual(['line', 'line']);
        expect(shapesIn('<blank></blank>')).toEqual(['line']);
    });
});

describe('The cells of a grid', () => {
    const cellsOf = markdown => Array.from(documentFor(markdown).querySelectorAll('.blank-cell'));

    test('contain one character each', () => {
        expect(render('<blank shape="grid"><hw>春天</hw></blank>')).toBe('<p><span class="blank blank-grid">' +
            '<span class="handwriting"><span class="blank-cell">春</span><span class="blank-cell">天</span></span></span></p>');
        expect(cellsOf('<blank shape="grid">2 0𠮷</blank>').map(node => node.textContent)).toEqual(['2', '0', '𠮷']);
        expect(cellsOf(cell('<blank shape="grid">春天</blank>'))).toHaveLength(2);
    });

    test('can contain formulas, corrections and unclear characters', () => {
        const cells = cellsOf('<blank shape="grid"><hw>$5$<s>大</s><unclear></unclear></hw></blank>甲');

        expect(cells).toHaveLength(3);
        expect(cells[0].querySelector('.katex')).not.toBeNull();
        expect(cells[1].parentNode.localName).toBe('s');
        expect(cells[2].firstElementChild.className).toBe('unclear');
    });
});

describe('Square brackets around a blank', () => {
    test('are not a link', () => {
        expect(render('[<blank></blank>](2分)')).toBe('<p>[<span class="blank blank-none"></span>](2分)</p>');
        expect(render('[ <blank><hw>B</hw></blank> ](2)')).not.toContain('<a');
        expect(render('[<blank></blank>]: 2分')).toBe('<p>[<span class="blank blank-none"></span>]: 2分</p>');
    });

    test('do not change other links', () => {
        expect(render('[`<blank>` 标签](https://somark.ai)')).toBe(
            '<p><a href="https://somark.ai"><code>&lt;blank&gt;</code> 标签</a></p>');
        expect(render('[<blank></blank> 说明](https://somark.ai)')).toContain('<a href="https://somark.ai">');
    });
});

describe('\\blank in formulas', () => {
    const blankIn = (markdown) => {
        const document = documentFor(markdown);
        expect(document.querySelector('.katex-error')).toBeNull();
        return Array.from(document.querySelectorAll('.formula-blank'), ({ className }) => (
            className.match(/formula-blank-(\w+)/)[1]
        ));
    };

    test.each([
        ['$\\frac{\\blank{}}{5}$', ['line']],
        ['$\\frac{\\blank{3}}{5}$', ['line']],
        ['$\\blank{\\alpha x}+\\blank 3$', ['line', 'line']],
        ['$\\frac{(\\blank{})}{5}$', ['none']],
        ['$\\left( \\ \\blank{\\frac12}\\ \\right)$', ['none']],
        ['$\\{\\blank{}\\}$', ['none']],
        ['$(\\blank{},3)$', ['line']],
        ['$3\\blank[circle]{}5=\\blank[box]{8}$', ['circle', 'box']],
        ['$(\\blank[line]{})$', ['line']],
        ['$\\blank[star]{}$', ['line']],
        ['$\\ce{2H2 + \\blank{} -> 2H2O}$', ['line']],
        ['$\\blank{\\smiles{CCO}}$', ['line']],
        ['$$\\blank{x}$$', ['line']]
    ])('%s', (markdown, shapes) => {
        expect(blankIn(markdown)).toEqual(shapes);
    });

    test('keeps the answer', () => {
        const answer = documentFor('$\\blank{\\alpha x^2}$').querySelector('.formula-blank').textContent;
        expect(answer).toContain('αx2');
    });

    test('can be replaced with a macro of the page', () => {
        expect(render('$\\blank{3}$', { katex: { macros: { '\\blank': '[#1]' } } })).not.toContain('formula-blank');
    });
});
