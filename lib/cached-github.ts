import { cacheLife, cacheTag } from "next/cache";

import {
    fetchAllPublishedBlogPosts,
    fetchGistById,
    fetchGistComments,
    fetchGitHubUser,
    GitHubError,
    validateGistId,
    validateGitHubUsername,
    type BlogPost,
    type GistComment,
    type GistPost,
    type Owner,
    type PostNavigation,
} from "./github";

export type CachedResult<T> =
    | { ok: true; data: T }
    | { ok: false; status: 400 | 404; message: string };

function handleExpectedError<T>(error: unknown): CachedResult<T> {
    if (error instanceof GitHubError && (error.status === 400 || error.status === 404)) {
        cacheLife("notFound");
        return { ok: false, status: error.status, message: error.message };
    }
    throw error;
}

async function loadGitHubUserCached(safeUsername: string): Promise<CachedResult<Owner>> {
    "use cache";
    cacheLife("gist");
    cacheTag("github-user", `github-user:${safeUsername.toLowerCase()}`);

    try {
        return { ok: true, data: await fetchGitHubUser(safeUsername) };
    } catch (error) {
        return handleExpectedError(error);
    }
}

export async function getCachedGitHubUser(
    username: string
): Promise<CachedResult<Owner>> {
    try {
        const safeUsername = validateGitHubUsername(username);
        return await loadGitHubUserCached(safeUsername);
    } catch (error) {
        if (error instanceof GitHubError && error.status === 400) {
            return { ok: false, status: 400, message: error.message };
        }
        throw error;
    }
}

async function loadPublishedBlogPostsCached(
    safeUsername: string
): Promise<CachedResult<BlogPost[]>> {
    "use cache";
    cacheLife("gist");
    cacheTag("blog-posts", `blog-posts:${safeUsername.toLowerCase()}`);

    try {
        return { ok: true, data: await fetchAllPublishedBlogPosts(safeUsername) };
    } catch (error) {
        return handleExpectedError(error);
    }
}

export async function getCachedPublishedBlogPosts(
    username: string
): Promise<CachedResult<BlogPost[]>> {
    try {
        const safeUsername = validateGitHubUsername(username);
        return await loadPublishedBlogPostsCached(safeUsername);
    } catch (error) {
        if (error instanceof GitHubError && error.status === 400) {
            return { ok: false, status: 400, message: error.message };
        }
        throw error;
    }
}

export async function getCachedAuthorBlog(
    username: string
): Promise<CachedResult<{ owner: Owner; posts: BlogPost[] }>> {
    let safeUsername: string;
    try {
        safeUsername = validateGitHubUsername(username);
    } catch (error) {
        if (error instanceof GitHubError && error.status === 400) {
            return { ok: false, status: 400, message: error.message };
        }
        throw error;
    }

    const [ownerResult, postsResult] = await Promise.all([
        loadGitHubUserCached(safeUsername),
        loadPublishedBlogPostsCached(safeUsername),
    ]);

    if (!ownerResult.ok) return ownerResult;
    if (!postsResult.ok) return postsResult;

    return {
        ok: true,
        data: {
            owner: ownerResult.data,
            posts: postsResult.data,
        },
    };
}

async function loadGistByIdCached(safeGistId: string): Promise<CachedResult<GistPost>> {
    "use cache";
    cacheLife("gist");
    cacheTag("gist", `gist:${safeGistId}`);

    try {
        return { ok: true, data: await fetchGistById(safeGistId) };
    } catch (error) {
        return handleExpectedError(error);
    }
}

export async function getCachedGistById(
    gistId: string
): Promise<CachedResult<GistPost>> {
    try {
        const safeGistId = validateGistId(gistId);
        return await loadGistByIdCached(safeGistId);
    } catch (error) {
        if (error instanceof GitHubError && error.status === 400) {
            return { ok: false, status: 400, message: error.message };
        }
        throw error;
    }
}

export async function getCachedPostNavigation(
    username: string,
    gistId: string
): Promise<PostNavigation> {
    let safeUsername: string;
    let safeGistId: string;
    try {
        safeUsername = validateGitHubUsername(username);
        safeGistId = validateGistId(gistId);
    } catch {
        return {};
    }

    const postsResult = await loadPublishedBlogPostsCached(safeUsername);
    if (!postsResult.ok) return {};

    const posts = postsResult.data;
    const index = posts.findIndex((post) => post.id.toLowerCase() === safeGistId);
    if (index === -1) return {};

    const previousPost = posts[index + 1];
    const nextPost = posts[index - 1];

    return {
        previous: previousPost
            ? { id: previousPost.id, title: previousPost.title }
            : undefined,
        next: nextPost ? { id: nextPost.id, title: nextPost.title } : undefined,
    };
}

async function loadFeedDataCached(
    safeUsername: string,
    limit: number
): Promise<CachedResult<{ owner: Owner; posts: BlogPost[] }>> {
    "use cache";
    cacheLife("feed");
    cacheTag("blog-feed", `blog-posts:${safeUsername.toLowerCase()}`);

    const [ownerResult, postsResult] = await Promise.all([
        loadGitHubUserCached(safeUsername),
        loadPublishedBlogPostsCached(safeUsername),
    ]);

    if (!ownerResult.ok) return ownerResult;
    if (!postsResult.ok) return postsResult;

    return {
        ok: true,
        data: {
            owner: ownerResult.data,
            posts: postsResult.data.slice(0, limit),
        },
    };
}

export async function getCachedRecentBlogPosts(
    username: string,
    limit = 20
): Promise<CachedResult<{ owner: Owner; posts: BlogPost[] }>> {
    try {
        const safeUsername = validateGitHubUsername(username);
        const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 50);
        return await loadFeedDataCached(safeUsername, safeLimit);
    } catch (error) {
        if (error instanceof GitHubError && error.status === 400) {
            return { ok: false, status: 400, message: error.message };
        }
        throw error;
    }
}

async function loadGistCommentsCached(
    safeGistId: string,
    expectedCount?: number
): Promise<CachedResult<GistComment[]>> {
    "use cache";
    cacheLife("gist");
    cacheTag("gist-comments", `gist-comments:${safeGistId}`);

    try {
        return {
            ok: true,
            data: await fetchGistComments(safeGistId, expectedCount),
        };
    } catch (error) {
        return handleExpectedError(error);
    }
}

export async function getCachedGistComments(
    gistId: string,
    expectedCount?: number
): Promise<CachedResult<GistComment[]>> {
    try {
        const safeGistId = validateGistId(gistId);
        return await loadGistCommentsCached(safeGistId, expectedCount);
    } catch (error) {
        if (error instanceof GitHubError && error.status === 400) {
            return { ok: false, status: 400, message: error.message };
        }
        throw error;
    }
}
