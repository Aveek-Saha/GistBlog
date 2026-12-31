import { createAtomFeed } from "../../../lib/feed";
import { getCachedRecentBlogPosts } from "../../../lib/cached-github";
import { GitHubError } from "../../../lib/github";

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ username: string }> }
) {
    const { username } = await params;
    try {
        const result = await getCachedRecentBlogPosts(username, 20);
        if (!result.ok) {
            return new Response("Unable to generate feed", { status: result.status });
        }
        const { owner, posts } = result.data;
        return new Response(createAtomFeed(owner, posts), {
            headers: {
                "Content-Type": "application/atom+xml; charset=utf-8",
                "Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400",
            },
        });
    } catch (error) {
        const status = error instanceof GitHubError ? error.status : 500;
        return new Response("Unable to generate feed", { status });
    }
}
