import type {
  Get,
  Query,
  Schema,
  SubType,
  Type,
  TypeOptions
} from './index.ts';
import type {
  IsAny,
  PrevDepth,
  ResolveScalarValue,
  ScalarKeys,
  Simplify
} from './type-utils.ts';

type SchemaStructuralKey =
  | 'arrayOf'
  | 'input'
  | 'nullable'
  | 'object'
  | 'oneOf'
  | 'optional'
  | 'resolve'
  | 'type'
  | 'validate';

type IsEmptyResolveNode<T> = T extends readonly unknown[]
  ? false
  : T extends { readonly [K: string]: unknown }
    ? [Extract<keyof T, SchemaStructuralKey>] extends [never]
      ? true
      : false
    : false;

type IsEnumOneOf<U extends { readonly [K: string]: unknown }> =
  keyof U extends never
    ? false
    : {
          [K in keyof U]: IsEmptyResolveNode<U[K]> extends true ? never : K;
        }[keyof U] extends never
      ? true
      : false;

type InferMode = 'input' | 'resolved';

type MutableLiteral<T, Depth extends number = 6> = [Depth] extends [never]
  ? T
  : T extends readonly unknown[]
    ? { -readonly [K in keyof T]: MutableLiteral<T[K], PrevDepth[Depth]> }
    : T extends { readonly [K: string]: unknown }
      ? { -readonly [K in keyof T]: MutableLiteral<T[K], PrevDepth[Depth]> }
      : T;

type HasDefaultValue<T> = T extends { readonly defaultValue: infer D }
  ? [Exclude<D, undefined>] extends [never]
    ? false
    : true
  : false;

type IsOptionalInputField<T> = T extends
  | { readonly optional: unknown }
  | { readonly nullable: unknown }
  | { readonly defaultValue: unknown }
  ? true
  : false;

type IsOptionalResolvedField<T> =
  HasDefaultValue<T> extends true
    ? false
    : T extends { readonly optional: unknown }
      ? true
      : T extends { readonly nullable: infer U }
        ? IsOptionalResolvedField<U>
        : false;

type IsOptionalField<T, Mode extends InferMode> = Mode extends 'input'
  ? IsOptionalInputField<T>
  : IsOptionalResolvedField<T>;

type InferForMode<
  T,
  Mode extends InferMode,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = Mode extends 'input'
  ? InferInput<T, Scalars, ConstantTypes, Depth>
  : InferResolvedInput<T, Scalars, ConstantTypes, Depth>;

type InferObjectFields<
  U extends { readonly [K: string]: unknown },
  Mode extends InferMode,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = Simplify<
  {
    -readonly [
      K in keyof U as IsOptionalField<U[K], Mode> extends false ? K : never
    ]: InferForMode<U[K], Mode, Scalars, ConstantTypes, PrevDepth[Depth]>;
  } & {
    -readonly [
      K in keyof U as IsOptionalField<U[K], Mode> extends true ? K : never
    ]?: Mode extends 'input'
      ? Exclude<
          InferForMode<U[K], Mode, Scalars, ConstantTypes, PrevDepth[Depth]>,
          undefined
        >
      : InferForMode<U[K], Mode, Scalars, ConstantTypes, PrevDepth[Depth]>;
  }
>;

type InferRequiredTuple<
  T extends readonly unknown[],
  Mode extends InferMode,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = {
  -readonly [K in keyof T]: InferForMode<
    T[K],
    Mode,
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
    : InferRequiredTuple<T, 'input', Scalars, ConstantTypes, Depth>
  : [];

type InferTuple<
  T extends readonly unknown[],
  Mode extends InferMode,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = Mode extends 'input'
  ? InferTupleInput<T, Scalars, ConstantTypes, Depth>
  : InferRequiredTuple<T, 'resolved', Scalars, ConstantTypes, Depth>;

type InferStructural<
  T,
  Mode extends InferMode,
  Scalars,
  ConstantTypes extends string,
  Depth extends number
> = T extends undefined
  ? undefined
  : T extends string
    ? ResolveScalarValue<Scalars, T>
    : T extends readonly unknown[]
      ? InferTuple<T, Mode, Scalars, ConstantTypes, Depth>
      : T extends { readonly optional: infer U }
        ? Mode extends 'resolved'
          ? HasDefaultValue<T> extends true
            ? InferForMode<U, Mode, Scalars, ConstantTypes, PrevDepth[Depth]>
            : | InferForMode<U, Mode, Scalars, ConstantTypes, PrevDepth[Depth]>
              | undefined
          : | InferForMode<U, Mode, Scalars, ConstantTypes, PrevDepth[Depth]>
            | undefined
        : T extends { readonly nullable: infer U }
          ? Mode extends 'input'
            ? | InferForMode<U, Mode, Scalars, ConstantTypes, PrevDepth[Depth]>
              | null
              | undefined
            : InferForMode<
                U,
                Mode,
                Scalars,
                ConstantTypes,
                PrevDepth[Depth]
              > | null
          : T extends { readonly arrayOf: infer U }
            ? InferForMode<U, Mode, Scalars, ConstantTypes, PrevDepth[Depth]>[]
            : T extends {
                  readonly oneOf: infer U extends {
                    readonly [K: string]: unknown;
                  };
                }
              ? IsEnumOneOf<U> extends true
                ? keyof U & string
                : {
                    [K in keyof U]: InferForMode<
                      U[K],
                      Mode,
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
                    ...InferRequiredTuple<
                      U,
                      Mode,
                      Scalars,
                      ConstantTypes,
                      Depth
                    >,
                    ...InferForMode<
                      D,
                      Mode,
                      Scalars,
                      ConstantTypes,
                      PrevDepth[Depth]
                    >[]
                  ]
                : T extends {
                      readonly object: infer U extends readonly unknown[];
                    }
                  ? InferTuple<U, Mode, Scalars, ConstantTypes, Depth>
                  : T extends {
                        readonly object: infer U extends {
                          readonly [K: string]: unknown;
                        };
                        readonly defaultType: infer D;
                      }
                    ? keyof U extends never
                      ? {
                          [K: string]: InferForMode<
                            D,
                            Mode,
                            Scalars,
                            ConstantTypes,
                            PrevDepth[Depth]
                          >;
                        }
                      : InferObjectFields<
                          U,
                          Mode,
                          Scalars,
                          ConstantTypes,
                          Depth
                        > & {
                          [K: string]: InferForMode<
                            D | U[keyof U],
                            Mode,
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
                      ? InferObjectFields<
                          U,
                          Mode,
                          Scalars,
                          ConstantTypes,
                          Depth
                        >
                      : T extends {
                            readonly type: ConstantTypes;
                            readonly typeInput: infer V;
                          }
                        ? MutableLiteral<V>
                        : T extends { readonly type: infer U }
                          ? InferForMode<
                              U,
                              Mode,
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
    ? InferStructural<T, 'input', Scalars, ConstantTypes, Depth> | undefined
    : InferStructural<T, 'input', Scalars, ConstantTypes, Depth>;

type ApplyValidateTransform<T, Structural> = T extends {
  readonly validate: (...args: any[]) => infer R;
}
  ? IsAny<R> extends true
    ? Structural
    : IsOptionalResolvedField<T> extends true
      ? T extends { readonly nullable: unknown }
        ? R | null | undefined
        : R | undefined
      : T extends { readonly nullable: unknown }
        ? R | null
        : R
  : Structural;

export type InferResolvedInput<
  T,
  Scalars = {},
  ConstantTypes extends string = 'constant',
  Depth extends number = 8
> = [Depth] extends [never]
  ? unknown
  : ApplyValidateTransform<
      T,
      InferStructural<T, 'resolved', Scalars, ConstantTypes, Depth>
    >;

type ReadonlyRecursive<T> = T | readonly ReadonlyRecursive<T>[];

type ValidateCallbackOptions<O extends TypeOptions, V> = {
  context: Get<O['context'], any>;
  input: any;
  object: Get<O['object'], any>;
  path: string[];
  query: Query;
  schema: Schema<O>;
  type: SubType<O>;
  value: V;
};

type CostCallbackOptions<O extends TypeOptions> = {
  context: Get<O['context'], any>;
  cost: number;
  input: any;
  object: Get<O['object'], any>;
  path: string[];
  query: Query;
  schema: Schema<O>;
  type: SubType<O>;
  value: Get<O['value'], any>;
};

type ReadonlyScalarTypeNode<O extends TypeOptions, Scalars> = [
  ScalarKeys<Scalars>
] extends [never]
  ? never
  : {
      [K in ScalarKeys<Scalars>]: {
        readonly cost?: number | ((options: any) => number);
        readonly defaultValue?: any;
        readonly input?: ReadonlyType<O, Scalars>;
        readonly resolve?: ((options: any) => any) | {} | null;
        readonly type: K;
        readonly typeInput?: unknown;
        readonly validate?: (
          options: ValidateCallbackOptions<O, ResolveScalarValue<Scalars, K>>
        ) => any;
      } & Get<O['extensions'], {}>;
    }[ScalarKeys<Scalars>];

type ReadonlyTypeName<O extends TypeOptions> = O['typeName'] extends string
  ? O['typeName']
  : string;

type NonScalarReadonlyTypeName<O extends TypeOptions, Scalars> = [
  ScalarKeys<Scalars>
] extends [never]
  ? ReadonlyTypeName<O>
  : Exclude<ReadonlyTypeName<O>, ScalarKeys<Scalars>>;

type ReadonlyTypeObject<O extends TypeOptions, Scalars> =
  | ReadonlyScalarTypeNode<O, Scalars>
  | ((
      | { readonly optional: ReadonlyType<O, Scalars>; readonly type?: never }
      | { readonly nullable: ReadonlyType<O, Scalars>; readonly type?: never }
      | {
          readonly arrayOf: ReadonlyType<O, Scalars>;
          readonly minLength?: number;
          readonly maxLength?: number;
          readonly type?: never;
        }
      | {
          readonly oneOf: { readonly [K: string]: ReadonlyType<O, Scalars> };
          readonly resolveType: (value: any) => string;
          readonly type?: never;
        }
      | {
          readonly object:
            | { readonly [K: string]: ReadonlyType<O, Scalars> }
            | readonly ReadonlyType<O, Scalars>[];
          readonly defaultType?: ReadonlyType<O, Scalars>;
          readonly type?: never;
        }
      | {
          readonly input?: ReadonlyType<O, Scalars>;
          readonly type?:
            | NonScalarReadonlyTypeName<O, Scalars>
            | ReadonlyTypeObject<O, Scalars>
            | readonly ReadonlyType<O, Scalars>[];
          readonly typeInput?: unknown;
          readonly resolve?: ((options: any) => any) | {} | null;
        }
    ) & {
      readonly cost?: number | ((options: any) => number);
      readonly defaultValue?: any;
      readonly validate?: (options: any) => any;
    } & Get<O['extensions'], {}>);

export type ReadonlyType<
  O extends TypeOptions = {},
  Scalars = {}
> = ReadonlyRecursive<ReadonlyTypeName<O> | ReadonlyTypeObject<O, Scalars>>;

declare const noValidate: unique symbol;
type NoValidate = typeof noValidate;

type WithDefaultValue<DV> = [DV] extends [undefined]
  ? {}
  : { readonly defaultValue: DV };

type WithValidate<R> = [R] extends [NoValidate]
  ? {}
  : { readonly validate: (options: any) => R };

type PreservedObjectNode<Obj, Default> = { readonly object: Obj } & ([
  Default
] extends [undefined]
  ? {}
  : { readonly defaultType: Default });

type StructuralExtras<O extends TypeOptions, DV, V, R> = {
  cost?: number | ((options: CostCallbackOptions<O>) => number);
  defaultValue?: DV;
  input?: never;
  resolve?: never;
  type?: never;
  validate?: (options: ValidateCallbackOptions<O, V>) => R;
} & Get<O['extensions'], {}>;

export type DefineStructuralType<
  Scalars = {},
  O extends TypeOptions = {},
  ConstantTypes extends string = 'constant'
> = {
  <
    const Obj extends
      | { readonly [K: string]: ReadonlyType<O, Scalars> }
      | readonly ReadonlyType<O, Scalars>[],
    const Default extends ReadonlyType<O, Scalars> | undefined = undefined,
    const DV = undefined,
    R = NoValidate
  >(
    definition: { defaultType?: Default; object: Obj } & StructuralExtras<
      O,
      DV,
      NoInfer<
        InferResolvedInput<
          PreservedObjectNode<Obj, Default>,
          Scalars,
          ConstantTypes
        >
      >,
      R
    >
  ): PreservedObjectNode<Obj, Default> &
    WithDefaultValue<DV> &
    WithValidate<R> & { readonly type?: never };
  <
    const El extends ReadonlyType<O, Scalars>,
    const DV = undefined,
    R = NoValidate
  >(
    definition: {
      arrayOf: El;
      maxLength?: number;
      minLength?: number;
    } & StructuralExtras<
      O,
      DV,
      NoInfer<
        InferResolvedInput<{ readonly arrayOf: El }, Scalars, ConstantTypes>
      >,
      R
    >
  ): { readonly arrayOf: El; readonly type?: never } & WithDefaultValue<DV> &
    WithValidate<R>;
  <
    const Inner extends ReadonlyType<O, Scalars>,
    const DV = undefined,
    R = NoValidate
  >(
    definition: { optional: Inner } & StructuralExtras<
      O,
      DV,
      NoInfer<NonNullable<InferResolvedInput<Inner, Scalars, ConstantTypes>>>,
      R
    >
  ): {
    readonly optional: Inner;
    readonly type?: never;
  } & WithDefaultValue<DV> &
    WithValidate<R>;
  <
    const Inner extends ReadonlyType<O, Scalars>,
    const DV = undefined,
    R = NoValidate
  >(
    definition: { nullable: Inner } & StructuralExtras<
      O,
      DV,
      NoInfer<NonNullable<InferResolvedInput<Inner, Scalars, ConstantTypes>>>,
      R
    >
  ): {
    readonly nullable: Inner;
    readonly type?: never;
  } & WithDefaultValue<DV> &
    WithValidate<R>;
  <
    const Variants extends { readonly [K: string]: ReadonlyType<O, Scalars> },
    const DV = undefined,
    R = NoValidate
  >(
    definition: {
      oneOf: Variants;
      resolveType: (value: Get<O['resolvedValue'], any>) => string;
    } & StructuralExtras<
      O,
      DV,
      NoInfer<
        InferResolvedInput<{ readonly oneOf: Variants }, Scalars, ConstantTypes>
      >,
      R
    >
  ): {
    readonly oneOf: Variants;
    readonly resolveType: (value: Get<O['resolvedValue'], any>) => string;
    readonly type?: never;
  } & WithDefaultValue<DV> &
    WithValidate<R>;
};

export type ResolveTypeDefinition<
  Scalars = {},
  O extends TypeOptions = {},
  I extends ReadonlyType<O, Scalars> | undefined = undefined,
  InputExtensions = {},
  ConstantTypes extends string = 'constant'
> = ([I] extends [undefined] ? { input?: undefined } : { input: I }) & {
  arrayOf?: never;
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
  nullable?: never;
  object?: never;
  oneOf?: never;
  optional?: never;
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

type DefineType<
  Scalars = {},
  O extends TypeOptions = {},
  ConstantTypes extends string = 'constant'
> = DefineStructuralType<Scalars, O, ConstantTypes> & {
  (
    definition: ResolveTypeDefinition<Scalars, O, undefined, {}, ConstantTypes>
  ): Type<O>;
  <const I extends ReadonlyType<O, Scalars>>(
    definition: ResolveTypeDefinition<Scalars, O, I, {}, ConstantTypes>
  ): Type<O>;
};

export const defineType: DefineType = ((definition: any) =>
  definition) as unknown as DefineType;

export const createDefineType = <
  Scalars = {},
  O extends TypeOptions = {},
  ConstantTypes extends string = 'constant'
>(): DefineType<Scalars, O, ConstantTypes> =>
  defineType as unknown as DefineType<Scalars, O, ConstantTypes>;
