"use client";

import { useMemo, useState } from "react";

function yamlString(value: string): string {
    return value
        .replace(/[\r\n]+/g, " ")
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .trim();
}

export function PublishingToolkit() {
    const [title, setTitle] = useState("My article title");
    const [description, setDescription] = useState("A concise description of the post.");
    const [date, setDate] = useState("");
    const [tags, setTags] = useState("javascript, notes");
    const [copied, setCopied] = useState(false);
    const [copyFailed, setCopyFailed] = useState(false);

    const frontmatter = useMemo(() => {
        const safeTitle = yamlString(title);
        const safeDescription = yamlString(description);
        const safeDate = yamlString(date);
        const safeTags = tags
            .split(",")
            .map(yamlString)
            .filter(Boolean)
            .slice(0, 10)
            .map((tag) => `"${tag}"`)
            .join(", ");
        const lines = [
            "---",
            `title: "${safeTitle}"`,
            `description: "${safeDescription}"`,
        ];
        if (safeDate) lines.push(`date: "${safeDate}"`);
        lines.push(`tags: [${safeTags}]`, "draft: false", "---");
        return lines.join("\n");
    }, [date, description, tags, title]);

    async function copy(value: string) {
        try {
            await navigator.clipboard.writeText(value);
            setCopyFailed(false);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
        } catch {
            setCopyFailed(true);
        }
    }

    return (
        <div className="toolkit-grid">
            <div className="generator-fields">
                <label>
                    Title
                    <input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
                </label>
                <label>
                    Description
                    <input
                        value={description}
                        maxLength={500}
                        onChange={(event) => setDescription(event.target.value)}
                    />
                </label>
                <label>
                    Date
                    <input
                        type="date"
                        value={date}
                        onChange={(event) => setDate(event.target.value)}
                    />
                </label>
                <label>
                    Tags
                    <input
                        value={tags}
                        placeholder="javascript, notes"
                        onChange={(event) => setTags(event.target.value)}
                    />
                </label>
            </div>
            <div className="frontmatter-output">
                <div>
                    <span>post_frontmatter.yaml</span>
                    <button type="button" onClick={() => copy(frontmatter)}>
                        {copied ? "Copied" : "Copy"}
                    </button>
                </div>
                <pre>{frontmatter}</pre>
            </div>
            {copyFailed ? (
                <p className="copy-status" role="status" aria-live="polite">
                    Copy failed. Select the text and copy it manually.
                </p>
            ) : null}
        </div>
    );
}
