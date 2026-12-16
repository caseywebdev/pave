import type { Query } from '#src/index.js';
import { normalizeKey } from '#src/normalize-key.js';

export const normalizeRoot = ({ query: { $ } }: { query: Query }): string =>
  normalizeKey({ alias: '_root', query: { $ } });
