import type { Components } from "react-markdown";

import { CodeBlock } from "../../components/code-block";

export const articleMarkdownComponents: Components = {
    a: ({ children, ...props }) => (
        <a {...props} rel="nofollow noopener noreferrer">
            {children}
        </a>
    ),
    pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
    img: ({ title, ...props }) => (
        <figure className="article-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                {...props}
                title={title ?? undefined}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
            />
            {title ? <figcaption>{title}</figcaption> : null}
        </figure>
    ),
};
