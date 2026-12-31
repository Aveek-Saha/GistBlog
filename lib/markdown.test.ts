import assert from "node:assert/strict";
import { test } from "node:test";

import {
    escapeXml,
    extractTableOfContents,
    hasMathSyntax,
    readingTime,
    stripDuplicateTitle,
} from "./markdown";

test("removes only a duplicated leading article title", () => {
    assert.equal(
        stripDuplicateTitle("# My **Post**\n\nBody", "My Post"),
        "Body"
    );
    assert.equal(stripDuplicateTitle("## Introduction\n\nBody", "My Post"), "## Introduction\n\nBody");
});

test("extracts unique level-two and level-three headings outside code fences", () => {
    const markdown = "## Setup\n### Install\n## Setup\n```md\n## ignored\n```";
    assert.deepEqual(extractTableOfContents(markdown), [
        { depth: 2, id: "setup", label: "Setup" },
        { depth: 3, id: "install", label: "Install" },
        { depth: 2, id: "setup-1", label: "Setup" },
    ]);
});

test("computes a minimum reading time and escapes XML", () => {
    assert.equal(readingTime("A short post"), 1);
    assert.equal(escapeXml(`<tag title="x">&`), "&lt;tag title=&quot;x&quot;&gt;&amp;");
});

test("detects inline and block math while ignoring code blocks and plain currency", () => {
    assert.equal(hasMathSyntax("Plain prose without math."), false);
    assert.equal(hasMathSyntax("Costs $5 today."), false);
    assert.equal(hasMathSyntax("Inline `$x + y$` code is ignored."), false);
    assert.equal(hasMathSyntax("```sh\necho $HOME\n$$\n```"), false);
    assert.equal(hasMathSyntax("Euler's identity $e^{i\\pi} + 1 = 0$."), true);
    assert.equal(hasMathSyntax("$$\n\\int_0^1 x^2 dx\n$$"), true);
});
