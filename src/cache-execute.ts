import type { Query } from '#src/index.js';
import { isObject } from '#src/is-object.js';
import { normalizeKey } from '#src/normalize-key.js';
import { normalizeRoot } from '#src/normalize-root.js';

const { isArray } = Array;

const walk = ({
  cache,
  query,
  value
}: {
  cache: { [K: string]: any };
  query: Query;
  value: any;
}): any => {
  while (true) {
    if (isArray(value)) {
      const allResolved = [];
      const l = value.length;
      for (let i = 0; i < l; ++i) {
        const resolved = walk({ cache, query, value: value[i] });
        if (resolved === undefined) return;

        allResolved.push(resolved);
      }
      return allResolved;
    }

    if (!isObject(value)) return value;

    const record = value as { [K: string]: any };
    if (record._type === undefined) return value;

    if (isArray(record._type)) {
      value = cache[record._type[0]];
      continue;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let { _, $, ..._query } = query as { [K: string]: any };
    _query = _query[`_on_${record._type}`] ?? _query;
    const data: { [K: string]: any } = {};
    for (const alias in _query) {
      if (alias.startsWith('_on_')) continue;

      const query = _query[alias];
      const key = normalizeKey({ alias, query });
      const resolved = walk({ cache, query, value: record[key] });
      if (resolved === undefined) return;

      data[alias] = resolved;
    }
    return data;
  }
};

export const cacheExecute = ({
  cache,
  key,
  query
}: {
  cache: { [K: string]: any };
  key?: string;
  query: Query;
}): any =>
  walk({ cache, query, value: cache[key ?? normalizeRoot({ query })] });
