import { strict as assert } from 'node:assert';

import {
  createClient,
  execute,
  generateTypeScriptDefinitions,
  type InferQueryResult,
  type Query,
  type TypedSchema,
  validateQuery,
  type ValidateQueryOrFalse
} from './index.ts';

type Expression =
  | boolean
  | number
  | string
  | readonly [string, ...Expression[]];

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

type AssertTrue<T extends true> = T;

type TestSchemaTypes = {
  boolean: { kind: 'scalar'; value: boolean };
  constant: { kind: 'scalar'; value: unknown; input: unknown };
  expression: { kind: 'scalar'; value: Expression };
  guest: { kind: 'object'; fields: { nickname: 'string' } };
  number: { kind: 'scalar'; value: number };
  root: {
    kind: 'object';
    fields: {
      coords: { kind: 'object'; fields: { 0: 'number'; 1: 'string' } };
      createAccount: {
        kind: 'wrap';
        of: 'root';
        input: { name: string; where?: Expression | null };
        inputRequired: true;
      };
      direction: {
        kind: 'oneOf';
        variants: {
          asc: { kind: 'scalar'; value: 'asc' };
          desc: { kind: 'scalar'; value: 'desc' };
        };
      };
      inlineSummary: {
        kind: 'object';
        fields: { count: 'number'; root: 'root' };
      };
      member: {
        kind: 'oneOf';
        variants: {
          guest: 'guest';
          inlineAdmin: { kind: 'object'; fields: { level: 'number' } };
          user: 'user';
        };
      };
      mixedId: { kind: 'oneOf'; variants: { num: 'number'; str: 'string' } };
      optionalNote: { kind: 'optional'; of: 'string' };
      root: 'root';
      selfWithoutInput: { kind: 'wrap'; of: 'root' };
      tags: { kind: 'object'; fields: {}; defaultType: 'string' };
      userById: {
        kind: 'wrap';
        of: { kind: 'nullable'; of: 'user' };
        input: { id: string };
        inputRequired: true;
      };
      users: {
        kind: 'object';
        fields: {
          items: { kind: 'array'; of: 'user' };
          nextPage: { kind: 'nullable'; of: 'string' };
        };
        input: {
          limit?: number;
          orderBy?: [string[], ('asc' | 'desc')?][];
          where?: Expression | null;
        };
      };
      version: { kind: 'scalar'; value: string };
    };
    input: { token?: string | null };
  };
  string: { kind: 'scalar'; value: string; input: { maxLength?: number } };
  user: {
    kind: 'object';
    fields: {
      email: { kind: 'nullable'; of: 'string' };
      id: { kind: 'scalar'; value: string };
      manager: { kind: 'nullable'; of: 'user' };
      name: { kind: 'scalar'; value: string };
      rawTag: 'string';
    };
  };
};

const runtimeSchema: TypedSchema<TestSchemaTypes> = {
  boolean: {
    resolve: ({ value }) => {
      if (typeof value === 'boolean') return value;

      throw new Error('Expected boolean');
    }
  },
  constant: {
    input: { nullable: {} },
    resolve: ({ input, value }) => {
      if (value === input) return value;

      throw new Error('Expected constant');
    }
  },
  expression: { resolve: ({ value }) => value },
  guest: { object: { nickname: 'string' } },
  number: {
    resolve: ({ value }) => {
      if (typeof value === 'number') return value;

      throw new Error('Expected number');
    }
  },
  root: {
    defaultValue: {},
    input: { defaultValue: {}, object: { token: { nullable: 'string' } } },
    type: {
      object: {
        coords: ['number', 'string'],
        createAccount: {
          input: {
            object: { name: 'string', where: { nullable: 'expression' } }
          },
          resolve: () => ({}),
          type: 'root'
        },
        direction: {
          oneOf: { asc: {}, desc: {} },
          resolveType: (v: string) => v
        },
        inlineSummary: { object: { count: 'number', root: 'root' } },
        member: {
          oneOf: {
            guest: 'guest',
            inlineAdmin: { object: { level: 'number' } },
            user: 'user'
          },
          resolveType: (v: any) =>
            v.level !== undefined
              ? 'inlineAdmin'
              : v.id !== undefined
                ? 'user'
                : 'guest'
        },
        mixedId: {
          oneOf: { num: 'number', str: 'string' },
          resolveType: (v: unknown) => (typeof v === 'number' ? 'num' : 'str')
        },
        optionalNote: { optional: 'string' },
        root: 'root',
        selfWithoutInput: { resolve: () => ({}), type: 'root' },
        tags: { defaultType: 'string', object: {} },
        userById: {
          input: { object: { id: 'string' } },
          resolve: ({ input }: any) =>
            input.id === 'none'
              ? null
              : {
                  email: null,
                  id: input.id,
                  manager: null,
                  name: 'Jane',
                  rawTag: 'vip-member'
                },
          type: { nullable: 'user' }
        },
        users: {
          input: {
            defaultValue: {},
            object: {
              limit: { defaultValue: 10, type: 'number' },
              orderBy: {
                optional: {
                  arrayOf: [
                    { arrayOf: 'string' },
                    {
                      optional: {
                        oneOf: { asc: {}, desc: {} },
                        resolveType: (v: string) => v
                      }
                    }
                  ]
                }
              },
              where: { nullable: 'expression' }
            }
          },
          resolve: () => ({
            items: [
              {
                email: 'jane@acme.com',
                id: '1',
                manager: null,
                name: 'Jane',
                rawTag: 'vip-member'
              }
            ],
            nextPage: null
          }),
          type: {
            object: {
              items: { arrayOf: 'user' },
              nextPage: { nullable: 'string' }
            }
          }
        },
        version: { resolve: '1.0.0', type: 'string' }
      }
    }
  },
  string: {
    input: { defaultValue: {}, object: { maxLength: { optional: 'number' } } },
    resolve: ({ input, value }: any) => {
      if (typeof value !== 'string') throw new Error('Expected string');

      return input.maxLength != null ? value.slice(0, input.maxLength) : value;
    }
  },
  user: {
    object: {
      email: { nullable: 'string' },
      id: { type: 'string' },
      manager: { nullable: 'user' },
      name: { type: 'string' },
      rawTag: 'string'
    }
  }
};

const consume = (..._values: unknown[]) => {};

const runConditionalQuery = <
  const Q extends Query<TestSchemaTypes, 'root'> | false
>(options: {
  query: Q & NoInfer<ValidateQueryOrFalse<TestSchemaTypes, 'root', Q>>;
}): Exclude<Q, false> extends never
  ? undefined
  : | InferQueryResult<TestSchemaTypes, 'root', Exclude<Q, false>, true>
    | undefined => {
  consume(options);
  return undefined as any;
};

export default {
  'generated definitions match TestSchemaTypes descriptor': () => {
    const generated = generateTypeScriptDefinitions({
      scalars: {
        boolean: 'boolean',
        expression: 'Expression',
        number: 'number',
        string: 'string'
      },
      schema: runtimeSchema,
      typeName: 'TestSchemaTypes'
    });

    assert.equal(
      generated,
      [
        'export type TestSchemaTypes = {',
        "  boolean: { kind: 'scalar'; value: boolean };",
        "  constant: { kind: 'scalar'; value: unknown; input: unknown };",
        "  expression: { kind: 'scalar'; value: Expression };",
        "  guest: { kind: 'object'; fields: { nickname: 'string' } };",
        "  number: { kind: 'scalar'; value: number };",
        "  root: { kind: 'object'; fields: { coords: { kind: 'object'; fields: { 0: 'number'; 1: 'string' } }; createAccount: { kind: 'wrap'; of: 'root'; input: { name: string; where?: Expression | null }; inputRequired: true }; direction: { kind: 'oneOf'; variants: { asc: { kind: 'scalar'; value: 'asc' }; desc: { kind: 'scalar'; value: 'desc' } } }; inlineSummary: { kind: 'object'; fields: { count: 'number'; root: 'root' } }; member: { kind: 'oneOf'; variants: { guest: 'guest'; inlineAdmin: { kind: 'object'; fields: { level: 'number' } }; user: 'user' } }; mixedId: { kind: 'oneOf'; variants: { num: 'number'; str: 'string' } }; optionalNote: { kind: 'optional'; of: 'string' }; root: 'root'; selfWithoutInput: { kind: 'wrap'; of: 'root' }; tags: { kind: 'object'; fields: {}; defaultType: 'string' }; userById: { kind: 'wrap'; of: { kind: 'nullable'; of: 'user' }; input: { id: string }; inputRequired: true }; users: { kind: 'object'; fields: { items: { kind: 'array'; of: 'user' }; nextPage: { kind: 'nullable'; of: 'string' } }; input: { limit?: number; orderBy?: [string[], ('asc' | 'desc')?][]; where?: Expression | null } }; version: { kind: 'scalar'; value: string } }; input: { token?: string | null } };",
        "  string: { kind: 'scalar'; value: string; input: { maxLength?: number } };",
        "  user: { kind: 'object'; fields: { email: { kind: 'nullable'; of: 'string' }; id: { kind: 'scalar'; value: string }; manager: { kind: 'nullable'; of: 'user' }; name: { kind: 'scalar'; value: string }; rawTag: 'string' } };",
        '};',
        ''
      ].join('\n')
    );
  },

  'typed execute and validateQuery infer exact results without injectType':
    async () => {
      const userFragment = {
        email: {},
        id: {},
        name: {},
        shortTag: { _: 'rawTag', $: { maxLength: 3 } }
      } as const satisfies Query<TestSchemaTypes, 'user'>;

      const validated = validateQuery({
        query: {
          $: { token: 'tok' },
          team: {
            _: 'users',
            $: {
              limit: 5,
              orderBy: [[['name'], 'asc']],
              where: ['=', 'name', 'Jane']
            },
            items: { _type: {}, ...userFragment },
            nextPage: {}
          },
          ver: { _: 'version' },
          version: { _: 'version' }
        },
        schema: runtimeSchema,
        type: 'root'
      });

      assert.equal(validated.team.items.shortTag.$.maxLength, 3);

      const res = await execute({
        query: {
          _type: {},
          coords: { 0: {}, second: { _: '1' } },
          direction: {},
          inlineSummary: { _type: {}, count: {} },
          member: {
            _on_inlineAdmin: { _type: {}, level: {} },
            _on_user: { _type: {}, id: {} }
          },
          mixedId: {},
          optionalNote: {},
          tags: {},
          tagsSubset: { _: 'tags', env: {}, kind: { _: '_type' } },
          team: {
            _: 'users',
            $: {
              limit: 5,
              orderBy: [[['name'], 'asc']],
              where: ['and', ['=', 'name', 'Jane'], true]
            },
            items: userFragment,
            nextPage: {}
          },
          userById: { $: { id: 'none' }, id: {} }
        },
        schema: runtimeSchema,
        type: 'root',
        value: {
          coords: [42, 'north'],
          direction: 'asc',
          inlineSummary: { count: 2, root: {} },
          member: { level: 9 },
          mixedId: 7,
          tags: { env: 'prod' }
        }
      });

      const _checkRootType: AssertTrue<IsExact<typeof res._type, 'root'>> =
        true;
      const _checkCoords: AssertTrue<
        IsExact<typeof res.coords, { 0: number; second: string }>
      > = true;
      const _checkDirection: AssertTrue<
        IsExact<typeof res.direction, 'asc' | 'desc'>
      > = true;
      const _checkInlineSummary: AssertTrue<
        IsExact<typeof res.inlineSummary, { _type: null; count: number }>
      > = true;
      const _checkTagsSubset: AssertTrue<
        IsExact<typeof res.tagsSubset, { env: string; kind: null }>
      > = true;
      const _checkMember: AssertTrue<
        IsExact<
          typeof res.member,
          | { _type: 'inlineAdmin'; level: number }
          | { _type: 'user'; id: string }
          | {}
        >
      > = true;
      const _checkMixedId: AssertTrue<
        IsExact<typeof res.mixedId, number | string>
      > = true;
      const _checkOptional: AssertTrue<
        IsExact<typeof res.optionalNote, string | undefined>
      > = true;
      const _checkTags: AssertTrue<
        IsExact<typeof res.tags, { [K: string]: string }>
      > = true;
      const _checkTeamItem: AssertTrue<
        IsExact<
          (typeof res.team.items)[number],
          { email: string | null; id: string; name: string; shortTag: string }
        >
      > = true;
      const _checkNextPage: AssertTrue<
        IsExact<typeof res.team.nextPage, string | null>
      > = true;
      const _checkUserById: AssertTrue<
        IsExact<typeof res.userById, { id: string } | null>
      > = true;

      consume(
        _checkRootType,
        _checkCoords,
        _checkDirection,
        _checkInlineSummary,
        _checkMember,
        _checkMixedId,
        _checkOptional,
        _checkTags,
        _checkTagsSubset,
        _checkTeamItem,
        _checkNextPage,
        _checkUserById
      );

      assert.equal(res._type, 'root');
      assert.deepEqual(res.coords, { 0: 42, second: 'north' });
      assert.equal(res.direction, 'asc');
      assert.deepEqual(res.inlineSummary, { _type: null, count: 2 });
      assert.deepEqual(res.tagsSubset, { env: 'prod', kind: null });
      assert.deepEqual(res.member, { _type: 'inlineAdmin', level: 9 });
      assert.equal(res.mixedId, 7);
      assert.deepEqual(res.tags, { env: 'prod' });
      assert.equal(res.team.items[0].shortTag, 'vip');
      assert.equal(res.userById, null);

      const dynamicHttpQuery: Query = JSON.parse('{"version":{}}');
      const dynamicValidated = validateQuery({
        query: dynamicHttpQuery,
        schema: runtimeSchema,
        type: 'root'
      });
      const dynamicRes = await execute({
        query: dynamicValidated,
        schema: runtimeSchema,
        type: 'root'
      });
      assert.deepEqual(dynamicRes, { version: '1.0.0' });
    },

  'typed createClient handles injectType true vs transformQuery null':
    async () => {
      const client = createClient<TestSchemaTypes, 'root', { tag?: string }>({
        execute: async ({ query, tag }) => {
          consume(tag);
          return await execute({ query, schema: runtimeSchema, type: 'root' });
        },
        getKey: ({ _type, id }) =>
          _type === 'root' ? 'root' : _type && id ? `${_type}:${id}` : null
      });

      const data = await client.execute({
        query: {
          createAccount: {
            $: { name: 'Acme' },
            users: { items: { id: {}, name: {} } }
          }
        },
        tag: 'init'
      });

      const _checkInjectedRoot: AssertTrue<IsExact<typeof data._type, 'root'>> =
        true;
      const _checkInjectedMutationRoot: AssertTrue<
        IsExact<typeof data.createAccount._type, 'root'>
      > = true;
      const _checkInjectedUsersAnon: AssertTrue<
        IsExact<typeof data.createAccount.users._type, null>
      > = true;
      const _checkInjectedUserItem: AssertTrue<
        IsExact<
          (typeof data.createAccount.users.items)[number],
          { _type: 'user'; id: string; name: string }
        >
      > = true;

      const cached = client.cacheExecute({
        query: {
          createAccount: { $: { name: 'Acme' }, users: { items: { id: {} } } }
        }
      });
      const _checkCached: AssertTrue<
        IsExact<
          typeof cached,
          | {
              _type: 'root';
              createAccount: {
                _type: 'root';
                users: { _type: null; items: { _type: 'user'; id: string }[] };
              };
            }
          | undefined
        >
      > = true;

      const watched = client.watch({
        onChange: next => {
          const _checkWatchedChange: AssertTrue<
            IsExact<typeof next, { _type: 'root'; version: string }>
          > = true;
          consume(_checkWatchedChange);
        },
        query: { version: {} }
      });
      const _checkWatchedInit: AssertTrue<
        IsExact<
          typeof watched.data,
          { _type: 'root'; version: string } | undefined
        >
      > = true;
      watched.unwatch();

      client.update({
        data: { _type: 'root', version: '2.0.0' },
        query: { version: {} }
      });

      const rawClient = createClient<TestSchemaTypes, 'root'>({
        execute: async ({ query }) =>
          await execute({ query, schema: runtimeSchema, type: 'root' }),
        transformQuery: null
      });
      const rawData = await rawClient.execute({ query: { version: {} } });
      const _checkRawData: AssertTrue<
        IsExact<typeof rawData, { version: string }>
      > = true;

      consume(
        _checkInjectedRoot,
        _checkInjectedMutationRoot,
        _checkInjectedUsersAnon,
        _checkInjectedUserItem,
        _checkCached,
        _checkWatchedInit,
        _checkRawData
      );

      assert.equal(data._type, 'root');
      assert.equal(data.createAccount.users.items[0]._type, 'user');
      assert.equal(cached?.createAccount.users.items[0].id, '1');
      assert.deepEqual(client.cacheExecute({ query: { version: {} } }), {
        _type: 'root',
        version: '2.0.0'
      });
      assert.deepEqual(rawData, { version: '1.0.0' });
    },

  'dynamic alias maps, conditional false | Query, and @ts-expect-error checks':
    () => {
      const checkCompileTimeValidation = async (enabled: boolean) => {
        const ids = ['1', '2'];
        const dynamicLookups = Object.fromEntries(
          ids.map(id => [
            `u_${id}`,
            { _: 'userById' as const, $: { id }, name: {} }
          ])
        );
        const dynamicRes = await execute({
          query: dynamicLookups,
          schema: runtimeSchema,
          type: 'root'
        });
        const _checkDynamic: AssertTrue<
          IsExact<typeof dynamicRes, { [x: string]: { name: string } | null }>
        > = true;

        const condRes = runConditionalQuery({
          query: enabled && { users: { items: { id: {}, name: {} } } }
        });
        const _checkCond: AssertTrue<
          IsExact<
            typeof condRes,
            | {
                _type: 'root';
                users: {
                  _type: null;
                  items: { _type: 'user'; id: string; name: string }[];
                };
              }
            | undefined
          >
        > = true;

        const disabledRes = runConditionalQuery({ query: false });
        const _checkDisabled: AssertTrue<
          IsExact<typeof disabledRes, undefined>
        > = true;

        const maybeLimit = (enabled ? 5 : null) as number | null;
        const maybeWhere = (
          enabled ? ['=', 'name', 'Jane'] : null
        ) as Expression | null;
        const spreadInputRes = await execute({
          query: {
            users: {
              $: {
                ...(maybeLimit && { limit: maybeLimit }),
                ...(maybeWhere && { where: maybeWhere })
              },
              items: { id: {} }
            }
          },
          schema: runtimeSchema,
          type: 'root'
        });

        consume(_checkDynamic, _checkCond, _checkDisabled, spreadInputRes);

        await execute({
          query: {
            createAccount: {
              // @ts-expect-error conditionally spread extra property in $ input
              $: { ...(enabled && { extra: true }), name: 'Acme' },
              version: {}
            }
          },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          // @ts-expect-error nested unknown field typo
          query: { users: { items: { idd: {} } } },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          // @ts-expect-error missing required $ input on createAccount
          query: { createAccount: { version: {} } },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          query: {
            // @ts-expect-error wrong $ input field type
            createAccount: { $: { name: 123 }, version: {} }
          },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          query: {
            // @ts-expect-error unknown extra property in $ input
            createAccount: { $: { extra: true, name: 'Acme' }, version: {} }
          },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          query: {
            // @ts-expect-error wrapped user.name does not expose inner string $ input
            users: { items: { name: { $: { maxLength: 5 } } } }
          },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          query: {
            // @ts-expect-error selfWithoutInput wraps root and blocks root's $ input
            selfWithoutInput: { $: { token: 'abc' }, version: {} }
          },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          // @ts-expect-error invalid _ alias target
          query: { badAlias: { _: 'doesNotExist' } },
          schema: runtimeSchema,
          type: 'root'
        });

        const widenedLookups = Object.fromEntries(
          ids.map(id => [`u_${id}`, { _: 'userById', $: { id }, name: {} }])
        );
        await execute({
          // @ts-expect-error widened _: string without as const is rejected
          query: widenedLookups,
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          // @ts-expect-error invalid oneOf _on_ variant
          query: { member: { _on_unknown: {} } },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          // @ts-expect-error non-_on_ field on oneOf
          query: { member: { id: {} } },
          schema: runtimeSchema,
          type: 'root'
        });

        await execute({
          // @ts-expect-error unexpected sub-field on scalar
          query: { version: { sub: {} } },
          schema: runtimeSchema,
          type: 'root'
        });

        runConditionalQuery({
          // @ts-expect-error invalid field inside conditional false | Query
          query: enabled && { users: { items: { nope: {} } } }
        });

        const userCheck = await execute({
          query: {
            member: { _on_user: { id: {} } },
            users: { items: { email: {} } }
          },
          schema: runtimeSchema,
          type: 'root'
        });
        // @ts-expect-error email is string | null, not string
        const _nonNullEmail: string = userCheck.users.items[0].email;
        // @ts-expect-error partial oneOf requires narrowing before accessing id
        consume(userCheck.member.id, _nonNullEmail);

        const typedClient = createClient<TestSchemaTypes, 'root'>({
          execute: async ({ query }) =>
            await execute({ query, schema: runtimeSchema, type: 'root' })
        });
        typedClient.watch({
          onChange: () => {},
          // @ts-expect-error invalid field in client.watch query
          query: { nope: {} }
        });
        typedClient.update({
          // @ts-expect-error wrong data type for client.update query
          data: { _type: 'root', version: 123 },
          query: { version: {} }
        });

        type HeavyRootSchema = {
          root: {
            kind: 'object';
            fields: {
              m1: {
                kind: 'wrap';
                of: 'root';
                input: { a: string };
                inputRequired: true;
              };
              m2: {
                kind: 'wrap';
                of: 'root';
                input: { b: string };
                inputRequired: true;
              };
              m3: {
                kind: 'wrap';
                of: 'root';
                input: { c: string };
                inputRequired: true;
              };
              m4: {
                kind: 'wrap';
                of: 'root';
                input: { d: string };
                inputRequired: true;
              };
              m5: {
                kind: 'wrap';
                of: 'root';
                input: { e: string };
                inputRequired: true;
              };
              m6: {
                kind: 'wrap';
                of: 'root';
                input: { f: string };
                inputRequired: true;
              };
              ok: { kind: 'scalar'; value: boolean };
            };
          };
        };
        const _heavyLoose: Query<HeavyRootSchema, 'root'> = {
          m1: { $: { a: '1' }, m2: { $: { b: '2' }, ok: {} } }
        };
        type _AnyResult = InferQueryResult<HeavyRootSchema, 'root', any>;
        type _IndexAnyResult = InferQueryResult<
          HeavyRootSchema,
          'root',
          { [K: string]: any }
        >;
        const _checkAnyShortCircuit: AssertTrue<IsExact<_AnyResult, any>> =
          true;
        const _checkIndexAnyShortCircuit: AssertTrue<
          IsExact<_IndexAnyResult, any>
        > = true;
        consume(_heavyLoose, _checkAnyShortCircuit, _checkIndexAnyShortCircuit);
      };

      assert.equal(typeof checkCompileTimeValidation, 'function');
    }
};
