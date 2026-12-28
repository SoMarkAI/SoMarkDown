import Smiles from './smiles.js';
import { encodeBase64 } from '../../utils/helpers.js';

// KaTeX positions the parts of a formula in em, while molecules are drawn in px for 16px text.
// KaTeX's stylesheet makes formulas 1.21 times as large as the text around them,
// and its absolute units count 10pt as 1em.
const PT_PER_PX = 10 / (16 * 1.21);

// Height of the line that fractions and brackets are centered on
const AXIS_HEIGHT_PT = 2.5;

/**
 * Creates a Katex macro for handling \smiles command.
 * The macro draws the molecule and leaves an empty box of the same size in the formula,
 * which insertSmilesDrawings() fills in once Katex has laid out the formula.
 * @param {Smiles|null} smiles Draws the molecules, null when SMILES is turned off
 * @param {Element[]} drawings The macro adds the molecules of the formula to this list
 * @returns {function} The macro function
 */
export const createSmilesMacro = (smiles, drawings) => {
    return (context) => {
        const args = context.consumeArgs(1);
        const formula = args[0].reverse().map(token => token.text).join("");

        if (!smiles) {
            // Base64 encode the SMILES string to prevent symbol conflicts
            return `\\htmlClass{smiles-node}{\\text{${encodeBase64(formula)}}}`;
        }

        const container = document.createElement('div');
        container.innerHTML = smiles.render(formula);
        const drawing = container.firstElementChild;
        if (!drawing) return '{}';

        const className = `smiles-node smiles-node-${drawings.push(drawing) - 1}`;
        const svg = drawing.querySelector('svg');
        if (!svg) {
            // Not a molecule but an error message
            return `\\htmlClass{${className}}{\\text{?}}`;
        }

        const width = Number(svg.getAttribute('width')) * PT_PER_PX;
        const height = Number(svg.getAttribute('height')) * PT_PER_PX;
        const shift = AXIS_HEIGHT_PT - height / 2;
        const box = `\\rule[${shift.toFixed(4)}pt]{${width.toFixed(4)}pt}{${height.toFixed(4)}pt}`;
        return `\\htmlClass{${className}}{${box}}`;
    };
};

/**
 * Puts the molecules into the boxes that the \smiles macro left for them.
 * @param {string} html Formula rendered by Katex
 * @param {Element[]} drawings Molecules collected by the macro
 * @returns {string} The formula with its molecules
 */
export const insertSmilesDrawings = (html, drawings) => {
    if (drawings.length === 0) return html;

    const container = document.createElement('div');
    container.innerHTML = html;

    drawings.forEach((drawing, index) => {
        const node = container.querySelector(`.smiles-node-${index}`);
        if (!node) return;

        // Inside fractions, roots, scripts and the like, Katex has placed everything around the box,
        // so the molecule has to match it at any font size. Elsewhere it can keep its size in px.
        const box = node.querySelector('.rule');
        if (box && node.closest('.vlist')) {
            const { borderRightWidth: width, borderTopWidth: height, bottom } = box.style;
            [drawing, drawing.querySelector('svg')].forEach(({ style }) => {
                style.width = width;
                style.height = height;
            });
            drawing.style.verticalAlign = bottom;
        }

        node.replaceWith(drawing);
    });

    return container.innerHTML;
};

export default Smiles;
