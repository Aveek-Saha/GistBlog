import Link from "next/link";

import { GistUrlForm } from "./components/gist-url-form";
import { PublishingToolkit } from "./components/publishing-toolkit";

const features = [
    ["GitHub is the CMS", "Write and revise with the editor and workflow you already use."],
    ["Readable by default", "Responsive typography, syntax highlighting, tables, and task lists."],
    ["Fast and private", "Server-rendered pages with no analytics, advertising, or reader accounts."],
    ["Always connected", "Every article links directly to its original gist and revision history."],
];

export default function Home() {
    return (
        <main>
            <section className="hero-section">
                <div className="hero-copy">
                    <h1>
                        Your GitHub Gists,
                        <br />
                        as blog posts.
                    </h1>
                    <p className="hero-description">
                        Paste a public Markdown gist URL or GitHub username to read it as a
                        clean article.
                    </p>
                </div>
                <GistUrlForm />
            </section>

            <section className="product-preview" aria-label="GistBlog article preview">
                <div className="preview-toolbar">
                    <span className="preview-address">
                        gistblog.vercel.app/post/<strong>d00efa...</strong>
                    </span>
                </div>
                <div className="preview-body">
                    <aside className="preview-author">
                        <div className="avatar-placeholder">AS</div>
                        <div>
                            <strong>Aveek Saha</strong>
                            <span>5 posts</span>
                        </div>
                    </aside>
                    <article className="preview-article">
                        <div className="preview-meta">
                            <span>Apr 30, 2021</span>
                            <span>4 min read</span>
                        </div>
                        <h2>Welcome to a Gist blog post</h2>
                        <p>
                            Write in a standard GitHub Gist and share a focused reading view
                            with syntax highlighting, math, and a table of contents.
                        </p>
                        <pre>
                            <code>
                                <span>const</span> post = <span>await</span> publish(gist);
                            </code>
                        </pre>
                    </article>
                </div>
            </section>

            <section className="content-section" id="how-it-works">
                <div className="section-heading">
                    <h2>How it works</h2>
                </div>
                <ol className="steps-list">
                    <li>
                        <span>1</span>
                        <div>
                            <strong>Write in Markdown</strong>
                            <p>
                                Create a public GitHub Gist with a file ending in{" "}
                                <code>_post.md</code>.
                            </p>
                        </div>
                    </li>
                    <li>
                        <span>2</span>
                        <div>
                            <strong>Paste the URL</strong>
                            <p>Paste the gist URL above to render the post directly from GitHub.</p>
                        </div>
                    </li>
                    <li>
                        <span>3</span>
                        <div>
                            <strong>Share the post</strong>
                            <p>Share the GistBlog URL. Edits to the gist appear automatically.</p>
                        </div>
                    </li>
                </ol>
            </section>

            <section className="content-section feature-section">
                <div className="section-heading">
                    <h2>What it includes</h2>
                </div>
                <ul className="feature-list">
                    {features.map(([title, description]) => (
                        <li key={title}>
                            <p>
                                <strong>{title}</strong>
                                {description}
                            </p>
                        </li>
                    ))}
                </ul>
                <Link
                    className="secondary-link"
                    href="/post/d00efa8f43ec7f4e540e9c0c08873e60"
                    prefetch={true}
                >
                    Read an example
                    <span aria-hidden="true">→</span>
                </Link>
            </section>

            <section className="content-section toolkit-section" id="publishing-tools">
                <div className="section-heading">
                    <h2>Frontmatter generator</h2>
                    <p>
                        Generate YAML frontmatter to set a custom title, description,
                        date, or tags at the top of your gist.
                    </p>
                </div>
                <PublishingToolkit />
            </section>

            <section className="content-section faq-section">
                <div className="section-heading">
                    <h2>Common questions</h2>
                </div>
                <div className="faq-list">
                    <details>
                        <summary>Does GistBlog copy or own my writing?</summary>
                        <p>No. GitHub remains the source of truth and every post links back to it.</p>
                    </details>
                    <details>
                        <summary>What Markdown is supported?</summary>
                        <p>
                            GitHub-flavored Markdown including tables, task lists, links, and
                            fenced code blocks. Raw HTML is disabled for safety.
                        </p>
                    </details>
                    <details>
                        <summary>How do I make an author page?</summary>
                        <p>
                            Visit <code>gistblog.vercel.app/your-github-username</code>. Public
                            gists ending in <code>_post.md</code> appear automatically.
                        </p>
                    </details>
                </div>
            </section>
        </main>
    );
}
