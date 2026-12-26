import "./axe";
import "./html-validate";
import "../commands/forced-colors";
import "../commands/prefers-color-scheme";

export { configure } from "./configure";
export { failOnWarningPlugin } from "./fail-on-warning-plugin";
export { type MountFn, createMount, mount } from "./mount";
export { suppressUncaughtException, suppressWarning } from "./suppress";
