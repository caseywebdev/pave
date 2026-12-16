import { isObject } from './is-object.ts';

const { isArray } = Array;

export const mergeRefs = <T>(a: T, b: NoInfer<T>): T => {
  if (a === b || !isObject(a) || !isObject(b)) return a;

  if (isArray(a)) {
    if (!isArray(b)) return a;

    const l = a.length;
    const d = Array.from({ length: l });
    let c: unknown[] = l === b.length ? b : d;
    for (let i = 0; i < l; ++i) {
      if ((d[i] = mergeRefs(a[i], b[i])) !== b[i]) c = d;
    }
    return c as T;
  }

  if (isArray(b)) return a;

  const d = {} as T;
  const keys = Object.keys(a) as (keyof T)[];
  const l = keys.length;
  let c = l === Object.keys(b).length ? b : d;
  for (let i = 0; i < l; ++i) {
    const k = keys[i];
    if ((d[k] = mergeRefs(a[k], b[k])) !== b[k]) c = d;
  }
  return c;
};
