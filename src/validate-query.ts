import type { Query, Schema, Type } from '#src/index.js';
import { isObject } from '#src/is-object.js';
import { type PaveErrorCode, throwPaveError } from '#src/throw-pave-error.js';
import { validateValue } from '#src/validate-value.js';

const { isArray } = Array;

const skipInput = {};

export const validateQuery = (options: {
  context?: any;
  path?: string[];
  query: Query;
  schema: Schema<any>;
  type: Type<any>;
}): Query => {
  const { context, path = [], schema } = options;
  let query: any = options.query;
  let type: any = options.type;

  const fail: (code: PaveErrorCode, extra?: { [K: string]: any }) => never = (
    code,
    extra
  ) => throwPaveError(code, { context, path, query, schema, type, ...extra });

  while (true) {
    if (!isObject(query)) fail('invalidQuery');

    const queryRecord = query as { [K: string]: any };

    if (!type) {
      for (const alias in queryRecord) {
        if (queryRecord[alias] !== skipInput && alias !== '_type') {
          fail('unexpectedField', { field: alias });
        }
      }

      return {};
    }

    if (!isObject(type)) {
      if (!schema[type]) fail('unknownType');

      type = schema[type];
      continue;
    }

    if (isArray(type)) type = { object: type };

    const typeObj = type as { [K: string]: any };

    if (typeObj.optional) {
      type = typeObj.optional;
      continue;
    }

    if (typeObj.nullable) {
      type = typeObj.nullable;
      continue;
    }

    if (typeObj.arrayOf) {
      type = typeObj.arrayOf;
      continue;
    }

    if (typeObj.oneOf) {
      query = { ...queryRecord };

      for (const field in query) {
        if (query[field] === skipInput) continue;

        if (field === '_type') {
          delete query._type;
          continue;
        }

        const name = field.slice('_on_'.length);
        if (!field.startsWith('_on_') || !typeObj.oneOf[name]) {
          fail('expectedOneOfTypeField', { field });
        }

        query[field] = validateQuery({
          context,
          path: [...path, field],
          query: query[field],
          schema,
          type: typeObj.oneOf[name]
        });
      }

      return query;
    }

    if (typeObj.object) {
      query = { ...queryRecord };

      for (const alias in query) {
        if (query[alias] === skipInput) continue;

        if (alias === '_type') {
          query[alias] = {};
          continue;
        }

        const { _, ..._query } = { ...query[alias] };
        const field = _ ?? alias;
        const _type = typeObj.object[field] ?? typeObj.defaultType;
        if (!_type) fail('unknownField', { alias, field });

        query[alias] = {
          ...(alias !== field && { _ }),
          ...validateQuery({
            context,
            path: [...path, alias],
            query: _query,
            schema,
            type: _type
          })
        };
      }

      return query;
    }

    const { _, $, ...restQuery } = queryRecord;
    const validatedQuery = validateQuery({
      context,
      path,
      query: { $: skipInput, ...restQuery },
      schema,
      type: typeObj.type
    }) as { [K: string]: any };

    if (_) validatedQuery._ = _;

    if ($ !== skipInput) {
      validatedQuery.$ = validateValue({
        context,
        path: [...path, '$'],
        query: validatedQuery,
        schema,
        type: typeObj.input,
        value: $
      });
    }

    if (!typeObj.input) delete validatedQuery.$;

    return validatedQuery;
  }
};
