import { parseHTML } from 'linkedom';
import SoMarkDown from '../../src/index.js';

describe('Heading ids and TOC links', () => {
    const documentFor = (markdown, config) =>
        parseHTML(`<div id="result">${new SoMarkDown(config).render(markdown)}</div>`).document;
    const tocLinks = document => Array.from(document.querySelectorAll('.table-of-contents a'),
        link => link.getAttribute('href').slice(1));
    const headingIds = document => Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'),
        heading => heading.getAttribute('id'));

    test('link every TOC entry to its heading', () => {
        const document = documentFor('[[toc]]\n\n# Hello World\n\n## 中文 标题\n\n### `code` & "quotes" <b>\n');
        const ids = headingIds(document);

        expect(ids[0]).toBe('hello-world');
        expect(ids[1]).toBe(encodeURIComponent('中文-标题'));
        expect(tocLinks(document)).toEqual(ids);
    });

    test('give repeated headings different ids', () => {
        const document = documentFor('[[toc]]\n\n# Setup\n\n# Setup\n\n# Setup-1\n\n# Setup\n');
        const ids = headingIds(document);

        expect(ids).toEqual(['setup', 'setup-1', 'setup-1-1', 'setup-2']);
        expect(tocLinks(document)).toEqual(ids);
    });

    test('add ids without a TOC and for levels the TOC leaves out', () => {
        expect(headingIds(documentFor('# One\n\n##### Five\n'))).toEqual(['one', 'five']);
    });

    test('number headings in HTML tables in document order', () => {
        const document = documentFor(
            '[[toc]]\n\n# Same\n\n<table><tr><td>\n\n# Same\n\n</td></tr></table>\n\n# Same\n'
        );
        const ids = headingIds(document);

        expect(ids).toEqual(['same', 'same-1', 'same-2']);
        expect(tocLinks(document)).toEqual(ids);
    });

    test('keep ids set by another markdown-it plugin', () => {
        const somarkdown = new SoMarkDown();
        somarkdown.md.core.ruler.after('inline', 'custom_id', (state) => {
            state.tokens.filter(token => token.type === 'heading_open').at(-1).attrSet('id', 'intro');
        });

        const html = somarkdown.render('# Intro\n\n# Custom\n');

        expect(html).toContain('<h1 id="intro-1">Intro</h1>');
        expect(html).toContain('<h1 id="intro">Custom</h1>');
    });

    test('use the configured slugify function for both ids and links', () => {
        const document = documentFor('[[toc]]\n\n# Hello\n', { toc: { slugify: text => `my-${text}` } });

        expect(headingIds(document)).toEqual(['my-Hello']);
        expect(tocLinks(document)).toEqual(['my-Hello']);
    });

    test('start numbering again on every render', () => {
        const somarkdown = new SoMarkDown();

        expect(somarkdown.render('# A')).toBe(somarkdown.render('# A'));
    });

    test('leave out the id when a heading has no text', () => {
        expect(headingIds(documentFor('# $x$\n'))).toEqual([null]);
    });

    test('accept text cut off in the middle of an emoji', () => {
        expect(() => new SoMarkDown().render(`# Hi ${'😀'.slice(0, 1)}`)).not.toThrow();
    });
});
