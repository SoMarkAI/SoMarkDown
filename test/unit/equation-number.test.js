import { parseHTML } from 'linkedom';
import SoMarkDown from '../../src/index.js';

const documentFor = (markdown, config) => (
    parseHTML(`<div>${new SoMarkDown(config).render(markdown)}</div>`).document
);
const formula = (document) => document.querySelector('annotation[encoding="application/x-tex"]').textContent.trim();

describe('Equation numbers', () => {
    test.each([
        ['$$x=1$$(1)', '(1)', false],
        ['$$x=1$$ (2-3)', '(2-3)', false],
        ['$$x=1$$（4）', '（4）', false],
        ['$$x=1$$......(5)', '(5)', true],
        ['$$x=1$$......6', '6', true],
        ['$$\nx=1\n$$(7)', '(7)', false],
        ['$$\nx=1$$......(8)', '(8)', true],
        ["$$x=1$$(9')", "(9')", false]
    ])('%j', (markdown, number, hasLeader) => {
        const document = documentFor(`${markdown}\n\nNext paragraph`);
        const block = document.querySelector('p.katex-block.numbered-equation');

        expect(formula(document)).toBe('x=1');
        expect(document.querySelector('.katex-error')).toBeNull();
        expect(block.querySelector('.equation-number').lastElementChild.textContent).toBe(number);
        expect(Boolean(block.querySelector('.equation-leader'))).toBe(hasLeader);
        expect(block.nextElementSibling.textContent).toBe('Next paragraph');
    });

    test('keep the formulas after them separate', () => {
        const document = documentFor('$$x=1$$(1)\n\nText\n\n$$y=2$$(2)\n\nEnd');

        expect(Array.from(document.querySelectorAll('.equation-number'), node => node.textContent)).toEqual(['(1)', '(2)']);
        expect(document.querySelectorAll('p')).toHaveLength(4);
    });

    test('work in list items and table cells', () => {
        expect(documentFor('1. Text\n\n   $$x=1$$(1)').querySelector('li .equation-number').textContent).toBe('(1)');
        expect(documentFor('<table><tr><td>$$x<1$$(1)</td></tr></table>').querySelector('td .equation-number').textContent)
            .toBe('(1)');
    });

    test('are shown next to formulas with errors', () => {
        const document = documentFor('$$\\frac{1$$(1)');

        expect(document.querySelector('.numbered-equation .katex-error')).not.toBeNull();
        expect(document.querySelector('.equation-number').textContent).toBe('(1)');
    });

    test('are not needed', () => {
        const html = new SoMarkDown().render('$$x=1$$');

        expect(html).toMatch(/^<p class="katex-block"><span class="katex-display">/);
        expect(html).not.toContain('equation-number');
    });
});

describe('Text after a displayed formula', () => {
    test.each([
        ['$$x=1$$ 其中 **x** 为数', 0],
        ['$$\nx=1\n$$ 其中 **x** 为数', 2]
    ])('is a paragraph of its own: %j', (markdown, line) => {
        const document = documentFor(`${markdown}\n\nNext`, { lineNumbers: { enable: true } });
        const [block, text, next] = document.querySelectorAll('p');

        expect(formula(document)).toBe('x=1');
        expect(block.getAttribute('data-line')).toBe('0');
        expect(text.innerHTML).toBe('其中 <strong>x</strong> 为数');
        expect(text.getAttribute('data-line')).toBe(String(line));
        expect(next.textContent).toBe('Next');
    });

    test('keeps the part of the formula on its last line', () => {
        const document = documentFor('Text\n\n$$\nx=1 \\\\\ny=2$$ end');

        expect(formula(document)).toBe('x=1 \\\\\ny=2');
        expect(document.querySelectorAll('p')).toHaveLength(3);
    });

    test('does not change formulas in the middle of a line', () => {
        const document = documentFor('$$a$$ and $$b$$');

        expect(document.querySelectorAll('.katex-display')).toHaveLength(2);
    });
});
