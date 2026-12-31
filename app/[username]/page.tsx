import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PostExplorer } from "../components/post-explorer";
import Loading from "../loading";
import {
    getCachedAuthorBlog,
    getCachedGitHubUser,
} from "../../lib/cached-github";
import { BLOG_POSTS_PER_PAGE, sizedAvatarUrl } from "../../lib/github";
import { absoluteUrl } from "../../lib/site";

interface UserPostsPageProps {
    params: Promise<{ username: string }>;
}

export async function generateStaticParams() {
    return [{ username: "Aveek-Saha" }];
}

export async function generateMetadata({ params }: UserPostsPageProps): Promise<Metadata> {
    const { username } = await params;
    try {
        const result = await getCachedGitHubUser(username);
        if (!result.ok) return { title: "Author blog" };

        const owner = result.data;
        const title = `${owner.name || owner.login}'s GistBlog`;
        const description = owner.bio || `Technical notes and articles by ${owner.login}.`;
        return {
            title,
            description,
            alternates: {
                canonical: absoluteUrl(`/${owner.login}`),
                types: {
                    "application/rss+xml": absoluteUrl(`/${owner.login}/feed.xml`),
                    "application/atom+xml": absoluteUrl(`/${owner.login}/atom.xml`),
                },
            },
            openGraph: {
                type: "website",
                title,
                description,
                url: absoluteUrl(`/${owner.login}`),
            },
        };
    } catch {
        return { title: "Author blog" };
    }
}

async function AuthorBlogContent({ params }: UserPostsPageProps) {
    const { username } = await params;
    const result = await getCachedAuthorBlog(username);
    if (!result.ok) notFound();

    const { owner, posts } = result.data;
    const totalPosts = posts.length;

    return (
        <main className="blog-page">
            <header className="profile-header">
                <div className="profile-identity">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        className="profile-picture"
                        src={sizedAvatarUrl(owner.avatar_url, 128)}
                        alt={`${owner.login}'s avatar`}
                        width={64}
                        height={64}
                        decoding="async"
                    />
                    <div>
                        <h1>{owner.name || owner.login}</h1>
                        <div className="profile-meta">
                            <span>@{owner.login}</span>
                            <span>
                                {totalPosts} {totalPosts === 1 ? "post" : "posts"}
                            </span>
                        </div>
                        {owner.bio ? <p className="profile-bio">{owner.bio}</p> : null}
                        <div className="profile-details">
                            {owner.location ? <span>{owner.location}</span> : null}
                            {owner.blog ? (
                                <a href={owner.blog} target="_blank" rel="noreferrer">
                                    Website ↗
                                </a>
                            ) : null}
                            <a href={`/${owner.login}/feed.xml`}>RSS</a>
                        </div>
                    </div>
                </div>
                <a
                    href={owner.html_url}
                    className="profile-link"
                    target="_blank"
                    rel="noreferrer"
                >
                    View GitHub
                    <span aria-hidden="true">↗</span>
                </a>
            </header>

            <section className="posts-section" aria-label="Blog posts">
                <div className="posts-section-header">
                    <h2>Posts</h2>
                </div>

                {posts.length === 0 ? (
                    <div className="empty-state">
                        <strong>No published posts yet.</strong>
                        <p>
                            Create a public GitHub Gist ending in <code>_post.md</code> to
                            publish your first article here.
                        </p>
                    </div>
                ) : (
                    <PostExplorer
                        pageSize={BLOG_POSTS_PER_PAGE}
                        posts={posts.map((post) => ({
                            id: post.id,
                            title: post.title,
                            description: post.description,
                            createdAt: post.createdAt,
                            tags: post.metadata.tags ?? [],
                        }))}
                    />
                )}
            </section>
        </main>
    );
}

export default function UserPostsPage({ params }: UserPostsPageProps) {
    return (
        <Suspense fallback={<Loading />}>
            <AuthorBlogContent params={params} />
        </Suspense>
    );
}
