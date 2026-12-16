"use client";

import ReactMarkdown, { defaultUrlTransform, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import Image from "next/image";
import { CodeBlock } from "@/components/markdown/CodeBlock";
import { MathFormula } from "@/components/markdown/MathFormula";
import { MermaidDiagram } from "@/components/markdown/MermaidDiagram";
import { DISPLAY_MATH, INLINE_MATH, protectMath } from "@/lib/markdown-math";

interface MarkdownRendererProps {
    content: string;
    small?: boolean;
    /** Keep `blob:` URLs, so a draft can preview images that are not uploaded yet. */
    allowBlobUrls?: boolean;
}

// react-markdown drops URLs whose protocol it does not know, blob: included.
const keepBlobUrls = (url: string) => (url.startsWith("blob:") ? url : defaultUrlTransform(url));

/** The language and text of a fenced code block, read from its <pre><code> node. */
function readCodeBlock(node: ExtraProps["node"]): { language: string; code: string } | null {
    const code = node?.children[0];
    if (!code || code.type !== "element" || code.tagName !== "code") return null;
    const classes = code.properties.className;
    const language = Array.isArray(classes)
        ? classes.map(String).find((name) => name.startsWith("language-"))?.slice("language-".length)
        : undefined;
    const text = code.children.map((child) => (child.type === "text" ? child.value : "")).join("");
    return { language: (language ?? "").toLowerCase(), code: text.replace(/\n$/, "") };
}

export function MarkdownRenderer({ content, small, allowBlobUrls }: MarkdownRendererProps) {
    return (
        <div className={`prose ${small ? 'prose-sm' : 'prose-lg'} dark:prose-invert mx-auto max-w-none prose-code:before:content-none prose-code:after:content-none prose-th:px-4 prose-td:px-4`}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                urlTransform={allowBlobUrls ? keepBlobUrls : undefined}
                components={{
                    h1: ({ children }) => (
                        <h1 className={`${small ? 'text-xl mt-5 mb-2' : 'text-4xl mt-12 mb-6'} font-bold font-serif tracking-tight`}>{children}</h1>
                    ),
                    h2: ({ children }) => (
                        <h2 className={`${small ? 'text-lg mt-4 mb-2 pb-2' : 'text-3xl mt-10 mb-4 pb-3'} font-bold font-serif tracking-tight border-b border-gray-200 dark:border-gray-700`}>{children}</h2>
                    ),
                    h3: ({ children }) => (
                        <h3 className={`${small ? 'text-base mt-3 mb-2' : 'text-2xl mt-8 mb-3'} font-semibold font-serif tracking-tight`}>{children}</h3>
                    ),
                    h4: ({ children }) => (
                        <h4 className={`${small ? 'text-sm mt-3 mb-1' : 'text-xl mt-6 mb-2'} font-semibold font-serif tracking-tight`}>{children}</h4>
                    ),
                    h6: ({ children }) => (
                        <h6 className={`${small ? 'text-[11px] mt-2 mb-1' : 'text-base mt-4 mb-2'} font-semibold font-serif tracking-tight text-gray-500`}>{children}</h6>
                    ),
                    p: ({ children }) => (
                        <div className={`${small ? 'mb-3 text-[11px]' : 'mb-6 text-base'} leading-relaxed text-gray-700 dark:text-gray-300`}>
                            {children}
                        </div>
                    ),
                    ul: ({ children }) => (
                        <ul className={`list-disc ${small ? 'pl-4 mb-3 text-[11px]' : 'pl-6 mb-6 text-base'} text-gray-700 dark:text-gray-300`}>{children}</ul>
                    ),
                    ol: ({ children }) => (
                        <ol className={`list-decimal ${small ? 'pl-4 mb-3 text-[11px]' : 'pl-6 mb-6 text-base'} text-gray-700 dark:text-gray-300`}>{children}</ol>
                    ),
                    li: ({ children }) => (
                        <li className={`${small ? 'mb-1 text-[11px]' : 'mb-2 text-base'}`}>{children}</li>
                    ),
                    img: (props) => {
                        const { src, alt } = props;
                        if (!src) return null;
                        return (
                            <span className={`block ${small ? 'my-3' : 'my-8'}`}>
                                <Image
                                    src={src as string}
                                    alt={alt || ""}
                                    width={800}
                                    height={450}
                                    className="w-full h-auto rounded-lg shadow-md"
                                    unoptimized
                                />
                            </span>
                        );
                    },
                    // Every fenced block, with or without a language, is drawn here; `code`
                    // below is then only ever inline code.
                    pre: ({ node, children }) => {
                        const block = readCodeBlock(node);
                        if (!block) return <pre>{children}</pre>;
                        if (block.language === "math") return <MathFormula tex={block.code} display />;
                        if (block.language === "mermaid") return <MermaidDiagram source={block.code} small={small} />;
                        return <CodeBlock code={block.code} language={block.language} small={small} />;
                    },
                    code: ({ children }) => {
                        // Formulas inside a sentence arrive as inline code tagged by protectMath.
                        if (typeof children === "string" && (children.startsWith(INLINE_MATH) || children.startsWith(DISPLAY_MATH))) {
                            return <MathFormula tex={children.slice(1)} display={children.startsWith(DISPLAY_MATH)} />;
                        }
                        return (
                            <code className={`bg-gray-100 dark:bg-gray-800 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded font-mono ${small ? 'text-[10px]' : 'text-sm'}`}>
                                {children}
                            </code>
                        );
                    },
                    table: ({ children }) => (
                        // Wide tables scroll inside their own box instead of
                        // pushing the whole page sideways on narrow screens.
                        // The wrapper carries the margin prose gave the table
                        // (2em of its font size) so spacing stays the same.
                        <div className={`overflow-x-auto ${small ? 'my-[22px]' : 'my-8'}`}>
                            <table className={`min-w-full my-0! border-collapse border border-gray-300 dark:border-gray-600 ${small ? 'text-[11px]' : 'text-base'}`}>
                                {children}
                            </table>
                        </div>
                    ),
                }}
            >
                {protectMath(content)}
            </ReactMarkdown>
        </div>
    );
}
