/**
 * @import {ConstantScalar,
 *   DefineType,
 *   InferInput,
 *   InferResolvedInput,
 *   ResolveType,
 *   Schema,
 *   Type} from '#src/index.js';
 */

import { strict as assert } from 'node:assert';

/** @typedef {{ accountId?: string }} AppContext */

/**
 * @typedef {'bigint'
 *   | 'boolean'
 *   | 'constant'
 *   | 'expression'
 *   | 'integer'
 *   | 'root'
 *   | 'string'
 *   | 'user'} AppTypeName
 */

/** @typedef {(string | number | AppExpression)[]} AppExpression */

/**
 * @typedef {{
 *   bigint: string;
 *   boolean: boolean;
 *   constant: ConstantScalar;
 *   expression: AppExpression;
 *   integer: number;
 *   string: string;
 * }} AppScalars
 */

/**
 * @template [Input=any] Default is `any`
 * @typedef {{ description: string; input: Input }} AppExample
 */

/**
 * @typedef {{
 *   description?: string;
 *   examples?: readonly AppExample[];
 *   resolveSql?: (options: { context: AppContext; input: any }) => string;
 * }} AppExtensions
 */

/**
 * @typedef {{
 *   context: AppContext;
 *   extensions: AppExtensions;
 *   typeName: AppTypeName;
 * }} AppTypeOptions
 */

/** @typedef {Type<AppTypeOptions>} AppType */
/** @typedef {Schema<AppTypeOptions>} AppSchema */

/**
 * @template {AppType | undefined} [I=undefined] Default is `undefined`
 * @typedef {ResolveType<
 *   AppTypeOptions,
 *   AppScalars,
 *   I,
 *   {
 *     examples?: [I] extends [undefined]
 *       ? never
 *       : readonly AppExample<NoInfer<InferInput<I, AppScalars>>>[];
 *     resolveSql?: (options: {
 *       context: AppContext;
 *       input: NoInfer<InferResolvedInput<I, AppScalars>>;
 *     }) => string;
 *   }
 * >} AppResolveDefinition
 */

/**
 * @type {{
 *   <const I extends AppType>(
 *     definition: AppResolveDefinition<I> & { input: I }
 *   ): AppType;
 *   (definition: AppResolveDefinition<undefined>): AppType;
 * }}
 */
const defineAppType = (/** @type {any} */ definition) => definition;

/** @type {DefineType<AppTypeOptions, AppScalars>} */
const defineSimpleType = (/** @type {any} */ definition) => definition;

export default () => {
  // 1. Built-in DefineType signature (zero runtime wrapper needed), including
  //    unannotated callbacks inside `input` and `validate` value typed as `any`
  const simpleField = defineSimpleType({
    description: 'Simple field',
    input: {
      object: {
        count: { defaultValue: 1, optional: 'integer' },
        id: 'bigint',
        pair: ['string', { optional: 'integer' }]
      },
      validate: ({ value }) => value.id
    },
    resolve: ({ context, input }) => {
      /** @type {string | undefined} */
      const accountId = context.accountId;
      /** @type {number} */
      const count = input.count;
      /** @type {string} */
      const id = input.id;
      /** @type {[string, number | undefined]} */
      const pair = input.pair;
      return { accountId, count, id, pair };
    },
    type: 'user'
  });

  const simpleUnannotatedOneOf = defineSimpleType({
    input: {
      oneOf: {
        asc: { description: 'Ascending' },
        desc: { description: 'Descending' }
      },
      resolveType: value => value
    },
    resolve: ({ input }) => {
      /** @type {'asc' | 'desc'} */
      const dir = input;
      return dir;
    },
    type: 'string'
  });

  /** @type {AppType} */
  const validatedSubType = { type: 'user', validate: ({ value }) => value.id };

  // 2. App-level defineAppType with input-dependent extensions (examples + resolveSql)
  const updateUser = defineAppType({
    cost: 100,
    description: 'Update user',
    examples: [
      {
        description: 'With required id and optional tuple',
        input: { id: '2001', pair: ['tag'] }
      },
      {
        description: 'With constant oneOf algorithm',
        input: { id: '2001', pair: ['tag', 2], publicKeyAlgorithm: -8 }
      }
    ],
    input: {
      object: {
        id: 'bigint',
        note: { nullable: 'string' },
        pair: ['string', { optional: 'integer' }],
        publicKeyAlgorithm: {
          optional: {
            oneOf: {
              '-257': { type: 'constant', typeInput: -257 },
              '-7': { type: 'constant', typeInput: -7 },
              '-8': { type: 'constant', typeInput: -8 }
            },
            resolveType: (/** @type {unknown} */ value) => String(value)
          }
        }
      },
      validate: (/** @type {{ value: { id: string } }} */ { value }) => value
    },
    resolve: ({ input }) => {
      /** @type {string} */
      const id = input.id;
      /** @type {string | null} */
      const note = input.note;
      /** @type {-257 | -8 | -7 | undefined} */
      const alg = input.publicKeyAlgorithm;
      return { alg, id, note };
    },
    resolveSql: ({ context, input }) => {
      /** @type {string | undefined} */
      const accountId = context.accountId;
      /** @type {string} */
      const id = input.id;
      return `${accountId}:${id}`;
    },
    type: 'root'
  });

  const oneOfUnion = defineAppType({
    examples: [
      { description: 'By id', input: { id: '123' } },
      { description: 'By token', input: { token: 'abc' } }
    ],
    input: {
      oneOf: {
        byId: { object: { id: 'bigint' } },
        byToken: { object: { token: 'string' } }
      },
      resolveType: (/** @type {{ id?: string }} */ value) =>
        value.id ? 'byId' : 'byToken'
    },
    resolve: ({ input }) =>
      'id' in input ? input.id.toUpperCase() : input.token.toLowerCase(),
    type: 'string'
  });

  const withDefault = defineAppType({
    examples: [
      { description: 'Empty input', input: {} },
      {
        description: 'With expression',
        input: { where: ['=', ['$', 'a'], ['#', 1]] }
      }
    ],
    input: { defaultValue: {}, object: { where: { nullable: 'expression' } } },
    type: 'string'
  });

  const sortOrder = defineAppType({
    examples: [
      { description: 'Ascending', input: 'asc' },
      { description: 'Nulls first', input: 'asc nulls first' }
    ],
    input: {
      oneOf: {
        asc: { description: 'Ascending, nulls last' },
        'asc nulls first': { description: 'Ascending, nulls first' },
        desc: { description: 'Descending, nulls first' },
        'desc nulls last': { description: 'Descending, nulls last' }
      },
      resolveType: value => value
    },
    resolve: ({ input }) => {
      /** @type {'asc' | 'asc nulls first' | 'desc' | 'desc nulls last'} */
      const order = input;
      return order;
    },
    type: 'string'
  });

  // 3. Nesting inside root and assigning directly to Schema<AppTypeOptions> with zero casts!
  const root = defineAppType({
    defaultValue: {},
    input: {
      defaultValue: {},
      object: { sessionToken: { nullable: 'string' } }
    },
    type: {
      object: {
        oneOfUnion,
        simpleField,
        simpleUnannotatedOneOf,
        sortOrder,
        updateUser,
        validatedSubType,
        withDefault
      }
    }
  });

  /** @type {AppSchema} */
  const fullSchema = {
    bigint: {},
    boolean: {},
    constant: defineAppType({ input: { nullable: {} } }),
    expression: {},
    integer: {},
    root,
    string: {},
    user: { object: { id: 'bigint' } }
  };

  // 4. Negative compile-time checks
  const invalidChecks = () => {
    defineAppType({
      examples: [
        {
          description: 'Wrong field type',
          // @ts-expect-error name must be a string
          input: { name: 123 }
        }
      ],
      input: { object: { name: 'string' } },
      type: 'string'
    });

    defineAppType({
      examples: [
        {
          description: 'Missing required field',
          // @ts-expect-error name is required
          input: {}
        }
      ],
      input: { object: { name: 'string' } },
      type: 'string'
    });

    // @ts-expect-error examples cannot be provided when input is omitted
    defineAppType({
      examples: [{ description: 'No input schema', input: { a: 1 } }],
      type: 'string'
    });
  };

  assert.ok(simpleField);
  assert.ok(updateUser);
  assert.ok(fullSchema.root);
  assert.equal(typeof invalidChecks, 'function');
};
