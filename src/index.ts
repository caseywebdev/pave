import type { LooseQuery, SchemaTypes, UntypedQuery } from './query.ts';
import type {
  IsAny,
  ResolveScalarValue,
  ScalarKeys,
  SchemaTypesCarrier
} from './type-utils.ts';

export type Recursive<T> = T | RecursiveArray<T>;

export type RecursiveArray<T> = readonly Recursive<T>[];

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
  types: O['types'];
}>;

type TypeCommon<O extends TypeOptions> = {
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
} & Get<O['extensions'], {}>;

type TypeValidate<O extends TypeOptions, V = Get<O['resolvedValue'], any>> = {
  validate?: (options: {
    context: Get<O['context'], any>;
    input: Get<O['input'], any>;
    object: Get<O['object'], any>;
    path: string[];
    query: Query;
    schema: Schema<O>;
    type: SubType<O>;
    value: V;
  }) => any;
};

type ResolveTypeBody<O extends TypeOptions, T> = {
  input?: SubType<O>;
  type?: T;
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
};

type ScalarTypeNode<O extends TypeOptions> =
  IsAny<O> extends true
    ? never
    : [ScalarKeys<O['types']>] extends [never]
      ? never
      : {
          [K in ScalarKeys<O['types']>]: ResolveTypeBody<O, K> & {
            type: K;
          } & TypeValidate<O, ResolveScalarValue<O['types'], K>> &
            TypeCommon<O>;
        }[ScalarKeys<O['types']>];

type HasScalarTypes<O extends TypeOptions> =
  IsAny<O> extends true
    ? false
    : [ScalarKeys<O['types']>] extends [never]
      ? false
      : true;

type TypeNameOf<O extends TypeOptions> = O['typeName'] extends string
  ? O['typeName']
  : never;

type NonScalarTypeName<O extends TypeOptions> =
  HasScalarTypes<O> extends true
    ? Exclude<TypeNameOf<O>, ScalarKeys<O['types']>>
    : TypeNameOf<O>;

type TypeObject<O extends TypeOptions> =
  | ScalarTypeNode<O>
  | ((
      | { optional: SubType<O>; type?: never }
      | { nullable: SubType<O>; type?: never }
      | {
          arrayOf: SubType<O>;
          minLength?: number;
          maxLength?: number;
          type?: never;
        }
      | {
          oneOf: { [K: string]: SubType<O> };
          resolveType: (value: Get<O['resolvedValue'], any>) => string;
          type?: never;
        }
      | {
          object: { [K: string]: SubType<O> } | readonly SubType<O>[];
          defaultType?: SubType<O>;
          type?: never;
        }
      | {
          input?: SubType<O>;
          type?: NonScalarTypeName<O> | TypeObject<O> | readonly SubType<O>[];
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
    ) &
      TypeValidate<O> &
      TypeCommon<O>);

export type Type<O extends TypeOptions = {}> = Recursive<
  TypeNameOf<O> | TypeObject<O>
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
  type DefineStructuralType,
  defineType,
  type InferInput,
  type InferResolvedInput,
  type ReadonlyType,
  type ResolveTypeDefinition
} from './define-type.ts';
export { execute } from './execute.ts';
export { generateTypes } from './generate-types.ts';
export { getQueryCost } from './get-query-cost.ts';
export { injectType } from './inject-type.ts';
export { levenshtein } from './levenshtein.ts';
export { mergeRefs } from './merge-refs.ts';
export { PaveError } from './pave-error.ts';
export {
  createDefineQuery,
  type InferQueryResult,
  type SchemaTypes,
  type ValidateQuery
} from './query.ts';
export { validateQuery } from './validate-query.ts';
export { validateSchema } from './validate-schema.ts';
export { validateValue } from './validate-value.ts';
