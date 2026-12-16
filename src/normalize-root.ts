import type { Query } from './index.ts';
import { normalizeKey } from './normalize-key.ts';

export const normalizeRoot = ({ query: { $ } }: { query: Query }): string =>
  normalizeKey({ alias: '_root', query: { $ } });
