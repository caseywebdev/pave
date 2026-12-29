import type { Query } from './index.ts';

export type IsAny<T> = 0 extends 1 & T ? true : false;

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type Leaf = { [K: string]: never };

type Present<T> = Exclude<T, false | undefined>;

export type TypesOf<S> =
  IsAny<S> extends true
    ? any
    : S extends {
          readonly __types?: {
            query: infer Q extends { [K: string]: any };
            schema: infer M extends { [K: string]: any };
          };
        }
      ? { query: Q; schema: M }
      : any;

export type SchemaEntry<M, T> =
  IsAny<M> extends true ? any : T extends keyof M ? M[T] : any;

type IsUntypedQuery<Q> =
  IsAny<Q> extends true
    ? true
    : [Query] extends [Q]
      ? [Q] extends [Leaf]
        ? false
        : true
      : string extends keyof Q
        ? [Query] extends [Q[string]]
          ? true
          : false
        : false;

type Exact<Expected, Actual> =
  IsAny<Expected> extends true
    ? Expected
    : Actual extends null | undefined
      ? Expected
      : Expected extends any
        ? NonNullable<Expected> extends readonly (infer Item)[]
          ? number extends NonNullable<Expected>['length']
            ? Actual extends readonly any[]
              ? { [K in keyof Actual]: Exact<Item, Actual[K]> }
              : Expected
            : Expected
          : NonNullable<Expected> extends { [K: string]: any }
            ? string extends keyof NonNullable<Expected>
              ? Expected
              : Actual extends { [K: string]: any }
                ? {
                    [K in keyof Actual]: K extends keyof NonNullable<Expected>
                      ? Exact<NonNullable<Expected>[K], Actual[K]>
                      : never;
                  } & Expected
                : Expected
            : Expected
        : never;

export type WithAliases<Shape> =
  IsAny<Shape> extends true
    ? Query
    : [Shape] extends [Leaf]
      ? Leaf
      : Shape extends { [K: string]: any }
        ? {
            [K in keyof Shape]: K extends '$'
              ? Shape[K]
              : WithAliases<NonNullable<Shape[K]>>;
          } & { [K: string]: any }
        : Query;

type CheckQuery<Shape, Q> =
  IsAny<Shape> extends true
    ? Query
    : IsUntypedQuery<Q> extends true
      ? Query
      : [Shape] extends [Leaf]
        ? Leaf
        : Q extends { [K: string]: any }
          ? {
              [K in keyof Q]: Q[K] extends false | undefined
                ? Q[K]
                : K extends '$'
                  ? '$' extends keyof Shape
                    ? Exact<Shape['$'], Q[K]>
                    : never
                  : K extends keyof Shape
                    ? CheckQuery<NonNullable<Shape[K]>, Present<Q[K]>>
                    : Present<Q[K]> extends {
                          _: infer Target extends Exclude<keyof Shape, '$'>;
                        }
                      ? { _: Target } & CheckQuery<
                          NonNullable<Shape[Target]>,
                          Omit<Present<Q[K]>, '_'>
                        >
                      : never;
            } & ('$' extends keyof Shape
              ? undefined extends Shape['$']
                ? {}
                : { $: Shape['$'] }
              : {})
          : never;

export type CheckedQuery<Shape, Q> =
  IsAny<Shape> extends true
    ? Query
    : IsUntypedQuery<Q> extends true
      ? Query
      : [Q] extends [CheckQuery<Shape, Q>]
        ? unknown
        : CheckQuery<Shape, Q>;

type SelectedKeys<Model, Q> =
  Exclude<keyof Q, '$' | '_'> extends infer K extends keyof Q
    ? K extends any
      ? [Present<Q[K]>] extends [never]
        ? never
        : Present<Q[K]> extends { _: keyof Model }
          ? K
          : K extends keyof Model
            ? K
            : never
      : never
    : never;

type IsOptionalSelection<V> = [Extract<V, false | undefined>] extends [never]
  ? false
  : true;

type ResolveField<Model, Q, K extends keyof Q, InjectType extends boolean> =
  Present<Q[K]> extends { _: infer Target extends keyof Model }
    ? QueryResult<Model[Target], Present<Q[K]>, InjectType>
    : K extends keyof Model
      ? QueryResult<Model[K], Present<Q[K]>, InjectType>
      : never;

type PickFields<Model, Q, InjectType extends boolean> = Simplify<
  (InjectType extends true
    ? string extends keyof Q
      ? {}
      : Exclude<keyof Q, '$' | '_'> extends never
        ? {}
        : Model extends { _type: infer T }
          ? { _type: T }
          : {}
    : {}) & {
    -readonly [
      K in SelectedKeys<Model, Q> as IsOptionalSelection<Q[K]> extends false
        ? K
        : never
    ]: ResolveField<Model, Q, K, InjectType>;
  } & {
    -readonly [
      K in SelectedKeys<Model, Q> as IsOptionalSelection<Q[K]> extends true
        ? K
        : never
    ]?: ResolveField<Model, Q, K, InjectType>;
  }
>;

export type QueryResult<Model, Q, InjectType extends boolean = false> =
  IsAny<Model> extends true
    ? any
    : IsUntypedQuery<Q> extends true
      ? any
      : Q extends any
        ? Model extends null | undefined
          ? Model
          : Model extends readonly (infer Item)[]
            ? number extends Model['length']
              ? QueryResult<Item, Q, InjectType>[]
              : Model
            : Model extends { [K: string]: any }
              ? [keyof Model] extends [never]
                ? {}
                : keyof Model extends `_on_${string}`
                  ? {
                      [K in keyof Model]: QueryResult<
                        Model[K],
                        K extends keyof Q ? Q[K] : {},
                        InjectType
                      >;
                    }[keyof Model]
                  : string extends keyof Model
                    ? Exclude<keyof Q, '$' | '_' | '_type'> extends never
                      ? Model
                      : PickFields<Model, Q, InjectType>
                    : PickFields<Model, Q, InjectType>
              : Model
        : never;
