import { Cell } from 'retend';
import { useCurrentRoute, useRouter } from 'retend/router';

/**
 * Query-string helpers for the drawers and layers that are opened through the
 * URL (so the back button closes them). Call it at the top of a component.
 */
export function useQuery() {
  const router = useRouter();
  const route = useCurrentRoute();

  const navigateWith = (update: (params: URLSearchParams) => void) => {
    const { path, query } = route.get();
    const params = new URLSearchParams(query.toString());
    const before = params.toString();
    update(params);
    const search = params.toString();
    if (search === before) return Promise.resolve();
    return router.navigate(search ? `${path}?${search}` : path);
  };

  return {
    /** Whether `key` is present (and equal to `value`, when given). */
    has(key: string, value?: string) {
      return Cell.derived(() => {
        const query = route.get().query;
        return value === undefined ? query.has(key) : query.get(key) === value;
      });
    },

    /** The value of `key`, or `null`. */
    get(key: string) {
      return Cell.derived(() => route.get().query.get(key));
    },

    /** Adds or replaces `key`. Does nothing if it is already set that way. */
    add(key: string, value = '') {
      return navigateWith((params) => params.set(key, value));
    },

    /** Removes every given key in a single navigation. */
    remove(...keys: string[]) {
      return navigateWith((params) => {
        for (const key of keys) params.delete(key);
      });
    },
  };
}

export type QueryHelpers = ReturnType<typeof useQuery>;
