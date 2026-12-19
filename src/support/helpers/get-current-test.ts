interface MochaRunner {
    test?: Mocha.Runnable;
    currentRunnable?: Mocha.Runnable;
}

function getRunner(): MochaRunner | undefined {
    /* `Cypress.mocha` is not part of the public typings */
    const { mocha } = Cypress as unknown as {
        mocha?: { getRunner(): MochaRunner };
    };
    return mocha?.getRunner();
}

/**
 * Get the currently running mocha test (if any).
 *
 * @internal
 */
export function getCurrentTest(): Mocha.Runnable | undefined {
    return getRunner()?.test;
}

/**
 * Get the currently running mocha runnable, i.e. the test or the hook (if
 * any).
 *
 * @internal
 */
export function getCurrentRunnable(): Mocha.Runnable | undefined {
    return getRunner()?.currentRunnable;
}
