export type UntypedQuery =
  | { _?: string; $?: any; _type?: { [K in keyof any]: never } }
  | { [K: string]: UntypedQuery };

export type SchemaTypes = { [K: string]: any };

type IsAny<T> = 0 extends 1 & T ? true : false;

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type PrevDepth = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8];

type Deref<Types extends SchemaTypes, Node> = Node extends keyof Types
  ? Types[Node]
  : Node;

type DeepReadonlyInput<T, Depth extends number = 6> = [Depth] extends [never]
  ? T
  : T extends ((...args: any[]) => any) | Date | RegExp
    ? T
    : T extends readonly unknown[]
      ? { readonly [K in keyof T]: DeepReadonlyInput<T[K], PrevDepth[Depth]> }
      : T extends { [K: string]: any }
        ? { readonly [K in keyof T]: DeepReadonlyInput<T[K], PrevDepth[Depth]> }
        : T;

type ExactInput<Actual, Expected, Depth extends number = 5> = [Depth] extends [
  never
]
  ? Expected
  : IsAny<Actual> extends true
    ? Expected
    : [Expected] extends [readonly unknown[]]
      ? Expected
      : Expected extends ((...args: any[]) => any) | Date | RegExp
        ? Expected
        : Expected extends { readonly [K: string]: any }
          ? Expected extends readonly unknown[]
            ? Expected
            : string extends keyof Expected
              ? Expected
              : Actual extends { readonly [K: string]: any }
                ? Actual extends readonly unknown[]
                  ? Expected
                  : Expected & {
                      readonly [
                        K in Exclude<keyof Actual, keyof Expected>
                      ]: never;
                    } & {
                      readonly [K in keyof Actual & keyof Expected]?:
                        | ExactInput<
                            Exclude<Actual[K], undefined>,
                            Exclude<Expected[K], undefined>,
                            PrevDepth[Depth]
                          >
                        | Extract<Expected[K], undefined>;
                    }
                : Expected
          : Expected;

type InputClause<
  Types extends SchemaTypes,
  Node,
  IgnoreInput extends boolean = false
> = IgnoreInput extends true
  ? {}
  : Deref<Types, Node> extends { input: infer I; inputRequired: true }
    ? { $: DeepReadonlyInput<I> }
    : Deref<Types, Node> extends { input: infer I }
      ? { $?: DeepReadonlyInput<I> }
      : { $?: never };

type ValidateInputClause<
  Types extends SchemaTypes,
  Node,
  Q,
  IgnoreInput extends boolean = false
> = IgnoreInput extends true
  ? {}
  : Deref<Types, Node> extends { input: infer I; inputRequired: true }
    ? {
        $: '$' extends keyof Q
          ? ExactInput<Q['$'], DeepReadonlyInput<I>>
          : DeepReadonlyInput<I>;
      }
    : Deref<Types, Node> extends { input: infer I }
      ? {
          $?: '$' extends keyof Q
            ? ExactInput<Exclude<Q['$'], undefined>, DeepReadonlyInput<I>>
            : DeepReadonlyInput<I>;
        }
      : { $?: never };

type FieldKeyStrings<Fields> = `${keyof Fields & (string | number)}`;

type HasField<Fields, K> = K extends keyof Fields
  ? true
  : K extends `${infer N extends number}`
    ? N extends keyof Fields
      ? true
      : false
    : K extends number
      ? `${K}` extends keyof Fields
        ? true
        : false
      : false;

type LookupField<Fields, K> = K extends keyof Fields
  ? Fields[K]
  : K extends `${infer N extends number}`
    ? N extends keyof Fields
      ? Fields[N]
      : never
    : K extends number
      ? `${K}` extends keyof Fields
        ? Fields[`${K}`]
        : never
      : never;

export type LooseQuery<
  Types extends SchemaTypes,
  Node,
  Seen extends keyof Types = never,
  IgnoreInput extends boolean = false
> = Node extends keyof Types
  ? Node extends Seen
    ? InputClause<Types, Types[Node], IgnoreInput> & { [K: string]: any }
    : LooseQuery<Types, Types[Node], Seen | Node, IgnoreInput>
  : Node extends { kind: 'wrap'; of: infer Of }
    ? InputClause<Types, Node, IgnoreInput> & LooseQuery<Types, Of, Seen, true>
    : Node extends { kind: 'nullable' | 'optional' | 'array'; of: infer Of }
      ? LooseQuery<Types, Of, Seen, IgnoreInput>
      : Node extends { kind: 'scalar' }
        ? InputClause<Types, Node, IgnoreInput> & {
            _?: string;
            _type?: { [K in keyof any]: never };
          }
        : Node extends {
              kind: 'oneOf';
              variants: infer V extends { [K: string]: any };
            }
          ? InputClause<Types, Node, IgnoreInput> & {
              _?: string;
              _type?: { [K in keyof any]: never };
            } & {
              [K in keyof V & string as `_on_${K}`]?: LooseQuery<
                Types,
                V[K],
                Seen
              >;
            }
          : Node extends {
                kind: 'object';
                fields: infer F extends { [K: string]: any };
              }
            ? InputClause<Types, Node, IgnoreInput> & {
                _?: string;
                _type?: { [K in keyof any]: never };
              } & {
                [K in keyof F]?:
                  | LooseQuery<Types, F[K], Seen>
                  | { _: FieldKeyStrings<F>; [alias: string]: any };
              } & { [alias: string]: any }
            : { [K: string]: any };

type AliasedFieldError<Fields extends { [K: string]: any }> = {
  _: FieldKeyStrings<Fields>;
};

type ValidateAliasEntry<
  Types extends SchemaTypes,
  Fields extends { [K: string]: any },
  DefaultType,
  Entry,
  Depth extends number
> = Entry extends { _: infer Target extends string }
  ? HasField<Fields, Target> extends true
    ? { _: Target } & ValidateQuery<
        Types,
        LookupField<Fields, Target>,
        Omit<Entry, '_'>,
        false,
        PrevDepth[Depth]
      >
    : [DefaultType] extends [never]
      ? AliasedFieldError<Fields>
      : { _: Target } & ValidateQuery<
          Types,
          DefaultType,
          Omit<Entry, '_'>,
          false,
          PrevDepth[Depth]
        >
  : [DefaultType] extends [never]
    ? AliasedFieldError<Fields>
    : ValidateQuery<Types, DefaultType, Entry, false, PrevDepth[Depth]>;

type ValidateObjectEntries<
  Types extends SchemaTypes,
  Fields extends { [K: string]: any },
  DefaultType,
  Q,
  Depth extends number
> = {
  [K in keyof Q]: K extends '$' | '_'
    ? Q[K]
    : K extends '_type'
      ? { [P in keyof any]: never }
      : Q[K] extends { _: string }
        ? ValidateAliasEntry<Types, Fields, DefaultType, Q[K], Depth>
        : HasField<Fields, K> extends true
          ? ValidateQuery<
              Types,
              LookupField<Fields, K>,
              Q[K],
              false,
              PrevDepth[Depth]
            >
          : ValidateAliasEntry<Types, Fields, DefaultType, Q[K], Depth>;
};

type ValidateOneOfEntries<
  Types extends SchemaTypes,
  Variants extends { [K: string]: any },
  Q,
  Depth extends number
> = {
  [K in keyof Q]: K extends '$' | '_'
    ? Q[K]
    : K extends '_type'
      ? { [P in keyof any]: never }
      : K extends `_on_${infer V}`
        ? V extends keyof Variants
          ? ValidateQuery<Types, Variants[V], Q[K], false, PrevDepth[Depth]>
          : never
        : never;
};

type ValidateScalarEntries<Q> = {
  [K in keyof Q]: K extends '$' | '_'
    ? Q[K]
    : K extends '_type'
      ? { [P in keyof any]: never }
      : never;
};

export type ValidateQuery<
  Types extends SchemaTypes,
  Node,
  Q,
  IgnoreInput extends boolean = false,
  Depth extends number = 6
> =
  IsAny<Q> extends true
    ? any
    : [Depth] extends [never]
      ? Q
      : string extends keyof Q
        ? Q extends { [K: string]: infer V }
          ? IsAny<V> extends true
            ? Q
            : ValidateQueryCore<Types, Node, Q, IgnoreInput, Depth>
          : ValidateQueryCore<Types, Node, Q, IgnoreInput, Depth>
        : ValidateQueryCore<Types, Node, Q, IgnoreInput, Depth>;

type ValidateQueryCore<
  Types extends SchemaTypes,
  Node,
  Q,
  IgnoreInput extends boolean,
  Depth extends number
> =
  Deref<Types, Node> extends { kind: 'wrap'; of: infer Of }
    ? ValidateInputClause<Types, Deref<Types, Node>, Q, IgnoreInput> &
        ValidateQuery<Types, Of, Q, true, Depth>
    : Deref<Types, Node> extends {
          kind: 'nullable' | 'optional' | 'array';
          of: infer Of;
        }
      ? ValidateQuery<Types, Of, Q, IgnoreInput, Depth>
      : Deref<Types, Node> extends { kind: 'scalar' }
        ? ValidateInputClause<Types, Deref<Types, Node>, Q, IgnoreInput> &
            ValidateScalarEntries<Q>
        : Deref<Types, Node> extends {
              kind: 'oneOf';
              variants: infer V extends { [K: string]: any };
            }
          ? ValidateInputClause<Types, Deref<Types, Node>, Q, IgnoreInput> &
              ValidateOneOfEntries<Types, V, Q, Depth>
          : Deref<Types, Node> extends {
                kind: 'object';
                fields: infer F extends { [K: string]: any };
              }
            ? ValidateInputClause<Types, Deref<Types, Node>, Q, IgnoreInput> &
                ValidateObjectEntries<
                  Types,
                  F,
                  Deref<Types, Node> extends { defaultType: infer D }
                    ? D
                    : never,
                  Q,
                  Depth
                >
            : { [K in keyof any]: never };

export type ValidateQueryOrFalse<
  Types extends SchemaTypes,
  Node,
  Q
> = Q extends false ? false : ValidateQuery<Types, Node, Q>;

type ResolvedTypeName<Name extends string> = [Name] extends [never]
  ? null
  : Name;

type QueriedKeys<Q> = string extends keyof Q
  ? Exclude<keyof Q, '$' | '_' | '_type' | number>
  : Exclude<keyof Q, '$' | '_' | '_type'>;

type HasTypeKey<Q> = '_type' extends keyof Q
  ? string extends keyof Q
    ? { [K in keyof any]: never } extends Q['_type']
      ? true
      : false
    : true
  : false;

type TypeFieldResult<Q, Name extends string, InjectType extends boolean> =
  HasTypeKey<Q> extends true
    ? { _type: ResolvedTypeName<Name> }
    : InjectType extends true
      ? [QueriedKeys<Q>] extends [never]
        ? {}
        : { _type: ResolvedTypeName<Name> }
      : {};

type FieldResult<
  Types extends SchemaTypes,
  Fields extends { [K: string]: any },
  DefaultType,
  Key extends PropertyKey,
  Entry,
  InjectType extends boolean,
  Name extends string,
  Depth extends number
> = Entry extends { _: infer Target extends string }
  ? Target extends '_type'
    ? ResolvedTypeName<Name>
    : HasField<Fields, Target> extends true
      ? InferQueryResult<
          Types,
          LookupField<Fields, Target>,
          Omit<Entry, '_'>,
          InjectType,
          never,
          PrevDepth[Depth]
        >
      : [DefaultType] extends [never]
        ? unknown
        : InferQueryResult<
            Types,
            DefaultType,
            Omit<Entry, '_'>,
            InjectType,
            never,
            PrevDepth[Depth]
          >
  : HasField<Fields, Key> extends true
    ? InferQueryResult<
        Types,
        LookupField<Fields, Key>,
        Entry,
        InjectType,
        never,
        PrevDepth[Depth]
      >
    : [DefaultType] extends [never]
      ? unknown
      : InferQueryResult<
          Types,
          DefaultType,
          Entry,
          InjectType,
          never,
          PrevDepth[Depth]
        >;

type ObjectResult<
  Types extends SchemaTypes,
  Fields extends { [K: string]: any },
  DefaultType,
  Q,
  InjectType extends boolean,
  Name extends string,
  Depth extends number
> = [QueriedKeys<Q>] extends [never]
  ? [DefaultType] extends [never]
    ? Simplify<TypeFieldResult<Q, Name, InjectType>>
    : Simplify<
        {
          [K: string]: InferQueryResult<
            Types,
            DefaultType | Fields[keyof Fields],
            {},
            false,
            never,
            PrevDepth[Depth]
          >;
        } & TypeFieldResult<Q, Name, InjectType>
      >
  : Simplify<
      {
        -readonly [K in QueriedKeys<Q>]: FieldResult<
          Types,
          Fields,
          DefaultType,
          K,
          Q[K],
          InjectType,
          Name,
          Depth
        >;
      } & TypeFieldResult<Q, Name, InjectType>
    >;

export type InferQueryResult<
  Types extends SchemaTypes,
  Node,
  Q,
  InjectType extends boolean = false,
  Name extends string = never,
  Depth extends number = 6
> =
  IsAny<Q> extends true
    ? any
    : [Depth] extends [never]
      ? unknown
      : string extends keyof Q
        ? Q extends { [K: string]: infer V }
          ? IsAny<V> extends true
            ? any
            : InferQueryResultCore<Types, Node, Q, InjectType, Name, Depth>
          : InferQueryResultCore<Types, Node, Q, InjectType, Name, Depth>
        : InferQueryResultCore<Types, Node, Q, InjectType, Name, Depth>;

type InferQueryResultCore<
  Types extends SchemaTypes,
  Node,
  Q,
  InjectType extends boolean,
  Name extends string,
  Depth extends number
> = Node extends keyof Types & string
  ? InferQueryResult<Types, Types[Node], Q, InjectType, Node, Depth>
  : Node extends { kind: 'wrap'; of: infer Of }
    ? InferQueryResult<Types, Of, Q, InjectType, Name, Depth>
    : Node extends { kind: 'nullable'; of: infer Of }
      ? InferQueryResult<Types, Of, Q, InjectType, Name, Depth> | null
      : Node extends { kind: 'optional'; of: infer Of }
        ? InferQueryResult<Types, Of, Q, InjectType, Name, Depth> | undefined
        : Node extends { kind: 'array'; of: infer Of }
          ? InferQueryResult<Types, Of, Q, InjectType, Name, Depth>[]
          : Node extends { kind: 'scalar'; value: infer V }
            ? V
            : Node extends {
                  kind: 'oneOf';
                  variants: infer V extends { [K: string]: any };
                }
              ? {
                  [K in keyof V & string]: `_on_${K}` extends keyof Q
                    ? InferQueryResult<
                        Types,
                        V[K],
                        Q[`_on_${K}`],
                        InjectType,
                        K,
                        PrevDepth[Depth]
                      >
                    : InferQueryResult<
                        Types,
                        V[K],
                        {},
                        false,
                        K,
                        PrevDepth[Depth]
                      >;
                }[keyof V & string]
              : Node extends {
                    kind: 'object';
                    fields: infer F extends { [K: string]: any };
                  }
                ? ObjectResult<
                    Types,
                    F,
                    Node extends { defaultType: infer D } ? D : never,
                    Q,
                    InjectType,
                    Name,
                    Depth
                  >
                : unknown;
