import { configure, mount } from "@forsakringskassan/cypress-config/support";
import "./component.scss";

await configure({
    resetEmulatedMedia: true,
    failOnUncaughtException: true,
    afterEach: {
        htmlvalidate: true,
    },
});

Cypress.Commands.add("mount", mount);
