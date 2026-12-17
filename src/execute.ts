import { Context } from './context.ts';
import type {
  ExtractSchemaTypes,
  InferQueryResult,
  Query,
  Schema,
  SchemaTypes,
  Type,
  UntypedQuery,
  ValidateQuery
} from './index.ts';
import { isObject } from './is-object.ts';
import { type PaveErrorCode, throwPaveError } from './throw-pave-error.ts';
import { validateValue } from './validate-value.ts';

const { Promise } = globalThis;

const { isArray } = Array;

type TypeObject = {
  arrayOf?: Type;
  cost?: number | ((options: any) => number);
  defaultType?: Type;
  defaultValue?: any;
  input?: Type;
  maxLength?: number;
  minLength?: number;
  nullable?: Type;
  object?: { [K: string]: Type } | Type[];
  oneOf?: { [K: string]: Type };
  optional?: Type;
  resolve?: ((options: any) => any) | {} | null;
  resolveType?: (value: any) => string;
  type?: Type;
  typeInput?: any;
  validate?: (options: any) => any;
};

type ValidateExecutedQuery<S, TypeName, Q> =
  ExtractSchemaTypes<S> extends infer Types extends SchemaTypes
    ? TypeName extends keyof Types & string
      ? UntypedQuery extends Q
        ? unknown
        : ValidateQuery<Types, TypeName, Q>
      : unknown
    : unknown;

type Execute = <
  S extends { [K: string]: any } = Schema<any>,
  const TypeName extends (ExtractSchemaTypes<S> extends SchemaTypes
    ? (keyof ExtractSchemaTypes<S> & string) | Type<any>
    : Type<any>) = Type<any>,
  const Q extends (ExtractSchemaTypes<S> extends SchemaTypes
    ? TypeName extends keyof ExtractSchemaTypes<S> & string
      ? Query<ExtractSchemaTypes<S>, TypeName> | UntypedQuery
      : UntypedQuery
    : UntypedQuery) = any
>(options: {
  context?: any;
  object?: any;
  path?: string[];
  query: Q & NoInfer<ValidateExecutedQuery<S, TypeName, Q>>;
  schema: S;
  type: TypeName;
  value?: any;
}) => Promise<
  ExtractSchemaTypes<S> extends infer Types extends SchemaTypes
    ? TypeName extends keyof Types & string
      ? UntypedQuery extends Q
        ? any
        : InferQueryResult<Types, TypeName, Q, false>
      : any
    : any
>;

export const execute: Execute = async (options: {
  context?: any;
  object?: any;
  path?: string[];
  query: Query;
  schema: Schema<any>;
  type: Type<any>;
  value?: any;
}): Promise<any> => {
  let { context, object, path = [], query, value } = options;
  const { schema } = options;
  let type: string | TypeObject | Type[] | undefined = options.type;
  let typeInput: any;

  const fail: (code: PaveErrorCode, extra?: { [K: string]: any }) => never = (
    code,
    extra
  ) =>
    throwPaveError(code, {
      context,
      object,
      path,
      query,
      schema,
      type,
      typeInput,
      value,
      ...extra
    });

  if (!type) {
    if (value === undefined) return value;

    fail('unexpectedValue');
  }

  let isNullable = false;
  let isOptional = false;
  let name: string | null = null;
  let validateQueue:
    | {
        context: any;
        input?: any;
        object: any;
        path: string[];
        query: Query;
        type: TypeObject & { validate: (options: any) => any };
      }[]
    | undefined;

  while (true) {
    if (!type) {
      if (validateQueue && value != null) {
        for (const {
          context,
          input,
          object,
          path,
          query,
          type
        } of validateQueue) {
          value = type.validate({
            context,
            input,
            object,
            path,
            query,
            schema,
            type,
            value
          });

          if (value == null) break;
        }
      }

      if (value != null) return value;

      if (isOptional && value === undefined) return undefined;

      if (isNullable) return null;

      fail('expectedNonNull');
    }

    if (!isObject(type)) {
      if (!schema[type]) fail('unknownType');

      name = type;
      object = null;
      type = schema[type];
      continue;
    }

    if (isArray(type)) type = { object: type };

    if (type.validate && type !== validateQueue?.[0]?.type) {
      (validateQueue ??= []).unshift({
        context,
        object,
        path,
        query,
        type: type as TypeObject & { validate: (options: any) => any }
      });
    }

    if (value === undefined && type.defaultValue !== undefined) {
      value = type.defaultValue;
    }

    if (type.optional) {
      type = type.optional;
      isOptional = true;
      continue;
    }

    if (type.nullable) {
      type = type.nullable;
      isNullable = true;
      continue;
    }

    if (
      value == null &&
      (type.arrayOf || type.oneOf || type.object || object == null)
    ) {
      type = undefined;
      continue;
    }

    if (type.arrayOf) {
      if (!isArray(value)) fail('expectedArray');

      const { arrayOf, minLength, maxLength } = type;
      if (minLength != null && value.length < minLength) {
        fail('expectedArrayMinLength');
      }

      if (maxLength != null && value.length > maxLength) {
        fail('expectedArrayMaxLength');
      }

      value = await Promise.all(
        value.map(
          async (value, i) =>
            await execute({
              context,
              object,
              path: [...path, i as any],
              query,
              schema,
              type: arrayOf,
              value
            })
        )
      );
      type = undefined;
      continue;
    }

    if (type.oneOf) {
      name = type.resolveType!(value);
      if (!type.oneOf[name]) fail('expectedOneOfType');

      type = type.oneOf[name];
      const onField = `_on_${name}`;
      path = [...path, onField];
      query = (query as { [K: string]: Query })[onField] ?? {};
      continue;
    }

    if (type.object) {
      const objectTypes = type.object as { [K: string]: Type };
      const { defaultType } = type;
      let objectQuery = query as { [K: string]: Query };
      if (
        defaultType &&
        Object.entries(objectQuery).every(
          ([alias, { _ }]) => (_ ?? alias) === '_type'
        )
      ) {
        objectQuery = { ...objectQuery };
        for (const key in value) objectQuery[key] ??= {};
      }

      value = Object.fromEntries(
        await Promise.all(
          Object.entries(objectQuery).map(async ([alias, query]) => {
            const { _, ..._query } = query as { [K: string]: any };
            const field = _ ?? alias;
            if (field === '_type') return [alias, name];

            return [
              alias,
              await execute({
                context,
                object: value,
                path: [...path, alias],
                query: _query,
                schema,
                type: objectTypes[field] ?? defaultType,
                value: value[field]
              })
            ];
          })
        )
      );
      type = undefined;
      continue;
    }

    let input;
    if (query.$ !== undefined) input = query.$;
    else if (type.input) {
      input = validateValue({
        context,
        path,
        query,
        schema,
        type: type.input,
        value: typeInput
      });
    }

    if (validateQueue && type === validateQueue[0].type) {
      validateQueue[0].input = input;
    }

    if (type.resolve !== undefined) {
      if (typeof type.resolve === 'function') {
        value = await type.resolve({
          context,
          input,
          object,
          path,
          query,
          schema,
          type,
          value
        });
        if (value instanceof Context) ({ context, value } = value);
      } else value = type.resolve;
    }

    query = { ...query };
    delete query.$;
    typeInput = type.typeInput;
    type = type.type;
  }
};
