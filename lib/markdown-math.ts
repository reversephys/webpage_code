/**
 * Markdown eats TeX before a math renderer can see it: `\(` and `\[` are escapes that leave a
 * bare bracket, and `_` or `*` inside a formula turn into emphasis. So formulas are taken out
 * before parsing and handed over in forms markdown keeps verbatim:
 *
 * - a formula on lines of its own (`\[ … \]` or `$$ … $$`) becomes a ```math code block, the
 *   form GitHub uses, which authors may also write directly;
 * - a formula inside a sentence becomes inline code that starts with a private-use character,
 *   which MarkdownRenderer turns back into math.
 *
 * Code blocks and inline code are left alone, so `\(` or `$$` in a shell snippet stays as it is.
 */

/** First character of inline code that holds an inline formula, `\( … \)`. */
export const INLINE_MATH = "\uE000";
/** First character of inline code that holds a display formula written inside a sentence. */
export const DISPLAY_MATH = "\uE001";

// A code fence, possibly indented or inside a blockquote.
const FENCE = /^((?:[ \t]*>)*[ \t]*)(`{3,}|~{3,})(.*)$/;
// A line that starts with a display formula.
const DISPLAY_OPEN = /^((?:[ \t]*>)*[ \t]*)(\\\[|\$\$)(.*)$/;
// Indentation and blockquote markers at the start of a line.
const CONTAINER = /^(?:[ \t]*>)*[ \t]*/;
// `\[1\]` is how markdown writes a literal "[1]", so `\[ … \]` that does not span lines
// counts as math only when it holds something TeX-like.
const LOOKS_LIKE_TEX = /[\\^_{}=]/;

export function protectMath(markdown: string): string {
    const text = markdown.replace(/\r\n?/g, "\n");
    if (!/\\[([]|\$\$/.test(text)) return text;

    const lines = text.split("\n");
    const out: string[] = [];
    // Lines of the current paragraph; inline code and inline formulas never cross a blank line.
    let paragraph: string[] = [];
    const flush = () => {
        if (paragraph.length) out.push(protectInline(paragraph.join("\n")));
        paragraph = [];
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        const fence = FENCE.exec(line);
        if (fence && !(fence[2][0] === "`" && fence[3].includes("`"))) {
            flush();
            const marker = fence[2];
            out.push(line);
            for (i++; i < lines.length; i++) {
                out.push(lines[i]);
                const close = FENCE.exec(lines[i]);
                if (close && close[2][0] === marker[0] && close[2].length >= marker.length && !close[3].trim()) break;
            }
            continue;
        }

        const block = displayBlock(lines, i);
        if (block) {
            flush();
            out.push(...block.lines);
            i = block.end;
            continue;
        }

        if (!line.trim()) {
            flush();
            out.push(line);
        } else {
            paragraph.push(line);
        }
    }
    flush();
    return out.join("\n");
}

/** A display formula that starts at `lines[start]` and ends a line, as a ```math block. */
function displayBlock(lines: string[], start: number): { lines: string[]; end: number } | null {
    const open = DISPLAY_OPEN.exec(lines[start]);
    if (!open) return null;
    const [, prefix, delimiter, rest] = open;
    const closer = delimiter === "$$" ? "$$" : "\\]";

    const body: string[] = [];
    for (let j = start; j < lines.length; j++) {
        const text = j === start ? rest : lines[j];
        if (j > start && !text.trim()) return null;
        const at = text.indexOf(closer);
        if (at < 0) {
            if (text.trim()) body.push(j === start ? prefix + text : text);
            continue;
        }
        // Text after the closer belongs to the sentence, except trailing punctuation,
        // which goes inside the formula as it would in LaTeX.
        const after = text.slice(at + closer.length).trim();
        if (after && !/^[.,;:]$/.test(after)) return null;
        const before = text.slice(0, at);
        if (j === start) {
            const tex = before + after;
            if (!tex.trim() || (delimiter === "\\[" && !LOOKS_LIKE_TEX.test(tex))) return null;
            body.push(prefix + tex);
        } else if (before.replace(CONTAINER, "").trim()) {
            body.push(before + after);
        } else if (after && body.length) {
            body[body.length - 1] += after;
        }
        if (!body.length) return null;
        const fence = "`".repeat(Math.max(3, longestRun(body.join("\n"), "`") + 1));
        return { lines: [`${prefix}${fence}math`, ...body, `${prefix}${fence}`], end: j };
    }
    return null;
}

/** Turns `\( … \)`, `\[ … \]` and `$$ … $$` inside one paragraph into tagged inline code. */
function protectInline(text: string): string {
    let out = "";
    let i = 0;
    while (i < text.length) {
        const ch = text[i];

        if (ch === "`") {
            // Inline code: copy it through untouched.
            const run = runAt(text, i, "`");
            const close = closingRun(text, i + run, run);
            const end = close < 0 ? i + run : close + run;
            out += text.slice(i, end);
            i = end;
            continue;
        }

        if (ch === "\\") {
            const next = text[i + 1];
            if (next === "(" || next === "[") {
                const close = text.indexOf(next === "(" ? "\\)" : "\\]", i + 2);
                const tex = close < 0 ? "" : text.slice(i + 2, close);
                if (tex.trim() && (next === "(" || LOOKS_LIKE_TEX.test(tex))) {
                    out += codeSpan((next === "(" ? INLINE_MATH : DISPLAY_MATH) + tex);
                    i = close + 2;
                    continue;
                }
            }
            // Any other escape, `\\` included, is copied as a pair so its second character
            // cannot start anything.
            out += text.slice(i, i + 2);
            i += 2;
            continue;
        }

        if (ch === "$" && text[i + 1] === "$") {
            const close = text.indexOf("$$", i + 2);
            const tex = close < 0 ? "" : text.slice(i + 2, close);
            if (tex.trim()) {
                out += codeSpan(DISPLAY_MATH + tex);
                i = close + 2;
                continue;
            }
            out += "$$";
            i += 2;
            continue;
        }

        out += ch;
        i++;
    }
    return out;
}

/** Inline code holding `content` verbatim, fenced with more backticks than it contains. */
function codeSpan(content: string): string {
    const ticks = "`".repeat(longestRun(content, "`") + 1);
    // A backtick right before the closing fence would join it; a space keeps them apart.
    return ticks + content + (content.endsWith("`") ? " " : "") + ticks;
}

function runAt(text: string, at: number, ch: string): number {
    let n = 0;
    while (text[at + n] === ch) n++;
    return n;
}

/** Index of the next run of exactly `length` backticks at or after `from`, or -1. */
function closingRun(text: string, from: number, length: number): number {
    for (let i = from; i < text.length; ) {
        if (text[i] !== "`") {
            i++;
            continue;
        }
        const run = runAt(text, i, "`");
        if (run === length) return i;
        i += run;
    }
    return -1;
}

function longestRun(text: string, ch: string): number {
    let longest = 0;
    for (let i = 0; i < text.length; ) {
        const run = runAt(text, i, ch);
        if (run > longest) longest = run;
        i += Math.max(run, 1);
    }
    return longest;
}
