import { isObject } from '#src/is-object.js';
import { mergeRefs } from '#src/merge-refs.js';

const { isArray } = Array;

const _mergeCaches = (
  a: { [K: string]: any },
  b: { [K: string]: any },
  isCacheRoot?: true
): { [K: string]: any } => {
  if (
    !isObject(a) ||
    !isObject(b) ||
    isArray(a) ||
    isArray(b) ||
    (b._type === undefined && !isCacheRoot) ||
    isArray(b._type)
  ) {
    return mergeRefs(b, a);
  }

  let c = a;
  for (const k in b) {
    const v = _mergeCaches(a[k], b[k]);
    if (v !== a[k]) {
      if (c === a) c = { ...a };
      c[k] = v;
    }
  }
  return c;
};

export const mergeCaches = (
  a: { [K: string]: any },
  b: { [K: string]: any }
): { [K: string]: any } => _mergeCaches(a, b, true);
