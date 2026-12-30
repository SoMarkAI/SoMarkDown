import SoMarkDown from '../../src/index.js';

const render = (markdown) => new SoMarkDown().render(markdown).trim();
const empty = '<input type="checkbox" class="checkbox" disabled="">';
const checked = '<input type="checkbox" class="checkbox" disabled="" checked="">';

describe('Checkboxes', () => {
    test('replace the bullets of list items', () => {
        expect(render('- [ ] a\n- [x] b\n- [X] c\n- d')).toBe([
            '<ul>', `<li class="checkbox-item">${empty} a</li>`, `<li class="checkbox-item">${checked} b</li>`,
            `<li class="checkbox-item">${checked} c</li>`, '<li>d</li>', '</ul>'
        ].join('\n'));
        expect(render('1. [x] a')).toBe(`<ol>\n<li>${checked} a</li>\n</ol>`);
    });

    test('work anywhere in a text', () => {
        expect(render('性别：[x] 男 [ ]女')).toBe(`<p>性别：${checked} 男 ${empty}女</p>`);
        expect(render('<table><tr><td>[x] 是 [ ] 否</td></tr></table>')).toContain(`<p>${checked} 是 ${empty} 否</p>`);
        expect(render('[x]: 男')).toBe(`<p>${checked}: 男</p>`);
    });

    test('are not mixed up with links, code and escaped text', () => {
        expect(render('[x](https://somark.ai)')).toBe('<p><a href="https://somark.ai">x</a></p>');
        expect(render('[a]\n\n[a]: https://somark.ai')).toBe('<p><a href="https://somark.ai">a</a></p>');
        expect(render('`[x]` \\[x] [y] []')).toBe('<p><code>[x]</code> [x] [y] []</p>');
    });
});
