import { addAfterReport } from "./helpers/add-after-report";
import {
    type UncaughtExceptionEntry,
    formatUncaughtExceptionReport,
    normalizeError,
} from "./helpers/format-error";
import { getCurrentTest } from "./helpers/get-current-test";
import { getGlobalStore } from "./helpers/get-global-store";
import { getTestTitle } from "./helpers/get-test-title";
import { safeLog } from "./helpers/safe-log";
import { isSuppressedException } from "./suppress";

declare module "./helpers/get-global-store" {
    interface GlobalStore {
        "uncaught-exceptions": UncaughtExceptionEntry[];
    }
}

/**
 * Get the list of uncaught exceptions recorded so far in this spec.
 *
 * @internal
 */
export function getUncaughtExceptions(): UncaughtExceptionEntry[] {
    return getGlobalStore("uncaught-exceptions", () => []);
}

/**
 * Record an uncaught exception, returns `false` if the error is suppressed
 * by `suppressUncaughtException()` and should be ignored.
 *
 * @internal
 */
export function handleUncaughtException(
    err: unknown,
    runnable: Mocha.Runnable | undefined,
    promise: unknown,
): false | undefined {
    if (isSuppressedException(err)) {
        return false;
    }

    const test = getCurrentTest() ?? runnable;
    const { name, message, stack } = normalizeError(err);

    const entry: UncaughtExceptionEntry = {
        test: getTestTitle(test),
        attempt: Cypress.currentRetry + 1,
        name,
        message,
        stack,
        unhandledRejection: Boolean(promise),
    };
    getUncaughtExceptions().push(entry);

    safeLog({
        name: "uncaught exception",
        message: `${name}: ${message}`,
        consoleProps: () => ({ ...entry }),
    });

    /* let Cypress fail the current test as usual */
    return undefined;
}

/**
 * Registers the uncaught exception handler and the root `after()` hook
 * reporting all recorded exceptions.
 *
 * @internal
 */
export function registerUncaughtExceptionHandler(): void {
    Cypress.on("uncaught:exception", handleUncaughtException);

    addAfterReport(() => {
        const entries = getUncaughtExceptions();
        if (entries.length === 0) {
            return undefined;
        }
        const message = formatUncaughtExceptionReport(entries);
        entries.length = 0;
        return message;
    });
}
