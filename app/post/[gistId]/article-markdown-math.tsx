import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import { articleMarkdownComponents } from "./article-markdown-shared";
import { KatexStyles } from "./katex-styles-loader";

export function ArticleMarkdownWithMath({
    markdownContent,
}: {
    markdownContent: string;
}) {
    return (
        <>
            <KatexStyles />
            <ReactMarkdown
                skipHtml
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[
                    rehypeSlug,
                    [rehypeHighlight, { detect: false }],
                    [rehypeKatex, { strict: "warn" }],
                ]}
                components={articleMarkdownComponents}
            >
                {markdownContent}
            </ReactMarkdown>
        </>
    );
}
