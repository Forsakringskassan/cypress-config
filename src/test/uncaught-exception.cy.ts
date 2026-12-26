import { formatUncaughtExceptionReport } from "../support/helpers/format-error";
import { getUncaughtExceptions } from "../support/uncaught-exception";
import { suppressUncaughtException } from "@forsakringskassan/cypress-config/support";

let thrown = 0;

/* component throwing from a `setTimeout()` (i.e. asynchronously, outside of
 * any Cypress command) when the button is clicked */
const ThrowingComponent = {
    props: { message: { type: String, required: true } },
    methods: {
        onClick(this: { message: string }): void {
            /* eslint-disable-next-line unicorn/prefer-queue-microtask -- want a macrotask, like a real async callback */
            setTimeout(() => {
                thrown++;
                throw new TypeError(this.message);
            }, 0);
        },
    },
    template: /* HTML */ `
        <button type="button" @click="onClick">trigger</button>
    `,
};

function triggerException(message: string): void {
    const before = thrown;
    cy.mount(ThrowingComponent, { props: { message } });
    cy.get("button").click();
    cy.wrap(null).should(() => {
        expect(thrown).to.equal(before + 1);
    });
}

describe("uncaught exception", () => {
    beforeEach(() => {
        /* prevent stray entries from one test leaking to the next */
        getUncaughtExceptions().length = 0;
    });

    it("should record async exception with message, stack and test", () => {
        const logs: string[] = [];
        cy.on("log:added", (attrs: { name?: string; message?: string }) => {
            if (attrs.name === "uncaught exception") {
                logs.push(attrs.message ?? "");
            }
        });
        /* keep this test from failing so the record can be inspected, the
         * tracker records the exception regardless */
        cy.on("uncaught:exception", () => false);

        triggerException("async boom from setTimeout");

        cy.then(() => {
            /* take (and clear) the entries so the root `after()` hook passes */
            const entries = getUncaughtExceptions().splice(0);
            expect(entries).to.have.length(1);
            const [entry] = entries;
            expect(entry).to.deep.include({
                test: "uncaught exception should record async exception with message, stack and test",
                attempt: 1,
                name: "TypeError",
                message: "async boom from setTimeout",
                unhandledRejection: false,
            });
            expect(entry?.stack).to.match(/^\s+at /);
            expect(entry?.stack.split("\n")).to.have.length.at.most(11);

            const report = formatUncaughtExceptionReport(entries);
            expect(report).to.contain("Suite failed because 1 uncaught");
            expect(report).to.contain(
                `in "uncaught exception should record async exception with message, stack and test" (attempt 1):`,
            );
            expect(report).to.contain("TypeError: async boom from setTimeout");
            expect(report).to.contain(
                entry?.stack.split("\n", 1)[0]?.trim() ?? "<missing stack>",
            );

            expect(logs).to.include("TypeError: async boom from setTimeout");
        });
    });

    it("should record unhandled promise rejection", () => {
        cy.on("uncaught:exception", () => false);
        cy.window().then((win) => {
            void win.Promise.reject(new RangeError("rejected boom"));
        });
        cy.wrap(null).should(() => {
            expect(getUncaughtExceptions()).to.have.length(1);
        });
        cy.then(() => {
            const [entry] = getUncaughtExceptions().splice(0);
            expect(entry).to.deep.include({
                name: "RangeError",
                message: "rejected boom",
                unhandledRejection: true,
            });
        });
    });

    it("should suppress exception with exact message", () => {
        suppressUncaughtException("an expected boom happened");
        triggerException("an expected boom happened");
        cy.then(() => {
            expect(getUncaughtExceptions()).to.have.length(0);
        });
    });

    it("should suppress exception matching regexp", () => {
        suppressUncaughtException(/expected boom/);
        triggerException("another expected boom happened");
        cy.then(() => {
            expect(getUncaughtExceptions()).to.have.length(0);
        });
    });

    it("should suppress unhandled promise rejection", () => {
        suppressUncaughtException("rejected and suppressed");
        let seen = 0;
        cy.on("uncaught:exception", () => {
            seen++;
        });
        cy.window().then((win) => {
            void win.Promise.reject(new Error("rejected and suppressed"));
        });
        /* wait for the rejection to be reported */
        cy.wrap(null).should(() => {
            expect(seen).to.equal(1);
        });
        cy.then(() => {
            expect(getUncaughtExceptions()).to.have.length(0);
        });
    });

    it("should record exception when string is only a substring", () => {
        suppressUncaughtException("unrelated");
        cy.on("uncaught:exception", () => false);
        triggerException("unrelated boom");
        cy.then(() => {
            const entries = getUncaughtExceptions().splice(0);
            expect(entries.map((it) => it.message)).to.deep.equal([
                "unrelated boom",
            ]);
        });
    });

    it("should not keep suppression from previous test", () => {
        /* previous tests suppressed "an expected boom happened" */
        cy.on("uncaught:exception", () => false);
        triggerException("an expected boom happened");
        cy.then(() => {
            const entries = getUncaughtExceptions().splice(0);
            expect(entries.map((it) => it.message)).to.deep.equal([
                "an expected boom happened",
            ]);
        });
    });
});
