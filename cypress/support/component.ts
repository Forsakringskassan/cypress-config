import { configure, mount } from "@forsakringskassan/cypress-config/support";
import globalCss from "./component.css?inline";
import "./component.scss";

await configure({
    component: {
        css: globalCss,
    },
    resetEmulatedMedia: true,
    afterEach: {
        htmlvalidate: true,
    },
});

Cypress.Commands.add("mount", mount);
