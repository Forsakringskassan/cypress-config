import { normalizeError } from "./helpers/format-error.ts";
import { getCurrentTest } from "./helpers/get-current-test.ts";
import { getGlobalStore } from "./helpers/get-global-store.ts";
import { safeLog } from "./helpers/safe-log.ts";

declare module "./helpers/get-global-store.ts" {
    interface GlobalStore {
        suppressions: Map<string, SuppressPattern[]>;
        "suppressions-hook": boolean;
        "suppress-uncaught-exception-hook": boolean;
    }
}

/**
 * A pattern for suppressing an error or warning: a string must equal the
 * message exactly, a regular expression is tested against the message.
 *
 * @internal
 */
export type SuppressPattern = string | RegExp;

/**
 * Returns `true` if the text matches the pattern.
 *
 * @internal
 */
export function matchesPattern(
    pattern: SuppressPattern,
    text: string,
): boolean {
    if (typeof pattern === "string") {
        return text === pattern;
    }
    /* reset in case the regexp is global or sticky */
    pattern.lastIndex = 0;
    return pattern.test(text);
}

function getSuppressionMap(): Map<string, SuppressPattern[]> {
    return getGlobalStore(
        "suppressions",
        () => new Map<string, SuppressPattern[]>(),
    );
}

/**
 * Add a suppression of the given kind for the current test.
 *
 * @internal
 * @param kind - Kind of suppression, e.g. `"warning"`.
 * @param fn - Name of the public function (used in error messages).
 * @param pattern - Pattern to suppress.
 */
export function addSuppression(
    kind: string,
    fn: string,
    pattern: SuppressPattern,
): void {
    if (!getCurrentTest()) {
        throw new Error(
            `${fn}() must be called from inside a test or a beforeEach() hook`,
        );
    }
    const map = getSuppressionMap();
    const patterns = map.get(kind) ?? [];
    patterns.push(pattern);
    map.set(kind, patterns);
}

/**
 * Find the first suppression of the given kind matching the text.
 *
 * @internal
 */
export function findSuppression(
    kind: string,
    text: string,
): SuppressPattern | undefined {
    const patterns = getSuppressionMap().get(kind) ?? [];
    return patterns.find((pattern) => matchesPattern(pattern, text));
}

/**
 * Remove all suppressions.
 *
 * @internal
 */
export function clearSuppressions(): void {
    getSuppressionMap().clear();
}

/**
 * Returns `true` if the uncaught exception is suppressed in the current test.
 *
 * @internal
 */
export function isSuppressedException(err: unknown): boolean {
    /* match against the original message, not the message rewritten by
     * Cypress ("The following error originated from your application code") */
    const { message } = normalizeError(err);
    return findSuppression("uncaught-exception", message) !== undefined;
}

/**
 * Returns `true` if the Vue warning is suppressed in the current test.
 *
 * @internal
 */
export function isSuppressedWarning(message: string): boolean {
    return findSuppression("warning", message) !== undefined;
}

/* suppressions only apply to the test (attempt) they were added in */
getGlobalStore("suppressions-hook", () => {
    if (typeof beforeEach !== "function") {
        return false;
    }
    beforeEach(() => {
        clearSuppressions();
    });
    return true;
});

/* Always honour `suppressUncaughtException()`, even when
 * `failOnUncaughtException` is not enabled. */
getGlobalStore("suppress-uncaught-exception-hook", () => {
    if (typeof Cypress === "undefined") {
        return false;
    }
    Cypress.on("uncaught:exception", (err: unknown) => {
        if (!isSuppressedException(err)) {
            return undefined;
        }
        const { name, message } = normalizeError(err);
        safeLog({
            name: "suppressed uncaught exception",
            message: `${name}: ${message}`,
        });
        return false;
    });
    return true;
});

/**
 * Suppress a Vue warning in the current test, i.e. it will not fail the test.
 *
 * A string must equal the warning message exactly, a regular expression is
 * tested against the warning message. The suppression only applies to the
 * current test (and attempt) and must be called from inside a test or a
 * `beforeEach()` hook. Multiple warnings can be suppressed by calling it
 * multiple times.
 *
 * Requires `failOnWarningPlugin()` (enabled by default by `mount`).
 *
 * @example
 *
 * ```ts
 * it("should warn about missing prop", () => {
 *     suppressWarning(/Missing required prop: "id"/);
 *     cy.mount(MyComponent);
 * });
 * ```
 *
 * @public
 * @since v1.13.0
 * @param pattern - Exact warning message or a regular expression to match.
 */
export function suppressWarning(pattern: string | RegExp): void {
    addSuppression("warning", "suppressWarning", pattern);
}

/**
 * Suppress an uncaught exception (or unhandled promise rejection) in the
 * current test, i.e. it will neither fail the test nor be reported by
 * `failOnUncaughtException`.
 *
 * A string must equal the error message exactly, a regular expression is
 * tested against the error message. The message is the original error message
 * (Cypress wraps it in "The following error originated from your application
 * code" which is not part of the match). The suppression only applies to the
 * current test (and attempt) and must be called from inside a test or a
 * `beforeEach()` hook. Multiple errors can be suppressed by calling it
 * multiple times.
 *
 * @example
 *
 * ```ts
 * it("should handle failed request", () => {
 *     suppressUncaughtException("Request failed with status code 500");
 *     cy.mount(MyComponent);
 * });
 * ```
 *
 * @public
 * @since v1.13.0
 * @param pattern - Exact error message or a regular expression to match.
 */
export function suppressUncaughtException(pattern: string | RegExp): void {
    addSuppression("uncaught-exception", "suppressUncaughtException", pattern);
}
