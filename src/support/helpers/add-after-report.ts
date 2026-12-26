import { getGlobalStore } from "./get-global-store";

declare module "./get-global-store" {
    interface GlobalStore {
        "after-reports": Array<() => string | undefined>;
    }
}

/**
 * Move the hook running `fn` last among the root `after()` hooks of the suite
 * running the current `before()` hook.
 *
 * Mocha runs root `after()` hooks in registration order and hooks cannot be
 * registered once the run has started, so the hook is moved from a root
 * `before()` hook: by then every root `after()` from the support file and the
 * spec file is registered.
 *
 * Relies on mocha internals, keeps registration order if they are missing.
 */
function moveHookLast(context: Mocha.Context, fn: () => void): void {
    const suite = context.test?.parent as
        { _afterAll?: Array<{ fn?: unknown }> } | undefined;
    const hooks = suite?._afterAll;
    if (!Array.isArray(hooks)) {
        return;
    }
    const index = hooks.findIndex((hook) => hook.fn === fn);
    if (index !== -1) {
        hooks.push(...hooks.splice(index, 1));
    }
}

/**
 * Add a report to a shared root `after()` hook.
 *
 * The report returns an error message, or `undefined` when there is nothing
 * to report. The hook fails with the messages from every report combined:
 * mocha stops at the first failing `after()` hook so with one hook per report
 * only the first failure would be shown.
 *
 * The hook runs after every other root `after()` hook so it reports what
 * happened during their teardown as well.
 *
 * @internal
 */
export function addAfterReport(report: () => string | undefined): void {
    const reports = getGlobalStore("after-reports", () => {
        const list: Array<() => string | undefined> = [];
        function runAfterReports(): void {
            /* run as a command so pending microtasks (e.g. `nextTick()`)
             * flush before reporting */
            cy.then(() => {
                const messages = list
                    .map((it) => it())
                    .filter((it): it is string => it !== undefined);
                if (messages.length > 0) {
                    throw new Error(messages.join("\n\n"));
                }
            });
        }
        after(runAfterReports);
        before(function moveAfterReportsLast(this: Mocha.Context) {
            moveHookLast(this, runAfterReports);
        });
        return list;
    });
    reports.push(report);
}
