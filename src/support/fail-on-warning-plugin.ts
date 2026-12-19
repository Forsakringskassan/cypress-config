import { type Plugin } from "vue";
import { addAfterReport } from "./helpers/add-after-report";
import { getCurrentRunnable, getCurrentTest } from "./helpers/get-current-test";
import { getGlobalStore } from "./helpers/get-global-store";
import { getTestTitle } from "./helpers/get-test-title";
import { safeLog } from "./helpers/safe-log";
import { isSuppressedWarning } from "./suppress";

declare module "./helpers/get-global-store" {
    interface GlobalStore {
        "vue-warnings": VueWarningEntry[];
        "vue-warnings-late": VueWarningEntry[];
        "vue-warnings-attempt": { current: TestAttempt | undefined };
        "vue-warnings-hook": boolean;
    }
}

/**
 * A recorded Vue warning.
 *
 * @internal
 */
export interface VueWarningEntry {
    /** Full title of the test running when the warning was emitted */
    test: string;
    /** Warning message */
    message: string;
    /** Vue component trace */
    trace: string;
    /** `true` if emitted during `afterEach()` or `after()` teardown */
    teardown: boolean;
}

/**
 * The mocha test object of a single test attempt.
 *
 * @internal
 */
export interface TestAttempt {
    state?: string;
}

/**
 * Get the list of Vue warnings recorded in the current test.
 *
 * @internal
 */
export function getVueWarnings(): VueWarningEntry[] {
    return getGlobalStore("vue-warnings", () => []);
}

/**
 * Get the list of Vue warnings recorded after the test they were emitted in
 * finished, e.g. during `afterEach()` teardown. They are reported once all
 * tests in the spec have run.
 *
 * @internal
 */
export function getLateVueWarnings(): VueWarningEntry[] {
    return getGlobalStore("vue-warnings-late", () => []);
}

/**
 * Format the error message for one or more Vue warnings.
 *
 * @internal
 */
export function formatVueWarnings(entries: VueWarningEntry[]): string {
    const count = entries.length;
    const noun = count === 1 ? "warning" : "warnings";
    const body = entries.map((entry, index) => {
        const lines = [
            `${String(index + 1)}) [Vue warn]: ${entry.message}`,
            `    in test "${entry.test}"`,
        ];
        const trace = entry.trace.trim();
        if (trace) {
            lines.push(
                ...trace.split("\n").map((line) => `    ${line.trim()}`),
            );
        }
        return lines.join("\n");
    });
    return [`${String(count)} Vue ${noun} emitted:`, ...body].join("\n\n");
}

/**
 * Throws if any Vue warnings has been recorded, and clears the list.
 *
 * @internal
 */
export function assertNoVueWarnings(): void {
    const entries = getVueWarnings();
    if (entries.length === 0) {
        return;
    }
    const message = formatVueWarnings(entries);
    entries.length = 0;
    throw new Error(message);
}

/**
 * Get the error message for Vue warnings recorded after the test they were
 * emitted in finished, and clears the list. Returns `undefined` if there are
 * none.
 *
 * @internal
 */
export function takeLateVueWarningsReport(): string | undefined {
    settleVueWarnings(getAttemptStore().current);
    const entries = getLateVueWarnings();
    if (entries.length === 0) {
        return undefined;
    }
    const message = [
        "Vue warnings emitted after the test finished (e.g. during afterEach() or after() teardown).",
        formatVueWarnings(entries),
    ].join("\n\n");
    entries.length = 0;
    return message;
}

/**
 * `true` once the current test has finished, i.e. during `afterEach()` and
 * `after()` teardown: mocha sets the test state before running them.
 */
function isTeardown(): boolean {
    const test = getCurrentTest();
    return !test || test.state !== undefined;
}

/**
 * Get the test attempt which most recently started.
 */
function getAttemptStore(): { current: TestAttempt | undefined } {
    return getGlobalStore("vue-warnings-attempt", () => ({
        current: undefined,
    }));
}

/**
 * Settle the warnings left over once a test attempt has finished, i.e. not
 * asserted when its commands finished.
 *
 * If the attempt failed the warnings emitted by the attempt itself are
 * discarded: the attempt already failed (and may be retried), reporting them
 * again would fail the spec even if a retry passes. Warnings emitted during
 * teardown, and all warnings from a passing attempt, are kept aside to be
 * reported in the root `after()` hook.
 *
 * @internal
 */
export function settleVueWarnings(attempt: TestAttempt | undefined): void {
    const failed = attempt?.state === "failed";
    const late = getLateVueWarnings();
    for (const entry of getVueWarnings().splice(0)) {
        if (failed && !entry.teardown) {
            safeLog({
                name: "discarded vue warning",
                message: `${entry.message} (from failed attempt of "${entry.test}")`,
                consoleProps: () => ({ ...entry }),
            });
        } else {
            late.push(entry);
        }
    }
}

/* The warn handler must not throw: Vue rethrows errors from warnings emitted
 * during async updates (re-renders, scheduler flushes etc.) as uncaught
 * exceptions which loses the warning and attributes it to whatever test is
 * running. Instead warnings are collected and asserted once the test is done.
 *
 * The assertion runs when the command queue of the test itself ends so it
 * fails the test (and is retried as usual): failing a root `afterEach()` hook
 * would skip all remaining tests in the spec. Warnings emitted after that (in
 * `afterEach()` teardown) can no longer fail their test, they are kept aside
 * when the next test starts and reported in a root `after()` hook. Warnings
 * from an attempt which failed before its commands finished are discarded,
 * see `settleVueWarnings()`. */
getGlobalStore("vue-warnings-hook", () => {
    if (typeof Cypress === "undefined" || typeof after !== "function") {
        return false;
    }
    const events = Cypress as unknown as {
        on(event: "command:queue:before:end", fn: () => void): void;
    };
    events.on("command:queue:before:end", () => {
        const test = getCurrentTest();
        if (test && getCurrentRunnable() === test) {
            assertNoVueWarnings();
        }
    });
    Cypress.on("test:before:run", (_attributes, test) => {
        const attempt = getAttemptStore();
        settleVueWarnings(attempt.current);
        attempt.current = test;
    });
    addAfterReport(takeLateVueWarningsReport);
    return true;
});

/**
 * Fails Cypress test if a Vue warning is encountered.
 *
 * Warnings are collected and the test fails once its commands have finished,
 * listing every warning emitted during the test. Warnings emitted after the
 * test finished (e.g. during `afterEach()` teardown) fail the spec in a root
 * `after()` hook instead.
 *
 * Use `suppressWarning()` to allow a specific warning in a test.
 *
 * @public
 * @since v1.10.0
 */
export function failOnWarningPlugin(): Plugin {
    return {
        install(app) {
            const originalHandler = app.config.warnHandler;
            app.config.warnHandler = (msg, vm, trace) => {
                /* record before forwarding: if the previous handler throws
                 * the warning must not be lost */
                const consoleProps = (): object => ({ message: msg, trace });
                if (isSuppressedWarning(msg)) {
                    safeLog({
                        name: "suppressed vue warning",
                        message: msg,
                        consoleProps,
                    });
                } else {
                    getVueWarnings().push({
                        /* outside a test (e.g. root `after()`) use the hook */
                        test: getTestTitle(
                            getCurrentTest() ?? getCurrentRunnable(),
                        ),
                        message: msg,
                        trace,
                        teardown: isTeardown(),
                    });
                    safeLog({
                        name: "vue warning",
                        message: msg,
                        consoleProps,
                    });
                }
                if (originalHandler) {
                    originalHandler(msg, vm, trace);
                }
            };
        },
    };
}
