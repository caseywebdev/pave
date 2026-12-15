export type ConstantScalar = {
    readonly __paveConstantScalar: true;
};
export type InputPrevDepth = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8];
export type HasDefaultValue<T> = "defaultValue" extends keyof T ? undefined extends T["defaultValue"] ? false : true : false;
export type IsOptionalField<T, Resolved extends boolean> = HasDefaultValue<T> extends true ? Resolved extends true ? false : true : T extends {
    readonly optional: unknown;
} ? true : Resolved extends false ? T extends {
    readonly nullable: unknown;
} ? true : false : false;
export type ResolveScalar<Name extends string, Scalars extends {
    [K: string]: any;
}> = [keyof Scalars] extends [never] ? unknown : Name extends keyof Scalars ? Scalars[Name] extends ConstantScalar ? unknown : Scalars[Name] : never;
export type InferObjectValue<U extends Record<string, unknown>, Scalars extends {
    [K: string]: any;
}, Resolved extends boolean, Depth extends number> = Simplify<{ -readonly [K in keyof U as IsOptionalField<U[K], Resolved> extends false ? K : never]: InferValue<U[K], Scalars, Resolved, InputPrevDepth[Depth]>; } & { -readonly [K in keyof U as IsOptionalField<U[K], Resolved> extends true ? K : never]?: InferValue<U[K], Scalars, Resolved, InputPrevDepth[Depth]>; }>;
export type InferTupleValue<T extends readonly unknown[], Scalars extends {
    [K: string]: any;
}, Resolved extends boolean, Depth extends number> = Resolved extends true ? { -readonly [K in keyof T]: InferValue<T[K], Scalars, true, InputPrevDepth[Depth]>; } : T extends readonly [...infer Init, infer Last] ? IsOptionalField<Last, false> extends true ? [...InferTupleValue<Init, Scalars, false, Depth>, InferValue<Last, Scalars, false, InputPrevDepth[Depth]>?] : { -readonly [K in keyof T]: InferValue<T[K], Scalars, false, InputPrevDepth[Depth]>; } : [];
export type IsEmptyOneOfVariant<T> = T extends string | readonly unknown[] ? false : T extends object ? keyof T & ("arrayOf" | "nullable" | "object" | "oneOf" | "optional" | "resolve" | "type" | "validate") extends never ? true : false : false;
export type InferValueCore<T, Scalars extends {
    [K: string]: any;
}, Resolved extends boolean, Depth extends number> = T extends undefined ? undefined : T extends string ? ResolveScalar<T, Scalars> : T extends readonly unknown[] ? InferTupleValue<T, Scalars, Resolved, Depth> : T extends {
    readonly optional: infer U;
} ? InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]> | undefined : T extends {
    readonly nullable: infer U;
} ? InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]> | null | (Resolved extends true ? never : undefined) : T extends {
    readonly arrayOf: infer U;
} ? InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]>[] : T extends {
    readonly oneOf: infer U extends Record<string, unknown>;
} ? { [K in keyof U]: IsEmptyOneOfVariant<U[K]> extends true ? K & string : InferValue<U[K], Scalars, Resolved, InputPrevDepth[Depth]>; }[keyof U] : T extends {
    readonly object: infer U extends readonly unknown[];
    readonly defaultType: infer D;
} ? [...{ -readonly [K in keyof U]: InferValue<U[K], Scalars, Resolved, InputPrevDepth[Depth]>; }, ...InferValue<D, Scalars, Resolved, InputPrevDepth[Depth]>[]] : T extends {
    readonly object: infer U extends readonly unknown[];
} ? InferTupleValue<U, Scalars, Resolved, Depth> : T extends {
    readonly object: infer U extends Record<string, unknown>;
    readonly defaultType: infer D;
} ? Simplify<InferObjectValue<U, Scalars, Resolved, Depth> & Record<string, InferValue<D, Scalars, Resolved, InputPrevDepth[Depth]>>> : T extends {
    readonly object: infer U extends Record<string, unknown>;
} ? InferObjectValue<U, Scalars, Resolved, Depth> : T extends {
    readonly type: infer U;
} ? "typeInput" extends keyof T ? U extends keyof Scalars ? Scalars[U] extends ConstantScalar ? T["typeInput"] : InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]> : InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]> : InferValue<U, Scalars, Resolved, InputPrevDepth[Depth]> : unknown;
export type InferValue<T, Scalars extends {
    [K: string]: any;
}, Resolved extends boolean, Depth extends number = 8> = [Depth] extends [never] ? unknown : HasDefaultValue<T> extends true ? Resolved extends true ? Exclude<InferValueCore<T, Scalars, true, Depth>, undefined> : InferValueCore<T, Scalars, false, Depth> | undefined : InferValueCore<T, Scalars, Resolved, Depth>;
/**
 * Infers the caller-facing input type for a Pave `input` descriptor. Because
 * type-level inference does not have runtime `schema` access, `Scalars` must
 * include both base and derived scalar names referenced in `input` definitions
 * (unlisted names resolve to `never`).
 */
export type InferInput<T, Scalars extends {
    [K: string]: any;
} = {}> = InferValue<T, Scalars, false>;
/**
 * Infers the post-validation `input` type received by `resolve` / `validate` /
 * `cost` callbacks. Like `InferInput`, `Scalars` must include both base and
 * derived scalar names referenced in `input` definitions.
 */
export type InferResolvedInput<T, Scalars extends {
    [K: string]: any;
} = {}> = InferValue<T, Scalars, true>;
import type { Simplify } from '#types/query-types.js';
