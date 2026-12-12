import { Cell, type SourceCell } from 'retend';

function getLocalStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Access throws when storage is blocked (private modes, some iframes).
    return null;
  }
}

/**
 * Checks a stored value and returns it in the expected shape, or `undefined`
 * when it cannot be used (the fallback is used instead).
 */
export type Sanitizer<T> = (value: unknown) => T | undefined;

/** Accepts values of the same basic type as `fallback`. */
function sameTypeAs<T>(fallback: T): Sanitizer<T> {
  return (value) => {
    if (Array.isArray(fallback)) {
      return Array.isArray(value) ? (value as T) : undefined;
    }
    if (fallback === null || typeof fallback !== typeof value) return undefined;
    if (typeof value === 'number' && !Number.isFinite(value)) return undefined;
    if (typeof value === 'object' && (value === null || Array.isArray(value))) {
      return undefined;
    }
    return value as T;
  };
}

function read<T>(
  storage: Storage | null,
  key: string,
  fallback: T,
  sanitize: Sanitizer<T> = sameTypeAs(fallback)
): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    // Stored data can be from an older version, edited by hand or cut off
    // mid-write; anything that does not fit is replaced by the fallback.
    return sanitize(JSON.parse(raw)) ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * A source cell whose value is kept in localStorage under `key`.
 *
 * Unlike `useLocalStorage` from retend-utils, this works outside components,
 * so it is used for the app's long-lived stores. It is safe to create on the
 * server (the value then stays in memory), and it follows changes made in
 * other tabs through the `storage` event, so two open tabs never overwrite
 * each other with stale state.
 *
 * Values must be treated as immutable: always `set` a new value instead of
 * mutating the current one, or the change is neither shown nor saved.
 */
export function persisted<T>(
  key: string,
  initialValue: T,
  /** Stops following other tabs when aborted. */
  signal?: AbortSignal,
  /** Checks stored values; by default they must match the initial type. */
  sanitize?: Sanitizer<T>
): SourceCell<T> {
  const storage = getLocalStorage();
  const cell = Cell.source<T>(read(storage, key, initialValue, sanitize));
  let applyingExternalChange = false;

  const write = (value: T) => {
    if (!storage || applyingExternalChange) return;
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`Could not save "${key}".`, error);
    }
  };

  if (storage && storage.getItem(key) === null) write(cell.get());
  cell.listen(write);

  if (typeof window !== 'undefined' && storage) {
    window.addEventListener(
      'storage',
      (event) => {
        if (event.storageArea !== storage) return;
        if (event.key !== null && event.key !== key) return;
        applyingExternalChange = true;
        try {
          cell.set(
            event.key === null || event.newValue === null
              ? initialValue
              : read(storage, key, initialValue, sanitize)
          );
        } finally {
          applyingExternalChange = false;
        }
      },
      { signal }
    );
  }

  return cell;
}

/** Reads a stored JSON value without creating a cell. */
export function readStored<T>(
  key: string,
  fallback: T,
  sanitize?: Sanitizer<T>
): T {
  return read(getLocalStorage(), key, fallback, sanitize);
}
