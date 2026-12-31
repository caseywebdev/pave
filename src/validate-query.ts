import type { Query, Schema, Type } from './index.ts';
import { isObject } from './is-object.ts';
import type {
  CheckedQuery,
  IsAny,
  SchemaEntry,
  TypesOf,
  WithAliases
} from './query.ts';
import { type PaveErrorCode, throwPaveError } from './throw-pave-error.ts';
import { validateValue } from './validate-value.ts';

const { isArray } = Array;

const skipInput = {};

export const validateQuery = <
  S extends Schema<any>,
  const T extends Type<any>,
  const Q extends WithAliases<SchemaEntry<TypesOf<S>['query'], T>>
>(options: {
  context?: any;
  path?: string[];
  query: Q & NoInfer<CheckedQuery<SchemaEntry<TypesOf<S>['query'], T>, Q>>;
  schema: S;
  type: T;
}): IsAny<TypesOf<S>> extends true ? Query : Q => {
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

      return {} as any;
    }

    if (!isObject(type)) {
      if (!schema[type]) fail('unknownType');

      type = schema[type];
      continue;
    }

    if (isArray(type)) type = { object: type };

    const typeObj = type;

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
    const validatedQuery: any = validateQuery({
      context,
      path,
      query: { $: skipInput, ...restQuery } as any,
      schema,
      type: typeObj.type
    });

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
