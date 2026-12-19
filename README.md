# `@forsakringskassan/cypress-config`

Sharable Cypress configuration building blocks for Försäkringskassan.

## Install

```bash
npm install --save-dev @forsakringskassan/cypress-config
```

If you previously had these packages installed, they can be uninstalled:

```bash
npm rm \
  @forsakringskassan/cypress-axe \
  cypress-html-validate \
  mocha-multi-reporters
```

- [Usage](#usage)
- [Commands](#commands)
- [Axe plugin](#axe-plugin)
- [docs-generator plugin](#docs-generator-plugin)
- [HTML-Validate plugin](#html-validate-plugin)

## Usage

In `cypress.config.ts`, replace the vanilla `defineConfig()` helper from `cypress` with `@forsakringskassan/cypress-config` and pass in `import.meta.dirname` as the first parameter:

```diff
-import { defineConfig } from "cypress";
+import { defineConfig } from "@forsakringskassan/cypress-config";

-export default defineConfig({
+export default defineConfig(import.meta.dirname, {
   /* ... */
 });
```

It works the same but is preconfigured with new defaults.

> [!TIP]
> The `defineConfig()` helper does not require the configuration object as the second parameter.
> Unless you are explicitly overwriting the default configuration it is recommended to call `defineConfig()` without it.
>
> ```ts
> export default defineConfig(import.meta.dirname);
> ```
>
> This ensures maximum compatibility with future releases.

A configuration function is available for usage in `cypress/support/e2e.ts` and/or `cypress/support/component.ts`:

```ts
import { configure } from "@forsakringskassan/cypress-config/support";

await configure({
    resetEmulatedMedia: true,
    failOnUncaughtException: true,
    afterEach: {
        htmlvalidate: true,
    },
});
```

> [!NOTE]  
> The `configure()` function is expected to be called exactly once.
> If the call is omitted some functionality will not work as expected.
> Calling it multiple times is undefined behaviour.

- `resetEmulatedMedia` - When enabled, any emulated CSS media features will be reset between runs.
- `failOnUncaughtException` - When enabled, uncaught exceptions fail the spec even if the test passed on retry. See [Uncaught exceptions](#uncaught-exceptions).
- `afterEach` - Enables features to automatically run after each test. See the various components for details.

### Uncaught exceptions

With `failOnUncaughtException: true` every uncaught exception (including unhandled promise rejections) is recorded with the test name, attempt number, error name, message and the first lines of the stack trace.
The exception is also logged in the command log (`uncaught exception`).

A root `after()` hook then fails the spec with an error listing every recorded exception.
Since `after all` hooks are never retried this ensures that a test failing with an uncaught exception still fails the run even if it passed on retry, and that the actual error message ends up in the CI log:

```
"after all" hook for "...":
⚠️ Suite failed because 1 uncaught exception occurred earlier (a passing retry does not clear this):

1) in "FDatepickerField should ..." (attempt 1):
    TypeError: Cannot read properties of null (reading 'focus')
        at ...
```

To expect an exception in a test use `suppressUncaughtException()`.
A string must equal the error message exactly and a regular expression is tested against the error message.
The message is the original error message, without the "The following error originated from your application code" text Cypress adds.

```ts
import { suppressUncaughtException } from "@forsakringskassan/cypress-config/support";

it("should handle failed request", () => {
    suppressUncaughtException("Request failed with status code 500");
    // or
    suppressUncaughtException(/status code 5\d\d/);
});
```

The suppression applies only to the current test (and retry attempt) and must be called from inside a test or a `beforeEach()` hook.
It works regardless of the `failOnUncaughtException` option.

> [!NOTE]
> Returning `false` from `cy.on("uncaught:exception")` prevents the current test from failing but the exception is still recorded and fails the spec.
> Use `suppressUncaughtException()` to expect an exception.

For component tests a preconfigured `mount` function is available.
It adds the following Vue plugins from `@fkui/vue`:

- [`FormatPlugin`](https://designsystem.forsakringskassan.se/latest/functions/plugins/formatplugin.html)
- [`TestPlugin`](https://designsystem.forsakringskassan.se/latest/functions/plugins/testplugin.html)
- [`TranslationPlugin`](https://designsystem.forsakringskassan.se/latest/functions/plugins/translationplugin.html)
- [`ValidationPlugin`](https://designsystem.forsakringskassan.se/latest/functions/plugins/validationplugin.html)

Additionally, it also:

- Treats Vue warnings as errors.
  Warnings are collected and the test fails once its commands have finished, listing each warning with its component trace. Warnings emitted after the test finished (e.g. during `afterEach()` teardown) fail the spec in a root `after()` hook instead.
  To expect a warning call `suppressWarning()` in the test, see below.

To use, edit `cypress/support/component.ts`:

```diff
-import { mount } from "cypress/mount";
-import { configure } from "@forsakringskassan/cypress-config/support";
+import { configure, mount } from "@forsakringskassan/cypress-config/support";

 Cypress.Commands.add("mount", mount);
```

To expect a Vue warning in a test use `suppressWarning()`.
A string must equal the warning message exactly and a regular expression is tested against the warning message.
The suppression applies only to the current test (and retry attempt) and must be called from inside a test or a `beforeEach()` hook.

```ts
import { suppressWarning } from "@forsakringskassan/cypress-config/support";

it("should warn about missing prop", () => {
    suppressWarning('Missing required prop: "id"');
    // or
    suppressWarning(/Missing required prop/);
    cy.mount(MyComponent);
});
```

If you need further customization, wrap it in your own custom function:

```ts
Cypress.Commands.add("mount", (component, options = {}) => {
    /* modify options as needed */
    return mount(component, options);
});
```

For advanced usage, use the `createMount()` call to create the `mount()` function manually:

```ts
import { createMount } from "@forsakringskassan/cypress-config/support";

const mount = await createMount({/* options */});

Cypress.Commands.add("mount", mount);
```

### Commands

This preset adds new custom commands:

#### forcedColors

- Syntax: `cy.forcedColors(value)`
- Parameters:
    - `value: "active" | "none"` - `"active"`" enables forced colors, `"none"` disables it.

Emulate CSS media feature [`forced-colors`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors) for testing High Contrast mode.

Unless `resetEmulatedMedia` is enabled, this modifies browser settings that persist until the next `cy.forcedColors()` call.
It is independent from `cy.prefersColorScheme()`, e.g. if you want to use forced colors with dark mode you need to call both functions.

> [!TIP]
> Enable `resetEmulatedMedia` in `configure()` to automatically reset emulated media features, including forced color mode, between tests.

### prefersColorScheme

- Syntax: `cy.prefersColorScheme(value)`
- Parameters
    - `value: "light" | "dark" | "none"` - Sets the preferred color scheme or `none` to disable it (use system default).

Emulate CSS media feature [`prefers-color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme) for testing light/dark mode themes.

Unless `resetEmulatedMedia` is enabled, this modifies browser settings that persist until the next `cy.prefersColorScheme()` call.
It is independent from `cy.forcedColors()`, e.g. if you want to use forced colors with dark mode you need to call both functions.

> [!TIP]
> Enable `resetEmulatedMedia` in `configure()` to automatically reset emulated media features, including the color scheme, between tests.

### Axe plugin

A preconfigured [Axe](https://github.com/dequelabs/axe-core) plugin ([@forsakringskassan/cypress-axe](https://github.com/Forsakringskassan/cypress-axe/)) is exported as `axePlugin`:

```ts
import { defineConfig, axePlugin } from "@forsakringskassan/cypress-config";

export default defineConfig(import.meta.dirname, {
    component: {
        async setupNodeEvents(on, config) {
            config = await axePlugin(on, config);
            return config;
        },
    },
});
```

Automatic validation after each test cannot currently be disabled.

### docs-generator plugin

A plugin to get all pages and examples generated by `@forsakringskassan/docs-generator`.
This is typically only useful in E2E testing.

```ts
import {
    defineConfig,
    docsGeneratorPlugin,
} from "@forsakringskassan/cypress-config";
/
const docs = new Generator(import.meta.url, {});
const sourceFiles = [];

export default defineConfig(import.meta.dirname, {
    e2e: {
        async setupNodeEvents(on, config) {
            config = await docsGeneratorPlugin(on, config, docs, sourceFiles);
            return config;
        },
    },
});
```

If the manifest has already been written to a JSON file (using `manifestProcessor({ json })` from `@forsakringskassan/docs-generator`), you can pass the filename instead of the generator:

```ts
import {
    defineConfig,
    docsGeneratorPlugin,
} from "@forsakringskassan/cypress-config";

export default defineConfig(import.meta.dirname, {
    e2e: {
        async setupNodeEvents(on, config) {
            config = await docsGeneratorPlugin(on, config, {
                filename: "temp/manifest.json",
            });
            return config;
        },
    },
});
```

A relative `filename` is resolved against the Cypress `projectRoot`.

The pages are retrieved using `Cypress.expose("pages")` which contains additional information:

```ts
const pages = Cypress.expose("pages") ?? [];
for (const page of pages) {
    const { path, examples } = page;
    /* ... */
}
```

See [manifest documentation](https://forsakringskassan.github.io/docs-generator/latest/processors/manifest.html) for details about what each page entry contains.

### HTML-Validate plugin

A preconfigured [HTML-validate](https://html-validate.org/) plugin ([cypress-html-validate](https://gitlab.com/html-validate/cypress-html-validate/)) is exported as `htmlValidatePlugin`:

```ts
import {
    defineConfig,
    htmlValidatePlugin,
} from "@forsakringskassan/cypress-config";

export default defineConfig(import.meta.dirname, {
    component: {
        async setupNodeEvents(on, config) {
            config = await htmlValidatePlugin(on, config);
            return config;
        },
    },
});
```

To automatically run validation after each test configure it using the configuration function:

```ts
import { configure } from "@forsakringskassan/cypress-config/support";

await configure({
    resetEmulatedMedia: true,
    afterEach: {
        htmlvalidate: true,
    },
});
```
