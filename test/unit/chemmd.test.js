import SoMarkDown from '../../src/index.js';

const render = (markdown, config) => new SoMarkDown(config).render(markdown).trim();
const block = (source) => `<pre><code class="language-chemmd">${source}\n</code></pre>`;

describe('Source of chemical structures', () => {
    test('is kept as it was written', () => {
        expect(render('<chemmd>\ngraph LR\n    A---B\n\n---\n    C **D**\n</chemmd>\n正文')).toBe(
            `${block('graph LR\n    A---B\n\n---\n    C **D**')}\n<p>正文</p>`);
    });

    test('is kept in a line of text', () => {
        expect(render('见 <chemmd>graph LR\n    A --- *B*</chemmd>。')).toBe(
            '<p>见 <code class="chemmd">graph LR\n    A --- *B*</code>。</p>');
    });

    test('is decoded in table cells', () => {
        const html = render('<table><tr><td><chemmd>graph LR<br>    A--&gt;B &amp; C</chemmd></td>'
            + '<td>见 <chemmd>A<br>    &lt;B</chemmd></td></tr></table>');

        expect(html).toContain(block('graph LR\n    A--&gt;B &amp; C'));
        expect(html).toContain('<code class="chemmd">A\n    &lt;B</code>');
    });

    test('is not decoded elsewhere', () => {
        expect(render('<chemmd>A&lt;B<br></chemmd>')).toBe(block('A&amp;lt;B&lt;br&gt;'));
    });

    test('is shown while the document is still being written', () => {
        expect(render('<chemmd>\ngraph LR')).toBe(block('graph LR'));
    });

    test('has a line number', () => {
        expect(render('正文\n\n<chemmd>\nA\n</chemmd>', { lineNumbers: { enable: true } })).toContain('<pre data-line="2" class="line">');
    });
});
