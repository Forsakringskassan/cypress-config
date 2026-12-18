# CHANGELOG

## [1.12.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.11.3...v1.12.0) (2026-12-18)

### Features

* `docsGeneratorPlugin` can read a prebuilt manifest file ([2a37dac](https://github.com/Forsakringskassan/cypress-config/commit/2a37dac3a42da604de5d089e3e19298366c62ad8))

## [1.11.3](https://github.com/Forsakringskassan/cypress-config/compare/v1.11.2...v1.11.3) (2026-12-16)

### Bug Fixes

* **deps:** update dependency cypress-html-validate to v9.2.1 ([964a69a](https://github.com/Forsakringskassan/cypress-config/commit/964a69a78c9c7e69ef089ba8b1a8454c6dfeea4a))

## [1.11.2](https://github.com/Forsakringskassan/cypress-config/compare/v1.11.1...v1.11.2) (2026-11-29)

### Bug Fixes

* fix cypress `* is not a valid URL` ([a3378d4](https://github.com/Forsakringskassan/cypress-config/commit/a3378d43dff4ac014782860a2b47c6a5110a6678)), closes [cypress-io/cypress#35195](https://github.com/cypress-io/cypress/issues/35195)

## [1.11.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.11.0...v1.11.1) (2026-11-20)

### Bug Fixes

* **deps:** update dependency @forsakringskassan/cypress-axe to v5.1.7 ([12e6f6e](https://github.com/Forsakringskassan/cypress-config/commit/12e6f6e2086e984281d58fc409ca622029d79fa1))

## [1.11.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.10.2...v1.11.0) (2026-11-03)

### Features

* append application class to axe and html-validate context ([18002b8](https://github.com/Forsakringskassan/cypress-config/commit/18002b8878a40df6eb3fca0eb83ca2daf6bbd54f))

## [1.10.2](https://github.com/Forsakringskassan/cypress-config/compare/v1.10.1...v1.10.2) (2026-10-24)

### Bug Fixes

* **deps:** update dependency cypress-html-validate to v9.2.0 ([#32](https://github.com/Forsakringskassan/cypress-config/issues/32)) ([55d7a2b](https://github.com/Forsakringskassan/cypress-config/commit/55d7a2b2cfeae5ab8a14587041a82ee25277786c))

## [1.10.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.10.0...v1.10.1) (2026-10-09)

### Bug Fixes

* **deps:** update dependency @forsakringskassan/cypress-axe to v5.1.6 ([a899b8b](https://github.com/Forsakringskassan/cypress-config/commit/a899b8b755d586b28907e5bc5be4dc66b8dedf1c))

## [1.10.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.9.2...v1.10.0) (2026-09-18)

### Features

* fail tests on vue warnings ([870db06](https://github.com/Forsakringskassan/cypress-config/commit/870db0627ee2c3151529f9059282a68f0135a59f))

## [1.9.2](https://github.com/Forsakringskassan/cypress-config/compare/v1.9.1...v1.9.2) (2026-09-17)

### Bug Fixes

* import type json ([12495be](https://github.com/Forsakringskassan/cypress-config/commit/12495bec857d86102abb32cfa2e1e6933839e469))

## [1.9.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.9.0...v1.9.1) (2026-09-15)

### Bug Fixes

* exclude tests in temp folder ([3a16995](https://github.com/Forsakringskassan/cypress-config/commit/3a16995cde603df1a9d9387252fe433bb82cd1af))

## [1.9.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.8.1...v1.9.0) (2026-09-14)

### Features

* allow passing in custom resolved `@fkui/vue` modules ([162e3cc](https://github.com/Forsakringskassan/cypress-config/commit/162e3cc05a3fc41c8d51d413fd807e618e6d4fda))

## [1.8.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.8.0...v1.8.1) (2026-09-12)

### Bug Fixes

* **deps:** update dependency mocha-multi-reporters to v1.5.2 ([79113ef](https://github.com/Forsakringskassan/cypress-config/commit/79113ef004bd3dbd662eee3355a051fa03174fcb))

## [1.8.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.7.0...v1.8.0) (2026-09-11)

### Features

* configure teleport target for FKUI ([4919a7b](https://github.com/Forsakringskassan/cypress-config/commit/4919a7bb585cca71bb5c8144f9beb537a6576be4))

## [1.7.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.6.1...v1.7.0) (2026-09-11)

### Features

* add preconfigured `mount()` function for `cy.mount()` ([18695ed](https://github.com/Forsakringskassan/cypress-config/commit/18695ed7a3977266ef460f3351a0dc60e2141f3b))
* include `cy.mount()` typings ([ff13a34](https://github.com/Forsakringskassan/cypress-config/commit/ff13a347332c77045c0d655a81b9d2dd78c062ca))

## [1.6.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.6.0...v1.6.1) (2026-09-09)

### Bug Fixes

* add `support.d.ts` shim ([d3378e0](https://github.com/Forsakringskassan/cypress-config/commit/d3378e0a43820e73375036b11747d197c0eb4797))

## [1.6.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.5.1...v1.6.0) (2026-09-09)

### Features

* add `cy.forcedColors()` and `cy.prefersColorScheme()` ([421bab3](https://github.com/Forsakringskassan/cypress-config/commit/421bab30b1ce8ab4e8ac019532bee2ea0bbf6324))

## [1.5.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.5.0...v1.5.1) (2026-09-09)

### Bug Fixes

* **deps:** `@forsakringskassan/cypress-axe` must be external for `axe-core` to work ([705cd32](https://github.com/Forsakringskassan/cypress-config/commit/705cd32a2abd5fdcd2d397bb72c06b7b955b8409))

## [1.5.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.4.1...v1.5.0) (2026-09-08)

### Features

* **deps:** support cypress v16 ([67f7737](https://github.com/Forsakringskassan/cypress-config/commit/67f77371c6752d621133b359ebfaaec082aeaeec))

## [1.4.1](https://github.com/Forsakringskassan/cypress-config/compare/v1.4.0...v1.4.1) (2026-09-05)

### Bug Fixes

* **deps:** update dependency cypress-html-validate to v9.1.0 ([f359ebf](https://github.com/Forsakringskassan/cypress-config/commit/f359ebf2678aa46183ec7181a8b4fc9723647e97))

## [1.4.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.3.0...v1.4.0) (2026-09-03)

### Features

* support axe ([ee54a12](https://github.com/Forsakringskassan/cypress-config/commit/ee54a1293258b35698576d2c3749111ddaa96324))

## [1.3.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.2.0...v1.3.0) (2026-09-03)

### Features

* add `docsGeneratorPlugin` to expose manifest from `@forsakringskassan/docs-generator` ([b91ecd9](https://github.com/Forsakringskassan/cypress-config/commit/b91ecd9c44305aeb7e7e78b556618a324afdba66))

## [1.2.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.1.0...v1.2.0) (2026-09-03)

### Features

* include reporter config ([1181248](https://github.com/Forsakringskassan/cypress-config/commit/118124863f93ce3dd40a8b875b648649d719e186))

### Bug Fixes

* use chrome as default browser ([0c0b6e1](https://github.com/Forsakringskassan/cypress-config/commit/0c0b6e1c97645b6d4fc97220b85e1bfde73ba6b0))

## [1.1.0](https://github.com/Forsakringskassan/cypress-config/compare/v1.0.1...v1.1.0) (2026-09-03)

### Features

* require to pass in the root dir as parameter ([603a2d3](https://github.com/Forsakringskassan/cypress-config/commit/603a2d33a29a21b5cbd2073f102b6def4a40e9f9))
