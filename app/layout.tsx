import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SiteFooter, SiteHeader } from "./components/site-header";
import { getSiteUrl } from "../lib/site";
import "./globals.css";

const geistSans = Geist({
    subsets: ["latin"],
    variable: "--font-geist-sans",
    display: "swap",
});

const geistMono = Geist_Mono({
    subsets: ["latin"],
    variable: "--font-geist-mono",
    display: "swap",
});

export const metadata: Metadata = {
    metadataBase: new URL(getSiteUrl()),
    applicationName: "GistBlog",
    title: {
        default: "GistBlog — Turn GitHub Gists into blog posts",
        template: "%s — GistBlog",
    },
    description: "Turn your GitHub Gists into fast, readable blog posts.",
    alternates: { canonical: "/" },
    openGraph: {
        type: "website",
        siteName: "GistBlog",
        title: "GistBlog — Turn GitHub Gists into blog posts",
        description: "Turn your GitHub Gists into fast, readable blog posts.",
        url: "/",
    },
    twitter: {
        card: "summary_large_image",
        title: "GistBlog — Turn GitHub Gists into blog posts",
        description: "Turn your GitHub Gists into fast, readable blog posts.",
    },
};

export const viewport: Viewport = {
    colorScheme: "light dark",
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#fcfbfb" },
        { media: "(prefers-color-scheme: dark)", color: "#130f0f" },
    ],
};

const themeScript = `
try {
  const saved = localStorage.getItem("gistblog-theme");
  const preferred = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = saved || preferred;
} catch (_) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <link
                    rel="preconnect"
                    href="https://avatars.githubusercontent.com"
                    crossOrigin="anonymous"
                />
                <script dangerouslySetInnerHTML={{ __html: themeScript }} />
            </head>
            <body className={`${geistSans.variable} ${geistMono.variable}`}>
                <div className="page-shell">
                    <SiteHeader />
                    <div className="page-content">{children}</div>
                    <SiteFooter />
                </div>
            </body>
        </html>
    );
}
