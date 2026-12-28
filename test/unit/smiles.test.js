import { jest } from '@jest/globals';
import SoMarkDown from '../../src/core/somarkdown.js';
import Smiles from '../../src/plugins/smiles/smiles.js';
import initDom from '../../src/utils/dom.js';

const CLOSE = 1;       // Two points closer than this are the same atom
const LABEL_GAP = 6;   // Labels are drawn slightly to the side of their atom

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const parse = (html) => {
    const container = document.createElement('div');
    container.innerHTML = html;
    return container;
};

/** Reads the atoms and bonds back from the drawing, the way a reader would see them. */
const readDrawing = (html) => {
    const svg = parse(html).querySelector('svg');
    const number = (el, name) => Number.parseFloat(el.getAttribute(name));

    const lines = [...svg.querySelectorAll('line')].map(el => [
        { x: number(el, 'x1'), y: number(el, 'y1') },
        { x: number(el, 'x2'), y: number(el, 'y2') }
    ]);
    const polygons = [...svg.querySelectorAll('polygon')].map(el => (
        el.getAttribute('points').trim().split(/\s+/).map((point) => {
            const [x, y] = point.split(',').map(Number);
            return { x, y };
        })
    ));
    const labels = [...svg.querySelectorAll('text')].map((el) => {
        const [, x, y] = el.parentNode.getAttribute('style')
            .match(/translateX\((.+?)px\) translateY\((.+?)px\)/);
        return { text: el.textContent.replace(/\s/g, ''), x: Number(x), y: Number(y) };
    });

    return { lines, polygons, labels };
};

const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Tells whether an amino acid is drawn as its L or D form.
 * Looking from N, the L form has H, the side chain and COOH in clockwise order.
 */
const readAminoAcid = (html) => {
    const { lines, polygons, labels } = readDrawing(html);

    // A solid wedge is one polygon. A hashed wedge is a row of short lines, and the first one,
    // at the narrow end, has no length.
    const hashStart = lines.find(([a, b]) => distance(a, b) < 1e-6);
    expect(polygons.length + (hashStart ? 1 : 0)).toBe(1);

    const solid = polygons.length === 1;
    const center = solid ? middle(polygons[0][0], polygons[0][3]) : hashStart[0];

    const neighbors = lines
        .filter(([a, b]) => distance(a, b) > CLOSE)
        .filter(([a, b]) => distance(a, center) < CLOSE || distance(b, center) < CLOSE)
        .map(([a, b]) => (distance(a, center) < CLOSE ? b : a));
    expect(neighbors).toHaveLength(3);

    const nameOf = (point) => {
        const label = labels.find(item => distance(item, point) < LABEL_GAP);
        if (!label) return 'side chain';
        if (/^(COOH|HOOC)$/.test(label.text)) return 'COOH';
        return label.text === 'H' ? 'H' : 'side chain';
    };
    const names = neighbors
        .map(point => ({ name: nameOf(point), angle: Math.atan2(point.y - center.y, point.x - center.x) }))
        .sort((a, b) => a.angle - b.angle)   // y points down, so this is clockwise on screen
        .map(item => item.name);
    expect([...names].sort()).toEqual(['COOH', 'H', 'side chain']);

    // The wedge must lead to N, which is the only neighbor left
    const wedgeEnd = solid
        ? middle(polygons[0][1], polygons[0][2])
        : lines.filter(([a, b]) => labels.some(l => /N/.test(l.text) && distance(middle(a, b), l) < 2 * LABEL_GAP))
            .map(([a, b]) => middle(a, b))[0];
    expect(labels.some(l => /N/.test(l.text) && distance(l, wedgeEnd) < 2 * LABEL_GAP)).toBe(true);

    const start = names.indexOf('H');
    const clockwise = names[(start + 1) % 3] === 'side chain';

    // A solid wedge puts N in front of the page, a hashed wedge puts it behind
    return clockwise === solid ? 'L' : 'D';
};

/** Tells whether two labelled groups are on the same side (cis) of the double bond between them. */
const readDoubleBond = (html, pattern) => {
    const { lines, labels } = readDrawing(html);
    const ends = labels.filter(label => pattern.test(label.text));
    expect(ends).toHaveLength(2);

    const [a, b] = ends.map((label) => {
        const bond = lines.find(line => line.some(point => distance(point, label) < LABEL_GAP));
        return distance(bond[0], label) < LABEL_GAP ? bond[1] : bond[0];
    });
    expect(distance(a, b)).toBeGreaterThan(CLOSE);

    const side = point => Math.sign((b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x));
    return side(ends[0]) === side(ends[1]) ? 'cis' : 'trans';
};

const smiles = (source, options) => new Smiles(options).render(source);

describe('SMILES', () => {
    let errorSpy;

    beforeEach(() => {
        errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        errorSpy.mockRestore();
    });

    describe('stereochemistry', () => {
        test.each([
            ['alanine', 'N[C@@H](C)C(O)=O', 'L'],
            ['alanine', 'N[C@H](C)C(O)=O', 'D'],
            ['serine', 'N[C@@H](CO)C(O)=O', 'L'],
            ['serine', 'N[C@H](CO)C(O)=O', 'D'],
            ['cysteine', 'N[C@@H](CS)C(O)=O', 'L'],
            ['cysteine', 'N[C@H](CS)C(O)=O', 'D'],
            ['valine', 'N[C@@H](C(C)C)C(O)=O', 'L'],
            ['phenylalanine', 'N[C@@H](Cc1ccccc1)C(O)=O', 'L'],
            ['serine, starting from the acid', 'OC(=O)[C@@H](N)CO', 'L'],
            ['serine, starting from the side chain', 'OC[C@H](N)C(O)=O', 'L']
        ])('draws %s %s as the %s form', (name, source, form) => {
            expect(readAminoAcid(smiles(source))).toBe(form);
        });

        test.each([
            ['F/C=C/F', /^F$/, 'trans'],
            ['F/C=C\\F', /^F$/, 'cis'],
            ['F\\C=C\\F', /^F$/, 'trans'],
            ['F\\C=C/F', /^F$/, 'cis'],
            ['C(\\F)=C/F', /^F$/, 'trans'],
            ['OC(=O)/C=C/C(O)=O', /^(COOH|HOOC)$/, 'trans'],
            ['OC(=O)/C=C\\C(O)=O', /^(COOH|HOOC)$/, 'cis'],
            ['C\\C(=C\\C(O)=O)C(O)=O', /^(COOH|HOOC)$/, 'cis'],
            ['C\\C(=C/C(O)=O)C(O)=O', /^(COOH|HOOC)$/, 'trans']
        ])('draws %s with %s groups %s', (source, pattern, expected) => {
            expect(readDoubleBond(smiles(source), pattern)).toBe(expected);
        });

        test('draws no wedge when the SMILES has no stereochemistry', () => {
            const { lines, polygons } = readDrawing(smiles('NC(CO)C(O)=O'));

            expect(polygons).toHaveLength(0);
            expect(lines.every(([a, b]) => distance(a, b) > CLOSE)).toBe(true);
        });
    });

    describe('molecules', () => {
        test.each([
            ['aspirin', 'CC(=O)Oc1ccccc1C(=O)O'],
            ['ATP', 'C1=NC(=C2C(=N1)N(C=N2)[C@H]3[C@@H]([C@@H]([C@H](O3)COP(=O)(O)OP(=O)(O)OP(=O)(O)O)O)O)N'],
            ['morphine (bridged rings)', 'CN1CC[C@]23c4c5ccc(O)c4O[C@H]2[C@@H](O)C=C[C@H]3[C@H]1C5'],
            ['cubane (cage)', 'C12C3C4C1C5C2C3C45'],
            ['porphyrin (large ring)', 'C1=CC2=CC3=CC=C(N3)C=C4C=CC(=N4)C=C5C=CC(=CC1=N2)N5'],
            ['a salt', '[Na+].[Cl-]'],
            ['cisplatin', 'N[Pt](N)(Cl)Cl'],
            ['an isotope', '[2H]C([2H])([2H])O'],
            ['an open attachment point', '*c1ccccc1'],
            ['a single atom', 'C'],
            ['a triple bond', 'N#Cc1ccccc1']
        ])('renders %s', (name, source) => {
            const html = smiles(source);

            expect(parse(html).querySelectorAll('svg')).toHaveLength(1);
            expect(html).not.toMatch(/NaN|undefined|Infinity/);
            expect(errorSpy).not.toHaveBeenCalled();
        });

        test('labels hetero atoms and charges', () => {
            const { labels } = readDrawing(smiles('[Na+].[Cl-]'));
            const texts = labels.map(label => label.text).join(' ');

            expect(texts).toMatch(/Na/);
            expect(texts).toMatch(/Cl/);
            expect(texts).toMatch(/[+⁺]/);
            expect(texts).toMatch(/[-−⁻]/);
        });
    });

    describe('size', () => {
        const sizeOf = (html) => {
            const svg = parse(html).querySelector('svg');
            return [Number(svg.getAttribute('width')), Number(svg.getAttribute('height'))];
        };

        test('keeps large molecules within 150px by default', () => {
            const [width, height] = sizeOf(smiles('C'.repeat(40)));

            expect(Math.max(width, height)).toBe(150);
            expect(Math.min(width, height)).toBeGreaterThan(0);
        });

        test('uses maxSizePx when set', () => {
            expect(Math.max(...sizeOf(smiles('C'.repeat(40), { maxSizePx: 300 })))).toBe(300);
        });

        test('does not enlarge small molecules', () => {
            expect(Math.max(...sizeOf(smiles('CCO')))).toBeLessThan(150);
        });

        test('gives the wrapper the same size as the drawing', () => {
            const html = smiles('CC(=O)Oc1ccccc1C(=O)O');
            const [width, height] = sizeOf(html);

            expect(html).toMatch(/^<span style="display:inline-block;/);
            expect(html).toContain(`width:${width}px; height:${height}px;">`);
        });
    });

    describe('colors', () => {
        test('colors hetero atoms and leaves the rest to the theme', () => {
            const html = smiles('CCO');

            expect(html).toContain('#e74c3c');
            expect(html).toContain('var(--somarkdown-smiles-color-text, currentColor)');
        });

        test('uses only the text color when disableColors is set', () => {
            const html = smiles('NC(CS)C(=O)OCCl', { disableColors: true });

            expect(html).toContain('var(--somarkdown-smiles-color-text, currentColor)');
            expect(html).not.toMatch(/#(e74c3c|3498db|f1c40f|16a085)/);
        });
    });

    describe('repeated rendering', () => {
        const withoutIds = html => html.replace(/\w{5}(?=-(?:(?:atom|bond)-\d|text-mask))/g, 'id');

        test('a drawing does not depend on the ones before it', () => {
            const drawer = new Smiles();
            const first = drawer.render('CCO');
            drawer.render('CC(=O)Oc1ccccc1C(=O)O');
            drawer.render('not a molecule');

            expect(withoutIds(drawer.render('CCO'))).toBe(withoutIds(first));
        });

        test('drawings on the same page do not share ids', () => {
            const drawer = new Smiles();
            const ids = [1, 2, 3].flatMap(() => (
                [...parse(drawer.render('CCO')).querySelectorAll('[id]')].map(el => el.id)
            ));

            expect(ids.length).toBeGreaterThan(0);
            expect(new Set(ids).size).toBe(ids.length);
        });

        test('every id used in a drawing exists', () => {
            const html = smiles('N[C@@H](CO)C(O)=O');
            const used = [...html.matchAll(/url\(['"]?#([^'")]+)/g)].map(match => match[1]);

            expect(used.length).toBeGreaterThan(0);
            used.forEach(id => expect(html).toContain(`id="${id}"`));
        });
    });

    describe('invalid input', () => {
        test('shows an error instead of throwing', () => {
            const html = smiles('[R1]c1ccccc1');

            expect(html).toContain('SyntaxError');
            expect(html).not.toContain('<svg');
            expect(errorSpy).toHaveBeenCalled();
        });

        test('renders nothing for an empty string', () => {
            expect(smiles('')).toBe('');
        });

        test('does not affect the rest of the document', () => {
            const html = new SoMarkDown().render('$$\\smiles{[R1]C}$$\n\n$$\\smiles{CCO}$$\n\n**end**');

            expect(html).toContain('SyntaxError');
            expect(parse(html).querySelectorAll('svg')).toHaveLength(1);
            expect(html).toContain('<strong>end</strong>');
        });
    });

    describe('in Markdown', () => {
        // KaTeX also uses svg, for arrows and the like, but only molecules have a mask
        const count = source => (
            parse(new SoMarkDown().render(source)).querySelectorAll('svg mask').length
        );

        test.each([
            ['inline math', 'Ethanol $\\smiles{CCO}$ is an alcohol.', 1],
            ['block math', '$$\\smiles{CC(=O)Oc1ccccc1C(=O)O}$$', 1],
            ['a reaction mixed with LaTeX', '$$\\smiles{CCO} \\xrightarrow{H^+} \\smiles{C=C} + H_2O$$', 2],
            ['an HTML table', '<table><tr><td>$\\smiles{CCO}$</td><td>$\\smiles{CCN}$</td></tr></table>', 2],
            ['a pipe table', '| a |\n|---|\n| $\\smiles{CCO}$ |', 1]
        ])('renders in %s', (name, source, expected) => {
            expect(count(source)).toBe(expected);
            expect(errorSpy).not.toHaveBeenCalled();
        });

        test.each([
            ['/ and \\ bonds', 'F/C=C\\F'],
            ['chirality marks', 'N[C@@H](CO)C(O)=O'],
            ['a triple bond', 'CC#N'],
            ['charges', '[NH4+].[Cl-]']
        ])('passes %s through LaTeX unchanged', (name, source) => {
            const spy = jest.spyOn(Smiles.prototype, 'render');
            new SoMarkDown().render(`$$\\smiles{${source}}$$`);

            expect(spy.mock.calls.map(call => call[0])).toEqual([source]);
            spy.mockRestore();
        });

        describe('layout', () => {
            const PX_PER_EM = 16 * 1.21; // KaTeX draws formulas at 1.21 times the size of the text
            const px = value => Number.parseFloat(value) * PX_PER_EM;
            const render = source => parse(new SoMarkDown().render(source));
            const moleculeIn = root => root.querySelector('svg mask').closest('svg').parentNode;
            // The strut is as tall as KaTeX thinks the formula is
            const heightOf = root => px(root.querySelector('.katex-html .strut').style.height);

            const heteroAtomsIn = root => [...root.querySelectorAll('svg text')]
                .map(el => el.textContent.match(/O|N|Cl/)?.[0])
                .filter(Boolean);

            const drawing = parse(smiles('CC(=O)Oc1ccccc1C(=O)O')).querySelector('svg');
            const width = Number(drawing.getAttribute('width'));
            const height = Number(drawing.getAttribute('height'));
            const molecule = '\\smiles{CC(=O)Oc1ccccc1C(=O)O}';

            test.each([
                ['on its own', molecule],
                ['in the numerator', `\\frac{${molecule}}{2}`],
                ['in the denominator', `\\frac{2}{${molecule}}`],
                ['in a nested fraction', `\\frac{1}{1 + \\frac{${molecule}}{2}}`],
                ['in a subscript', `k_{${molecule}}`],
                ['in a square root', `\\sqrt{${molecule}}`],
                ['in a matrix', `\\begin{matrix} ${molecule} \\\\ c \\end{matrix}`],
                ['above a brace', `\\underbrace{${molecule}}_{a}`]
            ])('leaves enough height %s', (name, latex) => {
                const root = render(`$$${latex}$$`);

                expect(root.querySelectorAll('svg mask')).toHaveLength(1);
                expect(heightOf(root)).toBeGreaterThanOrEqual(height - 0.1);
            });

            test('leaves height for molecules on both sides of a fraction', () => {
                expect(heightOf(render(`$$\\frac{${molecule}}{${molecule}}$$`))).toBeGreaterThan(2 * height);
            });

            test('keeps the size in px outside of fractions and the like', () => {
                const { style } = moleculeIn(render(`$$a + ${molecule}$$`));

                expect(style.width).toBe(`${width}px`);
                expect(style.height).toBe(`${height}px`);
            });

            test.each([
                ['a fraction', `\\frac{${molecule}}{2}`, 1],
                ['a subscript, where the font is smaller', `k_{${molecule}}`, 0.7]
            ])('follows the font size in %s', (name, latex, fontScale) => {
                const wrapper = moleculeIn(render(`$$${latex}$$`));

                [wrapper, wrapper.querySelector('svg')].forEach(({ style }) => {
                    expect(style.width).toMatch(/em$/);
                    expect(px(style.width) * fontScale).toBeCloseTo(width, 1);
                    expect(px(style.height) * fontScale).toBeCloseTo(height, 1);
                });
                expect(wrapper.style.verticalAlign).toMatch(/^-[\d.]+em$/);
            });

            test('puts each molecule in its own place', () => {
                // KaTeX writes the denominator first
                const root = render('$$\\frac{\\smiles{CCN}}{\\smiles{CCO}} + \\smiles{CCCl}$$');
                const labels = heteroAtomsIn(root);

                expect(labels).toEqual(['O', 'N', 'Cl']);
            });

            test('does not carry molecules over to the next formula', () => {
                const root = render('$\\smiles{CCO}$ and $x$ and $\\smiles{CCN}$');
                const labels = heteroAtomsIn(root);

                expect(labels).toEqual(['O', 'N']);
            });
        });

        test('uses the smiles options', () => {
            const html = new SoMarkDown({ smiles: { disableColors: true } }).render('$\\smiles{CCO}$');

            expect(html).toContain('<svg');
            expect(html).not.toContain('#e74c3c');
        });
    });
});

describe('Node DOM setup', () => {
    const original = globalThis.SVGSVGElement;

    afterEach(() => {
        globalThis.SVGSVGElement = original;
    });

    test('adds SVGSVGElement when the caller already has a document', () => {
        expect(globalThis.document).toBeDefined();
        delete globalThis.SVGSVGElement;

        initDom();

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        expect(svg instanceof SVGSVGElement).toBe(true);
        expect(document.createElement('div') instanceof SVGSVGElement).toBe(false);
        expect(null instanceof SVGSVGElement).toBe(false);
        expect(smiles('CCO')).toContain('<svg');
    });

    test('keeps an existing SVGSVGElement', () => {
        class Existing {}
        globalThis.SVGSVGElement = Existing;

        initDom();

        expect(globalThis.SVGSVGElement).toBe(Existing);
    });
});
