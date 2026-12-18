/// <reference lib="dom" />

import type * as FkuiVue from "@fkui/vue";
import {
    type UseEmulatedMedia,
    useEmulatedMedia,
} from "../utils/use-emulated-media";

function resetEmulatedMedia(emulatedMedia: UseEmulatedMedia): void {
    if (!emulatedMedia.isEnabled()) {
        return;
    }
    emulatedMedia.reset();
    const event = "remote:debugger:protocol";
    cy.wrap(Cypress.automation(event, emulatedMedia.cdp()), {
        log: false,
    });
}

/**
 * Configure plugins.
 *
 * @public
 * @since v1.1.0
 */
export async function configure(options: {
    fkuiVue?: typeof FkuiVue;

    component?: {
        /** Global CSS to apply when running component tests. */
        css?: string;
    };

    /** When enabled, any emulated CSS media features will be reset between runs */
    resetEmulatedMedia: boolean;

    afterEach: {
        htmlvalidate: boolean;
    };
}): Promise<void> {
    const { config } = options.fkuiVue ?? (await import("@fkui/vue"));

    if (options.afterEach.htmlvalidate) {
        afterEach(() => {
            cy.htmlvalidate();
        });
    }

    if (options.resetEmulatedMedia) {
        const emulatedMedia = useEmulatedMedia();
        afterEach(() => {
            resetEmulatedMedia(emulatedMedia);
        });
        beforeEach(() => {
            resetEmulatedMedia(emulatedMedia);
        });
    }

    /* When running component tests, configure FKUI to use the default teleport
     * target from `assets/component-index.ts`. When running E2E we assume the
     * application has configured this itself. */
    /* eslint-disable-next-line unicorn/prefer-early-return -- keep component-specific configuration together */
    if (Cypress.testingType === "component") {
        config.teleportTarget = "#teleport";

        if (options.component?.css === undefined) {
            return;
        }

        const css = options.component.css;
        let style: HTMLElement | undefined;
        beforeEach(() => {
            cy.document().then((document) => {
                style = document.createElement("style");
                style.textContent = css;
                document.head.append(style);
            });
        });
        afterEach(() => {
            style?.remove();
            style = undefined;
        });
    }
}
