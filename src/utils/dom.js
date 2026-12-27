import { parseHTML } from 'linkedom'

const initDom = () => {
    try {
        // Check if document object already exists
        document;
    } catch (error) {
        const { document } = parseHTML('<!DOCTYPE html><html><body></body></html>');
        global.document = document;

        // Keep original createElement
        const originalCreateElement = document.createElement.bind(document);
        // Hijack createElement to add estimated measureText for canvas
        document.createElement = (tagName) => {
            if (tagName === 'canvas') {
                return {
                    getContext: () => ({
                        measureText: (text) => ({
                            width: text.length * 10,
                            actualBoundingBoxLeft: 0,
                            actualBoundingBoxRight: text.length * 10,
                            actualBoundingBoxAscent: 10,
                            actualBoundingBoxDescent: 0
                        }),
                        font: ''
                    })
                };
            }
            return originalCreateElement(tagName);
        };
    }

    // SmilesDrawer checks its target with `instanceof SVGSVGElement`, which Node does not have.
    // This is separate from the document above, because the caller may have set up its own.
    if (typeof SVGSVGElement === 'undefined') {
        global.SVGSVGElement = class SVGSVGElement {
            static [Symbol.hasInstance](value) {
                return value?.localName === 'svg';
            }
        };
    }
}

export default initDom
