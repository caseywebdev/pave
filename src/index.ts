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

export type Schema<O extends TypeOptions = {}> = O['typeName'] extends string
  ? { [K in O['typeName']]: SubType<O> }
  : { [K in keyof any]: never };

export type Query =
  | { _?: string; $?: any; _type?: { [K in keyof any]: never } }
  | { [K: string]: Query };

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
