import assert from "node:assert";
import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, it, mock } from "node:test";
import { type Manifest } from "@forsakringskassan/docs-generator";
import { Volume } from "memfs";
import { docsGeneratorPlugin } from "./docs-generator.ts";

const on = (() => undefined) as unknown as Cypress.PluginEvents;
const projectRoot = "/project";

function page(pagePath: string): Manifest["pages"][number] {
    return {
        path: pagePath,
        src: `docs/${pagePath}.md`,
        title: pagePath,
        redirect: null,
        outline: [],
        examples: [],
        resources: [],
    };
}

const manifest: Manifest = {
    pages: [page("index.html"), page("foo/bar.html"), page("sitemap.xml")],
};

let config: Cypress.PluginConfigOptions;

beforeEach(() => {
    const vol = Volume.fromJSON(
        { "temp/manifest.json": JSON.stringify(manifest) },
        projectRoot,
    );
    mock.method(fs, "readFile", vol.promises.readFile);
    config = {
        projectRoot,
        expose: {},
    } as unknown as Cypress.PluginConfigOptions;
});

afterEach(() => {
    mock.restoreAll();
});

function exposedPaths(config: Cypress.PluginConfigOptions): string[] {
    const pages = config.expose["pages"] as Manifest["pages"];
    return pages.map((it) => it.path);
}

await it("should read manifest relative to projectRoot", async () => {
    const result = await docsGeneratorPlugin(on, config, {
        filename: "temp/manifest.json",
    });
    assert.deepStrictEqual(exposedPaths(result), [
        "index.html",
        "foo/bar.html",
    ]);
});

await it("should read manifest from absolute path", async () => {
    const result = await docsGeneratorPlugin(on, config, {
        filename: path.join(projectRoot, "temp/manifest.json"),
    });
    assert.deepStrictEqual(exposedPaths(result), [
        "index.html",
        "foo/bar.html",
    ]);
});

await it("should throw error with resolved path when manifest is missing", async () => {
    const expected = path.join(projectRoot, "missing.json");
    await assert.rejects(
        docsGeneratorPlugin(on, config, { filename: "missing.json" }),
        (err: unknown) => {
            assert.ok(err instanceof Error);
            assert.ok(
                err.message.includes(expected),
                `expected "${err.message}" to include "${expected}"`,
            );
            assert.ok(err.cause, "expected error to have cause");
            return true;
        },
    );
});

await it("should use generator when given a docs instance", async () => {
    const sourceFiles = ["docs/**/*.md"];
    let received: unknown;
    const docs = {
        manifest(files: string[]): Promise<unknown> {
            received = files;
            return Promise.resolve(manifest);
        },
    };
    const result = await docsGeneratorPlugin(on, config, docs, sourceFiles);
    assert.strictEqual(received, sourceFiles);
    assert.deepStrictEqual(exposedPaths(result), [
        "index.html",
        "foo/bar.html",
    ]);
});
