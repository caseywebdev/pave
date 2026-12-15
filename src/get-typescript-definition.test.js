import { strict as assert } from 'node:assert';

import { getTypeScriptDefinition } from '#src/get-typescript-definition.js';
import { validateSchema } from '#src/validate-schema.js';

export default () => {
  const schema = validateSchema({
    extensions: { resolve: { description: { optional: {} } } },
    schema: {
      boolean: { resolve: ({ value }) => value },
      constant: { input: { nullable: {} }, resolve: ({ value }) => value },
      expression: { resolve: ({ value }) => value },
      float: { resolve: ({ value }) => value },
      string: {
        input: {
          defaultValue: {},
          object: { maxLength: { optional: 'float' } }
        },
        resolve: ({ value }) => value
      },
      trimmedString: { type: 'string', validate: ({ value }) => value.trim() },
      mode: {
        oneOf: { fast: { description: 'Fast mode' }, slow: {} },
        resolveType: value => value
      },
      item: {
        object: { 'a-b': 'string', id: 'string', tags: { arrayOf: 'string' } }
      },
      root: {
        object: {
          aliasScalar: { type: 'trimmedString' },
          constantField: { type: 'constant', typeInput: "it's" },
          dict: { defaultType: 'float', object: { fixed: 'string' } },
          expr: 'expression',
          getItem: {
            input: {
              object: {
                id: 'string',
                kind: { type: 'constant', typeInput: 'item' },
                limit: { defaultValue: 10, type: 'float' },
                mode: { optional: 'mode' },
                note: { nullable: 'string' },
                pair: ['string', { optional: 'float' }],
                restTuple: { defaultType: 'boolean', object: ['string'] },
                tags: { optional: { arrayOf: 'string' } }
              }
            },
            type: { nullable: 'item' }
          },
          getWrapped: {
            input: { object: { q: 'string' } },
            type: { defaultType: 'string', object: { count: 'float' } }
          },
          inlineTuple: ['string', 'float'],
          optionalFlag: { optional: 'boolean' },
          self: 'root',
          union: {
            oneOf: { item: 'item', text: 'string' },
            resolveType: value => (typeof value === 'string' ? 'text' : 'item')
          },
          untypedStringBranch: {
            input: {
              oneOf: { anyString: {}, item: { object: { id: 'string' } } },
              resolveType: value =>
                typeof value === 'string' ? 'anyString' : 'item'
            },
            type: 'string'
          },
          unknownScalar: { resolve: () => 123 }
        }
      }
    }
  });

  const scalars = {
    boolean: 'boolean',
    constant: (node, { formatLiteral }) =>
      node && 'typeInput' in node ? formatLiteral(node.typeInput) : 'unknown',
    expression: 'Expression',
    float: 'number',
    string: 'string'
  };

  const result = getTypeScriptDefinition({
    header: "import type { Expression } from './expression.js';",
    scalars,
    schema,
    typeName: 'MySchemaTypes'
  });

  assert.equal(
    result,
    [
      "import type { Expression } from './expression.js';",
      '',
      'export type MySchemaTypes = {',
      "  boolean: { kind: 'scalar'; value: boolean };",
      "  constant: { kind: 'scalar'; value: unknown; input: unknown };",
      "  expression: { kind: 'scalar'; value: Expression };",
      "  float: { kind: 'scalar'; value: number };",
      "  item: { kind: 'object'; fields: { 'a-b': 'string'; id: 'string'; tags: { kind: 'array'; of: 'string' } } };",
      "  mode: { kind: 'oneOf'; variants: { fast: { kind: 'scalar'; value: 'fast' }; slow: { kind: 'scalar'; value: 'slow' } } };",
      "  root: { kind: 'object'; fields: { aliasScalar: { kind: 'scalar'; value: string }; constantField: { kind: 'scalar'; value: 'it\\'s' }; dict: { kind: 'object'; fields: { fixed: 'string' }; defaultType: 'float' }; expr: 'expression'; getItem: { kind: 'wrap'; of: { kind: 'nullable'; of: 'item' }; input: { id: string; kind: 'item'; limit?: number; mode?: 'fast' | 'slow'; note?: string | null; pair: [string, number?]; restTuple: { '0': string } & Record<string, boolean>; tags?: string[] }; inputRequired: true }; getWrapped: { kind: 'wrap'; of: { kind: 'object'; fields: { count: 'float' }; defaultType: 'string' }; input: { q: string }; inputRequired: true }; inlineTuple: { kind: 'object'; fields: { 0: 'string'; 1: 'float' } }; optionalFlag: { kind: 'optional'; of: 'boolean' }; self: 'root'; union: { kind: 'oneOf'; variants: { item: 'item'; text: 'string' } }; unknownScalar: { kind: 'scalar'; value: unknown }; untypedStringBranch: { kind: 'scalar'; value: string; input: unknown | { id: string }; inputRequired: true } } };",
      "  string: { kind: 'scalar'; value: string; input: { maxLength?: number } };",
      "  trimmedString: { kind: 'scalar'; value: string };",
      '};',
      ''
    ].join('\n')
  );

  // Defaults: no header, no scalars, typeName defaults to SchemaTypes
  const minimal = getTypeScriptDefinition({
    schema: validateSchema({
      schema: {
        Root: { object: { flag: 'Flag' } },
        Flag: { resolve: () => true }
      }
    })
  });

  assert.equal(
    minimal,
    [
      'export type SchemaTypes = {',
      "  Flag: { kind: 'scalar'; value: unknown };",
      "  Root: { kind: 'object'; fields: { flag: 'Flag' } };",
      '};',
      ''
    ].join('\n')
  );

  // Unvalidated schema with array object + defaultType renders variadic tuple
  const variadic = getTypeScriptDefinition({
    scalars: { boolean: 'boolean', string: 'string' },
    schema: {
      boolean: {},
      root: {
        input: { defaultType: 'boolean', object: ['string'] },
        type: 'string'
      },
      string: {}
    }
  });

  assert.equal(
    variadic,
    [
      'export type SchemaTypes = {',
      "  boolean: { kind: 'scalar'; value: boolean };",
      "  root: { kind: 'scalar'; value: string; input: [string, ...boolean[]]; inputRequired: true };",
      "  string: { kind: 'scalar'; value: string };",
      '};',
      ''
    ].join('\n')
  );
};
