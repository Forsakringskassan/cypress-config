import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import {
    addSuppression,
    clearSuppressions,
    findSuppression,
    matchesPattern,
} from "./suppress.ts";

function stubCurrentTest(test: object | undefined): void {
    Object.defineProperty(globalThis, "Cypress", {
        value: { mocha: { getRunner: () => ({ test }) } },
        configurable: true,
        writable: true,
    });
}

await describe("matchesPattern()", async () => {
    await it("should require string to match exactly", () => {
        assert.strictEqual(matchesPattern("foo bar", "foo bar"), true);
        assert.strictEqual(matchesPattern("foo", "foo bar"), false);
    });

    await it("should test regexp", () => {
        assert.strictEqual(matchesPattern(/o b/, "foo bar"), true);
        assert.strictEqual(matchesPattern(/^bar/, "foo bar"), false);
    });

    await it("should handle global regexp repeatedly", () => {
        const pattern = /foo/g;
        assert.strictEqual(matchesPattern(pattern, "foo"), true);
        assert.strictEqual(matchesPattern(pattern, "foo"), true);
    });
});

await describe("addSuppression()", async () => {
    afterEach(() => {
        clearSuppressions();
    });

    await it("should add suppression of given kind", () => {
        stubCurrentTest({ title: "test" });
        addSuppression("warning", "suppressWarning", /foo/);
        addSuppression("warning", "suppressWarning", "exact");
        assert.deepStrictEqual(findSuppression("warning", "a foo"), /foo/);
        assert.strictEqual(findSuppression("warning", "exact"), "exact");
        assert.strictEqual(findSuppression("warning", "bar"), undefined);
        assert.strictEqual(findSuppression("other", "a foo"), undefined);
    });

    await it("should throw when called outside of a test", () => {
        stubCurrentTest(undefined);
        assert.throws(
            () => {
                addSuppression("warning", "suppressWarning", /foo/);
            },
            {
                message:
                    "suppressWarning() must be called from inside a test or a beforeEach() hook",
            },
        );
    });
});
