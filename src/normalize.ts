import type { Query } from '#src/index.js';
import { isObject } from '#src/is-object.js';
import { normalizeKey } from '#src/normalize-key.js';
import { normalizeRoot } from '#src/normalize-root.js';

const { isArray } = Array;

const walk = ({
  data,
  getKey,
  normalized = {},
  query
}: {
  data: any;
  getKey?: (value: { [K: string]: any }) => string | null;
  normalized?: { [K: string]: any };
  query: Query;
}): any => {
  if (isArray(data)) {
    return data.map(data => walk({ data, getKey, normalized, query }));
  }

  if (!isObject(data)) return data;

  const record = data as { [K: string]: any };
  if (record._type === undefined) return data;

  const key = getKey?.(record);
  const obj = key ? (normalized[key] ??= {}) : {};

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { _, $, ..._query } = query as { [K: string]: any };
  _query = _query[`_on_${record._type}`] ?? _query;
  for (const alias in _query) {
    if (record[alias] === undefined) continue;

    const query = _query[alias];
    const key = normalizeKey({ alias, query });
    const value = walk({ data: record[alias], getKey, normalized, query });
    obj[key] =
      isObject(value) &&
      !isArray(value) &&
      !isArray((value as { [K: string]: any })._type)
        ? { ...obj[key], ...value }
        : value;
  }

  return key ? { _type: [key] } : obj;
};

export const normalize = ({
  data,
  getKey,
  query
}: {
  data: any;
  getKey?: (value: { [K: string]: any }) => string | null;
  query: Query;
}): { [K: string]: any } => {
  const normalized: { [K: string]: any } = {};
  normalized[normalizeRoot({ query })] = walk({
    data,
    getKey,
    normalized,
    query
  });
  return normalized;
};
