/**
 * KaTeX, highlight.js and Mermaid are loaded from jsDelivr when a post needs them, not bundled:
 * Mermaid alone is 3.5 MB, and nothing here has to be installed or built on the server. Every
 * file is pinned to one version and its SRI hash, so the browser refuses a copy that changed.
 * If the CDN cannot be reached, posts still show the formula, code or diagram source as text.
 */

type Asset = { url: string; integrity: string };

const CDN = "https://cdn.jsdelivr.net/npm";

const KATEX_CSS: Asset = {
    url: `${CDN}/katex@0.16.47/dist/katex.min.css`,
    integrity: "sha256-AomgLPRRpE3XOt1oOglkQlI2OHGsEXE6ZHtzLO6LHuM=",
};
const KATEX_JS: Asset = {
    url: `${CDN}/katex@0.16.47/dist/katex.min.js`,
    integrity: "sha256-op0pYdMUbeWUnXisfBqdk65UlVutIqbbT76Dbojov0g=",
};
const HIGHLIGHT_JS: Asset = {
    url: `${CDN}/@highlightjs/cdn-assets@11.13.0/highlight.min.js`,
    integrity: "sha256-BjBKXeHT+ltdQCnmA2sIPQYenwI/J+HunMA6UE+pKro=",
};
const MERMAID_JS: Asset = {
    url: `${CDN}/mermaid@11.17.2/dist/mermaid.min.js`,
    integrity: "sha256-WB7X10vZBI0OOpE2OSfXLvIpQtdyJUayf3zCnjU5Drg=",
};

/** Languages missing from highlight.js's default bundle, fetched only for a post that uses them. */
const EXTRA_LANGUAGES: Record<string, Asset> = {
    dockerfile: {
        url: `${CDN}/@highlightjs/cdn-assets@11.13.0/languages/dockerfile.min.js`,
        integrity: "sha256-4q9EMZKVu5Y7wH1aE/vfHR92AaU6YPoFK6xmAHJDTVA=",
    },
    http: {
        url: `${CDN}/@highlightjs/cdn-assets@11.13.0/languages/http.min.js`,
        integrity: "sha256-QLuBE/IkZ6aYTn9fBeQ4eQlmAkEg8eOX8kz8ALJapec=",
    },
};

/** Fence names used in posts that highlight.js does not know, mapped to the closest grammar. */
const LANGUAGE_ALIASES: Record<string, string> = {
    docker: "dockerfile",
    dotenv: "ini",
    env: "ini",
    gn: "python",
    jsonc: "json",
    ld: "c",
    nasm: "asm",
    riscv: "asm",
    s: "asm",
};

/** Fence names that mean "no highlighting". */
const PLAIN_LANGUAGES = new Set(["text", "txt", "plain", "plaintext", "csv", "log", "output"]);

export interface Katex {
    renderToString(tex: string, options: { displayMode: boolean; throwOnError: boolean; strict: boolean }): string;
}

interface Mode {
    [key: string]: unknown;
}

interface Highlighter {
    highlight(code: string, options: { language: string; ignoreIllegals: boolean }): { value: string };
    getLanguage(name: string): object | undefined;
    registerLanguage(name: string, language: (hljs: Highlighter) => Mode): void;
    C_LINE_COMMENT_MODE: Mode;
    C_BLOCK_COMMENT_MODE: Mode;
    QUOTE_STRING_MODE: Mode;
    C_NUMBER_MODE: Mode;
    BACKSLASH_ESCAPE: Mode;
}

export interface Mermaid {
    initialize(config: Record<string, unknown>): void;
    render(id: string, text: string): Promise<{ svg: string }>;
}

type Globals = { katex?: Katex; hljs?: Highlighter; mermaid?: Mermaid };

const globals = () => window as unknown as Globals;

const loading = new Map<string, Promise<void>>();

function loadAsset(asset: Asset, kind: "script" | "style"): Promise<void> {
    let promise = loading.get(asset.url);
    if (!promise) {
        promise = new Promise<void>((resolve, reject) => {
            const element = kind === "script" ? document.createElement("script") : document.createElement("link");
            if (element instanceof HTMLScriptElement) {
                element.src = asset.url;
            } else {
                element.rel = "stylesheet";
                element.href = asset.url;
            }
            element.integrity = asset.integrity;
            element.crossOrigin = "anonymous";
            element.onload = () => resolve();
            element.onerror = () => {
                // Let a later post try again instead of failing forever.
                loading.delete(asset.url);
                element.remove();
                reject(new Error(`Could not load ${asset.url}`));
            };
            document.head.append(element);
        });
        loading.set(asset.url, promise);
    }
    return promise;
}

export async function loadKatex(): Promise<Katex> {
    // Wait for the stylesheet too: KaTeX markup without it is unreadable.
    await Promise.all([loadAsset(KATEX_CSS, "style"), loadAsset(KATEX_JS, "script")]);
    const katex = globals().katex;
    if (!katex) throw new Error("KaTeX did not load");
    return katex;
}

let mermaidReady = false;

export async function loadMermaid(): Promise<Mermaid> {
    await loadAsset(MERMAID_JS, "script");
    const mermaid = globals().mermaid;
    if (!mermaid) throw new Error("Mermaid did not load");
    if (!mermaidReady) {
        mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            // Only the "base" theme takes themeVariables; these match the site's dark palette.
            theme: "base",
            fontFamily: getComputedStyle(document.body).fontFamily,
            themeVariables: {
                darkMode: true,
                background: "#121519",
                primaryColor: "#1f2430",
                primaryTextColor: "#f4f6fa",
                primaryBorderColor: "#b6c5ff",
                secondaryColor: "#252932",
                tertiaryColor: "#16191e",
                lineColor: "#a9b0bd",
                textColor: "#f4f6fa",
            },
        });
        mermaidReady = true;
    }
    return mermaid;
}

let grammarsAdded = false;

/** Returns `code` as highlight.js markup, or null when the language has no grammar. */
export async function highlightCode(code: string, language: string): Promise<string | null> {
    const name = LANGUAGE_ALIASES[language] ?? language;
    if (!name || PLAIN_LANGUAGES.has(name)) return null;

    await loadAsset(HIGHLIGHT_JS, "script");
    const hljs = globals().hljs;
    if (!hljs) return null;
    if (!grammarsAdded) {
        addGrammars(hljs);
        grammarsAdded = true;
    }
    const extra = EXTRA_LANGUAGES[name];
    if (extra && !hljs.getLanguage(name)) await loadAsset(extra, "script");
    if (!hljs.getLanguage(name)) return null;
    return hljs.highlight(code, { language: name, ignoreIllegals: true }).value;
}

/** Small grammars for languages posts use that highlight.js has none for. */
function addGrammars(hljs: Highlighter) {
    // Any assembly: GNU (AT&T or RISC-V) and NASM syntax both appear in posts.
    hljs.registerLanguage("asm", () => ({
        name: "Assembly",
        case_insensitive: true,
        contains: [
            { scope: "meta", match: /^\s*#\s*(?:if|ifdef|ifndef|elif|else|endif|define|undef|include)\b.*$/ },
            hljs.C_BLOCK_COMMENT_MODE,
            { scope: "comment", begin: /(?:#|\/\/|;)(?=\s|$)/, end: /$/ },
            { scope: "string", begin: /"/, end: /"/, contains: [hljs.BACKSLASH_ESCAPE] },
            { scope: "title", match: /^\s*[a-z_.$][\w.$]*:/ },
            { scope: "keyword", match: /^\s*\.[a-z_][\w.]*/ },
            { scope: "built_in", match: /^\s*[a-z][\w.]*/ },
            {
                scope: "variable",
                match: /%%?[a-z]\w*|%\[\w+\]|\b(?:x(?:[12]?\d|3[01])|zero|ra|sp|gp|tp|fp|t[0-6]|s(?:1[01]|\d)|a[0-7]|[re]?[abcd]x|[re]?(?:si|di|sp|bp|ip)|r(?:[89]|1[0-5])[dwb]?|[abcd][lh])\b/,
            },
            { scope: "number", match: /\$?-?\b(?:0x[0-9a-f]+|\d+)\b/ },
        ],
    }));

    hljs.registerLanguage("circom", () => ({
        name: "Circom",
        keywords: {
            keyword:
                "pragma circom include template function component signal input output public var " +
                "if else for while return log assert parallel bus custom_templates",
            built_in: "main",
        },
        contains: [
            hljs.C_LINE_COMMENT_MODE,
            hljs.C_BLOCK_COMMENT_MODE,
            hljs.QUOTE_STRING_MODE,
            hljs.C_NUMBER_MODE,
            { scope: "operator", match: /<==|==>|<--|-->|===/ },
            { scope: "title.function", match: /\b(?!(?:if|for|while|return|log|assert)\b)[A-Za-z_]\w*(?=\s*\()/ },
        ],
    }));

    // gdb command scripts: the command, $registers and addresses.
    hljs.registerLanguage("gdb", () => ({
        name: "GDB",
        contains: [
            { scope: "comment", match: /^\s*#.*$/ },
            { scope: "meta", match: /^\s*\((?:gdb|lldb)\)|^\s*(?:pwndbg|gef➤|gef)>/ },
            { scope: "built_in", match: /^\s*[a-z][\w-]*(?:\/\w+)?/ },
            hljs.QUOTE_STRING_MODE,
            { scope: "variable", match: /\$\w+/ },
            { scope: "number", match: /\b(?:0x[0-9a-fA-F]+|\d+)\b/ },
        ],
    }));
}
