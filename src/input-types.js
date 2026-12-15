/** @import {Get, Query, Recursive, TypeOptions} from '#src/index.js'; */
/** @import {Simplify} from '#src/query-types.js'; */

/**
 * @template Context
 * @template Extensions
 * @template TypeName
 * @typedef {Recursive<
 *   | ([TypeName] extends [string] ? TypeName : never)
 *   | ((
 *       | { optional: InnerType<Context, Extensions, TypeName> }
 *       | { nullable: InnerType<Context, Extensions, TypeName> }
 *       | {
 *           arrayOf: InnerType<Context, Extensions, TypeName>;
 *           minLength?: number;
 *           maxLength?: number;
 *         }
 *       | {
 *           oneOf: { [K: string]: InnerType<Context, Extensions, TypeName> };
 *           resolveType: (value: any) => string;
 *         }
 *       | {
 *           object:
 *             | { [K: string]: InnerType<Context, Extensions, TypeName> }
 *             | readonly InnerType<Context, Extensions, TypeName>[];
 *           defaultType?: InnerType<Context, Extensions, TypeName>;
 *         }
 *       | {
 *           input?: InnerType<Context, Extensions, TypeName>;
 *           type?: InnerType<Context, Extensions, TypeName>;
 *           typeInput?: any;
 *           resolve?:
 *             | ((options: {
 *                 context: Get<Context, any>;
 *                 input: any;
 *                 object: any;
 *                 path: string[];
 *                 query: Query;
 *                 schema: InnerSchema<Context, Extensions, TypeName>;
 *                 type: InnerType<Context, Extensions, TypeName>;
 *                 value: any;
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
 *             input: any;
 *             object: any;
 *             path: string[];
 *             query: Query;
 *             schema: InnerSchema<Context, Extensions, TypeName>;
 *             type: InnerType<Context, Extensions, TypeName>;
 *             value: any;
 *           }) => number);
 *       defaultValue?: any;
 *       validate?: (options: {
 *         context: Get<Context, any>;
 *         input: any;
 *         object: any;
 *         path: string[];
 *         query: Query;
 *         schema: InnerSchema<Context, Extensions, TypeName>;
 *         type: InnerType<Context, Extensions, TypeName>;
 *         value: any;
 *       }) => any;
 *     } & Get<Extensions, {}>)
 * >} InnerType
 */

/**
 * @template Context
 * @template Extensions
 * @template TypeName
 * @typedef {[TypeName] extends [string]
 *   ? { [K in TypeName]: InnerType<Context, Extensions, TypeName> }
 *   : { [K in keyof any]: never }} InnerSchema
 */

/** @typedef {{ readonly __paveConstantScalar: true }} ConstantScalar */

/** @typedef {[never, 0, 1, 2, 3, 4, 5, 6, 7, 8]} InputPrevDepth */

/**
 * @template T
 * @typedef {'defaultValue' extends keyof T
 *   ? undefined extends T['defaultValue']
 *     ? false
 *     : true
 *   : false} HasDefaultValue
 */

/**
 * @template T
 * @typedef {HasDefaultValue<T> extends true
 *     ? true
 *     : T extends
 *           { readonly optional: unknown } | { readonly nullable: unknown }
 *       ? true
 *       : false} IsOptionalInputField
 */

/**
 * @template T
 * @typedef {HasDefaultValue<T> extends true
 *     ? false
 *     : T extends { readonly optional: unknown }
 *       ? true
 *       : false} IsOptionalResolvedField
 */

/**
 * @template {string} Name
 * @template {{ [K: string]: any }} Scalars
 * @typedef {[keyof Scalars] extends [never]
 *   ? unknown
 *   : Name extends keyof Scalars
 *     ? Scalars[Name] extends ConstantScalar
 *       ? unknown
 *       : Scalars[Name]
 *     : never} ResolveScalar
 */

/**
 * @template {Record<string, unknown>} U
 * @template {{ [K: string]: any }} Scalars
 * @template {number} Depth
 * @typedef {Simplify<
 *   {
 *     -readonly [
 *       K in keyof U as IsOptionalInputField<U[K]> extends false ? K : never
 *     ]: InferInput<U[K], Scalars, InputPrevDepth[Depth]>;
 *   } & {
 *     -readonly [
 *       K in keyof U as IsOptionalInputField<U[K]> extends true ? K : never
 *     ]?: InferInput<U[K], Scalars, InputPrevDepth[Depth]>;
 *   }
 * >} InferObjectInput
 */

/**
 * @template {readonly unknown[]} T
 * @template {{ [K: string]: any }} Scalars
 * @template {number} Depth
 * @typedef {T extends readonly [...infer Init, infer Last]
 *   ? IsOptionalInputField<Last> extends true
 *     ? [
 *         ...InferTupleInput<Init, Scalars, Depth>,
 *         InferInput<Last, Scalars, InputPrevDepth[Depth]>?
 *       ]
 *     : {
 *         -readonly [K in keyof T]: InferInput<
 *           T[K],
 *           Scalars,
 *           InputPrevDepth[Depth]
 *         >;
 *       }
 *   : []} InferTupleInput
 */

/**
 * @template T
 * @template {{ [K: string]: any }} Scalars
 * @template {number} Depth
 * @typedef {[Depth] extends [never]
 *   ? unknown
 *   : T extends undefined
 *     ? undefined
 *     : T extends string
 *       ? ResolveScalar<T, Scalars>
 *       : T extends readonly unknown[]
 *         ? InferTupleInput<T, Scalars, Depth>
 *         : T extends { readonly optional: infer U }
 *           ? InferInput<U, Scalars, InputPrevDepth[Depth]> | undefined
 *           : T extends { readonly nullable: infer U }
 *             ? | InferInput<U, Scalars, InputPrevDepth[Depth]>
 *               | null
 *               | undefined
 *             : T extends { readonly arrayOf: infer U }
 *               ? InferInput<U, Scalars, InputPrevDepth[Depth]>[]
 *               : T extends {
 *                     readonly oneOf: infer U extends Record<string, unknown>;
 *                   }
 *                 ? {
 *                     [K in keyof U]: InferInput<
 *                       U[K],
 *                       Scalars,
 *                       InputPrevDepth[Depth]
 *                     >;
 *                   }[keyof U]
 *                 : T extends {
 *                       readonly object: infer U extends readonly unknown[];
 *                       readonly defaultType: infer D;
 *                     }
 *                   ? [
 *                       ...{
 *                         -readonly [K in keyof U]: InferInput<
 *                           U[K],
 *                           Scalars,
 *                           InputPrevDepth[Depth]
 *                         >;
 *                       },
 *                       ...InferInput<D, Scalars, InputPrevDepth[Depth]>[]
 *                     ]
 *                   : T extends {
 *                         readonly object: infer U extends readonly unknown[];
 *                       }
 *                     ? InferTupleInput<U, Scalars, Depth>
 *                     : T extends {
 *                           readonly object: infer U extends Record<
 *                             string,
 *                             unknown
 *                           >;
 *                           readonly defaultType: infer D;
 *                         }
 *                       ? keyof U extends never
 *                         ? Record<
 *                             string,
 *                             InferInput<D, Scalars, InputPrevDepth[Depth]>
 *                           >
 *                         : InferObjectInput<U, Scalars, Depth> &
 *                             Record<
 *                               string,
 *                               InferInput<D, Scalars, InputPrevDepth[Depth]>
 *                             >
 *                       : T extends {
 *                             readonly object: infer U extends Record<
 *                               string,
 *                               unknown
 *                             >;
 *                           }
 *                         ? InferObjectInput<U, Scalars, Depth>
 *                         : 'typeInput' extends keyof T
 *                           ? T extends { readonly type: infer U }
 *                             ? U extends keyof Scalars
 *                               ? Scalars[U] extends ConstantScalar
 *                                 ? T['typeInput']
 *                                 : InferInput<
 *                                     U,
 *                                     Scalars,
 *                                     InputPrevDepth[Depth]
 *                                   >
 *                               : InferInput<U, Scalars, InputPrevDepth[Depth]>
 *                             : unknown
 *                           : T extends { readonly type: infer U }
 *                             ? InferInput<U, Scalars, InputPrevDepth[Depth]>
 *                             : unknown} InferInputCore
 */

/**
 * @template T
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @template {number} [Depth=8] Default is `8`
 * @typedef {[Depth] extends [never]
 *   ? unknown
 *   : HasDefaultValue<T> extends true
 *     ? InferInputCore<T, Scalars, Depth> | undefined
 *     : InferInputCore<T, Scalars, Depth>} InferInput
 */

/**
 * @template {Record<string, unknown>} U
 * @template {{ [K: string]: any }} Scalars
 * @template {number} Depth
 * @typedef {Simplify<
 *   {
 *     -readonly [
 *       K in keyof U as IsOptionalResolvedField<U[K]> extends false ? K : never
 *     ]: InferResolvedInput<U[K], Scalars, InputPrevDepth[Depth]>;
 *   } & {
 *     -readonly [
 *       K in keyof U as IsOptionalResolvedField<U[K]> extends true ? K : never
 *     ]?: InferResolvedInput<U[K], Scalars, InputPrevDepth[Depth]>;
 *   }
 * >} InferObjectResolvedInput
 */

/**
 * @template {readonly unknown[]} T
 * @template {{ [K: string]: any }} Scalars
 * @template {number} Depth
 * @typedef {{
 *   -readonly [K in keyof T]: InferResolvedInput<
 *     T[K],
 *     Scalars,
 *     InputPrevDepth[Depth]
 *   >;
 * }} InferTupleResolvedInput
 */

/**
 * @template T
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @template {number} [Depth=8] Default is `8`
 * @typedef {[Depth] extends [never]
 *   ? unknown
 *   : T extends undefined
 *     ? undefined
 *     : T extends string
 *       ? ResolveScalar<T, Scalars>
 *       : T extends readonly unknown[]
 *         ? InferTupleResolvedInput<T, Scalars, Depth>
 *         : T extends { readonly optional: infer U }
 *           ? HasDefaultValue<T> extends true
 *             ? Exclude<
 *                 InferResolvedInput<U, Scalars, InputPrevDepth[Depth]>,
 *                 undefined
 *               >
 *             : | InferResolvedInput<U, Scalars, InputPrevDepth[Depth]>
 *               | undefined
 *           : T extends { readonly nullable: infer U }
 *             ? InferResolvedInput<U, Scalars, InputPrevDepth[Depth]> | null
 *             : T extends { readonly arrayOf: infer U }
 *               ? InferResolvedInput<U, Scalars, InputPrevDepth[Depth]>[]
 *               : T extends {
 *                     readonly oneOf: infer U extends Record<string, unknown>;
 *                   }
 *                 ? {
 *                     [K in keyof U]: InferResolvedInput<
 *                       U[K],
 *                       Scalars,
 *                       InputPrevDepth[Depth]
 *                     >;
 *                   }[keyof U]
 *                 : T extends {
 *                       readonly object: infer U extends readonly unknown[];
 *                       readonly defaultType: infer D;
 *                     }
 *                   ? [
 *                       ...InferTupleResolvedInput<U, Scalars, Depth>,
 *                       ...InferResolvedInput<
 *                         D,
 *                         Scalars,
 *                         InputPrevDepth[Depth]
 *                       >[]
 *                     ]
 *                   : T extends {
 *                         readonly object: infer U extends readonly unknown[];
 *                       }
 *                     ? InferTupleResolvedInput<U, Scalars, Depth>
 *                     : T extends {
 *                           readonly object: infer U extends Record<
 *                             string,
 *                             unknown
 *                           >;
 *                           readonly defaultType: infer D;
 *                         }
 *                       ? keyof U extends never
 *                         ? Record<
 *                             string,
 *                             InferResolvedInput<
 *                               D,
 *                               Scalars,
 *                               InputPrevDepth[Depth]
 *                             >
 *                           >
 *                         : InferObjectResolvedInput<U, Scalars, Depth> &
 *                             Record<
 *                               string,
 *                               InferResolvedInput<
 *                                 D,
 *                                 Scalars,
 *                                 InputPrevDepth[Depth]
 *                               >
 *                             >
 *                       : T extends {
 *                             readonly object: infer U extends Record<
 *                               string,
 *                               unknown
 *                             >;
 *                           }
 *                         ? InferObjectResolvedInput<U, Scalars, Depth>
 *                         : 'typeInput' extends keyof T
 *                           ? T extends { readonly type: infer U }
 *                             ? U extends keyof Scalars
 *                               ? Scalars[U] extends ConstantScalar
 *                                 ? T['typeInput']
 *                                 : InferResolvedInput<
 *                                     U,
 *                                     Scalars,
 *                                     InputPrevDepth[Depth]
 *                                   >
 *                               : InferResolvedInput<
 *                                   U,
 *                                   Scalars,
 *                                   InputPrevDepth[Depth]
 *                                 >
 *                             : unknown
 *                           : T extends { readonly type: infer U }
 *                             ? InferResolvedInput<
 *                                 U,
 *                                 Scalars,
 *                                 InputPrevDepth[Depth]
 *                               >
 *                             : unknown} InferResolvedInput
 */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @template [I=undefined] Default is `undefined`
 * @template {{}} [Extensions={}] Default is `{}`
 * @typedef {{
 *   cost?:
 *     | number
 *     | ((options: {
 *         context: Get<O['context'], any>;
 *         cost: number;
 *         input: NoInfer<InferResolvedInput<I, Scalars>>;
 *         object: Get<O['object'], any>;
 *         path: string[];
 *         query: Query;
 *         schema: InnerSchema<O['context'], O['extensions'], O['typeName']>;
 *         type: InnerType<O['context'], O['extensions'], O['typeName']>;
 *         value: Get<O['value'], any>;
 *       }) => number);
 *   defaultValue?: any;
 *   input?: I;
 *   resolve?:
 *     | ((options: {
 *         context: Get<O['context'], any>;
 *         input: NoInfer<InferResolvedInput<I, Scalars>>;
 *         object: Get<O['object'], any>;
 *         path: string[];
 *         query: Query;
 *         schema: InnerSchema<O['context'], O['extensions'], O['typeName']>;
 *         type: InnerType<O['context'], O['extensions'], O['typeName']>;
 *         value: Get<O['value'], any>;
 *       }) => any)
 *     | {}
 *     | null;
 *   type?: InnerType<O['context'], O['extensions'], O['typeName']>;
 *   typeInput?: any;
 *   validate?: (options: {
 *     context: Get<O['context'], any>;
 *     input: NoInfer<InferResolvedInput<I, Scalars>>;
 *     object: Get<O['object'], any>;
 *     path: string[];
 *     query: Query;
 *     schema: InnerSchema<O['context'], O['extensions'], O['typeName']>;
 *     type: InnerType<O['context'], O['extensions'], O['typeName']>;
 *     value: Get<O['resolvedValue'], any>;
 *   }) => any;
 * } & Omit<Get<O['extensions'], {}>, keyof Extensions> &
 *   Extensions} ResolveType
 */

export {};
