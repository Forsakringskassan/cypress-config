/**
 * Get a human-readable title for a test.
 *
 * @internal
 */
export function getTestTitle(test: Mocha.Runnable | undefined): string {
    return test?.fullTitle() ?? test?.title ?? "<unknown test>";
}
