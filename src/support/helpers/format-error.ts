/**
 * Number of stack lines to keep when recording an error.
 *
 * @internal
 */
export const STACK_LINES = 10;

/**
 * A recorded uncaught exception.
 *
 * @internal
 */
export interface UncaughtExceptionEntry {
    /** Full title of the test running when the exception occurred */
    test: string;
    /** Attempt number (1-based) */
    attempt: number;
    /** Error name, e.g. `TypeError` */
    name: string;
    /** Error message */
    message: string;
    /** First lines of the stack trace (excluding the `name: message` header) */
    stack: string;
    /** `true` if the exception originated from an unhandled promise rejection */
    unhandledRejection: boolean;
}

/**
 * Normalize something thrown (which might not be an `Error`) into
 * `name`, `message` and a truncated `stack`.
 *
 * The leading `Name: message` header V8 puts into `err.stack` is removed so
 * the message is not repeated and does not eat into the line budget.
 *
 * @internal
 */
export function normalizeError(
    err: unknown,
    maxLines: number = STACK_LINES,
): { name: string; message: string; stack: string } {
    const isObject = typeof err === "object" && err !== null;
    const record = isObject ? (err as Record<string, unknown>) : {};
    const name = typeof record["name"] === "string" ? record["name"] : "Error";
    const message =
        typeof record["message"] === "string" ? record["message"] : String(err);
    let stack = typeof record["stack"] === "string" ? record["stack"] : "";

    const header = `${name}: ${message}`;
    if (stack.startsWith(header)) {
        stack = stack.slice(header.length);
    } else if (stack.startsWith(message)) {
        stack = stack.slice(message.length);
    }

    const lines = stack.split("\n").filter((line) => line.trim() !== "");
    const truncated = lines.slice(0, maxLines);
    if (lines.length > maxLines) {
        truncated.push(
            `    ... (${String(lines.length - maxLines)} more lines)`,
        );
    }

    return {
        name,
        message: unwrapCypressMessage(message),
        stack: truncated.join("\n"),
    };
}

/**
 * Cypress rewrites the message (and stack header) of uncaught exceptions from
 * application code to:
 *
 * ```
 * The following error originated from your application code, not from Cypress. [..]
 *
 *   > original message
 *
 * When Cypress detects uncaught errors [..]
 * ```
 *
 * This extracts the original message, or returns the message unchanged if it
 * doesn't follow this format.
 *
 * @internal
 */
export function unwrapCypressMessage(message: string): string {
    const match = /\n\n {2}> ([\s\S]*?)\n\nWhen Cypress detects/.exec(message);
    if (match?.[1] && message.startsWith("The following error originated")) {
        return match[1];
    }
    return message;
}

function indent(text: string, prefix: string): string {
    return text
        .split("\n")
        .map((line) => `${prefix}${line}`)
        .join("\n");
}

/**
 * Format a single uncaught exception entry.
 *
 * @internal
 */
export function formatUncaughtException(entry: UncaughtExceptionEntry): string {
    const origin = entry.unhandledRejection
        ? " (unhandled promise rejection)"
        : "";
    const lines = [
        `in "${entry.test}" (attempt ${String(entry.attempt)})${origin}:`,
        indent(`${entry.name}: ${entry.message}`, " ".repeat(4)),
    ];
    if (entry.stack) {
        const stack = entry.stack.replaceAll(/^\s+/gm, "");
        lines.push(indent(stack, " ".repeat(8)));
    }
    return lines.join("\n");
}

/**
 * Format the error message thrown from the root `after()` hook when one or
 * more uncaught exceptions has been recorded.
 *
 * @internal
 */
export function formatUncaughtExceptionReport(
    entries: UncaughtExceptionEntry[],
): string {
    const count = entries.length;
    const noun = count === 1 ? "exception" : "exceptions";
    const header = `⚠️ Suite failed because ${String(count)} uncaught ${noun} occurred earlier (a passing retry does not clear this):`;
    const body = entries.map(
        (entry, index) =>
            `${String(index + 1)}) ${formatUncaughtException(entry)}`,
    );
    return [header, ...body].join("\n\n");
}
