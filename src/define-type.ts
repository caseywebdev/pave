import type {
  Get,
  Query,
  Schema,
  SubType,
  Type,
  TypeOptions
} from './index.ts';

type IsAny<T> = 0 extends 1 & T ? true : false;

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type PrevDepth = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8];

type MutableLiteral<T, Depth extends number = 6> = [Depth] extends [never]
  ? T
  : T extends readonly unknown[]
    ? { -readonly [K in keyof T]: MutableLiteral<T[K], PrevDepth[Depth]> }
    : T extends { readonly [K: string]: unknown }
      ? { -readonly [K in keyof T]: MutableLiteral<T[K], PrevDepth[Depth]> }
      : T;

type ResolveScalarType<Scalars, K extends PropertyKey> = K extends keyof Scalars
  ? Scalars[K] extends { kind: 'scalar'; value: infer V }
    ? V
    : Scalars[K] extends { kind: string }
      ? unknown
      : Scalars[K]
  : unknown;

type IsOptionalInputField<T> = T extends
  | { readonly optional: unknown }
  | { readonly nullable: unknown }
  | { readonly defaultValue: unknown }
  ? true
  : false;

type InferObjectInput<
  U extends { readonly [K: string]: unknown },
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = Simplify<
  {
    -readonly [
      K in keyof U as IsOptionalInputField<U[K]> extends false ? K : never
    ]: InferInput<U[K], Scalars, ConstantTypes, PrevDepth[Depth]>;
  } & {
    -readonly [
      K in keyof U as IsOptionalInputField<U[K]> extends true ? K : never
    ]?: Exclude<
      InferInput<U[K], Scalars, ConstantTypes, PrevDepth[Depth]>,
      undefined
    >;
  }
>;

type InferRequiredTupleInput<
  T extends readonly unknown[],
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = {
  -readonly [K in keyof T]: InferInput<
    T[K],
    Scalars,
    ConstantTypes,
    PrevDepth[Depth]
  >;
};

type InferTupleInput<
  T extends readonly unknown[],
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = T extends readonly [...infer Init, infer Last]
  ? IsOptionalInputField<Last> extends true
    ? [
        ...InferTupleInput<Init, Scalars, ConstantTypes, Depth>,
        Exclude<
          InferInput<Last, Scalars, ConstantTypes, PrevDepth[Depth]>,
          undefined
        >?
      ]
    : InferRequiredTupleInput<T, Scalars, ConstantTypes, Depth>
  : [];

type InferInputCore<
  T,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = [Depth] extends [never]
  ? unknown
  : T extends undefined
    ? undefined
    : T extends string
      ? ResolveScalarType<Scalars, T>
      : T extends readonly unknown[]
        ? InferTupleInput<T, Scalars, ConstantTypes, Depth>
        : T extends { readonly optional: infer U }
          ? InferInput<U, Scalars, ConstantTypes, PrevDepth[Depth]> | undefined
          : T extends { readonly nullable: infer U }
            ? | InferInput<U, Scalars, ConstantTypes, PrevDepth[Depth]>
              | null
              | undefined
            : T extends { readonly arrayOf: infer U }
              ? InferInput<U, Scalars, ConstantTypes, PrevDepth[Depth]>[]
              : T extends {
                    readonly oneOf: infer U extends {
                      readonly [K: string]: unknown;
                    };
                  }
                ? {
                    [K in keyof U]: InferInput<
                      U[K],
                      Scalars,
                      ConstantTypes,
                      PrevDepth[Depth]
                    >;
                  }[keyof U]
                : T extends {
                      readonly object: infer U extends readonly unknown[];
                      readonly defaultType: infer D;
                    }
                  ? [
                      ...InferRequiredTupleInput<
                        U,
                        Scalars,
                        ConstantTypes,
                        Depth
                      >,
                      ...InferInput<
                        D,
                        Scalars,
                        ConstantTypes,
                        PrevDepth[Depth]
                      >[]
                    ]
                  : T extends {
                        readonly object: infer U extends readonly unknown[];
                      }
                    ? InferTupleInput<U, Scalars, ConstantTypes, Depth>
                    : T extends {
                          readonly object: infer U extends {
                            readonly [K: string]: unknown;
                          };
                          readonly defaultType: infer D;
                        }
                      ? keyof U extends never
                        ? {
                            [K: string]: InferInput<
                              D,
                              Scalars,
                              ConstantTypes,
                              PrevDepth[Depth]
                            >;
                          }
                        : InferObjectInput<U, Scalars, ConstantTypes, Depth> & {
                            [K: string]: InferInput<
                              D,
                              Scalars,
                              ConstantTypes,
                              PrevDepth[Depth]
                            >;
                          }
                      : T extends {
                            readonly object: infer U extends {
                              readonly [K: string]: unknown;
                            };
                          }
                        ? InferObjectInput<U, Scalars, ConstantTypes, Depth>
                        : T extends {
                              readonly type: ConstantTypes;
                              readonly typeInput: infer V;
                            }
                          ? MutableLiteral<V>
                          : T extends { readonly type: infer U }
                            ? InferInput<
                                U,
                                Scalars,
                                ConstantTypes,
                                PrevDepth[Depth]
                              >
                            : unknown;

export type InferInput<
  T,
  Scalars = {},
  ConstantTypes extends string = 'constant',
  Depth extends number = 8
> = [Depth] extends [never]
  ? unknown
  : T extends { readonly defaultValue: unknown }
    ? InferInputCore<T, Scalars, ConstantTypes, Depth> | undefined
    : InferInputCore<T, Scalars, ConstantTypes, Depth>;

type IsOptionalResolvedField<T> = T extends { readonly defaultValue: unknown }
  ? false
  : T extends { readonly optional: unknown }
    ? true
    : false;

type InferObjectResolved<
  U extends { readonly [K: string]: unknown },
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = Simplify<
  {
    -readonly [
      K in keyof U as IsOptionalResolvedField<U[K]> extends false ? K : never
    ]: InferResolvedInput<U[K], Scalars, ConstantTypes, PrevDepth[Depth]>;
  } & {
    -readonly [
      K in keyof U as IsOptionalResolvedField<U[K]> extends true ? K : never
    ]?: InferResolvedInput<U[K], Scalars, ConstantTypes, PrevDepth[Depth]>;
  }
>;

type InferTupleResolved<
  T extends readonly unknown[],
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = {
  -readonly [K in keyof T]: InferResolvedInput<
    T[K],
    Scalars,
    ConstantTypes,
    PrevDepth[Depth]
  >;
};

type ApplyValidateTransform<T, Structural> = T extends {
  readonly validate: (...args: any[]) => infer R;
}
  ? IsAny<R> extends true
    ? Structural
    : T extends { readonly optional: unknown }
      ? R | undefined
      : T extends { readonly nullable: unknown }
        ? R | null
        : R
  : Structural;

type InferResolvedInputStructural<
  T,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = T extends undefined
  ? undefined
  : T extends string
    ? ResolveScalarType<Scalars, T>
    : T extends readonly unknown[]
      ? InferTupleResolved<T, Scalars, ConstantTypes, Depth>
      : T extends { readonly optional: infer U }
        ? | InferResolvedInput<U, Scalars, ConstantTypes, PrevDepth[Depth]>
          | undefined
        : T extends { readonly nullable: infer U }
          ? InferResolvedInput<
              U,
              Scalars,
              ConstantTypes,
              PrevDepth[Depth]
            > | null
          : T extends { readonly arrayOf: infer U }
            ? InferResolvedInput<U, Scalars, ConstantTypes, PrevDepth[Depth]>[]
            : T extends {
                  readonly oneOf: infer U extends {
                    readonly [K: string]: unknown;
                  };
                }
              ? {
                  [K in keyof U]: InferResolvedInput<
                    U[K],
                    Scalars,
                    ConstantTypes,
                    PrevDepth[Depth]
                  >;
                }[keyof U]
              : T extends {
                    readonly object: infer U extends readonly unknown[];
                    readonly defaultType: infer D;
                  }
                ? [
                    ...InferTupleResolved<U, Scalars, ConstantTypes, Depth>,
                    ...InferResolvedInput<
                      D,
                      Scalars,
                      ConstantTypes,
                      PrevDepth[Depth]
                    >[]
                  ]
                : T extends {
                      readonly object: infer U extends readonly unknown[];
                    }
                  ? InferTupleResolved<U, Scalars, ConstantTypes, Depth>
                  : T extends {
                        readonly object: infer U extends {
                          readonly [K: string]: unknown;
                        };
                        readonly defaultType: infer D;
                      }
                    ? keyof U extends never
                      ? {
                          [K: string]: InferResolvedInput<
                            D,
                            Scalars,
                            ConstantTypes,
                            PrevDepth[Depth]
                          >;
                        }
                      : InferObjectResolved<
                          U,
                          Scalars,
                          ConstantTypes,
                          Depth
                        > & {
                          [K: string]: InferResolvedInput<
                            D,
                            Scalars,
                            ConstantTypes,
                            PrevDepth[Depth]
                          >;
                        }
                    : T extends {
                          readonly object: infer U extends {
                            readonly [K: string]: unknown;
                          };
                        }
                      ? InferObjectResolved<U, Scalars, ConstantTypes, Depth>
                      : T extends {
                            readonly type: ConstantTypes;
                            readonly typeInput: infer V;
                          }
                        ? MutableLiteral<V>
                        : T extends { readonly type: infer U }
                          ? InferResolvedInput<
                              U,
                              Scalars,
                              ConstantTypes,
                              PrevDepth[Depth]
                            >
                          : unknown;

export type InferResolvedInput<
  T,
  Scalars = {},
  ConstantTypes extends string = 'constant',
  Depth extends number = 8
> = [Depth] extends [never]
  ? unknown
  : ApplyValidateTransform<
      T,
      InferResolvedInputStructural<T, Scalars, ConstantTypes, Depth>
    >;

type ReadonlyRecursive<T> = T | readonly ReadonlyRecursive<T>[];

export type ReadonlyType<O extends TypeOptions = {}> = ReadonlyRecursive<
  | (O['typeName'] extends string ? O['typeName'] : string)
  | ((
      | { readonly optional: ReadonlyType<O> }
      | { readonly nullable: ReadonlyType<O> }
      | {
          readonly arrayOf: ReadonlyType<O>;
          readonly minLength?: number;
          readonly maxLength?: number;
        }
      | {
          readonly oneOf: { readonly [K: string]: ReadonlyType<O> };
          readonly resolveType: (value: any) => string;
        }
      | {
          readonly object:
            | { readonly [K: string]: ReadonlyType<O> }
            | readonly ReadonlyType<O>[];
          readonly defaultType?: ReadonlyType<O>;
        }
      | {
          readonly input?: ReadonlyType<O>;
          readonly type?: ReadonlyType<O>;
          readonly typeInput?: any;
          readonly resolve?: ((options: any) => any) | {} | null;
        }
    ) & {
      readonly cost?: number | ((options: any) => number);
      readonly defaultValue?: any;
      readonly validate?: (options: any) => any;
    } & Get<O['extensions'], {}>)
>;

export type ResolveTypeDefinition<
  Scalars = {},
  O extends TypeOptions = {},
  I extends ReadonlyType<O> | undefined = undefined,
  InputExtensions = {},
  ConstantTypes extends string = 'constant'
> = {
  cost?:
    | number
    | ((options: {
        context: Get<O['context'], any>;
        cost: number;
        input: NoInfer<InferResolvedInput<I, Scalars, ConstantTypes>>;
        object: Get<O['object'], any>;
        path: string[];
        query: Query;
        schema: Schema<O>;
        type: SubType<O>;
        value: Get<O['value'], any>;
      }) => number);
  defaultValue?: any;
  input?: I;
  resolve?:
    | ((options: {
        context: Get<O['context'], any>;
        input: NoInfer<InferResolvedInput<I, Scalars, ConstantTypes>>;
        object: Get<O['object'], any>;
        path: string[];
        query: Query;
        schema: Schema<O>;
        type: SubType<O>;
        value: Get<O['value'], any>;
      }) => any)
    | {}
    | null;
  type?: SubType<O>;
  typeInput?: any;
  validate?: (options: {
    context: Get<O['context'], any>;
    input: NoInfer<InferResolvedInput<I, Scalars, ConstantTypes>>;
    object: Get<O['object'], any>;
    path: string[];
    query: Query;
    schema: Schema<O>;
    type: SubType<O>;
    value: Get<O['resolvedValue'], any>;
  }) => any;
} & Omit<Get<O['extensions'], {}>, keyof InputExtensions> &
  InputExtensions;

export const defineType = <
  const I extends ReadonlyType | undefined = undefined
>(
  definition: ResolveTypeDefinition<{}, {}, I>
): Type => definition as unknown as Type;

export const createDefineType =
  <
    Scalars = {},
    O extends TypeOptions = {},
    ConstantTypes extends string = 'constant'
  >() =>
  <const I extends ReadonlyType<O> | undefined = undefined>(
    definition: ResolveTypeDefinition<Scalars, O, I, {}, ConstantTypes>
  ): Type<O> =>
    definition as unknown as Type<O>;
