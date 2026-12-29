import type { CheckedQuery, IsAny, QueryResult, WithAliases } from './query.ts';

export type Recursive<T> = T | RecursiveArray<T>;

export type RecursiveArray<T> = Recursive<T>[];

export type Get<Value, Fallback> = undefined extends Value ? Fallback : Value;

export type TypeOptions = {
  context?: any;
  extensions?: {};
  input?: any;
  object?: any;
  query?: { [K: string]: any };
  resolvedValue?: {};
  schema?: { [K: string]: any };
  typeName?: string;
  value?: any;
};

type TypeNameOf<O extends TypeOptions> = O['typeName'] extends string
  ? O['typeName']
  : O['schema'] extends { [K: string]: any }
    ? keyof O['schema'] & string
    : never;

export type SubType<O extends TypeOptions> = Type<{
  context: O['context'];
  extensions: O['extensions'];
  typeName: TypeNameOf<O>;
}>;

export type Type<O extends TypeOptions = {}> = Recursive<
  | TypeNameOf<O>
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
      tsType?:
        | string
        | readonly [string, string]
        | ((options: {
            input?: Get<O['input'], any>;
          }) => string | readonly [string, string] | undefined);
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

type SchemaBase<O extends TypeOptions> = [TypeNameOf<O>] extends [never]
  ? { [K in keyof any]: never }
  : TypeNameOf<O> extends string
    ? { [K in TypeNameOf<O>]: SubType<O> }
    : { [K in keyof any]: never };

export type Schema<O extends TypeOptions = {}> =
  IsAny<O> extends true
    ? SchemaBase<O>
    : O extends {
          query: infer Q extends { [K: string]: any };
          schema: infer M extends { [K: string]: any };
        }
      ? IsAny<Q | M> extends true
        ? SchemaBase<O>
        : SchemaBase<O> & { readonly __types?: { query: Q; schema: M } }
      : SchemaBase<O>;

export type Query =
  | { _?: string; $?: any; _type?: { [K in keyof any]: never } }
  | { [K: string]: Query };

export type { CheckedQuery, QueryResult, WithAliases };

export { Context } from './context.ts';
export { createClient } from './create-client.ts';
export { execute } from './execute.ts';
export { generateDeclaration } from './generate-declaration.ts';
export { getQueryCost } from './get-query-cost.ts';
export { injectType } from './inject-type.ts';
export { levenshtein } from './levenshtein.ts';
export { mergeRefs } from './merge-refs.ts';
export { PaveError } from './pave-error.ts';
export { validateQuery } from './validate-query.ts';
export { validateSchema } from './validate-schema.ts';
export { validateValue } from './validate-value.ts';
