export { Context } from "#types/context.js";
export { createClient } from "#types/create-client.js";
export { execute } from "#types/execute.js";
export { getQueryCost } from "#types/get-query-cost.js";
export { getTypeScriptDefinition } from "#types/get-typescript-definition.js";
export { injectType } from "#types/inject-type.js";
export { levenshtein } from "#types/levenshtein.js";
export { mergeRefs } from "#types/merge-refs.js";
export { PaveError } from "#types/pave-error.js";
export { validateQuery } from "#types/validate-query.js";
export { validateSchema } from "#types/validate-schema.js";
export { validateValue } from "#types/validate-value.js";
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
    value?: any;
};
export type SubType<O extends TypeOptions> = TypeCore<O["context"], O["extensions"], O["typeName"]>;
export type TypeCore<Context, Extensions, TypeName, Input = any, Obj = any, ResolvedValue = any, Value = any> = Recursive<([TypeName] extends [string] ? TypeName : never) | (({
    optional: TypeCore<Context, Extensions, TypeName>;
} | {
    nullable: TypeCore<Context, Extensions, TypeName>;
} | {
    arrayOf: TypeCore<Context, Extensions, TypeName>;
    minLength?: number;
    maxLength?: number;
} | {
    oneOf: {
        [K: string]: TypeCore<Context, Extensions, TypeName>;
    };
    resolveType: (value: any) => string;
} | {
    object: {
        [K: string]: TypeCore<Context, Extensions, TypeName>;
    } | readonly TypeCore<Context, Extensions, TypeName>[];
    defaultType?: TypeCore<Context, Extensions, TypeName>;
} | {
    input?: TypeCore<Context, Extensions, TypeName>;
    type?: TypeCore<Context, Extensions, TypeName>;
    typeInput?: any;
    resolve?: ((options: {
        context: Get<Context, any>;
        input: Get<Input, any>;
        object: Get<Obj, any>;
        path: string[];
        query: Query;
        schema: SchemaCore<Context, Extensions, TypeName>;
        type: TypeCore<Context, Extensions, TypeName>;
        value: Get<Value, any>;
    }) => any) | {} | null;
}) & {
    cost?: number | ((options: {
        context: Get<Context, any>;
        cost: number;
        input: Get<Input, any>;
        object: Get<Obj, any>;
        path: string[];
        query: Query;
        schema: SchemaCore<Context, Extensions, TypeName>;
        type: TypeCore<Context, Extensions, TypeName>;
        value: Get<Value, any>;
    }) => number);
    defaultValue?: any;
    validate?: (options: {
        context: Get<Context, any>;
        input: Get<Input, any>;
        object: Get<Obj, any>;
        path: string[];
        query: Query;
        schema: SchemaCore<Context, Extensions, TypeName>;
        type: TypeCore<Context, Extensions, TypeName>;
        value: Get<ResolvedValue, any>;
    }) => any;
} & Get<Extensions, {}>)>;
export type SchemaCore<Context, Extensions, TypeName> = [TypeName] extends [string] ? { [K in TypeName]: TypeCore<Context, Extensions, TypeName>; } : { [K in keyof any]: never; };
export type Type<O extends TypeOptions = {}> = TypeCore<O["context"], O["extensions"], O["typeName"], O["input"], O["object"], O["resolvedValue"], O["value"]>;
export type Schema<O extends TypeOptions = {}> = SchemaCore<O["context"], O["extensions"], O["typeName"]>;
export type Query<S extends {
    [K: string]: any;
} = never, Node = DefaultRoot<S>> = [S] extends [never] ? UntypedQuery : LooseNodeQuery<S, Node>;
export type ValidateQuery<S extends {
    [K: string]: any;
}, Q, Node = DefaultRoot<S>> = ValidateNodeQuery<S, Node, Q>;
export type QueryResult<S extends {
    [K: string]: any;
}, Q, Node = DefaultRoot<S>> = InferNodeResult<S, Node, Q>;
export type ConstantScalar = ConstantScalarType;
export type InferInput<T, Scalars extends {
    [K: string]: any;
} = {}> = InferInputType<T, Scalars>;
export type InferResolvedInput<T, Scalars extends {
    [K: string]: any;
} = {}> = InferResolvedInputType<T, Scalars>;
export type ResolveType<O extends TypeOptions = {}, Scalars extends {
    [K: string]: any;
} = {}, I = undefined, Extensions extends {} = {}> = Omit<Exclude<Type<{
    context: O["context"];
    extensions: O["extensions"];
    input: NoInfer<InferResolvedInput<I, Scalars>>;
    object: O["object"];
    resolvedValue: O["resolvedValue"];
    typeName: O["typeName"];
    value: O["value"];
}>, string | readonly any[] | {
    arrayOf: any;
} | {
    nullable: any;
} | {
    object: any;
} | {
    oneOf: any;
} | {
    optional: any;
}>, "input" | keyof Extensions> & {
    input?: I & SubType<O>;
} & Extensions;
/**
 * Helper function type for authoring typed Pave resolve definitions without a
 * runtime wrapper. For apps with input-dependent `Extensions` (such as
 * `examples` or `resolveSql`), define a custom generic signature around
 * `ResolveType<O, Scalars, I, Extensions>`.
 */
export type DefineType<O extends TypeOptions = {}, Scalars extends {
    [K: string]: any;
} = {}> = {
    <const I extends SubType<O>>(definition: ResolveType<O, Scalars, I> & {
        input: I;
    }): SubType<O>;
    (definition: ResolveType<O, Scalars, undefined>): SubType<O>;
};
export type TypedClient<S extends {
    [K: string]: any;
}, Client extends {
    execute: (options: any) => Promise<any>;
} = {
    execute: (options: {
        query: any;
    }) => Promise<any>;
}, Node = DefaultRoot<S>> = TypedClientType<S, Client, Node>;
import type { DefaultRoot } from '#types/query-types.js';
import type { UntypedQuery } from '#types/query-types.js';
import type { LooseNodeQuery } from '#types/query-types.js';
import type { ValidateNodeQuery } from '#types/query-types.js';
import type { InferNodeResult } from '#types/query-types.js';
import type { ConstantScalar as ConstantScalarType } from '#types/input-types.js';
import type { InferInput as InferInputType } from '#types/input-types.js';
import type { InferResolvedInput as InferResolvedInputType } from '#types/input-types.js';
import type { TypedClient as TypedClientType } from '#types/query-types.js';
