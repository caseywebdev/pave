export { Context } from "#types/context.js";
export { createClient } from "#types/create-client.js";
export { createDefineType } from "#types/create-define-type.js";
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
export type SubType<O extends TypeOptions> = InnerType<O["context"], O["extensions"], O["typeName"]>;
export type Type<O extends TypeOptions = {}> = Recursive<(O["typeName"] extends string ? O["typeName"] : never) | (({
    optional: SubType<O>;
} | {
    nullable: SubType<O>;
} | {
    arrayOf: SubType<O>;
    minLength?: number;
    maxLength?: number;
} | {
    oneOf: {
        [K: string]: SubType<O>;
    };
    resolveType: (value: any) => string;
} | {
    object: {
        [K: string]: SubType<O>;
    } | readonly SubType<O>[];
    defaultType?: SubType<O>;
} | {
    input?: SubType<O>;
    type?: SubType<O>;
    typeInput?: any;
    resolve?: ((options: {
        context: Get<O["context"], any>;
        input: Get<O["input"], any>;
        object: Get<O["object"], any>;
        path: string[];
        query: Query;
        schema: Schema<O>;
        type: SubType<O>;
        value: Get<O["value"], any>;
    }) => any) | {} | null;
}) & {
    cost?: number | ((options: {
        context: Get<O["context"], any>;
        cost: number;
        input: Get<O["input"], any>;
        object: Get<O["object"], any>;
        path: string[];
        query: Query;
        schema: Schema<O>;
        type: SubType<O>;
        value: Get<O["value"], any>;
    }) => number);
    defaultValue?: any;
    validate?: (options: {
        context: Get<O["context"], any>;
        input: Get<O["input"], any>;
        object: Get<O["object"], any>;
        path: string[];
        query: Query;
        schema: Schema<O>;
        type: SubType<O>;
        value: Get<O["resolvedValue"], any>;
    }) => any;
} & Get<O["extensions"], {}>)>;
export type Schema<O extends TypeOptions = {}> = InnerSchema<O["context"], O["extensions"], O["typeName"]>;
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
} = {}, I = undefined, Extensions extends {} = {}> = ResolveTypeDef<O, Scalars, I, Extensions>;
export type TypedClient<S extends {
    [K: string]: any;
}, Client extends {
    execute: (options: any) => Promise<any>;
} = {
    execute: (options: {
        query: any;
    }) => Promise<any>;
}, Node = DefaultRoot<S>> = TypedClientType<S, Client, Node>;
import type { InnerType } from '#types/input-types.js';
import type { InnerSchema } from '#types/input-types.js';
import type { DefaultRoot } from '#types/query-types.js';
import type { UntypedQuery } from '#types/query-types.js';
import type { LooseNodeQuery } from '#types/query-types.js';
import type { ValidateNodeQuery } from '#types/query-types.js';
import type { InferNodeResult } from '#types/query-types.js';
import type { ConstantScalar as ConstantScalarType } from '#types/input-types.js';
import type { InferInput as InferInputType } from '#types/input-types.js';
import type { InferResolvedInput as InferResolvedInputType } from '#types/input-types.js';
import type { ResolveType as ResolveTypeDef } from '#types/input-types.js';
import type { TypedClient as TypedClientType } from '#types/query-types.js';
