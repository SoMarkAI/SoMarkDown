export const isString = (val) => typeof val === 'string';
export const isObject = (val) => val !== null && typeof val === 'object';

export const encodeBase64 = (str) => {
    if (typeof Buffer !== 'undefined') {
        return Buffer.from(str).toString('base64');
    }
    return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g,
        function toSolidBytes(match, p1) {
            return String.fromCharCode('0x' + p1);
        }));
};
