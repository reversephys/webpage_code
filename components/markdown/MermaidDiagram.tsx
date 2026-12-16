"use client";

import { useEffect, useId, useState } from "react";
import { loadMermaid } from "@/lib/markdown-assets";
import { CodeBlock } from "./CodeBlock";

interface MermaidDiagramProps {
    source: string;
    small?: boolean;
}

/** A ```mermaid block drawn as a diagram; the source shows until Mermaid loads, or if it fails. */
export function MermaidDiagram({ source, small }: MermaidDiagramProps) {
    // Mermaid uses the id in CSS selectors inside the SVG, so keep only safe characters.
    const id = `mermaid-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
    const [result, setResult] = useState<{ source: string; svg: string | null } | null>(null);

    useEffect(() => {
        let live = true;
        loadMermaid()
            .then((mermaid) => mermaid.render(id, source))
            .then(
                ({ svg }) => {
                    if (live) setResult({ source, svg });
                },
                () => {
                    // A syntax error can leave Mermaid's scratch element behind.
                    document.getElementById(`d${id}`)?.remove();
                    if (live) setResult({ source, svg: null });
                },
            );
        return () => {
            live = false;
        };
    }, [id, source]);

    const current = result && result.source === source ? result : null;
    if (current?.svg) {
        return (
            <div
                className={`mermaid-diagram not-prose ${small ? "my-3" : "my-8"}`}
                dangerouslySetInnerHTML={{ __html: current.svg }}
            />
        );
    }
    return (
        <CodeBlock
            code={source}
            language="mermaid"
            small={small}
            note={current ? "This diagram could not be drawn, so its source is shown." : undefined}
        />
    );
}
