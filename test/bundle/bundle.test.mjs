// Checks the generated bundles. Run `npm run build` first, then `npm run test:bundle`.
import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import mermaid from 'mermaid';

const root = new URL('../../', import.meta.url);
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const { default: SoMarkDown } = await import(new URL(pkg.main, root));
const { default: SoMarkDownSource } = await import(new URL('src/index.js', root));

const somarkdown = new SoMarkDown();

test('Node bundle renders SMILES', () => {
    const html = somarkdown.render('$$\\smiles{CC(=O)Oc1ccccc1C(=O)O}$$');

    assert.match(html, /<svg/);
    assert.doesNotMatch(html, /katex-error/);
});

test('Node bundle renders Markdown and math in HTML tables', () => {
    const html = somarkdown.render('<table><tr><td>**bold** $a<b$</td></tr></table>\n');

    assert.match(html, /<strong>bold<\/strong>/);
    assert.match(html, /class="katex"/);
});

test('Node bundle draws Mermaid diagrams', async () => {
    const html = await new SoMarkDown({ mermaid: { instance: mermaid } })
        .renderAsync('<mermaid>\ngraph TD\n  A[Start] --> B\n</mermaid>\n');

    assert.match(html, /<div class="mermaid-diagram">.*>Start<\/text>/);
});

test('Node bundle gives the same result as the source', async () => {
    const markdown = await readFile(new URL('test/fixtures/demo.md', root), 'utf8');

    // SmilesDrawer gives every drawing a random id
    const withoutRandomIds = html => html.replace(/\w{5}(?=-(?:(?:atom|bond)-\d|text-mask))/g, 'id');

    assert.equal(
        withoutRandomIds(somarkdown.render(markdown)),
        withoutRandomIds(new SoMarkDownSource().render(markdown))
    );
});

test('browser bundles do not include the Node DOM library', async () => {
    const files = ['dist/somarkdown.js', 'dist/somarkdown.umd.js', 'dist/somarkdown.umd.min.js'];

    for (const file of files) {
        assert.doesNotMatch(await readFile(new URL(file, root), 'utf8'), /linkedom/i, file);
    }
});

test('bundles do not include Mermaid', async () => {
    const files = ['dist/somarkdown.js', 'dist/somarkdown.node.js', 'dist/somarkdown.umd.min.js'];

    for (const file of files) {
        assert.doesNotMatch(await readFile(new URL(file, root), 'utf8'), /data-mermaid-version|sequenceDiagram/, file);
    }
});

test('browser bundlers are pointed to the browser bundle', () => {
    assert.equal(pkg.browser[`./${pkg.main}`], './dist/somarkdown.js');
});
