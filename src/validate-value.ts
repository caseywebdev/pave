import { Context } from './context.ts';
import type { Query, Schema, Type } from './index.ts';
import { isObject } from './is-object.ts';
import { type PaveErrorCode, throwPaveError } from './throw-pave-error.ts';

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
  let type: string | TypeObject | readonly Type[] | undefined = options.type;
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

    const typeObj = type as TypeObject;

    if (value === undefined && typeObj.defaultValue !== undefined) {
      value = typeObj.defaultValue;
    }

    if (typeObj.validate && typeObj !== validateQueue?.[0]?.type) {
      (validateQueue ??= []).unshift({
        context,
        object,
        path,
        query,
        type: typeObj as TypeObject & { validate: (options: any) => any }
      });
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

    if (value == null) {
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

    if (typeObj.oneOf) {
      const name = typeObj.resolveType!(value);
      if (!typeObj.oneOf[name]) fail('expectedOneOfType');

      type = typeObj.oneOf[name];
      continue;
    }

    if (typeObj.object) {
      if (!isObject(value)) fail('expectedObject');

      const objectTypes = typeObj.object as { [K: string]: Type };
      let check: { [K: string]: any } = {};
      for (const key in typeObj.object) check[key] = undefined;
      check = { ...check, ...value };
      const objectIsArray = isArray(typeObj.object);
      const _value: any = objectIsArray ? [] : {};
      const _object = value;
      for (const key in check) {
        const value = validateValue({
          context,
          object: _object,
          path: [...path, key],
          query,
          schema,
          type: objectTypes[key] ?? typeObj.defaultType,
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
      type: typeObj.input,
      value: typeInput
    });

    if (validateQueue && typeObj === validateQueue[0].type) {
      validateQueue[0].input = input;
    }

    if (typeObj.resolve !== undefined) {
      if (typeof typeObj.resolve === 'function') {
        value = typeObj.resolve({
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

    typeInput = typeObj.typeInput;
    type = typeObj.type;
  }
};
