/**
 * @import {ConstantScalar as ConstantScalarType,
 *   InferInput as InferInputType,
 *   InferResolvedInput as InferResolvedInputType} from '#src/input-types.js';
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
 * @typedef {TypeCore<O['context'], O['extensions'], O['typeName']>} SubType
 */

/**
 * @template Context
 * @template Extensions
 * @template TypeName
 * @template [Input=any] Default is `any`
 * @template [Obj=any] Default is `any`
 * @template [ResolvedValue=any] Default is `any`
 * @template [Value=any] Default is `any`
 * @typedef {Recursive<
 *   | ([TypeName] extends [string] ? TypeName : never)
 *   | ((
 *       | { optional: TypeCore<Context, Extensions, TypeName> }
 *       | { nullable: TypeCore<Context, Extensions, TypeName> }
 *       | {
 *           arrayOf: TypeCore<Context, Extensions, TypeName>;
 *           minLength?: number;
 *           maxLength?: number;
 *         }
 *       | {
 *           oneOf: { [K: string]: TypeCore<Context, Extensions, TypeName> };
 *           resolveType: (value: any) => string;
 *         }
 *       | {
 *           object:
 *             | { [K: string]: TypeCore<Context, Extensions, TypeName> }
 *             | readonly TypeCore<Context, Extensions, TypeName>[];
 *           defaultType?: TypeCore<Context, Extensions, TypeName>;
 *         }
 *       | {
 *           input?: TypeCore<Context, Extensions, TypeName>;
 *           type?: TypeCore<Context, Extensions, TypeName>;
 *           typeInput?: any;
 *           resolve?:
 *             | ((options: {
 *                 context: Get<Context, any>;
 *                 input: Get<Input, any>;
 *                 object: Get<Obj, any>;
 *                 path: string[];
 *                 query: Query;
 *                 schema: SchemaCore<Context, Extensions, TypeName>;
 *                 type: TypeCore<Context, Extensions, TypeName>;
 *                 value: Get<Value, any>;
 *               }) => any)
 *             | {}
 *             | null;
 *         }
 *     ) & {
 *       cost?:
 *         | number
 *         | ((options: {
 *             context: Get<Context, any>;
 *             cost: number;
 *             input: Get<Input, any>;
 *             object: Get<Obj, any>;
 *             path: string[];
 *             query: Query;
 *             schema: SchemaCore<Context, Extensions, TypeName>;
 *             type: TypeCore<Context, Extensions, TypeName>;
 *             value: Get<Value, any>;
 *           }) => number);
 *       defaultValue?: any;
 *       validate?: (options: {
 *         context: Get<Context, any>;
 *         input: Get<Input, any>;
 *         object: Get<Obj, any>;
 *         path: string[];
 *         query: Query;
 *         schema: SchemaCore<Context, Extensions, TypeName>;
 *         type: TypeCore<Context, Extensions, TypeName>;
 *         value: Get<ResolvedValue, any>;
 *       }) => any;
 *     } & Get<Extensions, {}>)
 * >} TypeCore
 */

/**
 * @template Context
 * @template Extensions
 * @template TypeName
 * @typedef {[TypeName] extends [string]
 *   ? { [K in TypeName]: TypeCore<Context, Extensions, TypeName> }
 *   : { [K in keyof any]: never }} SchemaCore
 */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @typedef {TypeCore<
 *   O['context'],
 *   O['extensions'],
 *   O['typeName'],
 *   O['input'],
 *   O['object'],
 *   O['resolvedValue'],
 *   O['value']
 * >} Type
 */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @typedef {SchemaCore<O['context'], O['extensions'], O['typeName']>} Schema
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
 * @typedef {Omit<
 *   Exclude<
 *     Type<{
 *       context: O['context'];
 *       extensions: O['extensions'];
 *       input: NoInfer<InferResolvedInput<I, Scalars>>;
 *       object: O['object'];
 *       resolvedValue: O['resolvedValue'];
 *       typeName: O['typeName'];
 *       value: O['value'];
 *     }>,
 *     | string
 *     | readonly any[]
 *     | { arrayOf: any }
 *     | { nullable: any }
 *     | { object: any }
 *     | { oneOf: any }
 *     | { optional: any }
 *   >,
 *   'input' | keyof Extensions
 * > & { input?: I & SubType<O> } & Extensions} ResolveType
 */

/**
 * Helper function type for authoring typed Pave resolve definitions without a
 * runtime wrapper. For apps with input-dependent `Extensions` (such as
 * `examples` or `resolveSql`), define a custom generic signature around
 * `ResolveType<O, Scalars, I, Extensions>`.
 *
 * @template {TypeOptions} [O={}] Default is `{}`
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @typedef {{
 *   <const I extends SubType<O>>(
 *     definition: ResolveType<O, Scalars, I> & { input: I }
 *   ): SubType<O>;
 *   (definition: ResolveType<O, Scalars, undefined>): SubType<O>;
 * }} DefineType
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
