/**
 * y-monaco (shared-cursor sync) imports the whole Monaco package just to use three of its classes. The editor
 * itself is loaded from the CDN by @monaco-editor/react and lives on window.monaco, so this stand-in hands out
 * those same classes. It keeps about 4 MB of editor code out of our bundle and avoids two copies of Monaco.
 */
const m = (): any => (window as any).monaco;
const lazyClass = (name: "Range" | "Selection") =>
    new Proxy(function () {}, {
        construct: (_t, args) => new (m()[name])(...args),
        get: (_t, key) => m()[name][key],
    }) as any;

export const Range = lazyClass("Range");
export const Selection = lazyClass("Selection");
export const SelectionDirection = new Proxy({}, { get: (_t, key) => m().SelectionDirection[key] }) as any;
