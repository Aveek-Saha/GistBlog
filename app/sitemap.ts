import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";

import { getSiteUrl } from "../lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    "use cache";
    cacheLife("days");

    return [
        {
            url: getSiteUrl(),
            lastModified: new Date(),
            changeFrequency: "weekly",
            priority: 1,
        },
    ];
}
