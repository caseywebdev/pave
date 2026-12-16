import type { Query } from '#src/index.js';
import { isObject } from '#src/is-object.js';

const { isArray } = Array;

const orderObject = <T>(obj: T): T => {
  if (!isObject(obj)) return obj;

  if (isArray(obj)) return obj.map(orderObject) as T;

  const keys = Object.keys(obj).sort() as (keyof T)[];
  const val = {} as T;
  const l = keys.length;
  for (let i = 0; i < l; ++i) {
    const k = keys[i];
    val[k] = orderObject(obj[k]);
  }
  return val;
};

export const normalizeKey = ({
  alias,
  query: { _, $ }
}: {
  alias: string;
  query: Query;
}): string =>
  (_ ?? alias) + ($ === undefined ? '' : `(${JSON.stringify(orderObject($))})`);
