/// <reference lib="dom" />

afterEach(() => {
    cy.document().then((document) => {
        const styles = Array.from(document.querySelectorAll("style")).filter(
            (element) => element.textContent.includes("[data-global-css-test]"),
        );
        expect(styles).to.have.length(0);
    });
});

describe("component-index.html", () => {
    it("should have teleport target", () => {
        cy.get("#teleport").should("exist");
    });
});

describe("component global CSS", () => {
    it("applies the configured CSS to mounted components", () => {
        cy.mount({
            template: `<p data-global-css-test>Global CSS</p>`,
        });
        cy.get("[data-global-css-test]").should(
            "have.css",
            "color",
            "rgb(12, 34, 56)",
        );
    });

    it("applies the configured CSS to the next test", () => {
        cy.mount({
            template: `<p data-global-css-test>Global CSS</p>`,
        });
        cy.get("[data-global-css-test]").should(
            "have.css",
            "color",
            "rgb(12, 34, 56)",
        );
    });
});
