import { Context } from '#src/context.js';
import type { Query, Schema, Type } from '#src/index.js';
import { isObject } from '#src/is-object.js';
import { type PaveErrorCode, throwPaveError } from '#src/throw-pave-error.js';

const { isArray } = Array;

type TypeObject = {
  arrayOf?: Type<any>;
  cost?: number | ((options: any) => number);
  defaultType?: Type<any>;
  defaultValue?: any;
  input?: Type<any>;
  maxLength?: number;
  minLength?: number;
  nullable?: Type<any>;
  object?: { [K: string]: Type<any> } | Type<any>[];
  oneOf?: { [K: string]: Type<any> };
  optional?: Type<any>;
  resolve?: ((options: any) => any) | {} | null;
  resolveType?: (value: any) => string;
  type?: Type<any>;
  typeInput?: any;
  validate?: (options: any) => any;
};

export const validateValue = (options: {
  context?: any;
  object?: any;
  path?: string[];
  query?: Query;
  schema: Schema<any>;
  type: Type<any>;
  value?: any;
}): any => {
  let { context, object, path = [], value } = options;
  const { query, schema } = options;
  let type: string | TypeObject | Type<any>[] | undefined = options.type as any;
  let typeInput: any;

  const fail: (code: PaveErrorCode, extra?: { [K: string]: any }) => never = (
    code,
    extra
  ) =>
    throwPaveError(code, {
      code,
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
  let validateQueue:
    | {
        context: any;
        input?: any;
        object: any;
        path: string[];
        query: Query | undefined;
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

      object = null;
      type = schema[type];
      continue;
    }

    if (isArray(type)) type = { object: type };

    if (value === undefined && type.defaultValue !== undefined) {
      value = type.defaultValue;
    }

    if (type.validate && type !== validateQueue?.[0]?.type) {
      (validateQueue ??= []).unshift({
        context,
        object,
        path,
        query,
        type: type as TypeObject & { validate: (options: any) => any }
      });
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

    if (value == null) {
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

      value = value.map((value, i) =>
        validateValue({
          context,
          object,
          path: [...path, i as any],
          query,
          schema,
          type: arrayOf,
          value
        })
      );
      type = undefined;
      continue;
    }

    if (type.oneOf) {
      const name = type.resolveType!(value);
      if (!type.oneOf[name]) fail('expectedOneOfType');

      type = type.oneOf[name];
      continue;
    }

    if (type.object) {
      if (!isObject(value)) fail('expectedObject');

      const objectTypes = type.object as { [K: string]: Type<any> };
      let check: { [K: string]: any } = {};
      for (const key in type.object) check[key] = undefined;
      check = { ...check, ...value };
      const objectIsArray = isArray(type.object);
      const _value: any = objectIsArray ? [] : {};
      const _object = value;
      for (const key in check) {
        const value = validateValue({
          context,
          object: _object,
          path: [...path, key],
          query,
          schema,
          type: objectTypes[key] ?? type.defaultType,
          value: check[key]
        });
        if (objectIsArray) _value.push(value);
        else if (value !== undefined) _value[key] = value;
      }
      value = _value;
      type = undefined;
      continue;
    }

    const input = validateValue({
      context,
      path: [...path, '$'],
      query,
      schema,
      type: type.input,
      value: typeInput
    });

    if (validateQueue && type === validateQueue[0].type) {
      validateQueue[0].input = input;
    }

    if (type.resolve !== undefined) {
      if (typeof type.resolve === 'function') {
        value = type.resolve({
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

    typeInput = type.typeInput;
    type = type.type;
  }
};
