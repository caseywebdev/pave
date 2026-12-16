import type { Query, Schema, Type } from '#src/index.js';
import { isObject } from '#src/is-object.js';

const { isArray } = Array;

export const getQueryCost = (options: {
  context?: any;
  path?: string[];
  query: Query;
  schema: Schema<any>;
  type: Type<any>;
}): number => {
  const { context, path = [], query, schema } = options;
  let type: any = options.type;
  let cost = 0;
  while (true) {
    if (!type) return cost;

    if (isArray(type)) type = { object: type };

    let nextType;
    if (!isObject(type)) nextType = schema[type];
    else {
      const typeObj = type as { [K: string]: any };
      const queryRecord = query as { [K: string]: any };
      if (typeObj.optional) nextType = typeObj.optional;
      else if (typeObj.nullable) nextType = typeObj.nullable;
      else if (typeObj.arrayOf) nextType = typeObj.arrayOf;
      else if (typeObj.oneOf) {
        let maxCost = 0;
        for (const alias in queryRecord) {
          if (!alias.startsWith('_on_')) continue;

          maxCost = Math.max(
            maxCost,
            getQueryCost({
              context,
              path: [...path, alias],
              query: queryRecord[alias],
              schema,
              type: typeObj.oneOf[alias.slice(4)]
            })
          );
        }
        cost += maxCost;
      } else if (typeObj.object) {
        for (const alias in queryRecord) {
          if (alias === '$' || alias === '_') continue;

          const _query = queryRecord[alias];
          const _type =
            typeObj.object[_query._ ?? alias] ?? typeObj.defaultType;
          cost += getQueryCost({
            context,
            path: [...path, alias],
            query: _query,
            schema,
            type: _type
          });
        }
      } else {
        cost += getQueryCost({
          context,
          path,
          query,
          schema,
          type: typeObj.type
        });
      }

      if (typeof typeObj.cost === 'function') {
        return typeObj.cost({
          context,
          cost,
          input: query.$,
          path,
          query,
          schema,
          type: typeObj
        });
      } else if (typeObj.cost) cost += typeObj.cost;
    }

    type = nextType;
  }
};
