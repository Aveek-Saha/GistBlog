import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ArticleActions } from "../../components/article-actions";
import { GistComments } from "../../components/gist-comments";
import Loading from "../../loading";
import {
    getCachedGistById,
    getCachedPostNavigation,
    getCachedPublishedBlogPosts,
} from "../../../lib/cached-github";
import { sizedAvatarUrl } from "../../../lib/github";
import {
    extractTableOfContents,
    readingTime,
    stripDuplicateTitle,
} from "../../../lib/markdown";
import { absoluteUrl } from "../../../lib/site";
import { ArticleMarkdown } from "./article-markdown";

const EXAMPLE_GIST_ID = "d00efa8f43ec7f4e540e9c0c08873e60";

interface PostPageProps {
    params: Promise<{ gistId: string }>;
}

export async function generateStaticParams() {
    try {
        const result = await getCachedPublishedBlogPosts("Aveek-Saha");
        if (result.ok && result.data.length > 0) {
            return result.data.map((post) => ({ gistId: post.id }));
        }
    } catch {
        // Fall back to the featured example post when GitHub is unavailable at build time.
    }
    return [{ gistId: EXAMPLE_GIST_ID }];
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
    const { gistId: rawGistId } = await params;
    const gistId = rawGistId.trim().toLowerCase();
    try {
        const result = await getCachedGistById(gistId);
        if (!result.ok) return { title: "Gist article" };

        const post = result.data;
        if (post.metadata.draft) return { title: "Draft", robots: { index: false } };
        const internalUrl = absoluteUrl(`/post/${gistId}`);
        const canonical = post.metadata.canonical || internalUrl;
        return {
            title: post.title,
            description: post.description || `A GistBlog article by ${post.owner.login}.`,
            authors: [{ name: post.owner.name || post.owner.login, url: post.owner.html_url }],
            alternates: { canonical },
            openGraph: {
                type: "article",
                title: post.title,
                description: post.description,
                url: canonical,
                publishedTime: post.createdAt,
                modifiedTime: post.updatedAt,
                authors: [post.owner.html_url],
                tags: post.metadata.tags,
                images: post.metadata.image ? [post.metadata.image] : undefined,
            },
            twitter: {
                card: "summary_large_image",
                title: post.title,
                description: post.description,
                images: post.metadata.image ? [post.metadata.image] : undefined,
            },
        };
    } catch {
        return { title: "Gist article" };
    }
}

async function ArticleNavigation({
    ownerLogin,
    gistId,
}: {
    ownerLogin: string;
    gistId: string;
}) {
    const navigation = await getCachedPostNavigation(ownerLogin, gistId);
    if (!navigation.previous && !navigation.next) return null;

    return (
        <nav className="article-navigation" aria-label="More articles">
            {navigation.previous ? (
                <Link href={`/post/${navigation.previous.id}`} prefetch={true}>
                    <span>← Previous</span>
                    <strong>{navigation.previous.title}</strong>
                </Link>
            ) : (
                <span />
            )}
            {navigation.next ? (
                <Link href={`/post/${navigation.next.id}`} prefetch={true}>
                    <span>Next →</span>
                    <strong>{navigation.next.title}</strong>
                </Link>
            ) : (
                <span />
            )}
        </nav>
    );
}

async function ArticlePageContent({ params }: PostPageProps) {
    const { gistId } = await params;
    const result = await getCachedGistById(gistId);
    if (!result.ok) notFound();

    const post = result.data;
    if (post.metadata.draft) notFound();

    const markdownContent = stripDuplicateTitle(post.markdownContent, post.title);
    const tableOfContents = extractTableOfContents(markdownContent);
    const minutes = readingTime(markdownContent);
    const wasUpdated = post.wasUpdated;
    const avatarSrc = sizedAvatarUrl(post.owner.avatar_url, 96);

    return (
        <main className="article-page">
            <ArticleActions title={post.title} />
            <header className="article-hero">
                <div className="article-breadcrumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={avatarSrc}
                        alt=""
                        width={24}
                        height={24}
                        decoding="async"
                    />
                    <Link href={`/${post.owner.login}`} prefetch={true}>
                        {post.owner.login}
                    </Link>
                    <span aria-hidden="true">/</span>
                    <a href={post.gistUrl} target="_blank" rel="noreferrer">
                        source gist ↗
                    </a>
                </div>

                <div className="article-heading">
                    <h1>{post.title}</h1>
                    {post.description ? (
                        <p className="article-deck">{post.description}</p>
                    ) : null}
                    <div className="article-meta">
                        <time dateTime={post.createdAt}>
                            {new Date(post.createdAt).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                                timeZone: "UTC",
                            })}
                        </time>
                        <span>{minutes} min read</span>
                        {wasUpdated ? (
                            <span>
                                Updated{" "}
                                {new Date(post.updatedAt).toLocaleDateString("en-US", {
                                    month: "short",
                                    year: "numeric",
                                    timeZone: "UTC",
                                })}
                            </span>
                        ) : null}
                        {post.metadata.tags?.map((tag) => (
                            <span className="article-tag" key={tag}>
                                #{tag}
                            </span>
                        ))}
                    </div>
                </div>
            </header>

            <div className="article-layout">
                <aside className="article-aside">
                    <div className="article-source-links">
                        <span>Actions</span>
                        <a href={post.gistUrl} target="_blank" rel="noreferrer">
                            View source ↗
                        </a>
                        <a href={`/post/${gistId}/raw`}>Download Markdown</a>
                        <a href="#comments-heading">
                            {post.comments}{" "}
                            {post.comments === 1 ? "comment" : "comments"}
                        </a>
                    </div>

                    {tableOfContents.length > 0 ? (
                        <nav className="table-of-contents" aria-label="On this page">
                            <span>On this page</span>
                            <ol>
                                {tableOfContents.map((heading) => (
                                    <li data-depth={heading.depth} key={heading.id}>
                                        <a href={`#${heading.id}`}>{heading.label}</a>
                                    </li>
                                ))}
                            </ol>
                        </nav>
                    ) : null}
                </aside>

                <article className="prose">
                    <ArticleMarkdown markdownContent={markdownContent} />
                </article>
            </div>

            <GistComments
                key={gistId}
                gistId={gistId}
                gistUrl={post.gistUrl}
                totalComments={post.comments}
            />

            <Suspense fallback={null}>
                <ArticleNavigation ownerLogin={post.owner.login} gistId={gistId} />
            </Suspense>

            <footer className="article-footer">
                <div className="article-author">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={avatarSrc}
                        alt=""
                        width={40}
                        height={40}
                        loading="lazy"
                        decoding="async"
                    />
                    <div>
                        <strong>{post.owner.name || post.owner.login}</strong>
                        <span>Published from a GitHub Gist</span>
                    </div>
                </div>
                <Link
                    className="secondary-button"
                    href={`/${post.owner.login}`}
                    prefetch={true}
                >
                    More from {post.owner.login}
                </Link>
            </footer>
        </main>
    );
}

export default function PostPage({ params }: PostPageProps) {
    return (
        <Suspense fallback={<Loading />}>
            <ArticlePageContent params={params} />
        </Suspense>
    );
}
