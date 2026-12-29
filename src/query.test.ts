import { strict as assert } from 'node:assert';

import {
  createClient,
  execute,
  generateDeclaration,
  type Query,
  type QueryResult,
  type Schema,
  validateQuery
} from './index.ts';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

type AssertTrue<T extends true> = T;

const consume = (..._values: unknown[]) => {};

type TestSchema = {
  account: { _type: 'account'; id: string; name: string };
  boolean: boolean;
  constant: unknown;
  float: number;
  number: number;
  root: {
    _type: 'root';
    account: TestSchema['account'] | null;
    accounts: { id: string; name: string }[];
    createSession: TestSchema['root'];
    dict: { pinned: boolean; [K: string]: number | boolean };
    direction: 'asc' | 'desc';
    kind: 'root';
    price: number;
    search: {
      _on_account: TestSchema['account'];
      _on_text: string;
      _on_user: TestSchema['user'];
    }[];
    users: { items: TestSchema['user'][]; nextPage: string | null };
    wrappedNoInput: TestSchema['user'] | null;
    wrappedWithInput: TestSchema['user'] | null;
  };
  string: string;
  user: { _type: 'user'; email: string | null; id: string; name: string };
};

type TestQuery = {
  account: {
    _type?: { [K: string]: never };
    id?: { [K: string]: never };
    name?: { [K: string]: never };
  };
  boolean: { [K: string]: never };
  constant: { $?: unknown };
  float: { $?: { places?: number | null | undefined } };
  number: { [K: string]: never };
  root: {
    $?: { sessionToken?: string | null | undefined };
    _type?: { [K: string]: never };
    account?: TestQuery['account'];
    accounts?: {
      $: { challengeToken: string };
      id?: { [K: string]: never };
      name?: { [K: string]: never };
    };
    createSession?: {
      $:
        | { accountId: string; challengeToken: string }
        | { signature: string; userHandle: string };
    } & Omit<TestQuery['root'], '$'>;
    dict?: {
      pinned?: { [K: string]: never };
      [K: string]: { [K: string]: never } | undefined;
    };
    direction?: { [K: string]: never };
    kind?: { [K: string]: never };
    price?: TestQuery['float'];
    search?: {
      _type?: { [K: string]: never };
      _on_account?: TestQuery['account'];
      _on_text?: { [K: string]: never };
      _on_user?: TestQuery['user'];
    };
    users?: {
      $?: {
        filters?:
          | ({ pinned: boolean } & { [K: string]: number | boolean })
          | undefined;
        limit?: number | null | undefined;
      };
      items?: TestQuery['user'];
      nextPage?: { [K: string]: never };
    };
    wrappedNoInput?: Omit<TestQuery['user'], '$'>;
    wrappedWithInput?: { $: { id: string } } & Omit<TestQuery['user'], '$'>;
  };
  string: { [K: string]: never };
  user: {
    $?: { includeEmail?: boolean | undefined };
    _type?: { [K: string]: never };
    email?: { [K: string]: never };
    id?: { [K: string]: never };
    name?: { [K: string]: never };
  };
};

const testSchema: Schema<{
  extensions: { description?: string };
  query: TestQuery;
  schema: TestSchema;
}> = {
  account: { object: { id: 'string', name: 'string' } },
  boolean: { resolve: ({ value }) => Boolean(value), tsType: 'boolean' },
  constant: {
    input: {},
    resolve: ({ input }) => input,
    tsType: ({ input }) =>
      typeof input !== 'object' || input === null
        ? JSON.stringify(input)
        : Array.isArray(input)
          ? 'unknown[]'
          : 'object'
  },
  float: {
    input: { defaultValue: {}, object: { places: { nullable: 'number' } } },
    resolve: ({ input, value }) =>
      input?.places != null
        ? Number(value.toFixed(input.places))
        : Number(value),
    tsType: 'number'
  },
  number: { resolve: ({ value }) => Number(value), tsType: 'number' },
  root: {
    defaultValue: { price: 12.345 },
    input: {
      defaultValue: {},
      object: { sessionToken: { nullable: 'string' } }
    },
    type: {
      object: {
        account: {
          resolve: () => ({ id: 'a1', name: 'Acme' }),
          type: { nullable: 'account' }
        },
        accounts: {
          input: { object: { challengeToken: 'string' } },
          resolve: () => [{ id: 'a1', name: 'Acme' }],
          type: { arrayOf: { object: { id: 'string', name: 'string' } } }
        },
        createSession: {
          input: {
            oneOf: {
              challenge: {
                object: { accountId: 'string', challengeToken: 'string' }
              },
              passkey: { object: { signature: 'string', userHandle: 'string' } }
            },
            resolveType: (v: any) =>
              'accountId' in v ? 'challenge' : 'passkey'
          },
          resolve: () => ({ price: 12.345 }),
          type: 'root'
        },
        dict: {
          resolve: () => ({ extra: 7, pinned: true }),
          type: { defaultType: 'number', object: { pinned: 'boolean' } }
        },
        direction: {
          resolve: () => 'asc',
          type: {
            oneOf: {
              asc: { description: 'Ascending' },
              desc: { description: 'Descending' }
            },
            resolveType: v => v as string
          }
        },
        kind: { resolve: () => 'root', type: 'constant', typeInput: 'root' },
        price: 'float',
        search: {
          resolve: () => [
            { id: 'u1', name: 'Ada', email: 'ada@acme.test', kind: 'user' },
            { id: 'a1', name: 'Acme', kind: 'account' },
            'note'
          ],
          type: {
            arrayOf: {
              oneOf: { account: 'account', text: 'string', user: 'user' },
              resolveType: (v: any) => (typeof v === 'string' ? 'text' : v.kind)
            }
          }
        },
        users: {
          input: {
            defaultValue: {},
            object: {
              filters: {
                optional: {
                  defaultType: 'number',
                  object: { pinned: 'boolean' }
                }
              },
              limit: { nullable: 'number' }
            }
          },
          resolve: () => ({
            items: [{ email: 'ada@acme.test', id: 'u1', name: 'Ada' }],
            nextPage: null
          }),
          type: {
            object: {
              items: { arrayOf: 'user' },
              nextPage: { nullable: 'string' }
            }
          }
        },
        wrappedNoInput: {
          resolve: () => ({ email: null, id: 'u2', name: 'Bob' }),
          type: { nullable: 'user' }
        },
        wrappedWithInput: {
          input: { object: { id: 'string' } },
          resolve: ({ input }) => ({ email: null, id: input.id, name: 'Bob' }),
          type: { nullable: 'user' }
        }
      }
    }
  },
  string: { resolve: ({ value }) => String(value), tsType: 'string' },
  user: {
    input: {
      defaultValue: {},
      object: { includeEmail: { optional: 'boolean' } }
    },
    type: {
      object: { email: { nullable: 'string' }, id: 'string', name: 'string' }
    }
  }
};

export default {
  'generateDeclaration matches TestSchema and TestQuery shape': () => {
    const generated = generateDeclaration({ schema: testSchema });

    assert.ok(generated.includes('export type GeneratedSchema = {'));
    assert.ok(generated.includes('export type GeneratedQuery = {'));
    assert.ok(
      generated.includes(
        'float: { $?: { places?: number | null | undefined } }'
      )
    );
    assert.ok(
      generated.includes("wrappedNoInput?: Omit<GeneratedQuery['user'], '$'>")
    );
    assert.ok(
      generated.includes(
        "wrappedWithInput?: { $: { id: string } } & Omit<GeneratedQuery['user'], '$'>"
      )
    );
    assert.ok(generated.includes("account: GeneratedSchema['account'] | null"));
  },

  'typed execute and validateQuery infer exact results across all schema features':
    async () => {
      const validated = validateQuery({
        query: {
          account: { id: {}, name: {} },
          accounts: { $: { challengeToken: 'tok' }, id: {}, name: {} },
          dict: {},
          direction: {},
          kind: {},
          price: { $: { places: 2 } },
          search: {
            _on_account: { name: {} },
            _on_text: {},
            _on_user: { email: {}, name: {} }
          },
          users: {
            $: { filters: { extra: 5, pinned: true }, limit: 10 },
            items: { id: {}, name: {} },
            nextPage: {}
          },
          wrappedNoInput: { id: {} },
          wrappedWithInput: { $: { id: 'u9' }, name: {} }
        },
        schema: testSchema,
        type: 'root'
      });

      const res = await execute({
        query: validated,
        schema: testSchema,
        type: 'root'
      });

      const _checkAccount: AssertTrue<
        IsExact<typeof res.account, { id: string; name: string } | null>
      > = true;
      const _checkAccounts: AssertTrue<
        IsExact<typeof res.accounts, { id: string; name: string }[]>
      > = true;
      const _checkDict: AssertTrue<
        IsExact<
          typeof res.dict,
          { pinned: boolean; [K: string]: number | boolean }
        >
      > = true;
      const _checkDirection: AssertTrue<
        IsExact<typeof res.direction, 'asc' | 'desc'>
      > = true;
      const _checkKind: AssertTrue<IsExact<typeof res.kind, 'root'>> = true;
      const _checkPrice: AssertTrue<IsExact<typeof res.price, number>> = true;
      const _checkSearch: AssertTrue<
        IsExact<
          typeof res.search,
          (string | { name: string } | { email: string | null; name: string })[]
        >
      > = true;
      const _checkUsers: AssertTrue<
        IsExact<
          typeof res.users,
          { items: { id: string; name: string }[]; nextPage: string | null }
        >
      > = true;
      const _checkWrapped: AssertTrue<
        IsExact<typeof res.wrappedNoInput, { id: string } | null>
      > = true;
      const _checkWrappedIn: AssertTrue<
        IsExact<typeof res.wrappedWithInput, { name: string } | null>
      > = true;
      consume(
        _checkAccount,
        _checkAccounts,
        _checkDict,
        _checkDirection,
        _checkKind,
        _checkPrice,
        _checkSearch,
        _checkUsers,
        _checkWrapped,
        _checkWrappedIn
      );

      assert.equal(res.account?.name, 'Acme');
      assert.equal(res.price, 12.35);
      assert.equal(res.direction, 'asc');
      assert.equal(res.kind, 'root');
      assert.deepEqual(res.dict, { extra: 7, pinned: true });
      assert.equal(res.wrappedWithInput?.name, 'Bob');

      // Non-root type execution
      const userRes = await execute({
        query: { _type: {}, id: {}, name: {} },
        schema: testSchema,
        type: 'user',
        value: { email: null, id: 'u1', name: 'Ada' }
      });
      const _checkUser: AssertTrue<
        IsExact<typeof userRes, { _type: 'user'; id: string; name: string }>
      > = true;
      consume(_checkUser);
      assert.deepEqual(userRes, { _type: 'user', id: 'u1', name: 'Ada' });
    },

  'typed createClient handles watch, cacheExecute, aliases, conditional spreads, and unions':
    async () => {
      const client = createClient<{
        query: TestQuery['root'];
        schema: TestSchema['root'];
      }>({
        execute: async ({ query }) =>
          await execute({
            query: query as any,
            schema: testSchema,
            type: 'root'
          })
      });

      const r1 = await client.execute({
        query: {
          account: { id: {}, name: {} },
          createSession: {
            $: { accountId: 'a1', challengeToken: 'tok' },
            account: { id: {} }
          },
          mainAccount: { _: 'account', id: {} },
          search: { _on_user: { name: {} } }
        }
      });

      const _checkRootType: AssertTrue<IsExact<typeof r1._type, 'root'>> = true;
      const _checkAcc: AssertTrue<
        IsExact<
          typeof r1.account,
          { _type: 'account'; id: string; name: string } | null
        >
      > = true;
      const _checkAlias: AssertTrue<
        IsExact<typeof r1.mainAccount, { _type: 'account'; id: string } | null>
      > = true;
      const _checkPartialOneOf: AssertTrue<
        IsExact<
          typeof r1.search,
          (string | {} | { _type: 'user'; name: string })[]
        >
      > = true;
      consume(_checkRootType, _checkAcc, _checkAlias, _checkPartialOneOf);
      assert.equal(r1._type, 'root');
      assert.equal(r1.mainAccount?.id, 'a1');

      const cached = client.cacheExecute({ query: { account: { id: {} } } });
      const _checkCached: AssertTrue<
        IsExact<
          typeof cached,
          | { _type: 'root'; account: { _type: 'account'; id: string } | null }
          | undefined
        >
      > = true;
      consume(_checkCached);
      assert.equal(cached?.account?.id, 'a1');

      const keyed = client.cacheExecute({
        key: 'account:a1',
        query: { accounts: { id: {} }, id: {} }
      });
      const _checkKeyed: AssertTrue<IsExact<typeof keyed, any>> = true;
      consume(_checkKeyed);

      const watched = client.watch({
        onChange: data => {
          const _checkWatchCb: AssertTrue<
            IsExact<
              typeof data,
              | {
                  _type: 'root';
                  account: { _type: 'account'; name: string } | null;
                }
              | undefined
            >
          > = true;
          consume(_checkWatchCb);
        },
        query: { account: { name: {} } }
      });
      assert.equal(watched.data?.account?.name, 'Acme');
      watched.unwatch();

      // Conditional spread & union query
      const includeName = true as boolean;
      const condRes = await client.execute({
        query: { account: { id: {}, ...(includeName ? { name: {} } : {}) } }
      });
      const _checkCond: AssertTrue<
        IsExact<
          typeof condRes,
          {
            _type: 'root';
            account: { _type: 'account'; id: string; name?: string } | null;
          }
        >
      > = true;
      consume(_checkCond);

      // Untyped client still works with extra options
      const untyped = createClient({
        execute: async ({
          query,
          token
        }: {
          query: Query;
          token?: string;
        }) => ({ query, token })
      });
      const uRes = await untyped.execute({ query: { any: {} }, token: 'x' });
      const _checkUntyped: AssertTrue<IsExact<typeof uRes, any>> = true;
      consume(_checkUntyped);

      // Dynamic alias map (e.g. Object.fromEntries with `_: 'account' as const`)
      const aliasMapRes = await client.execute({
        query: Object.fromEntries(
          ['first', 'second'].map(k => [
            k,
            { _: 'account' as const, id: {}, name: {} }
          ])
        )
      });
      const _checkAliasMap: AssertTrue<
        IsExact<
          (typeof aliasMapRes)[string],
          { _type: 'account'; id: string; name: string } | null
        >
      > = true;
      const _checkAliasMapNum: AssertTrue<
        IsExact<
          (typeof aliasMapRes)[number],
          { _type: 'account'; id: string; name: string } | null
        >
      > = true;
      consume(_checkAliasMap, _checkAliasMapNum);

      // Dynamic untyped Query falls back to `any`
      const dynQuery: Query = { account: { id: {} } };
      const dynRes = await client.execute({ query: dynQuery });
      const _checkDyn: AssertTrue<IsExact<typeof dynRes, any>> = true;
      consume(_checkDyn);

      // Standalone QueryResult utility
      type Picked = QueryResult<TestSchema['root'], { account: { id: {} } }>;
      const _checkUtil: AssertTrue<
        IsExact<Picked, { account: { id: string } | null }>
      > = true;
      consume(_checkUtil);
    },

  'enforces compile-time @ts-expect-error checks on invalid queries': () => {
    const client = createClient<{
      query: TestQuery['root'];
      schema: TestSchema['root'];
    }>({ execute: async () => ({}) });

    const checkNegativeCases = async () => {
      await client.execute({
        query: {
          // @ts-expect-error unknown root field
          usre: {}
        }
      });

      await client.execute({
        query: {
          // @ts-expect-error missing required $ on accounts
          accounts: { id: {} }
        }
      });

      await client.execute({
        query: {
          users: {
            // @ts-expect-error excess $ property
            $: { bogus: true, limit: 10 },
            items: { id: {} }
          }
        }
      });

      await client.execute({
        query: {
          users: {
            // @ts-expect-error pinned must be boolean, not number
            $: { filters: { extra: 2, pinned: 1 } },
            items: { id: {} }
          }
        }
      });

      await client.execute({
        query: {
          // @ts-expect-error scalar field cannot select subfields
          account: { id: { nested: {} } }
        }
      });

      await client.execute({
        query: {
          // @ts-expect-error wrappedNoInput does not accept inner User $
          wrappedNoInput: { $: { includeEmail: true }, id: {} }
        }
      });

      await client.execute({
        query: {
          // @ts-expect-error invalid alias target
          badAlias: { _: 'nonexistent', id: {} }
        }
      });

      await client.execute({
        query: {
          // @ts-expect-error typo inside aliased field
          goodAlias: { _: 'account', bogus: {} }
        }
      });

      await client.execute({
        query: {
          // @ts-expect-error oneOf requires _on_<variant>
          search: { user: { name: {} } }
        }
      });

      await client.execute({
        query: {
          createSession: {
            // @ts-expect-error excess property on union $ input rejected
            $: { accountId: 'a1', bogus: true, challengeToken: 'tok' },
            account: { id: {} }
          }
        }
      });
    };

    assert.equal(typeof checkNegativeCases, 'function');
  }
};
