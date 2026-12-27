import SoMarkDown from '../../src/index.js';
import defaultConfig from '../../src/core/config.js';

describe('Plugin options', () => {
    const bareBlock = 'Text\n\n\\begin{align}\na &= b\n\\end{align}\n';
    const mathInHtmlBlock = '<div>\n$E=mc^2$\n</div>\n';

    test('keep the other KaTeX defaults when only some options are set', () => {
        const somarkdown = new SoMarkDown({ katex: { trust: true, strict: false } });

        expect(somarkdown.config.katex).toEqual({ ...defaultConfig.katex, trust: true, strict: false });
        expect(somarkdown.render(bareBlock)).toContain('class="katex');
        expect(somarkdown.render(mathInHtmlBlock)).toContain('class="katex');
    });

    test('override the defaults', () => {
        const somarkdown = new SoMarkDown({ katex: { enableBareBlocks: false } });

        expect(somarkdown.render(bareBlock)).not.toContain('class="katex');
        expect(somarkdown.render(mathInHtmlBlock)).toContain('class="katex');
    });

    test('keep the other TOC and SMILES defaults', () => {
        const { config } = new SoMarkDown({ toc: { listType: 'ol' }, smiles: { width: 300 } });

        expect(config.toc).toEqual({ includeLevel: [1, 2, 3], listType: 'ol' });
        expect(config.smiles).toEqual({ disableColors: false, width: 300, height: 150 });
    });

    test('replace lists instead of merging them', () => {
        const { config } = new SoMarkDown({ toc: { includeLevel: [2] } });

        expect(config.toc.includeLevel).toEqual([2]);
    });

    test.each([undefined, null])('use the defaults when a plugin is set to %s', (value) => {
        const { config } = new SoMarkDown({ katex: value, toc: value, smiles: value, lineNumbers: value });

        expect(config.katex).toEqual(defaultConfig.katex);
        expect(config.toc).toEqual(defaultConfig.toc);
        expect(config.smiles).toEqual(defaultConfig.smiles);
        expect(config.lineNumbers).toEqual(defaultConfig.lineNumbers);
    });

    test('still allow SMILES to be turned off', () => {
        const somarkdown = new SoMarkDown({ smiles: false });

        expect(somarkdown.config.smiles).toBe(false);
        expect(somarkdown.render('$$\\smiles{CCO}$$')).not.toContain('<svg');
    });

    test('do not change the shared defaults', () => {
        const before = JSON.stringify(defaultConfig);

        const { config } = new SoMarkDown({ katex: { trust: false } });
        config.toc.listType = 'ol';

        expect(JSON.stringify(defaultConfig)).toBe(before);
    });
});
