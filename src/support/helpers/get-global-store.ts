/**
 * Registry of keys and value types for `getGlobalStore()`.
 *
 * Each module using the global store augments this interface with its own
 * keys:
 *
 * ```ts
 * declare module "./helpers/get-global-store" {
 *     interface GlobalStore {
 *         "my-key": MyType;
 *     }
 * }
 * ```
 *
 * @internal
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- populated by module augmentation */
export interface GlobalStore {}

/**
 * Get a value stored on `globalThis`, creating it if needed.
 *
 * State is kept on `globalThis` (rather than in module scope) so it is shared
 * even if this package ends up being bundled or imported more than once.
 *
 * @internal
 */
export function getGlobalStore<K extends keyof GlobalStore>(
    key: K,
    create: () => GlobalStore[K],
): GlobalStore[K] {
    const symbol = Symbol.for(`@forsakringskassan/cypress-config:${key}`);
    const store = globalThis as unknown as Record<
        symbol,
        GlobalStore[K] | undefined
    >;
    store[symbol] ??= create();
    return store[symbol];
}
