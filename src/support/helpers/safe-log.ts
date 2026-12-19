/**
 * Write to the command log.
 *
 * Must never fail, so guard against `Cypress.log()` throwing when called
 * outside of a command context.
 *
 * @internal
 */
export function safeLog(options: Partial<Cypress.LogConfig>): void {
    try {
        Cypress.log(options);
    } catch {
        /* do nothing */
    }
}
