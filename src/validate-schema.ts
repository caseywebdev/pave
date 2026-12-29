import type { Recursive, Schema, Type } from './index.ts';
import { isObject } from './is-object.ts';
import { validateValue } from './validate-value.ts';

const { Set } = globalThis;

const { isArray } = Array;

type AnySchema = Schema<{ extensions: { [K: string]: any }; typeName: string }>;

type ValidatableType = Recursive<
  | string
  | ((
      | { optional: ValidatableType }
      | { nullable: ValidatableType }
      | { arrayOf: ValidatableType; minLength?: number; maxLength?: number }
      | {
          oneOf: { [K: string]: ValidatableType };
          resolveType: (value: any) => string;
        }
      | {
          object: { [K: string]: ValidatableType } | readonly ValidatableType[];
          defaultType?: ValidatableType;
        }
      | {
          input?: ValidatableType;
          type?: ValidatableType;
          typeInput?: any;
          resolve?: ((options: any) => any) | {} | null;
        }
    ) & {
      cost?: number | ((options: any) => number);
      defaultValue?: any;
      validate?: (options: any) => any;
    } & { [K: string]: any })
>;

type ValidatableSchema = { [K: string]: ValidatableType };

export const validateSchema = <S extends ValidatableSchema = AnySchema>({
  extensions,
  schema
}: {
  extensions?: { [K: string]: any };
  schema: S & (AnySchema extends S ? AnySchema : unknown);
}): S => {
  const positiveNumber: Type = {
    resolve: ({ value }) => {
      if (typeof value === 'number' && value >= 0) return value;

      throw new Error(
        `Expected ${JSON.stringify(value)} to be a positive number`
      );
    }
  };

  const fn: Type = {
    resolve: ({ value }) => {
      if (typeof value === 'function') return value;

      throw new Error(`Expected ${JSON.stringify(value)} to be a function`);
    }
  };

  const seenValues = new Set();
  const type: Type = {};
  const typeObject: Type = { object: {}, defaultType: type };
  const shared = {
    cost: {
      optional: {
        oneOf: { fn, positiveNumber },
        resolveType: (value: unknown) =>
          typeof value === 'function' ? 'fn' : 'positiveNumber'
      }
    },
    defaultValue: { optional: { nullable: {} } },
    validate: { optional: fn }
  };
  Object.assign(type, {
    oneOf: {
      recursive: {},
      string: {
        resolve: ({
          path,
          schema,
          value
        }: {
          path: string[];
          schema: Schema;
          value: unknown;
        }) => {
          const keys = Object.keys(schema);
          if (typeof value === 'string' && keys.includes(value)) return value;

          throw new Error(
            `Expected ${JSON.stringify(value)} at ${`"${path.join('"."')}"`} to be one of ${keys.join(', ')}`
          );
        }
      },
      tuple: { arrayOf: type },
      optional: {
        object: { ...extensions?.optional, ...shared, optional: type }
      },
      nullable: {
        object: { ...extensions?.nullable, ...shared, nullable: type }
      },
      arrayOf: {
        object: {
          ...extensions?.arrayOf,
          ...shared,
          arrayOf: type,
          minLength: { optional: positiveNumber },
          maxLength: { optional: positiveNumber }
        }
      },
      oneOf: {
        object: {
          ...extensions?.oneOf,
          ...shared,
          oneOf: {
            type: typeObject,
            validate: ({ path, value }: { path: string[]; value: object }) => {
              if (Object.keys(value).length) return value;

              throw new Error(
                `Expected ${`"${path.join('"."')}"`} to define at least one type`
              );
            }
          },
          resolveType: fn
        }
      },
      object: {
        object: {
          ...extensions?.object,
          ...shared,
          object: typeObject,
          defaultType: { optional: type }
        }
      },
      resolve: {
        object: {
          ...extensions?.resolve,
          ...shared,
          input: { optional: type },
          resolve: { optional: { nullable: {} } },
          type: { optional: type },
          typeInput: { optional: { nullable: {} } }
        },
        validate: ({
          path,
          value,
          ...rest
        }: {
          path: string[];
          schema: Schema;
          value: any;
          [K: string]: any;
        }) => {
          validateValue({
            ...rest,
            path: [...path, 'typeInput'],
            type: (typeof value.type === 'string'
              ? rest.schema[value.type]
              : value.type
            )?.input,
            value: value.typeInput
          });
          return value;
        }
      }
    },
    resolveType: (value: unknown) => {
      if (seenValues.has(value)) return 'recursive';

      if (typeof value === 'string') return 'string';

      if (!isObject(value)) return 'invalid';

      if (isArray(value)) return 'tuple';

      seenValues.add(value);

      const record = value as { [K: string]: any };

      return record.optional
        ? 'optional'
        : record.nullable
          ? 'nullable'
          : record.arrayOf
            ? 'arrayOf'
            : record.oneOf
              ? 'oneOf'
              : record.object
                ? 'object'
                : 'resolve';
    }
  });

  return validateValue({ schema, type: typeObject, value: schema });
};
