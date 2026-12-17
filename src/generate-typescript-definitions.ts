import type { Schema } from './index.ts';
import { isObject } from './is-object.ts';

const { Map, Number, Object, Set } = globalThis;

const { isArray } = Array;

const keyRegExp = /^(?:[A-Za-z_$][A-Za-z0-9_$]*|0|[1-9][0-9]*)$/;

type CodegenContext = {
  constantTypes: Set<string>;
  scalars: { [K: string]: string };
  schema: { [K: string]: any };
  schemaObjectNames: Map<object, string>;
};

const sortEntries = <T>(obj: { [K: string]: T }): [string, T][] =>
  Object.entries(obj).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

const escapeSingleQuoted = (value: string) =>
  value
    .replaceAll('\\', '\\\\')
    .replaceAll("'", "\\'")
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\r');

const formatKey = (key: string) =>
  keyRegExp.test(key) ? key : `'${escapeSingleQuoted(key)}'`;

const formatLiteral = (
  value: unknown,
  seen: Set<unknown> = new Set()
): string => {
  if (typeof value === 'string') return `'${escapeSingleQuoted(value)}'`;

  if (typeof value === 'number') {
    return Number.isFinite(value) ? `${value}` : 'number';
  }

  if (typeof value === 'boolean') return `${value}`;

  if (typeof value === 'bigint') return `${value}n`;

  if (value === null) return 'null';

  if (value === undefined) return 'undefined';

  if (isArray(value)) {
    if (seen.has(value)) return 'unknown';

    const nextSeen = new Set([...seen, value]);
    return `[${value.map(item => formatLiteral(item, nextSeen)).join(', ')}]`;
  }

  if (isObject(value)) {
    if (seen.has(value)) return 'unknown';

    const nextSeen = new Set([...seen, value]);
    const entries = sortEntries(value as { [K: string]: unknown });
    if (!entries.length) return '{}';

    return `{ ${entries
      .map(([k, v]) => `${formatKey(k)}: ${formatLiteral(v, nextSeen)}`)
      .join('; ')} }`;
  }

  return 'unknown';
};

const needsParens = (typeStr: string): boolean => {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < typeStr.length; ++i) {
    const ch = typeStr[i];
    if (inSingle) {
      if (ch === '\\') ++i;
      else if (ch === "'") inSingle = false;
      continue;
    }

    if (inDouble) {
      if (ch === '\\') ++i;
      else if (ch === '"') inDouble = false;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '(' || ch === '[' || ch === '{' || ch === '<') ++depth;
    else if (ch === ')' || ch === ']' || ch === '}' || ch === '>') {
      if (depth > 0) --depth;
    } else if (depth === 0) {
      if (ch === '|' || ch === '&' || ch === '?') return true;

      if (ch === '=' && typeStr[i + 1] === '>') return true;
    }
  }

  return false;
};

const wrapIfNeeded = (typeStr: string) =>
  needsParens(typeStr) ? `(${typeStr})` : typeStr;

const isOptionalInput = (
  node: unknown,
  schema: { [K: string]: any },
  seen: Set<unknown> = new Set()
): boolean => {
  if (seen.has(node)) return false;

  if (typeof node === 'string') {
    return node in schema
      ? isOptionalInput(schema[node], schema, new Set([...seen, node]))
      : false;
  }

  if (!isObject(node) || isArray(node)) return false;

  const record = node as { [K: string]: any };
  return (
    record.defaultValue !== undefined ||
    Boolean(record.optional) ||
    Boolean(record.nullable)
  );
};

const isEmptyResolve = (node: unknown) =>
  isObject(node) &&
  !isArray(node) &&
  !('optional' in node) &&
  !('nullable' in node) &&
  !('arrayOf' in node) &&
  !('oneOf' in node) &&
  !('object' in node) &&
  !('type' in node) &&
  !('resolve' in node) &&
  !('validate' in node);

const isConstantLiteralNode = (
  record: { [K: string]: any },
  ctx: CodegenContext
) =>
  typeof record.type === 'string' &&
  ctx.constantTypes.has(record.type) &&
  'typeInput' in record;

const resolveEnumVariantLiteral = (
  parent: { [K: string]: any },
  key: string,
  variant: unknown
): string | null => {
  if (isEmptyResolve(variant) && typeof parent.resolveType === 'function') {
    try {
      if (parent.resolveType(key) === key) return formatLiteral(key);
    } catch {}
  }

  return null;
};

const withDefaultUndefined = (
  rendered: string,
  hasDefault: boolean,
  omitOuterUndefined: boolean
) =>
  !hasDefault || omitOuterUndefined || rendered === 'unknown'
    ? rendered
    : `${wrapIfNeeded(rendered)} | undefined`;

const renderInputType = (
  node: unknown,
  ctx: CodegenContext,
  seenNames: Set<string> = new Set(),
  seenObjects: Set<object> = new Set(),
  omitOuterUndefined = false
): string => {
  if (node === undefined) return 'undefined';

  if (typeof node === 'string') {
    if (node in ctx.scalars) return ctx.scalars[node];

    if (seenNames.has(node)) return 'unknown';

    if (node in ctx.schema) {
      return renderInputType(
        ctx.schema[node],
        ctx,
        new Set([...seenNames, node]),
        seenObjects,
        omitOuterUndefined
      );
    }

    return 'unknown';
  }

  if (!isObject(node)) return 'unknown';

  if (seenObjects.has(node)) return 'unknown';

  const nextSeenObjects = new Set([...seenObjects, node]);

  if (isArray(node)) {
    return renderTupleInput(node, ctx, seenNames, nextSeenObjects);
  }

  const record = node as { [K: string]: any };
  const hasDefault = record.defaultValue !== undefined;

  if (record.optional) {
    const inner = renderInputType(
      record.optional,
      ctx,
      seenNames,
      nextSeenObjects,
      true
    );
    if (inner === 'unknown') return 'unknown';

    return omitOuterUndefined ? inner : `${wrapIfNeeded(inner)} | undefined`;
  }

  if (record.nullable) {
    const inner = renderInputType(
      record.nullable,
      ctx,
      seenNames,
      nextSeenObjects,
      true
    );
    if (inner === 'unknown') return 'unknown';

    const nullable = `${wrapIfNeeded(inner)} | null`;
    return omitOuterUndefined ? nullable : `${nullable} | undefined`;
  }

  if (record.arrayOf) {
    const inner = renderInputType(
      record.arrayOf,
      ctx,
      seenNames,
      nextSeenObjects
    );
    return withDefaultUndefined(
      `${wrapIfNeeded(inner)}[]`,
      hasDefault,
      omitOuterUndefined
    );
  }

  if (record.oneOf) {
    const parts: string[] = [];
    for (const [key, variant] of sortEntries(record.oneOf)) {
      const rendered =
        resolveEnumVariantLiteral(record, key, variant) ??
        renderInputType(variant, ctx, seenNames, nextSeenObjects);
      if (rendered === 'unknown') return 'unknown';

      if (!parts.includes(rendered)) parts.push(rendered);
    }

    return withDefaultUndefined(
      parts.join(' | ') || 'never',
      hasDefault,
      omitOuterUndefined
    );
  }

  if (record.object) {
    if (isArray(record.object)) {
      return withDefaultUndefined(
        renderTupleInput(
          record.object,
          ctx,
          seenNames,
          nextSeenObjects,
          record.defaultType
        ),
        hasDefault,
        omitOuterUndefined
      );
    }

    const entries = sortEntries(record.object);
    const fields = entries.map(([key, field]) => {
      const optional = isOptionalInput(field, ctx.schema);
      const rendered = renderInputType(
        field,
        ctx,
        seenNames,
        nextSeenObjects,
        optional
      );
      return `${formatKey(key)}${optional ? '?' : ''}: ${rendered}`;
    });

    let objectStr: string;
    if (record.defaultType) {
      const defaultRendered = renderInputType(
        record.defaultType,
        ctx,
        seenNames,
        nextSeenObjects
      );
      objectStr = fields.length
        ? `{ ${fields.join('; ')} } & { [K: string]: ${defaultRendered} }`
        : `{ [K: string]: ${defaultRendered} }`;
    } else {
      objectStr = fields.length ? `{ ${fields.join('; ')} }` : '{}';
    }

    return withDefaultUndefined(objectStr, hasDefault, omitOuterUndefined);
  }

  if (isConstantLiteralNode(record, ctx)) {
    return withDefaultUndefined(
      formatLiteral(record.typeInput),
      hasDefault,
      omitOuterUndefined
    );
  }

  if (record.type) {
    return withDefaultUndefined(
      renderInputType(
        record.type,
        ctx,
        seenNames,
        nextSeenObjects,
        omitOuterUndefined || hasDefault
      ),
      hasDefault,
      omitOuterUndefined
    );
  }

  return 'unknown';
};

const renderTupleInput = (
  elements: unknown[],
  ctx: CodegenContext,
  seenNames: Set<string>,
  seenObjects: Set<object>,
  defaultType?: unknown
): string => {
  let firstOptionalIndex = elements.length;
  if (!defaultType) {
    for (let i = elements.length - 1; i >= 0; --i) {
      if (isOptionalInput(elements[i], ctx.schema)) firstOptionalIndex = i;
      else break;
    }
  }

  const parts = elements.map((el, i) => {
    const isOpt = i >= firstOptionalIndex;
    const rendered = renderInputType(el, ctx, seenNames, seenObjects, isOpt);
    return isOpt ? `${wrapIfNeeded(rendered)}?` : rendered;
  });

  if (defaultType) {
    const rest = renderInputType(defaultType, ctx, seenNames, seenObjects);
    parts.push(`...${wrapIfNeeded(rest)}[]`);
  }

  return `[${parts.join(', ')}]`;
};

const resolveScalarValue = (
  node: unknown,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set()
): string | null => {
  if (seen.has(node)) return null;

  if (typeof node === 'string') {
    if (node in ctx.scalars) return ctx.scalars[node];

    if (!(node in ctx.schema)) return null;

    return resolveScalarValue(ctx.schema[node], ctx, new Set([...seen, node]));
  }

  if (!isObject(node) || isArray(node)) return null;

  const namedRef = ctx.schemaObjectNames.get(node);
  if (namedRef && namedRef in ctx.scalars) return ctx.scalars[namedRef];

  const record = node as { [K: string]: any };

  if (
    record.optional ||
    record.nullable ||
    record.arrayOf ||
    record.oneOf ||
    record.object
  ) {
    return null;
  }

  if (isConstantLiteralNode(record, ctx)) {
    return formatLiteral(record.typeInput);
  }

  if (record.type) {
    return resolveScalarValue(record.type, ctx, new Set([...seen, node]));
  }

  return 'unknown';
};

const hasDirectInput = (
  node: unknown,
  schema: { [K: string]: any },
  seen: Set<unknown> = new Set()
): boolean => {
  if (seen.has(node)) return false;

  const nextSeen = new Set([...seen, node]);

  if (typeof node === 'string') {
    return node in schema
      ? hasDirectInput(schema[node], schema, nextSeen)
      : false;
  }

  if (!isObject(node) || isArray(node)) return false;

  const record = node as { [K: string]: any };

  if (record.optional) return hasDirectInput(record.optional, schema, nextSeen);

  if (record.nullable) return hasDirectInput(record.nullable, schema, nextSeen);

  if (record.arrayOf) return hasDirectInput(record.arrayOf, schema, nextSeen);

  if (record.object || record.oneOf) return false;

  return record.input !== undefined;
};

const renderInputProps = (
  record: { [K: string]: any },
  ctx: CodegenContext
): string[] => {
  if (record.input === undefined) return [];

  const optional = isOptionalInput(record.input, ctx.schema);
  const inputType = renderInputType(
    record.input,
    ctx,
    new Set(),
    new Set(),
    optional
  );
  return [`input: ${inputType}`, ...(!optional ? ['inputRequired: true'] : [])];
};

const renderSchemaNode = (
  node: unknown,
  ctx: CodegenContext,
  seenObjects: Set<object> = new Set(),
  topLevelName?: string
): string => {
  if (topLevelName && topLevelName in ctx.scalars) {
    const inputProps =
      isObject(node) && !isArray(node)
        ? renderInputProps(node as { [K: string]: any }, ctx)
        : [];
    const props = [
      `kind: 'scalar'`,
      `value: ${ctx.scalars[topLevelName]}`,
      ...inputProps
    ];
    return `{ ${props.join('; ')} }`;
  }

  if (typeof node === 'string') {
    if (node in ctx.schema) return formatLiteral(node);

    if (node in ctx.scalars) {
      return `{ kind: 'scalar'; value: ${ctx.scalars[node]} }`;
    }

    return `{ kind: 'scalar'; value: unknown }`;
  }

  if (!isObject(node)) return `{ kind: 'scalar'; value: unknown }`;

  if (!topLevelName) {
    const namedRef = ctx.schemaObjectNames.get(node);
    if (namedRef) return formatLiteral(namedRef);
  }

  if (seenObjects.has(node)) return `{ kind: 'scalar'; value: unknown }`;

  const nextSeenObjects = new Set([...seenObjects, node]);

  if (isArray(node)) {
    const fields = node.map(
      (el, i) => `${i}: ${renderSchemaNode(el, ctx, nextSeenObjects)}`
    );
    return fields.length
      ? `{ kind: 'object'; fields: { ${fields.join('; ')} } }`
      : `{ kind: 'object'; fields: {} }`;
  }

  const record = node as { [K: string]: any };

  if (record.optional) {
    return `{ kind: 'optional'; of: ${renderSchemaNode(record.optional, ctx, nextSeenObjects)} }`;
  }

  if (record.nullable) {
    const inner = renderSchemaNode(record.nullable, ctx, nextSeenObjects);
    if (inner === `{ kind: 'scalar'; value: unknown }`) return inner;

    return `{ kind: 'nullable'; of: ${inner} }`;
  }

  if (record.arrayOf) {
    return `{ kind: 'array'; of: ${renderSchemaNode(record.arrayOf, ctx, nextSeenObjects)} }`;
  }

  if (record.oneOf) {
    const variants = sortEntries(record.oneOf).map(([k, v]) => {
      const enumLiteral = resolveEnumVariantLiteral(record, k, v);
      const rendered = enumLiteral
        ? `{ kind: 'scalar'; value: ${enumLiteral} }`
        : renderSchemaNode(v, ctx, nextSeenObjects);
      return `${formatKey(k)}: ${rendered}`;
    });
    return variants.length
      ? `{ kind: 'oneOf'; variants: { ${variants.join('; ')} } }`
      : `{ kind: 'oneOf'; variants: {} }`;
  }

  if (record.object) {
    const entries = isArray(record.object)
      ? record.object.map((v: unknown, i: number) => [`${i}`, v] as const)
      : sortEntries(record.object);
    const fields = entries.map(
      ([k, v]) =>
        `${formatKey(k)}: ${renderSchemaNode(v, ctx, nextSeenObjects)}`
    );
    const props = [
      `kind: 'object'`,
      fields.length ? `fields: { ${fields.join('; ')} }` : 'fields: {}',
      ...(record.defaultType
        ? [
            `defaultType: ${renderSchemaNode(record.defaultType, ctx, nextSeenObjects)}`
          ]
        : [])
    ];
    return `{ ${props.join('; ')} }`;
  }

  const inputProps = renderInputProps(record, ctx);

  if (record.type === undefined) {
    const props = [`kind: 'scalar'`, 'value: unknown', ...inputProps];
    return `{ ${props.join('; ')} }`;
  }

  const scalarValue = resolveScalarValue(record.type, ctx);
  if (scalarValue !== null) {
    const props = [`kind: 'scalar'`, `value: ${scalarValue}`, ...inputProps];
    return `{ ${props.join('; ')} }`;
  }

  if (!inputProps.length && !hasDirectInput(record.type, ctx.schema)) {
    return renderSchemaNode(record.type, ctx, nextSeenObjects);
  }

  if (
    isObject(record.type) &&
    !ctx.schemaObjectNames.has(record.type) &&
    (isArray(record.type) || (record.type as { [K: string]: any }).object)
  ) {
    const innerRecord = isArray(record.type)
      ? { object: record.type }
      : (record.type as { [K: string]: any });
    const entries = isArray(innerRecord.object)
      ? innerRecord.object.map((v: unknown, i: number) => [`${i}`, v] as const)
      : sortEntries(innerRecord.object);
    const fields = entries.map(
      ([k, v]) =>
        `${formatKey(k)}: ${renderSchemaNode(v, ctx, nextSeenObjects)}`
    );
    const props = [
      `kind: 'object'`,
      fields.length ? `fields: { ${fields.join('; ')} }` : 'fields: {}',
      ...(innerRecord.defaultType
        ? [
            `defaultType: ${renderSchemaNode(innerRecord.defaultType, ctx, nextSeenObjects)}`
          ]
        : []),
      ...inputProps
    ];
    return `{ ${props.join('; ')} }`;
  }

  const props = [
    `kind: 'wrap'`,
    `of: ${renderSchemaNode(record.type, ctx, nextSeenObjects)}`,
    ...inputProps
  ];
  return `{ ${props.join('; ')} }`;
};

export const generateTypeScriptDefinitions = ({
  constantTypes = ['constant'],
  header,
  scalars = {},
  schema,
  typeName = 'PaveSchemaTypes'
}: {
  constantTypes?: string[];
  header?: string;
  scalars?: { [K: string]: string };
  schema: Schema<any>;
  typeName?: string;
}): string => {
  const schemaRecord = schema as { [K: string]: any };
  const schemaObjectNames = new Map<object, string>();
  const sortedSchemaEntries = sortEntries(schemaRecord);
  for (const [name, type] of sortedSchemaEntries) {
    if (isObject(type) && !schemaObjectNames.has(type)) {
      schemaObjectNames.set(type, name);
    }
  }

  const ctx: CodegenContext = {
    constantTypes: new Set(constantTypes),
    scalars,
    schema: schemaRecord,
    schemaObjectNames
  };

  const entries = sortedSchemaEntries.map(
    ([name, type]) =>
      `  ${formatKey(name)}: ${renderSchemaNode(type, ctx, new Set(), name)};`
  );

  const body = entries.length
    ? [`export type ${typeName} = {`, ...entries, '};'].join('\n')
    : `export type ${typeName} = {};`;

  const trimmedHeader = header?.trim();
  return trimmedHeader ? `${trimmedHeader}\n\n${body}\n` : `${body}\n`;
};
