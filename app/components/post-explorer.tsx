"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface ExplorerPost {
    id: string;
    title: string;
    description: string;
    createdAt: string;
    tags: string[];
}

function parsePageParam(value: string | null): number {
    if (!value || !/^\d+$/.test(value)) return 1;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export function PostExplorer({
    posts,
    pageSize = 10,
}: {
    posts: ExplorerPost[];
    pageSize?: number;
}) {
    const [query, setQuery] = useState("");
    const [tag, setTag] = useState("");
    const [page, setPage] = useState(1);
    const [urlHydrated, setUrlHydrated] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const initialQuery = params.get("q") ?? "";
        const initialTag = params.get("tag") ?? "";
        const initialPage = parsePageParam(params.get("page"));
        if (initialQuery) setQuery(initialQuery);
        if (initialTag) setTag(initialTag);
        if (initialPage > 1) setPage(initialPage);
        setUrlHydrated(true);
    }, []);

    const tags = useMemo(
        () => Array.from(new Set(posts.flatMap((post) => post.tags))).sort(),
        [posts]
    );

    const filtered = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return posts.filter((post) => {
            const matchesQuery =
                !normalizedQuery ||
                `${post.title} ${post.description}`
                    .toLowerCase()
                    .includes(normalizedQuery);
            return matchesQuery && (!tag || post.tags.includes(tag));
        });
    }, [posts, query, tag]);

    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(page, pageCount);

    const visiblePosts = useMemo(
        () =>
            filtered.slice(
                (currentPage - 1) * pageSize,
                currentPage * pageSize
            ),
        [filtered, currentPage, pageSize]
    );

    useEffect(() => {
        if (!urlHydrated) return;
        const url = new URL(window.location.href);
        if (query) url.searchParams.set("q", query);
        else url.searchParams.delete("q");
        if (tag) url.searchParams.set("tag", tag);
        else url.searchParams.delete("tag");
        if (currentPage > 1) url.searchParams.set("page", String(currentPage));
        else url.searchParams.delete("page");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }, [query, tag, currentPage, urlHydrated]);

    function goToPage(nextPage: number) {
        setPage(nextPage);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    return (
        <>
            {posts.length > 1 || tags.length > 0 ? (
                <div className="post-filters">
                    <label>
                        <span className="sr-only">Filter posts</span>
                        <input
                            type="search"
                            placeholder="Filter posts"
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setPage(1);
                            }}
                        />
                    </label>
                    {tags.length > 0 ? (
                        <div className="tag-filters" aria-label="Filter by tag">
                            <button
                                type="button"
                                aria-pressed={!tag}
                                onClick={() => {
                                    setTag("");
                                    setPage(1);
                                }}
                            >
                                All
                            </button>
                            {tags.map((item) => (
                                <button
                                    type="button"
                                    key={item}
                                    aria-pressed={tag === item}
                                    onClick={() => {
                                        setTag(item);
                                        setPage(1);
                                    }}
                                >
                                    #{item}
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>
            ) : null}

            {visiblePosts.length > 0 ? (
                <>
                    <ul className="post-list">
                        {visiblePosts.map((post) => (
                            <li key={post.id}>
                                <Link href={`/post/${post.id}`} prefetch={true}>
                                    <div className="post-content">
                                        <h3>{post.title}</h3>
                                        {post.description ? (
                                            <p className="post-description">
                                                {post.description}
                                            </p>
                                        ) : null}
                                        {post.tags.length > 0 ? (
                                            <div className="post-tags">
                                                {post.tags.map((postTag) => (
                                                    <span key={postTag}>#{postTag}</span>
                                                ))}
                                            </div>
                                        ) : null}
                                    </div>
                                    <div className="post-row-end">
                                        <time
                                            className="post-date"
                                            dateTime={post.createdAt}
                                        >
                                            {new Date(post.createdAt).toLocaleDateString(
                                                "en-US",
                                                {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                    timeZone: "UTC",
                                                }
                                            )}
                                        </time>
                                        <span className="post-arrow" aria-hidden="true">
                                            →
                                        </span>
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    {pageCount > 1 ? (
                        <nav className="pagination" aria-label="Blog pagination">
                            {currentPage > 1 ? (
                                <button
                                    type="button"
                                    onClick={() => goToPage(currentPage - 1)}
                                >
                                    ← Previous
                                </button>
                            ) : (
                                <span />
                            )}
                            <span>
                                Page {currentPage} of {pageCount}
                            </span>
                            {currentPage < pageCount ? (
                                <button
                                    type="button"
                                    onClick={() => goToPage(currentPage + 1)}
                                >
                                    Next →
                                </button>
                            ) : (
                                <span />
                            )}
                        </nav>
                    ) : null}
                </>
            ) : (
                <div className="empty-state compact-empty-state">
                    <strong>No matching posts.</strong>
                    <p>Try a different search or tag.</p>
                </div>
            )}
        </>
    );
}
