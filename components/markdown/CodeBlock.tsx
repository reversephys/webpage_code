"use client";

import { useEffect, useState } from "react";
import { highlightCode } from "@/lib/markdown-assets";

interface CodeBlockProps {
    code: string;
    /** The fence's language, lowercased; empty when the fence names none. */
    language: string;
    small?: boolean;
    /** A line under the header, e.g. why a diagram is shown as source. */
    note?: string;
}

/** A fenced code block: a header naming the language, then the code, coloured once highlight.js loads. */
export function CodeBlock({ code, language, small, note }: CodeBlockProps) {
    const [highlighted, setHighlighted] = useState<{ code: string; language: string; html: string } | null>(null);

    useEffect(() => {
        if (!language) return;
        let live = true;
        highlightCode(code, language).then(
            (html) => {
                if (live && html !== null) setHighlighted({ code, language, html });
            },
            () => {
                // CDN unreachable: the code stays plain.
            },
        );
        return () => {
            live = false;
        };
    }, [code, language]);

    const html = highlighted && highlighted.code === code && highlighted.language === language ? highlighted.html : null;
    const showHeader = language !== "" && language !== "text" && language !== "plaintext";

    return (
        <div className={`code-block not-prose ${small ? "my-3" : "my-6"}`}>
            {showHeader && <div className="code-block-header">{language}</div>}
            {note && <div className="code-block-note">{note}</div>}
            <pre className={`${small ? "text-[10px]" : "text-sm"} leading-relaxed`}>
                {html !== null ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
            </pre>
        </div>
    );
}
