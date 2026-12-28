/**
 * The languages of Prism look for it in a global variable. And by itself Prism would colour all code of the page as
 * soon as that is loaded, unless it finds there that nobody wants that. So this has to run before Prism does.
 */
const place = globalThis as { Prism?: { manual?: boolean } };
place.Prism ??= { manual: true };
