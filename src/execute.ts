import { Context } from './context.ts';
import type {
  InferQueryResult,
  Query,
  Schema,
  SchemaTypes,
  Type
} from './index.ts';
import { isObject } from './is-object.ts';
import { type PaveErrorCode, throwPaveError } from './throw-pave-error.ts';
import type {
  ExtractSchemaTypes,
  IsUntypedQuery,
  SchemaQueryConstraint,
  SchemaTypeName,
  ValidateSchemaQuery
} from './type-utils.ts';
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
  object?: { [K: string]: Type } | readonly Type[];
  oneOf?: { [K: string]: Type };
  optional?: Type;
  resolve?: ((options: any) => any) | {} | null;
  resolveType?: (value: any) => string;
  type?: Type;
  typeInput?: any;
  validate?: (options: any) => any;
};

type ExecuteResult<S, TypeName, Q> =
  ExtractSchemaTypes<S> extends infer Types extends SchemaTypes
    ? TypeName extends keyof Types & string
      ? IsUntypedQuery<Q> extends true
        ? any
        : InferQueryResult<Types, TypeName, Q, false>
      : any
    : any;

type Execute = {
  <
    S extends { [K: string]: any } = Schema<any>,
    const TypeName extends SchemaTypeName<S> = Type<any>,
    const Q extends SchemaQueryConstraint<S, TypeName> = any
  >(options: {
    context?: any;
    object?: any;
    path?: string[];
    query: Q & NoInfer<ValidateSchemaQuery<S, TypeName, Q>>;
    schema: S;
    type: TypeName;
    value?: any;
  }): Promise<ExecuteResult<S, TypeName, Q>>;
  <
    S extends { [K: string]: any } = Schema<any>,
    const TypeName extends SchemaTypeName<S> = Type<any>,
    const Q extends { [K: string]: any } = any
  >(options: {
    context?: any;
    object?: any;
    path?: string[];
    query: Q & NoInfer<ValidateSchemaQuery<S, TypeName, Q>>;
    schema: S;
    type: TypeName;
    value?: any;
  }): Promise<ExecuteResult<S, TypeName, Q>>;
};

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
  let type: string | TypeObject | readonly Type[] | undefined = options.type;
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

    const typeObj = type as TypeObject;

    if (typeObj.validate && typeObj !== validateQueue?.[0]?.type) {
      (validateQueue ??= []).unshift({
        context,
        object,
        path,
        query,
        type: typeObj as TypeObject & { validate: (options: any) => any }
      });
    }

    if (value === undefined && typeObj.defaultValue !== undefined) {
      value = typeObj.defaultValue;
    }

    if (typeObj.optional) {
      type = typeObj.optional;
      isOptional = true;
      continue;
    }

    if (typeObj.nullable) {
      type = typeObj.nullable;
      isNullable = true;
      continue;
    }

    if (
      value == null &&
      (typeObj.arrayOf || typeObj.oneOf || typeObj.object || object == null)
    ) {
      type = undefined;
      continue;
    }

    if (typeObj.arrayOf) {
      if (!isArray(value)) fail('expectedArray');

      const { arrayOf, minLength, maxLength } = typeObj;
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

    if (typeObj.oneOf) {
      name = typeObj.resolveType!(value);
      if (!typeObj.oneOf[name]) fail('expectedOneOfType');

      type = typeObj.oneOf[name];
      const onField = `_on_${name}`;
      path = [...path, onField];
      query = (query as { [K: string]: Query })[onField] ?? {};
      continue;
    }

    if (typeObj.object) {
      const objectTypes = typeObj.object as { [K: string]: Type };
      const { defaultType } = typeObj;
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
    else if (typeObj.input) {
      input = validateValue({
        context,
        path,
        query,
        schema,
        type: typeObj.input,
        value: typeInput
      });
    }

    if (validateQueue && typeObj === validateQueue[0].type) {
      validateQueue[0].input = input;
    }

    if (typeObj.resolve !== undefined) {
      if (typeof typeObj.resolve === 'function') {
        value = await typeObj.resolve({
          context,
          input,
          object,
          path,
          query,
          schema,
          type: typeObj,
          value
        });
        if (value instanceof Context) ({ context, value } = value);
      } else value = typeObj.resolve;
    }

    query = { ...query };
    delete query.$;
    typeInput = typeObj.typeInput;
    type = typeObj.type;
  }
};
