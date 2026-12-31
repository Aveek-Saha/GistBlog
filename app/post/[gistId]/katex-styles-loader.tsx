"use client";

import dynamic from "next/dynamic";

export const KatexStyles = dynamic(
    () => import("./katex-styles").then((mod) => mod.KatexStyles),
    { ssr: true }
);
