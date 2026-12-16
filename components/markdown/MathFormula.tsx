"use client";

import { useEffect, useState } from "react";
import { loadKatex, type Katex } from "@/lib/markdown-assets";

interface MathFormulaProps {
    tex: string;
    display: boolean;
}

function render(katex: Katex, tex: string, display: boolean): string | null {
    try {
        // throwOnError: false shows a bad formula in red instead of throwing.
        return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false });
    } catch {
        return null;
    }
}

/** A TeX formula, shown as source until KaTeX has loaded. */
export function MathFormula({ tex, display }: MathFormulaProps) {
    const [rendered, setRendered] = useState<{ tex: string; display: boolean; html: string | null } | null>(null);

    useEffect(() => {
        let live = true;
        loadKatex().then(
            (katex) => {
                if (live) setRendered({ tex, display, html: render(katex, tex, display) });
            },
            () => {
                // CDN unreachable: the source stays on screen.
            },
        );
        return () => {
            live = false;
        };
    }, [tex, display]);

    const html = rendered && rendered.tex === tex && rendered.display === display ? rendered.html : null;

    if (display) {
        return html ? (
            <span className="math-display" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
            <span className="math-display math-source">{tex.trim()}</span>
        );
    }
    return html ? (
        <span className="math-inline" dangerouslySetInnerHTML={{ __html: html }} />
    ) : (
        <span className="math-source">{tex.trim()}</span>
    );
}
