// Shows the items of ordered lists with the numbers they were written with, because in documents
// such as exam papers the numbers matter. Markdown only looks at the first one:
// `3.` followed by `5.` would be shown as 3 and 4, and `1)` as `1.`

const listNumbersPlugin = (md) => {
    md.core.ruler.after('block', 'list_numbers', (state) => {
        const lists = []; // The lists around the current token, null for bullet lists

        state.tokens.forEach((token) => {
            if (token.type === 'ordered_list_open') {
                lists.push({ next: Number(token.attrGet('start') ?? 1), hasParenthesis: token.markup === ')' });
            } else if (token.type === 'bullet_list_open') {
                lists.push(null);
            } else if (token.type === 'ordered_list_close' || token.type === 'bullet_list_close') {
                lists.pop();
            } else if (token.type === 'list_item_open' && lists.at(-1)) {
                const list = lists.at(-1);
                const written = Number(token.info);
                // Lists can also be written with the same number for every item
                const number = Math.max(written, list.next);

                if (number > list.next) token.attrSet('value', String(number));
                if (list.hasParenthesis) token.attrSet('style', `list-style-type: "${number}) "`);
                list.next = number + 1;
            }
        });
    });
};

export default listNumbersPlugin;
