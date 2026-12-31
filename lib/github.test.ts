import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import {
    fetchBlogPage,
    fetchGistComments,
    fetchGistById,
    fetchPostNavigation,
    findPostFile,
    GitHubError,
    parsePostMarkdown,
    publishedDate,
    sizedAvatarUrl,
    validateGistId,
    validateGitHubUsername,
    validatePage,
} from "./github";

const originalFetch = globalThis.fetch;

afterEach(() => {
    globalThis.fetch = originalFetch;
});

test("validates route parameters before using them in GitHub requests", () => {
    assert.equal(validateGitHubUsername("octocat"), "octocat");
    assert.equal(validateGistId("AA12bc"), "aa12bc");
    assert.equal(validatePage(2), 2);

    assert.throws(() => validateGitHubUsername("-invalid"), GitHubError);
    assert.throws(() => validateGitHubUsername("bad--name"), GitHubError);
    assert.throws(() => validateGistId("../../etc/passwd"), GitHubError);
    assert.throws(() => validatePage(0), GitHubError);
});

test("selects the _post.md file even when it is not the first gist file", () => {
    const files = {
        "notes.txt": {
            filename: "notes.txt",
            type: "text/plain",
            raw_url: "https://example.com/notes.txt",
            language: "Text",
        },
        "my_post.md": {
            filename: "my_post.md",
            type: "text/markdown",
            raw_url: "https://example.com/my_post.md",
            language: "Markdown",
        },
    };

    assert.equal(findPostFile(files)?.filename, "my_post.md");
});

test("parses only the supported bounded frontmatter fields", () => {
    const markdown = `---
title: "A safe title"
description: A short description
tags: [nextjs, security]
unknown: ignored
---
# Article

Hello.`;

    assert.deepEqual(parsePostMarkdown(markdown), {
        content: "# Article\n\nHello.",
        metadata: {
            title: "A safe title",
            description: "A short description",
            tags: ["nextjs", "security"],
        },
    });
});

test("loads blog post details concurrently", async () => {
    const owner = {
        login: "octocat",
        avatar_url: "https://avatars.githubusercontent.com/u/1",
        html_url: "https://github.com/octocat",
    };
    const summaries = Array.from({ length: 5 }, (_, index) => ({
        id: `abcde${index}`,
        html_url: `https://gist.github.com/abcde${index}`,
        files: {
            [`post_${index}_post.md`]: {
                filename: `post_${index}_post.md`,
                type: "text/markdown",
                raw_url: `https://example.com/post-${index}.md`,
                language: "Markdown",
            },
        },
        description: null,
        owner,
        created_at: `2026-08-0${index + 1}T00:00:00Z`,
        updated_at: `2026-08-0${index + 1}T00:00:00Z`,
    }));

    let activeDetailRequests = 0;
    let maxActiveDetailRequests = 0;

    globalThis.fetch = async (input) => {
        const url = String(input);
        if (url.includes("/users/octocat/gists")) {
            return Response.json(summaries);
        }
        if (url.endsWith("/users/octocat")) {
            return Response.json(owner);
        }

        const id = url.split("/").at(-1) ?? "";
        const summary = summaries.find((gist) => gist.id === id);
        assert.ok(summary);

        activeDetailRequests += 1;
        maxActiveDetailRequests = Math.max(
            maxActiveDetailRequests,
            activeDetailRequests
        );
        await new Promise((resolve) => setTimeout(resolve, 10));
        activeDetailRequests -= 1;

        const filename = Object.keys(summary.files)[0];
        return Response.json({
            ...summary,
            files: {
                [filename]: {
                    ...summary.files[filename],
                    content: `---\ntitle: Post ${id}\n---\nBody`,
                    truncated: false,
                },
            },
        });
    };

    const blog = await fetchBlogPage("octocat");
    assert.equal(blog.posts.length, 5);
    assert.ok(maxActiveDetailRequests > 1);
});

test("converts a missing GitHub gist into a typed 404 error", async () => {
    globalThis.fetch = async () =>
        new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });

    await assert.rejects(fetchGistById("abcde"), (error: unknown) => {
        return error instanceof GitHubError && error.status === 404;
    });
});

test("does not fetch a truncated gist from an untrusted raw URL", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
        calls += 1;
        return Response.json({
            id: "abcde",
            html_url: "https://gist.github.com/abcde",
            files: {
                "unsafe_post.md": {
                    filename: "unsafe_post.md",
                    type: "text/markdown",
                    raw_url: "https://attacker.example/internal",
                    language: "Markdown",
                    content: "partial",
                    truncated: true,
                },
            },
            description: null,
            owner: {
                login: "octocat",
                avatar_url: "https://avatars.githubusercontent.com/u/1",
                html_url: "https://github.com/octocat",
            },
            created_at: "2026-08-01T00:00:00Z",
            updated_at: "2026-08-01T00:00:00Z",
        });
    };

    await assert.rejects(fetchGistById("abcde"), (error: unknown) => {
        return error instanceof GitHubError && error.status === 502;
    });
    assert.equal(calls, 1);
});

test("loads and bounds safe gist comment fields", async () => {
    globalThis.fetch = async (input) => {
        assert.match(String(input), /\/gists\/abcde\/comments\?per_page=100&page=1$/);
        return Response.json([
            {
                id: 42,
                body: "Hello **from GitHub**",
                created_at: "2026-08-01T00:00:00Z",
                updated_at: "2026-08-02T00:00:00Z",
                author_association: "OWNER",
                user: {
                    login: "octocat",
                    avatar_url: "https://avatars.githubusercontent.com/u/1",
                    html_url: "https://github.com/octocat",
                },
                ignored: "field",
            },
            { id: "invalid", body: null },
        ]);
    };

    assert.deepEqual(await fetchGistComments("abcde"), [
        {
            id: 42,
            body: "Hello **from GitHub**",
            createdAt: "2026-08-01T00:00:00Z",
            updatedAt: "2026-08-02T00:00:00Z",
            authorAssociation: "OWNER",
            author: {
                login: "octocat",
                avatar_url: "https://avatars.githubusercontent.com/u/1",
                html_url: "https://github.com/octocat",
            },
        },
    ]);
});

test("uses custom frontmatter date and falls back when missing or invalid", () => {
    const fallback = "2026-12-31T12:00:00Z";
    assert.equal(publishedDate({ date: "2019-05-13" }, fallback), "2019-05-13T00:00:00.000Z");
    assert.equal(publishedDate({}, fallback), fallback);
    assert.equal(publishedDate({ date: "2021-02-31" }, fallback), fallback);
    assert.equal(publishedDate({ date: "not-a-date" }, fallback), fallback);
});

test("sorts blog pages and post navigation by frontmatter date", async () => {
    const owner = {
        login: "octocat",
        avatar_url: "https://avatars.githubusercontent.com/u/1",
        html_url: "https://github.com/octocat",
    };
    const rawBodies: Record<string, string> = {
        "https://gist.githubusercontent.com/octocat/aaaa1/raw/old_post.md":
            "---\ntitle: Older Post\ndate: 2018-03-04\n---\nBody",
        "https://gist.githubusercontent.com/octocat/bbbb2/raw/mid_post.md":
            "---\ntitle: Middle Post\ndate: 2020-07-18\n---\nBody",
        "https://gist.githubusercontent.com/octocat/cccc3/raw/default_post.md":
            "---\ntitle: Default Date Post\n---\nBody",
        "https://gist.githubusercontent.com/octocat/dddd4/raw/draft_post.md":
            "---\ntitle: Hidden Draft\ndate: 2025-01-01\ndraft: true\n---\nBody",
    };
    const summaries = [
        {
            id: "aaaa1",
            html_url: "https://gist.github.com/aaaa1",
            files: {
                "old_post.md": {
                    filename: "old_post.md",
                    type: "text/markdown",
                    raw_url: "https://gist.githubusercontent.com/octocat/aaaa1/raw/old_post.md",
                    language: "Markdown",
                },
            },
            description: null,
            owner,
            created_at: "2026-12-31T15:00:00Z",
            updated_at: "2026-12-31T15:00:00Z",
        },
        {
            id: "bbbb2",
            html_url: "https://gist.github.com/bbbb2",
            files: {
                "mid_post.md": {
                    filename: "mid_post.md",
                    type: "text/markdown",
                    raw_url: "https://gist.githubusercontent.com/octocat/bbbb2/raw/mid_post.md",
                    language: "Markdown",
                },
            },
            description: null,
            owner,
            created_at: "2026-12-31T14:00:00Z",
            updated_at: "2026-12-31T14:00:00Z",
        },
        {
            id: "cccc3",
            html_url: "https://gist.github.com/cccc3",
            files: {
                "default_post.md": {
                    filename: "default_post.md",
                    type: "text/markdown",
                    raw_url: "https://gist.githubusercontent.com/octocat/cccc3/raw/default_post.md",
                    language: "Markdown",
                },
            },
            description: null,
            owner,
            created_at: "2021-04-30T16:42:42Z",
            updated_at: "2021-04-30T16:42:42Z",
        },
        {
            id: "dddd4",
            html_url: "https://gist.github.com/dddd4",
            files: {
                "draft_post.md": {
                    filename: "draft_post.md",
                    type: "text/markdown",
                    raw_url: "https://gist.githubusercontent.com/octocat/dddd4/raw/draft_post.md",
                    language: "Markdown",
                },
            },
            description: null,
            owner,
            created_at: "2026-12-31T16:00:00Z",
            updated_at: "2026-12-31T16:00:00Z",
        },
    ];

    globalThis.fetch = async (input) => {
        const url = String(input);
        if (url.includes("/users/octocat/gists")) return Response.json(summaries);
        if (url.endsWith("/users/octocat")) return Response.json(owner);
        if (url in rawBodies) return new Response(rawBodies[url]);
        throw new Error(`Unexpected fetch: ${url}`);
    };

    const blog = await fetchBlogPage("octocat");
    assert.equal(blog.totalPosts, 3);
    assert.deepEqual(
        blog.posts.map((post) => [post.id, post.createdAt]),
        [
            ["cccc3", "2021-04-30T16:42:42Z"],
            ["bbbb2", "2020-07-18T00:00:00.000Z"],
            ["aaaa1", "2018-03-04T00:00:00.000Z"],
        ]
    );

    const nav = await fetchPostNavigation("octocat", "bbbb2");
    assert.deepEqual(nav, {
        next: { id: "cccc3", title: "Default Date Post" },
        previous: { id: "aaaa1", title: "Older Post" },
    });
});

test("does not mark an unedited backdated gist as updated", async () => {
    globalThis.fetch = async () =>
        Response.json({
            id: "abcde",
            html_url: "https://gist.github.com/abcde",
            files: {
                "backdated_post.md": {
                    filename: "backdated_post.md",
                    type: "text/markdown",
                    raw_url: "https://gist.githubusercontent.com/octocat/abcde/raw/backdated_post.md",
                    language: "Markdown",
                    content: "---\ntitle: Backdated\ndate: 2018-08-05\n---\nHello",
                    truncated: false,
                },
            },
            description: null,
            owner: {
                login: "octocat",
                avatar_url: "https://avatars.githubusercontent.com/u/1",
                html_url: "https://github.com/octocat",
            },
            created_at: "2026-12-31T17:00:00Z",
            updated_at: "2026-12-31T17:00:01Z",
            history: [{ version: "rev1" }],
        });

    const post = await fetchGistById("abcde");
    assert.equal(post.createdAt, "2018-08-05T00:00:00.000Z");
    assert.equal(post.wasUpdated, false);
});

test("appends size parameter only to GitHub avatar URLs", () => {
    assert.equal(
        sizedAvatarUrl("https://avatars.githubusercontent.com/u/1?v=4", 128),
        "https://avatars.githubusercontent.com/u/1?v=4&s=128"
    );
    assert.equal(
        sizedAvatarUrl("https://example.com/avatar.png", 128),
        "https://example.com/avatar.png"
    );
});
