import { cacheExecute } from './cache-execute.ts';
import type { Query } from './index.ts';
import { injectType } from './inject-type.ts';
import { mergeCaches } from './merge-caches.ts';
import { mergeRefs } from './merge-refs.ts';
import { normalize } from './normalize.ts';
import type { CheckedQuery, QueryResult, WithAliases } from './query.ts';

const { Set } = globalThis;

const defaultTransform = ({ query }: { query: Query }) => injectType(query);

const noopTransform = ({ query }: { query: Query }) => query;

type Watcher = { data?: any; onChange: (data: any) => void; query?: Query };

export const createClient = <
  O extends { query?: { [K: string]: any }; schema?: { [K: string]: any } } =
    {},
  Execute extends (options: {
    query: Query;
    [K: string]: any;
  }) => Promise<any> = (options: {
    query: Query;
    [K: string]: any;
  }) => Promise<any>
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
}) => {
  type RootQuery = O extends { query: infer Q } ? Q : any;
  type RootResult<T> = QueryResult<
    O extends { schema: infer S } ? S : any,
    T,
    true
  >;

  const transform =
    transformQuery === undefined
      ? defaultTransform
      : transformQuery === null
        ? noopTransform
        : transformQuery;
  const watchers = new Set<Watcher>();
  let currentUpdate: { [K in keyof any]: never } | undefined;

  const client = {
    cache: cache ?? {},

    cacheExecute: <
      const Q extends (K extends string
        ? Query
        : WithAliases<RootQuery> | Query),
      K extends string | undefined = undefined
    >({
      key,
      query
    }: {
      key?: K;
      query: K extends string ? Query : Q & NoInfer<CheckedQuery<RootQuery, Q>>;
    }): (K extends string ? any : RootResult<Q>) | undefined =>
      cacheExecute({
        cache: client.cache,
        key,
        query: transform({ key, query: query as Query })
      }),

    cacheUpdate: ({ data }: { data: any }) => {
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

    execute: async <const Q extends WithAliases<RootQuery> | Query>({
      query,
      ...rest
    }: Omit<Parameters<Execute>[0], 'query'> & {
      query: Q & NoInfer<CheckedQuery<RootQuery, Q>>;
    }): Promise<RootResult<Q>> => {
      const transformed = transform({ query: query as Query });
      const data = await execute({ query: transformed, ...rest });
      client.update({ data, query: transformed });
      return data;
    },

    update: ({ data, query }: { data: any; query: Query }) => {
      query = transform({ query });
      data = normalize({ data, getKey, query });
      return client.cacheUpdate({ data });
    },

    watch: <
      const Q extends WithAliases<RootQuery> | Query | undefined = undefined
    >({
      data,
      onChange,
      query
    }: {
      data?: [Q] extends [undefined] ? any : RootResult<Q>;
      onChange: (
        data: [Q] extends [undefined] ? any : RootResult<Q> | undefined
      ) => void;
      query?: Q & NoInfer<CheckedQuery<RootQuery, Q>>;
    }): {
      data?: [Q] extends [undefined] ? undefined : RootResult<Q>;
      unwatch: () => boolean;
    } => {
      const watcher: Watcher = { onChange };
      watchers.add(watcher);
      const unwatch = () => watchers.delete(watcher);
      if (!query) return { unwatch };

      const transformed = transform({ query: query as Query });
      watcher.query = transformed;
      watcher.data = data = mergeRefs(
        client.cacheExecute({ query: transformed }),
        data
      );
      return { data, unwatch };
    }
  };

  return client;
};
