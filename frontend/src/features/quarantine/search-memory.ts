/**
 * The search text, kept while the tab is open, so that it is still there after a
 * look at one of the emails. It can contain a name or an address, so it goes
 * neither into the page's address nor into browser storage.
 */
let text = "";

export const recallSearch = () => text;

/** Only for event handlers: on the server this module is shared by all visitors. */
export function rememberSearch(next: string) {
  text = next;
}
