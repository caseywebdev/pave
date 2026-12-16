import type { Query } from '#src/index.js';
import { isObject } from '#src/is-object.js';

export const injectType = <T extends Query>(query: T): T => {
  if (!isObject(query)) return query;

  const initial = query as { [K: string]: any };
  let next = initial;
  for (const key in initial) {
    if (key === '_' || key === '_type' || key === '$') continue;

    if (next === initial) next = { _type: {}, ...initial };
    next[key] = injectType(next[key]);
  }

  return next as T;
};
