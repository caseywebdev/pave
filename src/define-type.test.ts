import { strict as assert } from 'node:assert';

import {
  createDefineType,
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

const defineAppType = <
  const I extends ReadonlyType<AppOptions> | undefined = undefined
>(
  definition: ResolveTypeDefinition<
    AppScalars,
    AppOptions,
    I,
    {
      examples?: [I] extends [undefined]
        ? never
        : readonly Example<NoInfer<InferInput<I, AppScalars>>>[];
    }
  >
): Type<AppOptions> => defineType(definition as any) as Type<AppOptions>;

const defineSimpleType = createDefineType<
  { number: number; string: string },
  { context: number }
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
      consume(_checkPre, _checkPost);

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

        defineAppType({
          // @ts-expect-error examples disallowed when input is undefined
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
      };

      assert.equal(typeof checkNegativeCases, 'function');
    }
};
