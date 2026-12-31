import "highlight.js/styles/atom-one-dark.css";

import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

import { hasMathSyntax } from "../../../lib/markdown";
import { articleMarkdownComponents } from "./article-markdown-shared";

export async function ArticleMarkdown({
    markdownContent,
}: {
    markdownContent: string;
}) {
    if (hasMathSyntax(markdownContent)) {
        const { ArticleMarkdownWithMath } = await import("./article-markdown-math");
        return <ArticleMarkdownWithMath markdownContent={markdownContent} />;
    }

    return (
        <ReactMarkdown
            skipHtml
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeSlug, [rehypeHighlight, { detect: false }]]}
            components={articleMarkdownComponents}
        >
            {markdownContent}
        </ReactMarkdown>
    );
}
