import { normalizeKey } from './normalize-key.js';

import type { Query } from './index.js';

export const normalizeRoot = ({ query: { $ } }: { query: Query }): string =>
  normalizeKey({ alias: '_root', query: { $ } });
