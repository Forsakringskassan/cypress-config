import assert from "node:assert";
import { describe, it } from "node:test";
import {
    type UncaughtExceptionEntry,
    formatUncaughtExceptionReport,
    normalizeError,
    unwrapCypressMessage,
} from "./format-error.ts";

const cypressMessage = [
    "The following error originated from your application code, not from Cypress. It was caused by an unhandled promise rejection.",
    "",
    "  > first line",
    "second line",
    "",
    "When Cypress detects uncaught errors originating from your application it will automatically fail the current test.",
    "",
    "This behavior is configurable, and you can choose to turn this off by listening to the `uncaught:exception` event.",
].join("\n");

await describe("unwrapCypressMessage()", async () => {
    await it("should extract original message", () => {
        assert.strictEqual(
            unwrapCypressMessage(cypressMessage),
            "first line\nsecond line",
        );
    });

    await it("should return other messages unchanged", () => {
        assert.strictEqual(unwrapCypressMessage("boom"), "boom");
    });
});

await describe("normalizeError()", async () => {
    await it("should strip stack header and truncate stack", () => {
        const frames = Array.from(
            { length: 15 },
            (_, i) => `    at f${String(i)} (x.js:1:1)`,
        );
        const err = {
            name: "TypeError",
            message: "boom",
            stack: ["TypeError: boom", ...frames].join("\n"),
        };
        const result = normalizeError(err, 10);
        assert.strictEqual(result.name, "TypeError");
        assert.strictEqual(result.message, "boom");
        assert.deepStrictEqual(result.stack.split("\n"), [
            ...frames.slice(0, 10),
            "    ... (5 more lines)",
        ]);
    });

    await it("should handle non-error values", () => {
        assert.deepStrictEqual(normalizeError("a string"), {
            name: "Error",
            message: "a string",
            stack: "",
        });
    });
});

await describe("formatUncaughtExceptionReport()", async () => {
    await it("should list every entry with message and stack", () => {
        const entries: UncaughtExceptionEntry[] = [
            {
                test: "suite first",
                attempt: 1,
                name: "TypeError",
                message: "first boom",
                stack: "    at a (a.js:1:1)\n    at b (b.js:2:2)",
                unhandledRejection: false,
            },
            {
                test: "suite second",
                attempt: 2,
                name: "Error",
                message: "second boom",
                stack: "",
                unhandledRejection: true,
            },
        ];
        assert.strictEqual(
            formatUncaughtExceptionReport(entries),
            [
                "⚠️ Suite failed because 2 uncaught exceptions occurred earlier (a passing retry does not clear this):",
                "",
                '1) in "suite first" (attempt 1):',
                "    TypeError: first boom",
                "        at a (a.js:1:1)",
                "        at b (b.js:2:2)",
                "",
                '2) in "suite second" (attempt 2) (unhandled promise rejection):',
                "    Error: second boom",
            ].join("\n"),
        );
    });
});
