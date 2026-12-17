import { strict as assert } from 'node:assert';

import { generateTypeScriptDefinitions } from './generate-typescript-definitions.ts';

export default {
  'scalars are explicit only and unmapped leaves emit unknown': () => {
    const schema = {
      customLeaf: { resolve: ({ value }: any) => value },
      root: {
        object: {
          count: 'number',
          custom: 'customLeaf',
          title: { type: 'string', resolve: 'hello' }
        }
      },
      number: { resolve: ({ value }: any) => Number(value) },
      string: {
        input: {
          defaultValue: {},
          object: { maxLength: { optional: 'number' } }
        },
        resolve: ({ value }: any) => String(value)
      }
    };

    const withoutScalars = generateTypeScriptDefinitions({ schema });
    assert.equal(
      withoutScalars,
      [
        'export type PaveSchemaTypes = {',
        "  customLeaf: { kind: 'scalar'; value: unknown };",
        "  number: { kind: 'scalar'; value: unknown };",
        "  root: { kind: 'object'; fields: { count: 'number'; custom: 'customLeaf'; title: { kind: 'scalar'; value: unknown } } };",
        "  string: { kind: 'scalar'; value: unknown; input: { maxLength?: unknown } };",
        '};',
        ''
      ].join('\n')
    );

    const withScalars = generateTypeScriptDefinitions({
      scalars: { number: 'number', string: 'string' },
      schema
    });
    assert.equal(
      withScalars,
      [
        'export type PaveSchemaTypes = {',
        "  customLeaf: { kind: 'scalar'; value: unknown };",
        "  number: { kind: 'scalar'; value: number };",
        "  root: { kind: 'object'; fields: { count: 'number'; custom: 'customLeaf'; title: { kind: 'scalar'; value: string } } };",
        "  string: { kind: 'scalar'; value: string; input: { maxLength?: number } };",
        '};',
        ''
      ].join('\n')
    );
  },

  'wrap semantics isolate inner input and handle required vs optional $':
    () => {
      const schema = {
        optionalFilter: { optional: { object: { search: 'string' } } },
        root: {
          input: {
            defaultValue: {},
            object: { token: { nullable: 'string' } }
          },
          type: {
            object: {
              createUser: {
                input: {
                  object: {
                    email: { nullable: 'string' },
                    name: { type: 'string', typeInput: { maxLength: 50 } },
                    role: { defaultValue: 'member', type: 'string' }
                  }
                },
                type: 'root'
              },
              directUser: 'user',
              searchUsers: {
                input: 'optionalFilter',
                type: { arrayOf: 'user' }
              },
              selfWithoutInput: { resolve: () => ({}), type: 'root' },
              widget: {
                input: { object: { id: 'string' } },
                type: { object: { id: 'string', label: 'string' } }
              }
            }
          }
        },
        string: {
          input: {
            defaultValue: {},
            object: { maxLength: { optional: 'number' } }
          },
          resolve: ({ value }: any) => value
        },
        user: { object: { id: { type: 'string' }, rawTag: 'string' } }
      };

      const output = generateTypeScriptDefinitions({
        scalars: { number: 'number', string: 'string' },
        schema
      });

      assert.match(
        output,
        /createUser: \{ kind: 'wrap'; of: 'root'; input: \{ email\?: string \| null; name: string; role\?: string \}; inputRequired: true \}/
      );
      assert.match(output, /directUser: 'user'/);
      assert.match(
        output,
        /searchUsers: \{ kind: 'wrap'; of: \{ kind: 'array'; of: 'user' \}; input: \{ search: string \} \}/
      );
      assert.match(output, /selfWithoutInput: \{ kind: 'wrap'; of: 'root' \}/);
      assert.match(
        output,
        /widget: \{ kind: 'object'; fields: \{ id: 'string'; label: 'string' \}; input: \{ id: string \}; inputRequired: true \}/
      );
      assert.match(output, /input: \{ token\?: string \| null \} \};\n/);
    },

  'description-only oneOf enums, constants, tuples, defaultType, and nullable unknown':
    () => {
      const schema = {
        boolean: { resolve: ({ value }: any) => Boolean(value) },
        constant: {
          input: { nullable: {} },
          resolve: ({ input, value }: any) => (value === input ? value : null)
        },
        number: { resolve: ({ value }: any) => Number(value) },
        root: {
          object: {
            anything: { nullable: {} },
            coords: {
              input: [
                'number',
                { defaultValue: 0, type: 'number' },
                { optional: 'string' },
                { nullable: 'boolean' }
              ],
              type: ['string', 'number']
            },
            dict: {
              input: { defaultType: 'number', object: { pinned: 'boolean' } },
              type: { defaultType: 'string', object: {} }
            },
            nonTrailingTuple: { input: [{ optional: 'number' }, 'string'] },
            sort: {
              input: {
                object: {
                  direction: {
                    oneOf: {
                      asc: { description: 'Ascending' },
                      desc: { description: 'Descending' }
                    },
                    resolveType: (v: string) => v
                  },
                  mode: {
                    oneOf: {
                      exact: { type: 'constant', typeInput: 'exact' },
                      fuzzy: { type: 'constant', typeInput: 1 },
                      none: { type: 'constant', typeInput: null }
                    },
                    resolveType: () => 'exact'
                  }
                }
              },
              type: {
                oneOf: {
                  asc: { description: 'Ascending' },
                  desc: { description: 'Descending' }
                },
                resolveType: (v: string) => v
              }
            },
            variadicTuple: {
              input: {
                defaultType: 'boolean',
                object: ['string', { optional: 'number' }]
              }
            }
          }
        },
        string: { resolve: ({ value }: any) => String(value) }
      };

      const output = generateTypeScriptDefinitions({
        header: "import type { Custom } from './custom.ts';",
        scalars: { boolean: 'boolean', number: 'number', string: 'string' },
        schema,
        typeName: 'MySchemaTypes'
      });

      assert.ok(
        output.startsWith(
          "import type { Custom } from './custom.ts';\n\nexport type MySchemaTypes = {"
        )
      );
      assert.match(output, /anything: \{ kind: 'scalar'; value: unknown \}/);
      assert.match(
        output,
        /coords: \{ kind: 'object'; fields: \{ 0: 'string'; 1: 'number' \}; input: \[number, number\?, string\?, \(boolean \| null\)\?\]; inputRequired: true \}/
      );
      assert.match(
        output,
        /nonTrailingTuple: \{ kind: 'scalar'; value: unknown; input: \[number \| undefined, string\]; inputRequired: true \}/
      );
      assert.match(
        output,
        /variadicTuple: \{ kind: 'scalar'; value: unknown; input: \[string, number \| undefined, \.\.\.boolean\[\]\]; inputRequired: true \}/
      );
      assert.match(
        output,
        /dict: \{ kind: 'object'; fields: \{\}; defaultType: 'string'; input: \{ pinned: boolean \} & \{ \[K: string\]: number \}; inputRequired: true \}/
      );
      assert.match(
        output,
        /direction: 'asc' \| 'desc'; mode: 'exact' \| 1 \| null/
      );
      assert.match(
        output,
        /variants: \{ asc: \{ kind: 'scalar'; value: 'asc' \}; desc: \{ kind: 'scalar'; value: 'desc' \} \}/
      );
    },

  'unresolved references, cyclic JS objects, special keys, and idempotency':
    () => {
      const recursiveType: { [K: string]: any } = {};
      recursiveType.optional = { nullable: { object: { recursiveType } } };

      const anonCycle: { [K: string]: any } = {};
      anonCycle.arrayOf = anonCycle;

      const schema = {
        'kebab-type': { object: { "quote'key": 'missingType', anonCycle } },
        recursiveType
      };

      const first = generateTypeScriptDefinitions({ schema });
      const second = generateTypeScriptDefinitions({ schema });
      assert.equal(first, second);
      assert.equal(
        first,
        [
          'export type PaveSchemaTypes = {',
          "  'kebab-type': { kind: 'object'; fields: { anonCycle: { kind: 'array'; of: { kind: 'scalar'; value: unknown } }; 'quote\\'key': { kind: 'scalar'; value: unknown } } };",
          "  recursiveType: { kind: 'optional'; of: { kind: 'nullable'; of: { kind: 'object'; fields: { recursiveType: 'recursiveType' } } } };",
          '};',
          ''
        ].join('\n')
      );
    }
};
