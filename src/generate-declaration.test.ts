import { strict as assert } from 'node:assert';

import { generateDeclaration } from './generate-declaration.ts';
import { validateSchema } from './validate-schema.ts';

export default {
  'emits GeneratedSchema, GeneratedQuery, and grouped imports from tsType':
    () => {
      const schema = {
        bigint: { type: 'string', validate: ({ value }: any) => value },
        customLeaf: { resolve: ({ value }: any) => value },
        expression: {
          oneOf: { eq: ['string', 'string'] },
          resolveType: () => 'eq',
          tsType: ['Expression', '#shared/types/index.js'] as const
        },
        filter: {
          resolve: ({ value }: any) => value,
          tsType: ['Filter', '#shared/types/index.js'] as const
        },
        float: {
          input: {
            defaultValue: {},
            object: { places: { nullable: 'integer' } }
          },
          resolve: ({ value }: any) => Number(value),
          tsType: 'number'
        },
        integer: {
          input: { defaultValue: {}, object: { gt: { nullable: 'integer' } } },
          type: 'float'
        },
        root: {
          object: {
            count: 'integer',
            custom: 'customLeaf',
            expr: 'expression',
            filter: 'filter',
            id: 'bigint',
            inlineTyped: {
              resolve: () => null,
              tsType: ['Special', '#api/special.js'] as const
            },
            price: 'float',
            rawString: 'string',
            title: { resolve: 'hello', type: 'string' }
          }
        },
        string: {
          input: {
            defaultValue: {},
            object: { maxLength: { optional: 'integer' } }
          },
          resolve: ({ value }: any) => String(value),
          tsType: 'string'
        }
      };

      validateSchema({ schema });

      assert.equal(
        generateDeclaration({ schema }),
        [
          "import type { Special } from '#api/special.js';",
          "import type { Expression, Filter } from '#shared/types/index.js';",
          "export type GeneratedSchema = { bigint: string; customLeaf: unknown; expression: Expression; filter: Filter; float: number; integer: number; root: { _type: 'root'; count: number; custom: unknown; expr: Expression; filter: Filter; id: string; inlineTyped: Special; price: number; rawString: string; title: string }; string: string };",
          "export type GeneratedQuery = { bigint: { [K: string]: never }; customLeaf: { [K: string]: never }; expression: { [K: string]: never }; filter: { [K: string]: never }; float: { $?: { places?: number | null | undefined } }; integer: { $?: { gt?: number | null | undefined } }; root: { _type?: { [K: string]: never }; count?: GeneratedQuery['integer']; custom?: { [K: string]: never }; expr?: { [K: string]: never }; filter?: { [K: string]: never }; id?: { [K: string]: never }; inlineTyped?: { [K: string]: never }; price?: GeneratedQuery['float']; rawString?: GeneratedQuery['string']; title?: { [K: string]: never } }; string: { $?: { maxLength?: number | undefined } } };",
          ''
        ].join('\n')
      );
    },

  'handles required vs optional $, wrap isolation, oneOf, enums, function tsType, tuples, and defaultType':
    () => {
      const schema = {
        boolean: {
          resolve: ({ value }: any) => Boolean(value),
          tsType: 'boolean'
        },
        constant: {
          input: { nullable: {} },
          resolve: ({ input }: any) => input,
          tsType: ({ input }: { input?: unknown }) =>
            typeof input !== 'object' || input === null
              ? JSON.stringify(input)
              : Array.isArray(input)
                ? 'unknown[]'
                : 'object'
        },
        number: {
          resolve: ({ value }: any) => Number(value),
          tsType: 'number'
        },
        root: {
          input: {
            defaultValue: {},
            object: { sessionToken: { nullable: 'string' } }
          },
          type: {
            object: {
              accounts: {
                input: { object: { challengeToken: 'string' } },
                type: { arrayOf: { object: { id: 'string', name: 'string' } } }
              },
              dict: { defaultType: 'number', object: { pinned: 'boolean' } },
              directUser: 'user',
              direction: {
                oneOf: {
                  asc: { description: 'Ascending' },
                  desc: { description: 'Descending' }
                },
                resolveType: (v: unknown) => v as string
              },
              kind: { type: 'constant', typeInput: 'root' },
              search: {
                oneOf: { text: 'string', user: 'user' },
                resolveType: (v: unknown) =>
                  typeof v === 'string' ? 'text' : 'user'
              },
              tupleInput: {
                input: {
                  defaultType: 'number',
                  object: ['string', { optional: 'boolean' }]
                },
                resolve: () => null,
                type: { nullable: {} }
              },
              wrappedNoInput: {
                resolve: () => null,
                type: { nullable: 'user' }
              },
              wrappedWithInput: {
                input: { object: { id: 'string' } },
                type: { nullable: 'user' }
              }
            }
          }
        },
        string: {
          resolve: ({ value }: any) => String(value),
          tsType: 'string'
        },
        user: {
          input: {
            defaultValue: {},
            object: { includeInactive: { optional: 'boolean' } }
          },
          type: {
            object: {
              email: { nullable: 'string' },
              id: 'string',
              parent: { nullable: 'user' }
            }
          }
        }
      };

      validateSchema({
        extensions: { resolve: { description: { optional: 'string' } } },
        schema
      });

      assert.equal(
        generateDeclaration({ schema }),
        [
          `export type GeneratedSchema = { boolean: boolean; constant: unknown; number: number; root: { _type: 'root'; accounts: { id: string; name: string }[]; dict: { pinned: boolean; [K: string]: number | boolean }; directUser: GeneratedSchema['user']; direction: 'asc' | 'desc'; kind: "root"; search: { _on_text: string; _on_user: GeneratedSchema['user'] }; tupleInput: unknown; wrappedNoInput: GeneratedSchema['user'] | null; wrappedWithInput: GeneratedSchema['user'] | null }; string: string; user: { _type: 'user'; email: string | null; id: string; parent: GeneratedSchema['user'] | null } };`,
          "export type GeneratedQuery = { boolean: { [K: string]: never }; constant: { $?: unknown }; number: { [K: string]: never }; root: { $?: { sessionToken?: string | null | undefined }; _type?: { [K: string]: never }; accounts?: { $: { challengeToken: string }; id?: { [K: string]: never }; name?: { [K: string]: never } }; dict?: { pinned?: { [K: string]: never }; [K: string]: { [K: string]: never } | undefined }; directUser?: GeneratedQuery['user']; direction?: { [K: string]: never }; kind?: { [K: string]: never }; search?: { _type?: { [K: string]: never }; _on_text?: { [K: string]: never }; _on_user?: GeneratedQuery['user'] }; tupleInput?: { $: [string, boolean | undefined, ...number[]] }; wrappedNoInput?: Omit<GeneratedQuery['user'], '$'>; wrappedWithInput?: { $: { id: string } } & Omit<GeneratedQuery['user'], '$'> }; string: { [K: string]: never }; user: { $?: { includeInactive?: boolean | undefined }; _type?: { [K: string]: never }; email?: { [K: string]: never }; id?: { [K: string]: never }; parent?: GeneratedQuery['user'] } };",
          ''
        ].join('\n')
      );
    },

  'quotes special keys, handles cycles, and is deterministic': () => {
    const cyclic: any = { object: {} };
    cyclic.object.self = cyclic;

    const schema = {
      date: { object: { 'x-id': 'string' } },
      item: {
        object: {
          ref: { resolve: () => null, tsType: ['Item', '#types.js'] as const }
        }
      },
      'my-node': cyclic,
      string: { resolve: ({ value }: any) => String(value), tsType: 'string' }
    };

    const expected = [
      "import type { Item } from '#types.js';",
      "export type GeneratedSchema = { date: { _type: 'date'; 'x-id': string }; item: { _type: 'item'; ref: Item }; 'my-node': { _type: 'my-node'; self: GeneratedSchema['my-node'] }; string: string };",
      "export type GeneratedQuery = { date: { _type?: { [K: string]: never }; 'x-id'?: { [K: string]: never } }; item: { _type?: { [K: string]: never }; ref?: { [K: string]: never } }; 'my-node': { _type?: { [K: string]: never }; self?: GeneratedQuery['my-node'] }; string: { [K: string]: never } };",
      ''
    ].join('\n');

    const a = generateDeclaration({ schema });
    const b = generateDeclaration({ schema });

    assert.equal(a, expected);
    assert.equal(a, b);
  }
};
