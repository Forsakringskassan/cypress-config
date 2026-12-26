import { createApp } from "vue";
import {
    getLateVueWarnings,
    getVueWarnings,
} from "../support/fail-on-warning-plugin";
import {
    failOnWarningPlugin,
    suppressWarning,
} from "@forsakringskassan/cypress-config/support";

const warningText = 'Property "missingProp" was accessed during render';

/* renders an undefined property, but only once `show` is set, i.e. the
 * warning is emitted from an async re-render (scheduler flush) */
const WarningComponent = {
    props: { delayed: { type: Boolean, default: false } },
    data: () => ({ show: false }),
    mounted(this: { delayed: boolean; show: boolean }): void {
        if (this.delayed) {
            setTimeout(() => {
                this.show = true;
            }, 10);
        }
    },
    template: /* HTML */ `
        <div>
            <button type="button" @click="show = true">show</button>
            <p v-if="show">{{ missingProp }}</p>
        </div>
    `,
};

/* root hook emitting a warning during teardown when enabled by a test */
let warnInTeardown = false;

afterEach(() => {
    if (!warnInTeardown) {
        return;
    }
    warnInTeardown = false;
    cy.get("button").click();
    cy.get("p").should("exist");
});

/* root hook registered after the support file */
after(function userRootAfter() {
    warnInTeardown = false;
});

describe("failOnWarningPlugin", () => {
    /* The first test in each pair is expected to fail once its commands have
     * finished. The failure is captured (and swallowed) with `cy.on("fail")`
     * and verified by the second test. */
    const failures: Record<string, string | undefined> = {};
    let failedRunnable: string | undefined;

    it("should fail test with warning from re-render after click", () => {
        cy.on("fail", (err, runnable) => {
            failures["click"] = err.message;
            failedRunnable = (runnable as { type?: string }).type;
        });
        cy.mount(WarningComponent);
        cy.get("button").click();
        cy.get("p").should("exist");
    });

    it("should have failed previous test with the warning text", () => {
        const failure = failures["click"];
        expect(failure, "test failure").to.be.a("string");
        /* a failing hook would skip all remaining tests */
        expect(failedRunnable, "failed runnable").to.equal("test");
        expect(failure).not.to.contain("we are skipping");
        expect(failure).to.contain("1 Vue warning emitted");
        expect(failure).to.contain(`[Vue warn]: ${warningText}`);
        expect(failure).to.contain(
            `in test "failOnWarningPlugin should fail test with warning from re-render after click"`,
        );
    });

    it("should fail test with warning from setTimeout", () => {
        cy.on("fail", (err) => {
            failures["timeout"] = err.message;
        });
        cy.mount(WarningComponent, { props: { delayed: true } });
        cy.get("p").should("exist");
    });

    it("should have failed previous test with the setTimeout warning", () => {
        const failure = failures["timeout"];
        expect(failure, "test failure").to.be.a("string");
        expect(failure).to.contain(`[Vue warn]: ${warningText}`);
        expect(failure).to.contain(
            `in test "failOnWarningPlugin should fail test with warning from setTimeout"`,
        );
    });

    it("should suppress warning with exact message", () => {
        suppressWarning(
            'Property "missingProp" was accessed during render but is not defined on instance.',
        );
        cy.mount(WarningComponent);
        cy.get("button").click();
        cy.get("p").should("exist");
        cy.then(() => {
            expect(getVueWarnings()).to.have.length(0);
        });
    });

    it("should not fail test with warning from root afterEach teardown", () => {
        cy.mount(WarningComponent);
        cy.then(() => {
            warnInTeardown = true;
        });
    });

    it("should keep teardown warning aside instead of failing this test", () => {
        expect(getVueWarnings()).to.have.length(0);
        /* take (and clear) the warning so the root `after()` hook passes */
        const warnings = getLateVueWarnings().splice(0);
        expect(
            warnings.map(({ test, message }) => ({ test, message })),
        ).to.deep.equal([
            {
                test: "failOnWarningPlugin should not fail test with warning from root afterEach teardown",
                message: `${warningText} but is not defined on instance.`,
            },
        ]);
    });

    it(
        "should not report warning from failed attempt when retry passes",
        { retries: 1 },
        () => {
            cy.mount(WarningComponent);
            if (Cypress.currentRetry > 0) {
                return;
            }
            cy.get("button").click();
            cy.get("p").should("exist");
            /* fail the attempt before its commands have finished */
            cy.get(".missing", { timeout: 100 }).should("exist");
        },
    );

    it("should have discarded warning from the failed attempt", () => {
        expect(getVueWarnings()).to.have.length(0);
        expect(getLateVueWarnings()).to.have.length(0);
    });

    it("should report late warnings after every other root after() hook", function () {
        let suite = this.test?.parent;
        while (suite?.parent) {
            suite = suite.parent;
        }
        const root = suite as unknown as {
            _afterAll: Array<{ title: string }>;
        };
        const titles = root._afterAll.map((it) => it.title);
        expect(titles.at(-1)).to.contain("runAfterReports");
        expect(titles.join("\n")).to.contain("userRootAfter");
    });

    it("should record warning even if previously installed warnHandler throws", () => {
        const app = createApp({});
        app.config.warnHandler = () => {
            throw new Error("handler failed");
        };
        app.use(failOnWarningPlugin());
        expect(() => {
            app.config.warnHandler?.("lorem ipsum", null, "");
        }).to.throw("handler failed");
        /* take (and clear) the warning so the test passes */
        const warnings = getVueWarnings().splice(0);
        expect(warnings.map((it) => it.message)).to.deep.equal(["lorem ipsum"]);
    });

    it("should call previously installed warnHandler", () => {
        const seen: string[] = [];
        cy.mount(WarningComponent, {
            global: {
                plugins: [
                    {
                        install(app) {
                            app.config.warnHandler = (msg) => {
                                seen.push(msg);
                            };
                        },
                    },
                ],
            },
        });
        cy.get("button").click();
        cy.get("p").should("exist");
        cy.then(() => {
            expect(seen.join("\n")).to.contain(warningText);
            /* take (and clear) the warning so the test passes */
            const warnings = getVueWarnings().splice(0);
            expect(warnings.map((it) => it.message).join("\n")).to.contain(
                warningText,
            );
        });
    });

    it("should suppress warning matching regexp", () => {
        suppressWarning(/was accessed during render/);
        cy.mount(WarningComponent);
        cy.get("button").click();
        cy.get("p").should("exist");
        cy.then(() => {
            expect(getVueWarnings()).to.have.length(0);
        });
    });

    it("should not suppress warning when string is only a substring", () => {
        cy.on("fail", (err) => {
            failures["substring"] = err.message;
        });
        suppressWarning("was accessed during render");
        cy.mount(WarningComponent);
        cy.get("button").click();
        cy.get("p").should("exist");
    });

    it("should have failed previous test despite substring suppression", () => {
        expect(failures["substring"]).to.contain(`[Vue warn]: ${warningText}`);
    });

    it("should not keep suppression from previous test", () => {
        cy.on("fail", (err) => {
            failures["leak"] = err.message;
        });
        /* previous tests suppressed this warning, this one does not */
        cy.mount(WarningComponent);
        cy.get("button").click();
        cy.get("p").should("exist");
    });

    it("should have failed previous test as suppression was cleared", () => {
        expect(failures["leak"]).to.contain(`[Vue warn]: ${warningText}`);
    });

    it("should throw when suppressing outside of a test", () => {
        cy.then(() => {
            /* simulate being called outside of a test (e.g. in `describe()`) */
            const runner = (
                Cypress as unknown as {
                    mocha: { getRunner(): { test?: unknown } };
                }
            ).mocha.getRunner();
            const { test } = runner;
            runner.test = undefined;
            try {
                expect(() => {
                    suppressWarning(/foo/);
                }).to.throw(
                    "suppressWarning() must be called from inside a test or a beforeEach() hook",
                );
            } finally {
                runner.test = test;
            }
        });
    });
});
