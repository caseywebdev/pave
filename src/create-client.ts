import { cacheExecute } from '#src/cache-execute.js';
import type { Query } from '#src/index.js';
import { injectType } from '#src/inject-type.js';
import { mergeCaches } from '#src/merge-caches.js';
import { mergeRefs } from '#src/merge-refs.js';
import { normalize } from '#src/normalize.js';

const { Set } = globalThis;

const defaultTransform = ({ query }: { query: Query }) => injectType(query);

const noopTransform = ({ query }: { query: Query }) => query;

export type Watcher = {
  data?: any;
  onChange: (data: any) => void;
  query?: Query;
};

export type Client<
  Execute extends (options: { query: Query; [K: string]: any }) => Promise<any>
> = {
  cache: { [K: string]: any };
  cacheExecute: (options: { key?: string; query: Query }) => any;
  cacheUpdate: (options: { data: any }) => Client<Execute>;
  execute: (options: Parameters<Execute>[0]) => Promise<any>;
  update: (options: { data: any; query: Query }) => Client<Execute>;
  watch: (
    options: Watcher
  ) =>
    | { unwatch: () => boolean; data?: undefined }
    | { data: any; unwatch: () => boolean };
};

export const createClient = <
  Execute extends (options: { query: Query; [K: string]: any }) => Promise<any>
>({
  cache,
  execute,
  getKey,
  transformQuery
}: {
  cache?: { [K: string]: any };
  execute: Execute;
  getKey?: (value: { [K: string]: any }) => string | null;
  transformQuery?: ((options: { key?: string; query: Query }) => Query) | null;
}): Client<Execute> => {
  const transform =
    transformQuery === undefined
      ? defaultTransform
      : transformQuery === null
        ? noopTransform
        : transformQuery;
  const watchers = new Set<Watcher>();
  let currentUpdate: { [K in keyof any]: never } | undefined;

  const client: Client<Execute> = {
    cache: cache ?? {},

    cacheExecute: ({ key, query }) =>
      cacheExecute({
        cache: client.cache,
        key,
        query: transform({ key, query })
      }),

    cacheUpdate: ({ data }) => {
      const prev = client.cache;
      client.cache = mergeCaches(prev, data);
      if (client.cache === prev) return client;

      const thisUpdate = (currentUpdate = {});

      watchers.forEach(watcher => {
        if (thisUpdate !== currentUpdate) return;

        const { data, onChange, query } = watcher;
        if (!query) return onChange(client.cache);

        const newData = mergeRefs(client.cacheExecute({ query }), data);
        if (newData !== data) onChange((watcher.data = newData));
      });

      return client;
    },

    execute: async ({ query, ...rest }) => {
      query = transform({ query });
      const data = await execute({ query, ...rest } as Parameters<Execute>[0]);
      client.update({ data, query });
      return data;
    },

    update: ({ data, query }) => {
      query = transform({ query });
      data = normalize({ data, getKey, query });
      return client.cacheUpdate({ data });
    },

    watch: ({ data, onChange, query }) => {
      const watcher: Watcher = { onChange };
      watchers.add(watcher);
      const unwatch = () => watchers.delete(watcher);
      if (!query) return { unwatch };

      watcher.query = query = transform({ query });
      watcher.data = data = mergeRefs(client.cacheExecute({ query }), data);
      return { data, unwatch };
    }
  };

  return client;
};
