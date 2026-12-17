import type { LooseQuery, SchemaTypes, UntypedQuery } from './query.ts';

declare const schemaTypesSymbol: unique symbol;

export type SchemaTypesCarrier<Types extends SchemaTypes> = {
  readonly [schemaTypesSymbol]?: Types;
};

export type ExtractSchemaTypes<S> = 0 extends 1 & S
  ? undefined
  : typeof schemaTypesSymbol extends keyof S
    ? 0 extends 1 & S[typeof schemaTypesSymbol]
      ? undefined
      : [NonNullable<S[typeof schemaTypesSymbol]>] extends [never]
        ? undefined
        : NonNullable<S[typeof schemaTypesSymbol]>
    : undefined;

export type Recursive<T> = T | RecursiveArray<T>;

export type RecursiveArray<T> = Recursive<T>[];

export type Get<Value, Fallback> = undefined extends Value ? Fallback : Value;

export type TypeOptions = {
  context?: any;
  extensions?: {};
  input?: any;
  object?: any;
  resolvedValue?: {};
  typeName?: string;
  types?: SchemaTypes;
  value?: any;
};

export type SubType<O extends TypeOptions> = Type<{
  context: O['context'];
  extensions: O['extensions'];
  typeName: O['typeName'];
}>;

export type Type<O extends TypeOptions = {}> = Recursive<
  | (O['typeName'] extends string ? O['typeName'] : never)
  | ((
      | { optional: SubType<O> }
      | { nullable: SubType<O> }
      | { arrayOf: SubType<O>; minLength?: number; maxLength?: number }
      | {
          oneOf: { [K: string]: SubType<O> };
          resolveType: (value: Get<O['resolvedValue'], any>) => string;
        }
      | {
          object: { [K: string]: SubType<O> } | SubType<O>[];
          defaultType?: SubType<O>;
        }
      | {
          input?: SubType<O>;
          type?: SubType<O>;
          typeInput?: any;
          resolve?:
            | ((options: {
                context: Get<O['context'], any>;
                input: Get<O['input'], any>;
                object: Get<O['object'], any>;
                path: string[];
                query: Query;
                schema: Schema<O>;
                type: SubType<O>;
                value: Get<O['value'], any>;
              }) => any)
            | {}
            | null;
        }
    ) & {
      cost?:
        | number
        | ((options: {
            context: Get<O['context'], any>;
            cost: number;
            input: Get<O['input'], any>;
            object: Get<O['object'], any>;
            path: string[];
            query: Query;
            schema: Schema<O>;
            type: SubType<O>;
            value: Get<O['value'], any>;
          }) => number);
      defaultValue?: any;
      validate?: (options: {
        context: Get<O['context'], any>;
        input: Get<O['input'], any>;
        object: Get<O['object'], any>;
        path: string[];
        query: Query;
        schema: Schema<O>;
        type: SubType<O>;
        value: Get<O['resolvedValue'], any>;
      }) => any;
    } & Get<O['extensions'], {}>)
>;

type SchemaBase<O extends TypeOptions> = O['typeName'] extends string
  ? { [K in O['typeName']]: SubType<O> }
  : { [K in keyof any]: never };

export type Schema<O extends TypeOptions = {}> = 0 extends 1 & O
  ? SchemaBase<O>
  : O extends { types: infer Types extends SchemaTypes }
    ? 0 extends 1 & Types
      ? SchemaBase<O>
      : SchemaBase<O> & SchemaTypesCarrier<Types>
    : SchemaBase<O>;

export type TypedSchema<
  Types extends SchemaTypes,
  O extends Omit<TypeOptions, 'typeName' | 'types'> = {}
> = Schema<O & { typeName: keyof Types & string; types: Types }>;

export type Query<
  Types extends SchemaTypes | undefined = undefined,
  Node = keyof NonNullable<Types> & string
> = 0 extends 1 & Types
  ? UntypedQuery
  : [Types] extends [undefined]
    ? UntypedQuery
    : [Types] extends [SchemaTypes]
      ? LooseQuery<Types, Node>
      : UntypedQuery;

export { Context } from './context.ts';
export {
  type Client,
  createClient,
  type TypedClient,
  type Watcher
} from './create-client.ts';
export {
  createDefineType,
  defineType,
  type InferInput,
  type InferResolvedInput,
  type ReadonlyType,
  type ResolveTypeDefinition
} from './define-type.ts';
export { execute } from './execute.ts';
export { generateTypeScriptDefinitions } from './generate-typescript-definitions.ts';
export { getQueryCost } from './get-query-cost.ts';
export { injectType } from './inject-type.ts';
export { levenshtein } from './levenshtein.ts';
export { mergeRefs } from './merge-refs.ts';
export { PaveError } from './pave-error.ts';
export {
  type InferQueryResult,
  type LooseQuery,
  type SchemaTypes,
  type UntypedQuery,
  type ValidateQuery,
  type ValidateQueryOrFalse
} from './query.ts';
export { validateQuery } from './validate-query.ts';
export { validateSchema } from './validate-schema.ts';
export { validateValue } from './validate-value.ts';
