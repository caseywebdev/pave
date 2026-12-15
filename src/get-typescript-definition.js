/** @import {Schema} from '#src/index.js'; */

import { isObject } from '#src/is-object.js';

const { Set } = globalThis;

const { isArray } = Array;

const identRegExp = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** @param {string} key */
const formatKey = key =>
  identRegExp.test(key) ? key : `'${key.replaceAll("'", "\\'")}'`;

/** @param {unknown} value */
const formatLiteral = value =>
  typeof value === 'string'
    ? `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`
    : JSON.stringify(value);

const isRecord =
  /** @type {(value: unknown) => value is { [K: string]: any }} */ (isObject);

/**
 * @typedef {string
 *   | ((
 *       node: any,
 *       helpers: { formatLiteral: (value: unknown) => string }
 *     ) => string | undefined)} ScalarRenderer
 */

/**
 * @param {string} name
 * @param {any} node
 * @param {{ [K: string]: ScalarRenderer }} scalars
 */
const resolveScalar = (name, node, scalars) => {
  if (!(name in scalars)) return null;

  const renderer = scalars[name];
  if (typeof renderer === 'function') {
    return renderer(node, { formatLiteral }) ?? 'unknown';
  }

  return renderer;
};

/** @param {any} node */
const isOptionalInput = node =>
  isRecord(node) &&
  !isArray(node) &&
  (node.defaultValue !== undefined || 'optional' in node || 'nullable' in node);

/** @param {string} typeStr */
const needsParens = typeStr =>
  typeStr.includes(' | ') || typeStr.includes(' & ');

/** @param {string} typeStr */
const wrapIfNeeded = typeStr =>
  needsParens(typeStr) ? `(${typeStr})` : typeStr;

/** @param {any} node */
const isEmptyResolve = node =>
  isRecord(node) &&
  !isArray(node) &&
  !('optional' in node) &&
  !('nullable' in node) &&
  !('arrayOf' in node) &&
  !('oneOf' in node) &&
  !('object' in node) &&
  !('type' in node) &&
  !('resolve' in node) &&
  !('validate' in node);

/**
 * @param {any[]} elements
 * @param {{ [K: string]: any }} schema
 * @param {{ [K: string]: ScalarRenderer }} scalars
 * @param {Set<string>} seen
 * @param {any} [defaultType]
 * @returns {string}
 */
const renderTupleInput = (elements, schema, scalars, seen, defaultType) => {
  let firstOptionalIndex = elements.length;
  if (!defaultType) {
    for (let i = elements.length - 1; i >= 0; --i) {
      if (isOptionalInput(elements[i])) firstOptionalIndex = i;
      else break;
    }
  }

  const parts = elements.map((el, i) => {
    const isOpt = i >= firstOptionalIndex;
    const rendered = renderInputType(el, schema, scalars, seen, isOpt);
    return isOpt ? `${wrapIfNeeded(rendered)}?` : rendered;
  });

  if (defaultType) {
    parts.push(
      `...${wrapIfNeeded(renderInputType(defaultType, schema, scalars, seen))}[]`
    );
  }

  return `[${parts.join(', ')}]`;
};

/**
 * @param {any} node
 * @param {{ [K: string]: any }} schema
 * @param {{ [K: string]: ScalarRenderer }} scalars
 * @param {Set<string>} [seen]
 * @param {boolean} [omitOuterUndefined]
 * @returns {string}
 */
const renderInputType = (
  node,
  schema,
  scalars,
  seen = new Set(),
  omitOuterUndefined = false
) => {
  if (node === undefined) return 'undefined';

  if (typeof node === 'string') {
    if (node in scalars) {
      return resolveScalar(node, schema[node], scalars) ?? 'unknown';
    }

    if (seen.has(node)) return 'unknown';

    if (node in schema) {
      return renderInputType(
        schema[node],
        schema,
        scalars,
        new Set([...seen, node]),
        omitOuterUndefined
      );
    }

    return 'unknown';
  }

  if (isArray(node)) return renderTupleInput(node, schema, scalars, seen);

  if (!isRecord(node)) return 'unknown';

  if (node.optional) {
    const inner = renderInputType(node.optional, schema, scalars, seen, true);
    return omitOuterUndefined ? inner : `${wrapIfNeeded(inner)} | undefined`;
  }

  if (node.nullable) {
    const inner = renderInputType(node.nullable, schema, scalars, seen, true);
    const nullable =
      inner === 'unknown' ? 'unknown' : `${wrapIfNeeded(inner)} | null`;
    return omitOuterUndefined ? nullable : `${nullable} | undefined`;
  }

  if (node.arrayOf) {
    const inner = renderInputType(node.arrayOf, schema, scalars, seen);
    return `${wrapIfNeeded(inner)}[]`;
  }

  if (node.oneOf) {
    /** @type {string[]} */
    const parts = [];
    for (const [key, variant] of Object.entries(node.oneOf).sort(([a], [b]) =>
      a.localeCompare(b)
    )) {
      /** @type {string | undefined} */
      let rendered;
      if (isEmptyResolve(variant) && typeof node.resolveType === 'function') {
        try {
          if (node.resolveType(key) === key) rendered = formatLiteral(key);
        } catch {
          // ignore
        }
      }

      rendered ??= renderInputType(variant, schema, scalars, seen);
      if (!parts.includes(rendered)) parts.push(rendered);
    }

    return parts.join(' | ') || 'never';
  }

  if (node.object) {
    if (isArray(node.object)) {
      return renderTupleInput(
        node.object,
        schema,
        scalars,
        seen,
        node.defaultType
      );
    }

    const entries = Object.entries(node.object).sort(([a], [b]) =>
      a.localeCompare(b)
    );
    const fields = entries.map(([key, field]) => {
      const optional = isOptionalInput(field);
      const rendered = renderInputType(field, schema, scalars, seen, optional);
      return `${formatKey(key)}${optional ? '?' : ''}: ${rendered}`;
    });

    if (node.defaultType) {
      const defaultRendered = renderInputType(
        node.defaultType,
        schema,
        scalars,
        seen
      );
      if (!fields.length) return `Record<string, ${defaultRendered}>`;

      return `{ ${fields.join('; ')} } & Record<string, ${defaultRendered}>`;
    }

    return fields.length ? `{ ${fields.join('; ')} }` : '{}';
  }

  if (typeof node.type === 'string' && node.type in scalars) {
    return resolveScalar(node.type, node, scalars) ?? 'unknown';
  }

  if (node.type) {
    return renderInputType(
      node.type,
      schema,
      scalars,
      seen,
      omitOuterUndefined
    );
  }

  return 'unknown';
};

/**
 * @param {any} node
 * @param {{ [K: string]: any }} schema
 * @param {{ [K: string]: ScalarRenderer }} scalars
 * @param {Set<string>} [seen]
 * @returns {string | null}
 */
const resolveScalarValue = (node, schema, scalars, seen = new Set()) => {
  if (typeof node === 'string') {
    if (node in scalars) return resolveScalar(node, schema[node], scalars);

    if (seen.has(node) || !(node in schema)) return null;

    return resolveScalarValue(
      schema[node],
      schema,
      scalars,
      new Set([...seen, node])
    );
  }

  if (!isRecord(node) || isArray(node)) return null;

  if (
    'optional' in node ||
    'nullable' in node ||
    'arrayOf' in node ||
    'oneOf' in node ||
    'object' in node
  ) {
    return null;
  }

  if (typeof node.type === 'string' && node.type in scalars) {
    return resolveScalar(node.type, node, scalars);
  }

  if (node.type) return resolveScalarValue(node.type, schema, scalars, seen);

  return 'unknown';
};

/**
 * @param {any} node
 * @param {{ [K: string]: any }} schema
 * @returns {boolean}
 */
const hasDirectInput = (node, schema) => {
  if (typeof node === 'string') {
    return node in schema ? hasDirectInput(schema[node], schema) : false;
  }

  if (!isRecord(node) || isArray(node)) return false;

  if (node.optional) return hasDirectInput(node.optional, schema);

  if (node.nullable) return hasDirectInput(node.nullable, schema);

  if (node.arrayOf) return hasDirectInput(node.arrayOf, schema);

  if (node.object || node.oneOf) return false;

  return node.input !== undefined;
};

/**
 * @param {any} node
 * @param {{ [K: string]: any }} schema
 * @param {{ [K: string]: ScalarRenderer }} scalars
 */
const renderInputProps = (node, schema, scalars) => {
  if (node.input === undefined) return [];

  const optional = isOptionalInput(node.input);
  const inputType = renderInputType(
    node.input,
    schema,
    scalars,
    new Set(),
    optional
  );
  return [`input: ${inputType}`, ...(!optional ? ['inputRequired: true'] : [])];
};

/**
 * @param {any} node
 * @param {{ [K: string]: any }} schema
 * @param {{ [K: string]: ScalarRenderer }} scalars
 * @param {string} [topLevelName]
 * @returns {string}
 */
const renderSchemaNode = (node, schema, scalars, topLevelName) => {
  if (topLevelName && topLevelName in scalars) {
    const inputProps = isRecord(node)
      ? renderInputProps(node, schema, scalars)
      : [];
    const props = [
      "kind: 'scalar'",
      `value: ${resolveScalar(topLevelName, node, scalars) ?? 'unknown'}`,
      ...inputProps
    ];
    return `{ ${props.join('; ')} }`;
  }

  if (typeof node === 'string') {
    return node in schema
      ? formatLiteral(node)
      : "{ kind: 'scalar'; value: unknown }";
  }

  if (isArray(node)) {
    const fields = node.map(
      (el, i) => `${i}: ${renderSchemaNode(el, schema, scalars)}`
    );
    return `{ kind: 'object'; fields: { ${fields.join('; ')} } }`;
  }

  if (!isRecord(node)) return "{ kind: 'scalar'; value: unknown }";

  if (node.optional) {
    return `{ kind: 'optional'; of: ${renderSchemaNode(node.optional, schema, scalars)} }`;
  }

  if (node.nullable) {
    return `{ kind: 'nullable'; of: ${renderSchemaNode(node.nullable, schema, scalars)} }`;
  }

  if (node.arrayOf) {
    return `{ kind: 'array'; of: ${renderSchemaNode(node.arrayOf, schema, scalars)} }`;
  }

  if (node.oneOf) {
    const variants = Object.entries(node.oneOf)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([k, v]) => `${formatKey(k)}: ${renderSchemaNode(v, schema, scalars)}`
      );
    return `{ kind: 'oneOf'; variants: { ${variants.join('; ')} } }`;
  }

  if (node.object) {
    const entries = isArray(node.object)
      ? node.object.map((v, i) => [`${i}`, v])
      : Object.entries(node.object).sort(([a], [b]) => a.localeCompare(b));
    const fields = entries.map(
      ([k, v]) => `${formatKey(k)}: ${renderSchemaNode(v, schema, scalars)}`
    );
    const props = [
      "kind: 'object'",
      `fields: { ${fields.join('; ')} }`,
      ...(node.defaultType
        ? [
            `defaultType: ${renderSchemaNode(node.defaultType, schema, scalars)}`
          ]
        : [])
    ];
    return `{ ${props.join('; ')} }`;
  }

  const inputProps = renderInputProps(node, schema, scalars);

  if (node.type === undefined) {
    const props = ["kind: 'scalar'", 'value: unknown', ...inputProps];
    return `{ ${props.join('; ')} }`;
  }

  const scalarValue = resolveScalarValue(node, schema, scalars);
  if (scalarValue !== null) {
    const props = ["kind: 'scalar'", `value: ${scalarValue}`, ...inputProps];
    return `{ ${props.join('; ')} }`;
  }

  if (!inputProps.length && !hasDirectInput(node.type, schema)) {
    return renderSchemaNode(node.type, schema, scalars);
  }

  if (
    isRecord(node.type) &&
    !isArray(node.type) &&
    node.type.object &&
    !isArray(node.type.object)
  ) {
    const fields = Object.entries(node.type.object)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([k, v]) => `${formatKey(k)}: ${renderSchemaNode(v, schema, scalars)}`
      );
    const props = [
      "kind: 'object'",
      `fields: { ${fields.join('; ')} }`,
      ...(node.type.defaultType
        ? [
            `defaultType: ${renderSchemaNode(node.type.defaultType, schema, scalars)}`
          ]
        : []),
      ...inputProps
    ];
    return `{ ${props.join('; ')} }`;
  }

  const props = [
    "kind: 'wrap'",
    `of: ${renderSchemaNode(node.type, schema, scalars)}`,
    ...inputProps
  ];
  return `{ ${props.join('; ')} }`;
};

/**
 * @param {{
 *   header?: string;
 *   scalars?: { [K: string]: ScalarRenderer };
 *   schema: Schema<any>;
 *   typeName?: string;
 * }} options
 */
export const getTypeScriptDefinition = ({
  header,
  scalars = {},
  schema,
  typeName = 'SchemaTypes'
}) => {
  const entries = Object.entries(schema)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([name, type]) =>
        `  ${formatKey(name)}: ${renderSchemaNode(type, schema, scalars, name)};`
    );

  return [
    ...(header ? [header, ''] : []),
    `export type ${typeName} = {`,
    ...entries,
    '};',
    ''
  ].join('\n');
};
