import { jest } from '@jest/globals';
import mermaid from 'mermaid';
import SoMarkDown from '../../src/index.js';

const FLOWCHART = 'graph TD\n  A[Start] --> B{Check}\n\n  B -->|yes| C[Done]';

const asTag = source => `<mermaid>\n${source}\n</mermaid>`;
const asFence = source => `\`\`\`mermaid\n${source}\n\`\`\``;
const count = (html, text) => html.split(text).length - 1;

const createRenderer = (options = {}, config = {}) => (
    new SoMarkDown({ ...config, mermaid: { instance: mermaid, ...options } })
);

// Mermaid that has not loaded anything yet, whatever other tests have drawn before
const createUnloadedMermaid = () => {
    let loaded = false;
    return {
        prepare: jest.fn(async () => { loaded = true; }),
        renderSync: jest.fn((source, { config }) => {
            if (!loaded) throw Object.assign(new Error('Not loaded'), { code: 'NOT_LOADED' });
            return { svg: `<svg data-theme="${config.theme}"></svg>`, width: 100 };
        })
    };
};

describe('Mermaid source, without Mermaid', () => {
    const somarkdown = new SoMarkDown();

    test('keeps the source of a tag unchanged', () => {
        expect(somarkdown.render(asTag(FLOWCHART))).toBe(
            '<pre class="mermaid">graph TD\n  A[Start] --&gt; B{Check}\n\n  B --&gt;|yes| C[Done]</pre>\n'
        );
    });

    test('shows a code block as code', () => {
        expect(somarkdown.render(asFence('A-->B'))).toBe(
            '<pre><code class="language-mermaid">A--&gt;B\n</code></pre>\n'
        );
    });

    test('does not parse the source as Markdown', () => {
        const source = '---\nconfig:\n  theme: forest\n---\ngraph TD\n  A["**x** $y$ [[toc]]"] --> B\n\n# C';

        expect(somarkdown.render(asTag(source))).toBe(
            `<pre class="mermaid">${source.replace(/>/g, '&gt;').replace(/"/g, '&quot;')}</pre>\n`
        );
    });

    test.each([
        ['on one line', '<mermaid>pie "A": 1</mermaid>'],
        ['with attributes', '<mermaid data-bbox="1>2">\npie "A": 1\n</mermaid>'],
        ['in upper case', '<MERMAID>\npie "A": 1\n</MERMAID>'],
        ['with the closing tag after the source', '<mermaid>\n\npie "A": 1</mermaid>']
    ])('reads a tag %s', (_, markdown) => {
        expect(somarkdown.render(markdown)).toBe('<pre class="mermaid">pie &quot;A&quot;: 1</pre>\n');
    });

    test('ends the paragraph before a tag', () => {
        expect(somarkdown.render('Text\n<mermaid>\npie\n</mermaid>\nMore')).toBe(
            '<p>Text</p>\n<pre class="mermaid">pie</pre>\n<p>More</p>\n'
        );
    });

    test('keeps the text after a closing tag', () => {
        expect(somarkdown.render('<mermaid>pie</mermaid> and **more**')).toBe(
            '<pre class="mermaid">pie</pre>\n<p>and <strong>more</strong></p>\n'
        );
    });

    test('decodes escaped arrows, but not quotes', () => {
        expect(somarkdown.render(asTag('graph TD\nA["&quot;a&quot; &amp; b"] --&gt; B'))).toBe(
            '<pre class="mermaid">graph TD\nA[&quot;&amp;quot;a&amp;quot; &amp; b&quot;] --&gt; B</pre>\n'
        );
    });

    test('shows a tag without a closing tag as code', () => {
        expect(somarkdown.render('<mermaid>\ngraph TD\n\nA-->B')).toBe(
            '<pre><code class="language-mermaid">graph TD\n\nA--&gt;B\n</code></pre>\n'
        );
    });

    test('ignores tags of other names and tags inside a line', () => {
        expect(somarkdown.render('<mermaids>\nx\n</mermaids>')).not.toContain('class="mermaid"');
        expect(somarkdown.render('Use `<mermaid>` here')).toContain('<code>&lt;mermaid&gt;</code>');
        expect(somarkdown.render('    <mermaid>pie</mermaid>')).toContain('<pre><code>&lt;mermaid&gt;');
    });

    test.each([
        ['a list', '- item\n\n  <mermaid>\n  mindmap\n    root\n      a\n  </mermaid>\n- next'],
        ['a quote', '> <mermaid>\n> mindmap\n>   root\n>     a\n> </mermaid>']
    ])('keeps the indentation in %s', (_, markdown) => {
        expect(somarkdown.render(markdown)).toContain('<pre class="mermaid">mindmap\n  root\n    a</pre>');
    });

    test('ends with the list item it is in', () => {
        const html = somarkdown.render('- <mermaid>\n  pie\n\nText');

        expect(html).toContain('<code class="language-mermaid">pie\n</code>');
        expect(html).toContain('<p>Text</p>');
    });

    test('does not load or draw anything in renderAsync()', async () => {
        expect(await somarkdown.renderAsync(asTag(FLOWCHART))).toBe(somarkdown.render(asTag(FLOWCHART)));
    });
});

describe('Mermaid diagrams', () => {
    test('are the same for a tag and a code block', async () => {
        const somarkdown = createRenderer();
        const html = await somarkdown.renderAsync(asTag(FLOWCHART));

        expect(html).toMatch(/^<div class="mermaid-diagram"><div class="mermaid-light" style="width:\d+px"><svg /);
        expect(html).toContain('>Start</text>');
        expect(await somarkdown.renderAsync(asFence(FLOWCHART))).toBe(html);
        expect(await somarkdown.renderAsync(`~~~ Mermaid title="x"\n${FLOWCHART}\n~~~`)).toBe(html);
    });

    test.each([
        ['sequence', 'sequenceDiagram\n  Alice->>Bob: Hi'],
        ['class', 'classDiagram\n  Animal <|-- Duck'],
        ['state', 'stateDiagram-v2\n  [*] --> Still'],
        ['er', 'erDiagram\n  CUSTOMER ||--o{ ORDER : places'],
        ['gantt', 'gantt\n  dateFormat YYYY-MM-DD\n  section A\n  Task :a1, 2026-01-01, 30d'],
        ['pie', 'pie\n  "A" : 30\n  "B" : 70'],
        ['mindmap', 'mindmap\n  root((Root))\n    A\n    B']
    ])('draws a %s diagram', async (type, source) => {
        const html = await createRenderer().renderAsync(asTag(source));

        expect(count(html, `class="mermaid mermaid-${type}`)).toBe(2);
        expect(html).not.toContain('mermaid-error');
    });

    test('are shown as source until Mermaid has loaded what they need', async () => {
        const instance = createUnloadedMermaid();
        const somarkdown = createRenderer({ instance });

        expect(somarkdown.render(asTag('pie'))).toBe('<pre class="mermaid">pie</pre>\n');
        expect(somarkdown.render(asFence('pie'))).toContain('<code class="language-mermaid">pie');
        expect(await somarkdown.renderAsync(asTag('pie'))).toContain('<svg data-theme="default">');
        expect(somarkdown.render(asTag('pie'))).toContain('<svg data-theme="default">');
    });

    test('are shown as source when Mermaid cannot load', async () => {
        const instance = createUnloadedMermaid();
        instance.prepare.mockRejectedValue(new Error('Network error'));

        expect(await createRenderer({ instance }).renderAsync(asTag('pie'))).toBe('<pre class="mermaid">pie</pre>\n');
    });

    test('do not load anything for documents without diagrams', async () => {
        const instance = createUnloadedMermaid();
        await createRenderer({ instance }).renderAsync('# Title\n\n```js\nlet a;\n```');

        expect(instance.prepare).not.toHaveBeenCalled();
        expect(instance.renderSync).not.toHaveBeenCalled();
    });

    test.each([
        '```mermaid\ngraph TD\n  A[',
        '```mermaid\ngraph TD\n  A[\n',
        '> ```mermaid\n> graph TD\n>   A[\n',
        '<mermaid>\ngraph TD\n  A[',
        '<mermaid>\ngraph TD\n  A[\n</merm'
    ])('are not drawn while they are still being written: %j', async (markdown) => {
        const html = await createRenderer().renderAsync(markdown);

        expect(html).toContain('<pre><code class="language-mermaid">graph TD\n  A[');
        expect(html).not.toContain('mermaid-error');
    });

    test('show an error for the diagram that is wrong only', async () => {
        const html = await createRenderer().renderAsync(`${asTag('graph TD\n  A[<b>')}\n\n${asFence('pie\n"A": 1')}\n\nText`);

        expect(count(html, 'class="mermaid-error"')).toBe(1);
        expect(html).toMatch(/<div class="mermaid-error-message">[^<]+<\/div><pre>graph TD\n {2}A\[&lt;b&gt;<\/pre>/);
        expect(html).toContain('mermaid-pie');
        expect(html).toContain('<p>Text</p>');
    });

    test('do not run scripts from the document', async () => {
        const html = await createRenderer().renderAsync(asTag(
            '---\nconfig:\n  securityLevel: loose\n---\ngraph TD\n' +
            '  A["<img src=x onerror=alert(1)><script>alert(1)</script>"] --> B\n' +
            '  click B "javascript:alert(1)"'
        ));

        expect(html).toContain('mermaid-flowchart');
        expect(html).not.toMatch(/<img|<script|javascript:/i);
    });
});

describe('Mermaid options', () => {
    const getThemes = html => [...html.matchAll(/data-theme="([^"]+)"/g)].map(match => match[1]);

    test.each([
        ['the default', undefined, ['default', 'dark']],
        ['another dark theme', { dark: 'neo-dark' }, ['default', 'neo-dark']],
        ['one theme for both', 'forest', ['forest']],
        ['the same theme twice', { light: 'neutral', dark: 'neutral' }, ['neutral']]
    ])('theme: %s', async (_, theme, expected) => {
        const options = { instance: createUnloadedMermaid(), ...(theme && { theme }) };

        expect(getThemes(await createRenderer(options).renderAsync(asTag('pie')))).toEqual(expected);
    });

    test('draw a diagram that sets its own theme once', async () => {
        const html = await createRenderer().renderAsync(asTag('---\nconfig:\n  theme: forest\n---\ngraph TD\n  A-->B'));

        expect(count(html, '<svg')).toBe(1);
        expect(html).not.toContain('mermaid-dark');
    });

    test('pass the other options to Mermaid', async () => {
        const instance = createUnloadedMermaid();
        const config = { flowchart: { curve: 'basis' } };
        await createRenderer({ instance, config }).renderAsync(asTag('pie'));

        expect(instance.renderSync).toHaveBeenCalledWith('pie', { config: { ...config, theme: 'default' } });
        expect(instance.renderSync).toHaveBeenCalledWith('pie', { config: { ...config, theme: 'dark' } });
    });

    test.each([false, null, {}])('mermaid: %p shows the source', async (value) => {
        const html = await new SoMarkDown({ mermaid: value }).renderAsync(asTag('pie'));

        expect(html).toBe('<pre class="mermaid">pie</pre>\n');
    });

    test('warn about versions before Mermaid 13', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const html = await createRenderer({ instance: { render() {}, run() {} } }).renderAsync(asTag('pie'));

        expect(html).toBe('<pre class="mermaid">pie</pre>\n');
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('Mermaid 13'));
        warn.mockRestore();
    });

    test('renderAsync() rejects when rendering fails', async () => {
        await expect(new SoMarkDown().renderAsync(null)).rejects.toThrow();
    });
});

describe('Mermaid diagrams with other syntax', () => {
    const options = [{}, { lineNumbers: { enable: true } }];

    test.each([['tag', asTag], ['code block', asFence]])('line numbers on a %s', async (_, write) => {
        const markdown = `Text\n\n${write('pie\n"A": 1')}`;

        expect(await createRenderer(...options).renderAsync(markdown))
            .toContain('<div data-line="2" class="line mermaid-diagram">');
        expect(new SoMarkDown(options[1]).render(markdown)).toMatch(/<pre data-line="2" class="line( mermaid)?">/);
    });

    test('line numbers of the text after a closing tag', () => {
        const html = new SoMarkDown(options[1]).render('<mermaid>\npie\n</mermaid> text\n\nend');

        expect(html).toContain('<p data-line="2" class="line">text</p>');
        expect(html).toContain('<p data-line="4" class="line">end</p>');
    });

    test.each([
        ['tag', `: **Figure 1** Flow\n\n${asTag('pie\n"A": 1')}`],
        ['code block', `${asFence('pie\n"A": 1')}\n\n: **Figure 1** Flow`]
    ])('caption of a %s', async (_, markdown) => {
        const html = await createRenderer().renderAsync(markdown);

        expect(html).toMatch(/^<figure>[\s\S]*mermaid-pie[\s\S]*<figcaption><strong>Figure 1<\/strong> Flow<\/figcaption>/);
        expect(html).not.toContain('<p>');
    });

    test.each([['tag', asTag], ['code block', asFence]])('a %s in a cell of an HTML table', async (_, write) => {
        const html = await createRenderer().renderAsync(
            `<table><tr><td>\n\n${write(FLOWCHART)}\n\n</td><td>$a<b$</td></tr></table>`
        );

        expect(html).toMatch(/<td>\s*<div class="mermaid-diagram">[\s\S]*>Start<\/text>[\s\S]*<\/td>/);
        expect(html).toContain('class="katex"');
        expect(html).not.toContain('mermaid-error');
    });
});
