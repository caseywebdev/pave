/** @import {Query, QueryResult, TypedClient, ValidateQuery} from '#src/index.js'; */

import { createClient } from '#src/create-client.js';

const { AbortController } = globalThis;

/** @typedef {['!', TestExpression]} NotExpression */
/** @typedef {['=', TestExpression, TestExpression]} EqExpression */
/** @typedef {NotExpression | EqExpression | ['$', string] | ['#', string | number]} TestExpression */

/**
 * @typedef {{
 *   boolean: { kind: 'scalar'; value: boolean };
 *   item: {
 *     kind: 'object';
 *     fields: { id: 'string'; tags: { kind: 'array'; of: 'string' } };
 *   };
 *   number: { kind: 'scalar'; value: number };
 *   root: {
 *     kind: 'object';
 *     fields: {
 *       dict: {
 *         kind: 'object';
 *         fields: { fixed: 'string' };
 *         defaultType: 'number';
 *       };
 *       filter: {
 *         kind: 'wrap';
 *         of: { kind: 'array'; of: 'item' };
 *         input: { where?: TestExpression };
 *       };
 *       getItem: {
 *         kind: 'wrap';
 *         of: { kind: 'nullable'; of: 'item' };
 *         input: { id: string; verbose?: boolean };
 *         inputRequired: true;
 *       };
 *       getWrapped: {
 *         kind: 'wrap';
 *         of: {
 *           kind: 'object';
 *           fields: { count: 'number' };
 *           defaultType: 'string';
 *         };
 *         input: { q: string };
 *         inputRequired: true;
 *       };
 *       optionalFlag: { kind: 'optional'; of: 'boolean' };
 *       self: 'root';
 *       union: { kind: 'oneOf'; variants: { item: 'item'; text: 'string' } };
 *     };
 *   };
 *   string: { kind: 'scalar'; value: string; input: { maxLength?: number } };
 * }} TestSchema
 */

/**
 * @template Q
 * @param {ValidateQuery<TestSchema, Q>} query
 * @returns {QueryResult<TestSchema, Q>}
 */
const runRootQuery = query => /** @type {any} */ (query);

/**
 * @template Q
 * @param {ValidateQuery<TestSchema, Q, 'item'>} query
 * @returns {QueryResult<TestSchema, Q, 'item'>}
 */
const runItemQuery = query => /** @type {any} */ (query);

export default () => {
  // Untyped Query remains backwards-compatible, indexable, and assignable to Query<S>
  /** @type {Query} */
  const untyped = { anything: { $: 123, nested: {} } };
  const untypedKey = 'anything';
  const untypedIndexed = untyped[untypedKey];
  /** @type {Query<TestSchema>} */
  const untypedAsTyped = untyped;

  // Loose typed Query works for root (default) and explicit node
  /** @type {Query<TestSchema>} */
  const looseRoot = { getItem: { $: { id: '1' }, id: {} }, optionalFlag: {} };

  /** @type {Query<TestSchema, 'item'>} */
  const looseItem = { id: {}, tags: {} };

  // Validated root query + inferred result
  const rootRes = runRootQuery(
    /** @type {const} */ ({
      dict: { extra: {}, fixed: {} },
      firstItem: { _: 'getItem', $: { id: 'abc' }, id: {}, tags: {} },
      getWrapped: { $: { q: 'search' }, count: {}, dynamic: {} },
      optionalFlag: {},
      self: { optionalFlag: {} },
      union: { _on_item: { id: {} }, _on_text: {} }
    })
  );

  /** @type {'root'} */
  const rootType = rootRes._type;
  /** @type {string} */
  const fixedVal = rootRes.dict.fixed;
  /** @type {number} */
  const extraVal = rootRes.dict.extra;
  /** @type {{ _type: 'item'; id: string; tags: string[] } | null} */
  const firstItem = rootRes.firstItem;
  /** @type {{ count: number; dynamic: string }} */
  const wrappedVal = rootRes.getWrapped;
  /** @type {boolean | undefined} */
  const optionalFlag = rootRes.optionalFlag;
  /** @type {boolean | undefined} */
  const selfFlag = rootRes.self.optionalFlag;
  /** @type {{ _type: 'item'; id: string } | string} */
  const unionVal = rootRes.union;

  // Explicit node query
  const itemRes = runItemQuery(/** @type {const} */ ({ id: {}, tags: {} }));
  /** @type {'item'} */
  const itemType = itemRes._type;
  /** @type {string} */
  const itemId = itemRes.id;

  // Negative checks: invalid queries fail typechecking
  runRootQuery({
    // @ts-expect-error missing required input $
    getItem: { id: {} }
  });

  runRootQuery({
    // @ts-expect-error wrong input type for id
    getItem: { $: { id: 123 }, id: {} }
  });

  runRootQuery({
    // @ts-expect-error unknown field on root
    doesNotExist: {}
  });

  runRootQuery({
    // @ts-expect-error invalid alias target on root
    aliasedUnknown: { _: 'doesNotExist' }
  });

  runRootQuery({
    // @ts-expect-error invalid _on_ variant
    union: { _on_unknown: {} }
  });

  runItemQuery({
    // @ts-expect-error unknown field on item
    nope: {}
  });

  // Union query distribution
  /**
   * @type {QueryResult<
   *   TestSchema,
   *   { readonly optionalFlag: {} } | { readonly dict: { readonly fixed: {} } }
   * >}
   */
  const unionQueryRes =
    Math.random() > 0.5
      ? { _type: 'root', optionalFlag: true }
      : { _type: 'root', dict: { fixed: 'ok' } };

  // TypedClient preserves extra execute options and types client methods
  const rawClient = createClient({
    execute: async (
      /** @type {{ controller?: AbortController; query: Query }} */ { query }
    ) => query
  });
  const client = /** @type {TypedClient<TestSchema, typeof rawClient>} */ (
    rawClient
  );

  const watchAll = client.watch({ onChange: () => {} });
  watchAll.unwatch();

  const watched = client.watch({
    onChange: data => {
      /** @type {boolean | undefined} */
      const flag = data?.optionalFlag;
      void flag;
    },
    query: { optionalFlag: {} }
  });
  watched.unwatch();

  const cached = client.cacheExecute({
    query: { getItem: { $: { id: '1' }, id: {} } }
  });
  /** @type {string | undefined} */
  const cachedId = cached?.getItem?.id;

  const checkTypedClientExecute = () => {
    void client.execute({
      controller: new AbortController(),
      query: {
        filter: { $: { where: ['=', ['$', 'name'], ['#', 'Jane']] }, id: {} },
        getItem: { $: { id: '1' }, id: {}, tags: {} }
      }
    });

    // Generic helpers holding an untyped Query work on TypedClient without casting
    void client.execute({ query: untyped });
    void client.cacheExecute({ query: untyped });
    void client.update({ data: {}, query: untyped });
    client.watch({ onChange: () => {}, query: untyped }).unwatch();

    void client.execute({
      // @ts-expect-error missing required $ input on getItem
      query: { getItem: { id: {} } }
    });

    void client.execute({
      // @ts-expect-error unknown field on root
      query: { unknownRootField: {} }
    });
  };

  void [
    untyped,
    untypedIndexed,
    untypedAsTyped,
    looseRoot,
    looseItem,
    rootType,
    fixedVal,
    extraVal,
    firstItem,
    wrappedVal,
    optionalFlag,
    selfFlag,
    unionVal,
    itemType,
    itemId,
    unionQueryRes,
    cachedId,
    checkTypedClientExecute
  ];
};
