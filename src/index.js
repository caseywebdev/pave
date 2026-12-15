/**
 * @import {ConstantScalar as ConstantScalarType,
 *   InferInput as InferInputType,
 *   InferResolvedInput as InferResolvedInputType,
 *   InnerSchema,
 *   InnerType,
 *   ResolveType as ResolveTypeDef} from '#src/input-types.js';
 * @import {DefaultRoot,
 *   InferNodeResult,
 *   LooseNodeQuery,
 *   TypedClient as TypedClientType,
 *   UntypedQuery,
 *   ValidateNodeQuery} from '#src/query-types.js';
 */

/**
 * @template T
 * @typedef {T | RecursiveArray<T>} Recursive
 */

/**
 * @template T
 * @typedef {readonly Recursive<T>[]} RecursiveArray
 */

/**
 * @template Value
 * @template Fallback
 * @typedef {undefined extends Value ? Fallback : Value} Get
 */

/**
 * @typedef {{
 *   context?: any;
 *   extensions?: {};
 *   input?: any;
 *   object?: any;
 *   resolvedValue?: {};
 *   typeName?: string;
 *   value?: any;
 * }} TypeOptions
 */

/**
 * @template {TypeOptions} O
 * @typedef {InnerType<O['context'], O['extensions'], O['typeName']>} SubType
 */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @typedef {Recursive<
 *   | (O['typeName'] extends string ? O['typeName'] : never)
 *   | ((
 *       | { optional: SubType<O> }
 *       | { nullable: SubType<O> }
 *       | { arrayOf: SubType<O>; minLength?: number; maxLength?: number }
 *       | {
 *           oneOf: { [K: string]: SubType<O> };
 *           resolveType: (value: any) => string;
 *         }
 *       | {
 *           object: { [K: string]: SubType<O> } | readonly SubType<O>[];
 *           defaultType?: SubType<O>;
 *         }
 *       | {
 *           input?: SubType<O>;
 *           type?: SubType<O>;
 *           typeInput?: any;
 *           resolve?:
 *             | ((options: {
 *                 context: Get<O['context'], any>;
 *                 input: Get<O['input'], any>;
 *                 object: Get<O['object'], any>;
 *                 path: string[];
 *                 query: Query;
 *                 schema: Schema<O>;
 *                 type: SubType<O>;
 *                 value: Get<O['value'], any>;
 *               }) => any)
 *             | {}
 *             | null;
 *         }
 *     ) & {
 *       cost?:
 *         | number
 *         | ((options: {
 *             context: Get<O['context'], any>;
 *             cost: number;
 *             input: Get<O['input'], any>;
 *             object: Get<O['object'], any>;
 *             path: string[];
 *             query: Query;
 *             schema: Schema<O>;
 *             type: SubType<O>;
 *             value: Get<O['value'], any>;
 *           }) => number);
 *       defaultValue?: any;
 *       validate?: (options: {
 *         context: Get<O['context'], any>;
 *         input: Get<O['input'], any>;
 *         object: Get<O['object'], any>;
 *         path: string[];
 *         query: Query;
 *         schema: Schema<O>;
 *         type: SubType<O>;
 *         value: Get<O['resolvedValue'], any>;
 *       }) => any;
 *     } & Get<O['extensions'], {}>)
 * >} Type
 */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @typedef {InnerSchema<O['context'], O['extensions'], O['typeName']>} Schema
 */

/**
 * @template {{ [K: string]: any }} [S=never] Default is `never`
 * @template [Node=DefaultRoot<S>] Default is `DefaultRoot<S>`
 * @typedef {[S] extends [never] ? UntypedQuery : LooseNodeQuery<S, Node>} Query
 */

/**
 * @template {{ [K: string]: any }} S
 * @template Q
 * @template [Node=DefaultRoot<S>] Default is `DefaultRoot<S>`
 * @typedef {ValidateNodeQuery<S, Node, Q>} ValidateQuery
 */

/**
 * @template {{ [K: string]: any }} S
 * @template Q
 * @template [Node=DefaultRoot<S>] Default is `DefaultRoot<S>`
 * @typedef {InferNodeResult<S, Node, Q>} QueryResult
 */

/** @typedef {ConstantScalarType} ConstantScalar */

/**
 * @template T
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @typedef {InferInputType<T, Scalars>} InferInput
 */

/**
 * @template T
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @typedef {InferResolvedInputType<T, Scalars>} InferResolvedInput
 */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @template [I=undefined] Default is `undefined`
 * @template {{}} [Extensions={}] Default is `{}`
 * @typedef {ResolveTypeDef<O, Scalars, I, Extensions>} ResolveType
 */

/**
 * @template {{ [K: string]: any }} S
 * @template {{ execute: (options: any) => Promise<any> }} [Client={ execute: (options: { query: any }) => Promise<any> }]
 *   Default is `{ execute: (options: { query: any }) => Promise<any> }`
 * @template [Node=DefaultRoot<S>] Default is `DefaultRoot<S>`
 * @typedef {TypedClientType<S, Client, Node>} TypedClient
 */

export { Context } from '#src/context.js';
export { createClient } from '#src/create-client.js';
export { createDefineType } from '#src/create-define-type.js';
export { execute } from '#src/execute.js';
export { getQueryCost } from '#src/get-query-cost.js';
export { getTypeScriptDefinition } from '#src/get-typescript-definition.js';
export { injectType } from '#src/inject-type.js';
export { levenshtein } from '#src/levenshtein.js';
export { mergeRefs } from '#src/merge-refs.js';
export { PaveError } from '#src/pave-error.js';
export { validateQuery } from '#src/validate-query.js';
export { validateSchema } from '#src/validate-schema.js';
export { validateValue } from '#src/validate-value.js';
