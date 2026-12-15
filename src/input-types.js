/** @import {Simplify} from '#src/query-types.js'; */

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
 * @template {boolean} Resolved
 * @typedef {HasDefaultValue<T> extends true
 *     ? Resolved extends true
 *       ? false
 *       : true
 *     : T extends { readonly optional: unknown }
 *       ? true
 *       : Resolved extends false
 *         ? T extends { readonly nullable: unknown }
 *           ? true
 *           : false
 *         : false} IsOptionalField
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
 * @template {boolean} Resolved
 * @template {number} Depth
 * @typedef {Simplify<
 *   {
 *     -readonly [
 *       K in keyof U as IsOptionalField<U[K], Resolved> extends false
 *         ? K
 *         : never
 *     ]: InferValue<U[K], Scalars, Resolved, InputPrevDepth[Depth]>;
 *   } & {
 *     -readonly [
 *       K in keyof U as IsOptionalField<U[K], Resolved> extends true
 *         ? K
 *         : never
 *     ]?: InferValue<U[K], Scalars, Resolved, InputPrevDepth[Depth]>;
 *   }
 * >} InferObjectValue
 */

/**
 * @template {readonly unknown[]} T
 * @template {{ [K: string]: any }} Scalars
 * @template {boolean} Resolved
 * @template {number} Depth
 * @typedef {Resolved extends true
 *   ? {
 *       -readonly [K in keyof T]: InferValue<
 *         T[K],
 *         Scalars,
 *         true,
 *         InputPrevDepth[Depth]
 *       >;
 *     }
 *   : T extends readonly [...infer Init, infer Last]
 *     ? IsOptionalField<Last, false> extends true
 *       ? [
 *           ...InferTupleValue<Init, Scalars, false, Depth>,
 *           InferValue<Last, Scalars, false, InputPrevDepth[Depth]>?
 *         ]
 *       : {
 *           -readonly [K in keyof T]: InferValue<
 *             T[K],
 *             Scalars,
 *             false,
 *             InputPrevDepth[Depth]
 *           >;
 *         }
 *     : []} InferTupleValue
 */

/**
 * @template T
 * @typedef {T extends string | readonly unknown[]
 *   ? false
 *   : T extends object
 *     ? keyof T &
 *         (
 *           | 'arrayOf'
 *           | 'nullable'
 *           | 'object'
 *           | 'oneOf'
 *           | 'optional'
 *           | 'resolve'
 *           | 'type'
 *           | 'validate'
 *         ) extends never
 *       ? true
 *       : false
 *     : false} IsEmptyOneOfVariant
 */

/**
 * @template T
 * @template {{ [K: string]: any }} Scalars
 * @template {boolean} Resolved
 * @template {number} Depth
 * @typedef {T extends undefined
 *   ? undefined
 *   : T extends string
 *     ? ResolveScalar<T, Scalars>
 *     : T extends readonly unknown[]
 *       ? InferTupleValue<T, Scalars, Resolved, Depth>
 *       : T extends { readonly optional: infer U }
 *         ? InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]> | undefined
 *         : T extends { readonly nullable: infer U }
 *           ? | InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]>
 *             | null
 *             | (Resolved extends true ? never : undefined)
 *           : T extends { readonly arrayOf: infer U }
 *             ? InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]>[]
 *             : T extends {
 *                   readonly oneOf: infer U extends Record<string, unknown>;
 *                 }
 *               ? {
 *                   [K in keyof U]: IsEmptyOneOfVariant<U[K]> extends true
 *                     ? K & string
 *                     : InferValue<
 *                         U[K],
 *                         Scalars,
 *                         Resolved,
 *                         InputPrevDepth[Depth]
 *                       >;
 *                 }[keyof U]
 *               : T extends {
 *                     readonly object: infer U extends readonly unknown[];
 *                     readonly defaultType: infer D;
 *                   }
 *                 ? [
 *                     ...{
 *                       -readonly [K in keyof U]: InferValue<
 *                         U[K],
 *                         Scalars,
 *                         Resolved,
 *                         InputPrevDepth[Depth]
 *                       >;
 *                     },
 *                     ...InferValue<
 *                       D,
 *                       Scalars,
 *                       Resolved,
 *                       InputPrevDepth[Depth]
 *                     >[]
 *                   ]
 *                 : T extends {
 *                       readonly object: infer U extends readonly unknown[];
 *                     }
 *                   ? InferTupleValue<U, Scalars, Resolved, Depth>
 *                   : T extends {
 *                         readonly object: infer U extends Record<
 *                           string,
 *                           unknown
 *                         >;
 *                         readonly defaultType: infer D;
 *                       }
 *                     ? Simplify<
 *                         InferObjectValue<U, Scalars, Resolved, Depth> &
 *                           Record<
 *                             string,
 *                             InferValue<
 *                               D,
 *                               Scalars,
 *                               Resolved,
 *                               InputPrevDepth[Depth]
 *                             >
 *                           >
 *                       >
 *                     : T extends {
 *                           readonly object: infer U extends Record<
 *                             string,
 *                             unknown
 *                           >;
 *                         }
 *                       ? InferObjectValue<U, Scalars, Resolved, Depth>
 *                       : T extends { readonly type: infer U }
 *                         ? 'typeInput' extends keyof T
 *                           ? U extends keyof Scalars
 *                             ? Scalars[U] extends ConstantScalar
 *                               ? T['typeInput']
 *                               : InferValue<
 *                                   U,
 *                                   Scalars,
 *                                   Resolved,
 *                                   InputPrevDepth[Depth]
 *                                 >
 *                             : InferValue<
 *                                 U,
 *                                 Scalars,
 *                                 Resolved,
 *                                 InputPrevDepth[Depth]
 *                               >
 *                           : InferValue<
 *                               U,
 *                               Scalars,
 *                               Resolved,
 *                               InputPrevDepth[Depth]
 *                             >
 *                         : unknown} InferValueCore
 */

/**
 * @template T
 * @template {{ [K: string]: any }} Scalars
 * @template {boolean} Resolved
 * @template {number} [Depth=8] Default is `8`
 * @typedef {[Depth] extends [never]
 *   ? unknown
 *   : HasDefaultValue<T> extends true
 *     ? Resolved extends true
 *       ? Exclude<InferValueCore<T, Scalars, true, Depth>, undefined>
 *       : InferValueCore<T, Scalars, false, Depth> | undefined
 *     : InferValueCore<T, Scalars, Resolved, Depth>} InferValue
 */

/**
 * Infers the caller-facing input type for a Pave `input` descriptor. Because
 * type-level inference does not have runtime `schema` access, `Scalars` must
 * include both base and derived scalar names referenced in `input` definitions
 * (unlisted names resolve to `never`).
 *
 * @template T
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @typedef {InferValue<T, Scalars, false>} InferInput
 */

/**
 * Infers the post-validation `input` type received by `resolve` / `validate` /
 * `cost` callbacks. Like `InferInput`, `Scalars` must include both base and
 * derived scalar names referenced in `input` definitions.
 *
 * @template T
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @typedef {InferValue<T, Scalars, true>} InferResolvedInput
 */

export {};
