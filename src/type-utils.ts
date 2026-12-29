import type { Query, SchemaTypes, Type, ValidateQuery } from './index.ts';
import type { UntypedQuery } from './query.ts';

declare const schemaTypesSymbol: unique symbol;

export type SchemaTypesCarrier<Types extends SchemaTypes> = {
  readonly [schemaTypesSymbol]?: Types;
};

export type ExtractSchemaTypes<S> = 0 extends 1 & S
  ? undefined
  : typeof schemaTypesSymbol extends keyof S
    ? 0 extends 1 & S[typeof schemaTypesSymbol]
      ? undefined
      : [NonNullable<S[typeof schemaTypesSymbol]>] extends [never]
        ? undefined
        : NonNullable<S[typeof schemaTypesSymbol]>
    : undefined;

export type IsAny<T> = 0 extends 1 & T ? true : false;

export type ScalarKeys<Scalars> =
  IsAny<Scalars> extends true
    ? never
    : [Scalars] extends [undefined]
      ? never
      : keyof {
          [
            K in keyof Scalars & string as Scalars[K] extends { kind: 'scalar' }
              ? K
              : Scalars[K] extends { kind: string }
                ? never
                : K
          ]: never;
        };

export type ResolveScalarValue<
  Scalars,
  K extends PropertyKey
> = K extends keyof Scalars
  ? Scalars[K] extends { kind: 'scalar'; value: infer V }
    ? V
    : Scalars[K] extends { kind: string }
      ? unknown
      : Scalars[K]
  : unknown;

export type Simplify<T> = { [K in keyof T]: T[K] } & {};

export type PrevDepth = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export type IsUntypedQuery<Q> =
  IsAny<Q> extends true
    ? true
    : [UntypedQuery] extends [Q]
      ? string extends keyof Extract<Q, { [K: string]: UntypedQuery }>
        ? true
        : false
      : false;

export type SchemaTypeName<S> =
  ExtractSchemaTypes<S> extends SchemaTypes
    ? (keyof ExtractSchemaTypes<S> & string) | Type<any>
    : Type<any>;

export type SchemaQueryConstraint<S, TypeName> =
  ExtractSchemaTypes<S> extends SchemaTypes
    ? TypeName extends keyof ExtractSchemaTypes<S> & string
      ? Query<ExtractSchemaTypes<S>, TypeName>
      : UntypedQuery
    : UntypedQuery;

export type ValidateSchemaQuery<S, TypeName, Q> =
  ExtractSchemaTypes<S> extends infer Types extends SchemaTypes
    ? TypeName extends keyof Types & string
      ? IsUntypedQuery<Q> extends true
        ? unknown
        : ValidateQuery<Types, TypeName, Q>
      : unknown
    : unknown;
