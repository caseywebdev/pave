import { strict as assert } from 'node:assert';

import {
  createDefineType,
  type DefineStructuralType,
  defineType,
  execute,
  type InferInput,
  type InferResolvedInput,
  type ReadonlyType,
  type ResolveTypeDefinition,
  type Schema,
  type Type,
  validateQuery,
  validateSchema,
  validateValue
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

type AppScalars = {
  boolean: { kind: 'scalar'; value: boolean };
  expression: { kind: 'scalar'; value: Expression };
  integer: { kind: 'scalar'; value: number };
  string: { kind: 'scalar'; value: string };
};

type Example<Input = any> = { description: string; input: Input };

type AppOptions = {
  context: { userId: string };
  extensions: { description?: string; examples?: readonly Example[] };
  typeName:
    | 'boolean'
    | 'constant'
    | 'expression'
    | 'integer'
    | 'root'
    | 'string';
};

type DefineAppType = DefineStructuralType<AppScalars, AppOptions> & {
  (
    definition: ResolveTypeDefinition<
      AppScalars,
      AppOptions,
      undefined,
      { examples?: never }
    >
  ): Type<AppOptions>;
  <const I extends ReadonlyType<AppOptions, AppScalars>>(
    definition: ResolveTypeDefinition<
      AppScalars,
      AppOptions,
      I,
      { examples?: readonly Example<NoInfer<InferInput<I, AppScalars>>>[] }
    >
  ): Type<AppOptions>;
};

const defineAppType = defineType as unknown as DefineAppType;

const defineSimpleType = createDefineType<
  { number: number; string: string },
  { context: number; typeName: 'number' | 'string' }
>();

const consume = (..._values: unknown[]) => {};

export default {
  'pre-validation InferInput vs post-validation InferResolvedInput and defineType':
    async () => {
      const searchField = defineAppType({
        description: 'Search records',
        examples: [
          { description: 'Minimal required input', input: { query: 'acme' } },
          {
            description: 'Full input with expression and tuple',
            input: {
              bounds: ['min', 5],
              limit: 25,
              query: 'acme',
              tag: null,
              where: ['=', 'name', 'Acme']
            }
          }
        ],
        input: {
          object: {
            bounds: {
              optional: [
                'string',
                { optional: 'integer' },
                { nullable: 'boolean' }
              ]
            },
            limit: { defaultValue: 10, type: 'integer' },
            mode: {
              defaultValue: 'fast',
              oneOf: {
                exact: { type: 'constant', typeInput: 'exact' },
                fast: { type: 'constant', typeInput: 'fast' }
              },
              resolveType: (v: string) => v
            },
            query: { type: 'string', typeInput: { maxLength: 100 } },
            tag: { nullable: 'string' },
            where: { nullable: 'expression' }
          }
        },
        resolve: ({ context, input }) => {
          const _checkCtx: AssertTrue<
            IsExact<typeof context, { userId: string }>
          > = true;
          const _checkInput: AssertTrue<
            IsExact<
              typeof input,
              {
                bounds?:
                  | [string, number | undefined, boolean | null]
                  | undefined;
                limit: number;
                mode: 'exact' | 'fast';
                query: string;
                tag: string | null;
                where: Expression | null;
              }
            >
          > = true;
          consume(_checkCtx, _checkInput);
          return `${context.userId}:${input.query}:${input.limit}:${input.mode}:${String(input.tag)}`;
        },
        type: 'string'
      });

      const transformedField = defineSimpleType({
        input: {
          object: { raw: { nullable: 'string' } },
          validate: ({ value }: { value: { raw: string | null } }) => ({
            normalized: value.raw?.trim() ?? 'empty'
          })
        },
        resolve: ({ context, input }) => {
          const _checkCtx: AssertTrue<IsExact<typeof context, number>> = true;
          const _checkInput: AssertTrue<
            IsExact<typeof input, { normalized: string }>
          > = true;
          consume(_checkCtx, _checkInput);
          return `${context}:${input.normalized}`;
        }
      });

      type TransformedPre = InferInput<
        {
          readonly object: { readonly raw: { readonly nullable: 'string' } };
          readonly validate: (options: { value: { raw: string | null } }) => {
            normalized: string;
          };
        },
        { string: string }
      >;
      type TransformedPost = InferResolvedInput<
        {
          readonly object: { readonly raw: { readonly nullable: 'string' } };
          readonly validate: (options: { value: { raw: string | null } }) => {
            normalized: string;
          };
        },
        { string: string }
      >;
      const _checkPre: AssertTrue<
        IsExact<TransformedPre, { raw?: string | null }>
      > = true;
      const _checkPost: AssertTrue<
        IsExact<TransformedPost, { normalized: string }>
      > = true;

      type DictInput = InferInput<
        {
          readonly defaultType: 'number';
          readonly object: { readonly pinned: 'boolean' };
        },
        { boolean: boolean; number: number }
      >;
      type DictResolved = InferResolvedInput<
        {
          readonly defaultType: 'number';
          readonly object: { readonly pinned: 'boolean' };
        },
        { boolean: boolean; number: number }
      >;
      const validDictInput: DictInput = { pinned: true, extra: 42 };
      const validDictResolved: DictResolved = { pinned: false, extra: 7 };
      const _checkDictPinned: AssertTrue<
        IsExact<DictInput['pinned'], boolean>
      > = true;

      type DefaultOptionalResolved = InferResolvedInput<
        { readonly defaultValue: 10; readonly optional: 'number' },
        { number: number }
      >;
      type DefaultOptionalValidated = InferResolvedInput<
        {
          readonly defaultValue: 10;
          readonly optional: 'number';
          readonly validate: (options: { value: number }) => string;
        },
        { number: number }
      >;
      type NullableOptionalObject = InferResolvedInput<
        {
          readonly object: {
            readonly x: { readonly nullable: { readonly optional: 'string' } };
          };
        },
        { string: string }
      >;
      type EnumOneOfType = {
        readonly oneOf: {
          readonly asc: { readonly description: 'Ascending' };
          readonly desc: { readonly description: 'Descending' };
        };
        readonly resolveType: (v: unknown) => string;
      };
      type MixedOneOfType = {
        readonly oneOf: { readonly other: {}; readonly str: 'string' };
        readonly resolveType: (v: unknown) => string;
      };
      const _checkDefaultOpt: AssertTrue<
        IsExact<DefaultOptionalResolved, number>
      > = true;
      const _checkDefaultOptVal: AssertTrue<
        IsExact<DefaultOptionalValidated, string>
      > = true;
      const _checkNullableOpt: AssertTrue<
        IsExact<NullableOptionalObject, { x?: string | null | undefined }>
      > = true;
      const _checkEnumOneOfInput: AssertTrue<
        IsExact<InferInput<EnumOneOfType>, 'asc' | 'desc'>
      > = true;
      const _checkEnumOneOfResolved: AssertTrue<
        IsExact<InferResolvedInput<EnumOneOfType>, 'asc' | 'desc'>
      > = true;
      const _checkMixedOneOf: AssertTrue<
        IsExact<InferResolvedInput<MixedOneOfType, { string: string }>, unknown>
      > = true;
      consume(
        _checkPre,
        _checkPost,
        validDictInput,
        validDictResolved,
        _checkDictPinned,
        _checkDefaultOpt,
        _checkDefaultOptVal,
        _checkNullableOpt,
        _checkEnumOneOfInput,
        _checkEnumOneOfResolved,
        _checkMixedOneOf
      );

      const noInputField = defineType({
        resolve: ({ input }) => {
          const _checkUndefined: AssertTrue<IsExact<typeof input, undefined>> =
            true;
          consume(_checkUndefined);
          return 'ok';
        }
      });

      const schema: Schema<AppOptions> = {
        boolean: { resolve: ({ value }) => Boolean(value) },
        constant: {
          input: { nullable: {} },
          resolve: ({ input, value }) => {
            if (value !== input) throw new Error('Constant mismatch');

            return value;
          }
        },
        expression: { resolve: ({ value }) => value },
        integer: {
          resolve: ({ value }) => {
            if (typeof value !== 'number') throw new Error('Expected integer');

            return value;
          }
        },
        root: {
          defaultValue: {},
          object: {
            noInput: noInputField as Type<AppOptions>,
            search: searchField,
            transformed: transformedField as Type<AppOptions>
          }
        },
        string: {
          input: {
            defaultValue: {},
            object: { maxLength: { optional: 'integer' } }
          },
          resolve: ({ value }) => {
            if (typeof value !== 'string') throw new Error('Expected string');

            return value;
          }
        }
      };

      const extensions = {
        resolve: {
          description: { optional: 'string' },
          examples: {
            optional: {
              arrayOf: {
                object: {
                  description: {},
                  input: { optional: { nullable: {} } }
                }
              }
            },
            validate: ({ object, path, schema, value }: any) => {
              for (let i = 0; i < value.length; ++i) {
                validateValue({
                  path: [...path, `${i}`, 'input'],
                  schema,
                  type: object.input,
                  value: value[i].input
                });
              }
              return value;
            }
          }
        }
      };

      validateSchema({ extensions, schema });

      const validated = validateQuery({
        query: {
          noInput: {},
          search: { $: { query: 'hello' } },
          transformed: { $: { raw: '  world  ' } }
        },
        schema,
        type: 'root'
      });
      const res = await execute({
        context: { userId: 'u1' },
        query: validated,
        schema,
        type: 'root'
      });

      assert.deepEqual(res, {
        noInput: 'ok',
        search: 'u1:hello:10:fast:null',
        transformed: '[object Object]:world'
      });

      assert.throws(() =>
        validateSchema({
          extensions,
          schema: {
            ...schema,
            root: {
              object: {
                bad: {
                  examples: [{ description: 'bad', input: { count: 'nope' } }],
                  input: { object: { count: 'integer' } }
                } as any
              }
            }
          }
        })
      );
    },

  'compile-time @ts-expect-error checks on defineType examples and resolver input':
    () => {
      const checkNegativeCases = () => {
        defineAppType({
          examples: [
            {
              description: 'Wrong field type',
              // @ts-expect-error name must be string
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

        defineAppType({
          examples: [
            {
              description: 'Extra unknown field',
              // @ts-expect-error extra is not in input schema
              input: { extra: true, name: 'Acme' }
            }
          ],
          input: { object: { name: 'string' } },
          type: 'string'
        });

        // @ts-expect-error examples disallowed when input is undefined
        defineAppType({
          examples: [{ description: 'Unexpected input', input: { a: 1 } }],
          type: 'string'
        });

        defineAppType({
          input: { object: { note: { nullable: 'string' } } },
          resolve: ({ input }) => {
            // @ts-expect-error note is string | null post-validation
            const nonNullNote: string = input.note;
            return nonNullNote;
          },
          type: 'string'
        });

        type DictIn = InferInput<
          {
            readonly defaultType: 'number';
            readonly object: { readonly pinned: 'boolean' };
          },
          { boolean: boolean; number: number }
        >;
        // @ts-expect-error pinned must be boolean, not number
        const badDict: DictIn = { pinned: 1, extra: 2 };
        consume(badDict);
      };

      assert.equal(typeof checkNegativeCases, 'function');
    },

  'scalar and nested structural validate infer value and propagate return types':
    () => {
      const scalarTypedDirect: Type<AppOptions & { types: AppScalars }> = {
        type: 'integer',
        validate: ({ value }) => {
          const _checkNum: AssertTrue<IsExact<typeof value, number>> = true;
          consume(_checkNum);
          return value * 2;
        }
      };

      const nestedValidated = defineAppType({
        examples: [
          {
            description:
              'Pre-validation input keeps raw scalar and object shape',
            input: {
              flag: 'yes',
              option: { name: 'Size', options: ['S', 'M'] },
              tags: ['a', 'b']
            }
          }
        ],
        input: {
          object: {
            flag: {
              type: 'string',
              validate: ({ value }) => {
                const _checkStr: AssertTrue<IsExact<typeof value, string>> =
                  true;
                consume(_checkStr);
                return value.length > 0;
              }
            },
            note: defineAppType({
              nullable: 'string',
              validate: ({ value }) => {
                const _checkNonNull: AssertTrue<IsExact<typeof value, string>> =
                  true;
                consume(_checkNonNull);
                return value.trim();
              }
            }),
            option: defineAppType({
              object: {
                name: 'string',
                options: { arrayOf: 'string', minLength: 1, maxLength: 100 },
                value: { optional: 'string' }
              },
              validate: ({ value: { name, options, value } }) => {
                const _checkName: AssertTrue<IsExact<typeof name, string>> =
                  true;
                const _checkOptions: AssertTrue<
                  IsExact<typeof options, string[]>
                > = true;
                const _checkValue: AssertTrue<
                  IsExact<typeof value, string | undefined>
                > = true;
                consume(_checkName, _checkOptions, _checkValue);
                return {
                  count: options.length,
                  name,
                  normalized: value?.toLowerCase() ?? null
                };
              }
            }),
            tags: defineAppType({
              arrayOf: 'string',
              validate: ({ value }) => {
                const _checkArr: AssertTrue<IsExact<typeof value, string[]>> =
                  true;
                consume(_checkArr);
                return new Set(value);
              }
            })
          }
        },
        resolve: ({ input }) => {
          const _checkFlag: AssertTrue<IsExact<typeof input.flag, boolean>> =
            true;
          const _checkNote: AssertTrue<
            IsExact<typeof input.note, string | null>
          > = true;
          const _checkOption: AssertTrue<
            IsExact<
              typeof input.option,
              { count: number; name: string; normalized: string | null }
            >
          > = true;
          const _checkTags: AssertTrue<
            IsExact<typeof input.tags, Set<string>>
          > = true;
          consume(_checkFlag, _checkNote, _checkOption, _checkTags);
          return input.option.name;
        },
        type: 'string'
      });

      const standaloneStructural: Type<AppOptions> = defineAppType({
        object: { bounds: ['string', 'integer'], name: 'string' },
        validate: ({ value }) => value
      });

      const nestedScalarInsideStructural = defineAppType({
        input: defineAppType({
          object: {
            choice: defineAppType({
              oneOf: {
                a: { type: 'constant', typeInput: 'a' },
                b: { type: 'constant', typeInput: 'b' }
              },
              resolveType: (value: string) => value,
              validate: ({ value }) => {
                const _checkOneOf: AssertTrue<
                  IsExact<typeof value, 'a' | 'b'>
                > = true;
                consume(_checkOneOf);
                return value === 'a' ? (1 as const) : (2 as const);
              }
            }),
            label: defineAppType({
              optional: 'string',
              validate: ({ value }) => {
                const _checkOpt: AssertTrue<IsExact<typeof value, string>> =
                  true;
                consume(_checkOpt);
                return value.length;
              }
            }),
            url: {
              type: 'string',
              validate: ({ value }) => {
                const _checkUrl: AssertTrue<IsExact<typeof value, string>> =
                  true;
                consume(_checkUrl);
                return value.startsWith('https://');
              }
            }
          },
          validate: ({ value }) => {
            const _checkChoice: AssertTrue<
              IsExact<typeof value.choice, 1 | 2>
            > = true;
            const _checkLabel: AssertTrue<
              IsExact<typeof value.label, number | undefined>
            > = true;
            const _checkSecure: AssertTrue<IsExact<typeof value.url, boolean>> =
              true;
            consume(_checkChoice, _checkLabel, _checkSecure);
            return `${value.choice}:${value.label ?? 0}:${value.url}`;
          }
        }),
        resolve: ({ input }) => {
          const _checkFinal: AssertTrue<IsExact<typeof input, string>> = true;
          consume(_checkFinal);
          return input;
        },
        type: 'string'
      });

      const simpleValidated = defineSimpleType({
        input: {
          object: {
            count: {
              type: 'number',
              validate: ({ value }) => {
                const _checkCount: AssertTrue<IsExact<typeof value, number>> =
                  true;
                consume(_checkCount);
                return value > 0;
              }
            },
            pair: defineSimpleType({
              object: { a: 'string', b: 'number' },
              validate: ({ value }) => `${value.a}:${value.b}`
            })
          }
        },
        resolve: ({ input }) => {
          const _checkSimple: AssertTrue<
            IsExact<typeof input, { count: boolean; pair: string }>
          > = true;
          consume(_checkSimple);
          return input.pair;
        },
        type: 'string'
      });

      const checkNegativeValidate = () => {
        defineAppType({
          input: {
            object: {
              url: {
                type: 'string',
                validate: ({ value }) => {
                  // @ts-expect-error scalar validate value is string, not number
                  const bad: number = value;
                  return bad;
                }
              },
              option: defineAppType({
                object: { name: 'string' },
                validate: ({ value }) => {
                  // @ts-expect-error nested object validate value.name is string, not number
                  const bad: number = value.name;
                  return bad;
                }
              })
            }
          },
          type: 'string'
        });
      };

      consume(
        scalarTypedDirect,
        nestedValidated,
        standaloneStructural,
        nestedScalarInsideStructural,
        simpleValidated,
        checkNegativeValidate
      );
      assert.equal(typeof checkNegativeValidate, 'function');
    }
};
