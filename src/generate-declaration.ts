import type { Schema } from './index.ts';
import { isObject } from './is-object.ts';

const { Map, Object, Set } = globalThis;

const { isArray } = Array;

const keyRegExp = /^(?:[A-Za-z_$][A-Za-z0-9_$]*|0|[1-9][0-9]*)$/;

const prefixOperatorRegExp = /^(?:readonly|keyof|typeof|infer|unique)\b/;

const leafType = '{ [K: string]: never }';

const schemaStructuralKeys = [
  'arrayOf',
  'input',
  'nullable',
  'object',
  'oneOf',
  'optional',
  'resolve',
  'tsType',
  'type',
  'validate'
];

type CodegenContext = {
  imports: Map<string, Set<string>>;
  namedHasInput: Set<string>;
  scalarNames: Set<string>;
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

const formatStringLiteral = (value: string) => `'${escapeSingleQuoted(value)}'`;

const needsParens = (typeStr: string): boolean => {
  let depth = 0;
  let quote: string | null = null;
  let escaped = false;
  for (let i = 0; i < typeStr.length; ++i) {
    const ch = typeStr[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }

    if (ch === '(' || ch === '{' || ch === '[' || ch === '<') {
      ++depth;
      continue;
    }

    if (ch === ')' || ch === '}' || ch === ']' || ch === '>') {
      --depth;
      continue;
    }

    if (depth === 0 && (ch === '|' || ch === '&')) return true;
  }

  return prefixOperatorRegExp.test(typeStr.trimStart());
};

const wrapType = (typeStr: string) =>
  needsParens(typeStr) ? `(${typeStr})` : typeStr;

const schemaRef = (name: string) =>
  `GeneratedSchema[${formatStringLiteral(name)}]`;

const queryRef = (name: string) =>
  `GeneratedQuery[${formatStringLiteral(name)}]`;

const resolveTsType = (
  tsType: any,
  input: unknown,
  ctx: CodegenContext
): string => {
  const resolved = typeof tsType === 'function' ? tsType({ input }) : tsType;
  if (resolved == null) return 'unknown';

  if (isArray(resolved)) {
    const [type, source] = resolved;
    if (typeof type !== 'string') return 'unknown';

    if (typeof source === 'string') {
      let names = ctx.imports.get(source);
      if (!names) ctx.imports.set(source, (names = new Set()));
      names.add(type);
    }

    return type;
  }

  return typeof resolved === 'string' ? resolved : 'unknown';
};

const isEmptyResolveNode = (node: any): boolean => {
  if (!isObject(node) || isArray(node)) return false;

  const obj = node as { [K: string]: any };
  return !schemaStructuralKeys.some(key => obj[key] !== undefined);
};

const isEnumOneOf = (variants: { [K: string]: any }): boolean => {
  const entries = Object.entries(variants);
  return (
    entries.length > 0 &&
    entries.every(([, variant]) => isEmptyResolveNode(variant))
  );
};

const isOptionalInput = (
  node: any,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set()
): boolean => {
  if (node == null) return true;

  if (typeof node === 'string') {
    if (seen.has(node) || !ctx.schema[node]) return false;

    return isOptionalInput(ctx.schema[node], ctx, new Set([...seen, node]));
  }

  if (!isObject(node) || isArray(node)) return false;

  const obj = node as { [K: string]: any };
  if (obj.defaultValue !== undefined || obj.optional || obj.nullable) {
    return true;
  }

  if (obj.type !== undefined) {
    if (seen.has(obj)) return false;

    return isOptionalInput(obj.type, ctx, new Set([...seen, obj]));
  }

  return false;
};

const hasOwnInput = (
  node: any,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set()
): boolean => {
  if (node == null) return false;

  if (typeof node === 'string') {
    if (seen.has(node) || !ctx.schema[node]) return false;

    return hasOwnInput(ctx.schema[node], ctx, new Set([...seen, node]));
  }

  if (!isObject(node) || isArray(node)) return false;

  const obj = node as { [K: string]: any };
  if (seen.has(obj)) return false;

  const nextSeen = new Set([...seen, obj]);
  if (obj.optional) return hasOwnInput(obj.optional, ctx, nextSeen);

  if (obj.nullable) return hasOwnInput(obj.nullable, ctx, nextSeen);

  if (obj.arrayOf) return hasOwnInput(obj.arrayOf, ctx, nextSeen);

  if (obj.oneOf || obj.object) return false;

  return obj.input !== undefined;
};

const isScalarNode = (
  node: any,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set()
): boolean => {
  if (node == null) return true;

  if (typeof node === 'string') {
    if (seen.has(node) || !ctx.schema[node]) return true;

    return isScalarNode(ctx.schema[node], ctx, new Set([...seen, node]));
  }

  if (isArray(node)) return false;

  if (!isObject(node)) return true;

  const obj = node as { [K: string]: any };
  if (obj.tsType !== undefined) return true;

  if (seen.has(obj)) return false;

  const nextSeen = new Set([...seen, obj]);
  if (obj.optional) return isScalarNode(obj.optional, ctx, nextSeen);

  if (obj.nullable) return isScalarNode(obj.nullable, ctx, nextSeen);

  if (obj.arrayOf || obj.object) return false;

  if (obj.oneOf) return isEnumOneOf(obj.oneOf);

  if (obj.type !== undefined) return isScalarNode(obj.type, ctx, nextSeen);

  return true;
};

const formatInputType = (
  node: any,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set(),
  input?: unknown
): string => {
  if (node == null) return 'unknown';

  if (typeof node === 'string') {
    if (seen.has(node) || !ctx.schema[node]) return 'unknown';

    return formatInputType(
      ctx.schema[node],
      ctx,
      new Set([...seen, node]),
      input
    );
  }

  if (isArray(node)) {
    if (seen.has(node)) return 'unknown';

    const nextSeen = new Set([...seen, node]);
    const tuple = node as any[];
    let firstOptional = tuple.length;
    while (
      firstOptional > 0 &&
      isOptionalInput(tuple[firstOptional - 1], ctx)
    ) {
      --firstOptional;
    }

    const items = tuple.map((item, i) => {
      const formatted = formatInputType(item, ctx, nextSeen);
      return i >= firstOptional ? `${wrapType(formatted)}?` : formatted;
    });
    return `[${items.join(', ')}]`;
  }

  if (!isObject(node)) return 'unknown';

  if (seen.has(node)) return 'unknown';

  const nextSeen = new Set([...seen, node]);
  const obj = node as { [K: string]: any };

  if (obj.tsType !== undefined) return resolveTsType(obj.tsType, input, ctx);

  if (obj.optional) {
    const inner = formatInputType(obj.optional, ctx, nextSeen);
    return inner === 'unknown' ? 'unknown' : `${wrapType(inner)} | undefined`;
  }

  if (obj.nullable) {
    const inner = formatInputType(obj.nullable, ctx, nextSeen);
    return inner === 'unknown'
      ? 'unknown'
      : `${wrapType(inner)} | null | undefined`;
  }

  if (obj.arrayOf) {
    const item = formatInputType(obj.arrayOf, ctx, nextSeen);
    return `${wrapType(item)}[]`;
  }

  if (obj.oneOf) {
    if (isEnumOneOf(obj.oneOf)) {
      return sortEntries(obj.oneOf)
        .map(([k]) => formatStringLiteral(k))
        .join(' | ');
    }

    const variants = sortEntries(obj.oneOf).map(([, variant]) =>
      formatInputType(variant, ctx, nextSeen)
    );
    return variants.length ? variants.join(' | ') : 'never';
  }

  if (obj.object) {
    if (isArray(obj.object)) {
      if (obj.defaultType !== undefined) {
        const items = (obj.object as any[]).map(item =>
          formatInputType(item, ctx, nextSeen)
        );
        const rest = formatInputType(obj.defaultType, ctx, nextSeen);
        return `[${[...items, `...${wrapType(rest)}[]`].join(', ')}]`;
      }

      return formatInputType(obj.object, ctx, nextSeen);
    }

    const fieldEntries = sortEntries(obj.object);
    const defaultStr =
      obj.defaultType !== undefined
        ? formatInputType(obj.defaultType, ctx, nextSeen)
        : undefined;

    if (!fieldEntries.length) {
      return defaultStr !== undefined ? `{ [K: string]: ${defaultStr} }` : '{}';
    }

    const props: string[] = [];
    const valueTypes: string[] = [];
    for (const [key, fieldType] of fieldEntries) {
      const optional = isOptionalInput(fieldType, ctx);
      const formatted = formatInputType(fieldType, ctx, nextSeen);
      props.push(`${formatKey(key)}${optional ? '?' : ''}: ${formatted}`);
      valueTypes.push(formatted);
    }

    const objLiteral = `{ ${props.join('; ')} }`;
    if (defaultStr !== undefined) {
      const indexType = [...new Set([defaultStr, ...valueTypes])].join(' | ');
      return `${objLiteral} & { [K: string]: ${indexType} }`;
    }

    return objLiteral;
  }

  if (obj.type !== undefined) {
    return formatInputType(obj.type, ctx, nextSeen, obj.typeInput);
  }

  return 'unknown';
};

const formatModelObject = (
  objectMap: { [K: string]: any },
  defaultType: any,
  namedType: string | undefined,
  ctx: CodegenContext,
  seen: Set<unknown>
): string => {
  const entries = sortEntries(objectMap);
  const props: string[] = [];
  const valueTypes: string[] = [];

  if (namedType !== undefined) {
    props.push(`_type: ${formatStringLiteral(namedType)}`);
    valueTypes.push(formatStringLiteral(namedType));
  }

  for (const [key, fieldType] of entries) {
    const formatted = formatModelType(fieldType, ctx, seen);
    props.push(`${formatKey(key)}: ${formatted}`);
    valueTypes.push(formatted);
  }

  if (defaultType !== undefined) {
    const defaultStr = formatModelType(defaultType, ctx, seen);
    const indexType = [...new Set([defaultStr, ...valueTypes])].join(' | ');
    props.push(`[K: string]: ${indexType}`);
  }

  return props.length ? `{ ${props.join('; ')} }` : '{}';
};

const formatModelType = (
  node: any,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set(),
  namedType?: string,
  input?: unknown
): string => {
  if (node == null) return 'unknown';

  if (typeof node === 'string') {
    if (node in ctx.schema && !ctx.scalarNames.has(node)) {
      return schemaRef(node);
    }

    if (seen.has(node) || !ctx.schema[node]) return 'unknown';

    return formatModelType(
      ctx.schema[node],
      ctx,
      new Set([...seen, node]),
      node,
      input
    );
  }

  if (isObject(node) && !isArray(node) && namedType === undefined) {
    const schemaName = ctx.schemaObjectNames.get(node);
    if (schemaName && !ctx.scalarNames.has(schemaName)) {
      return schemaRef(schemaName);
    }
  }

  if (isArray(node)) {
    if (seen.has(node)) return 'unknown';

    const nextSeen = new Set([...seen, node]);
    return `[${node.map(item => formatModelType(item, ctx, nextSeen)).join(', ')}]`;
  }

  if (!isObject(node)) return 'unknown';

  if (seen.has(node)) return 'unknown';

  const nextSeen = new Set([...seen, node]);
  const obj = node as { [K: string]: any };

  if (obj.tsType !== undefined) return resolveTsType(obj.tsType, input, ctx);

  if (obj.optional) {
    const inner = formatModelType(obj.optional, ctx, nextSeen);
    return inner === 'unknown' ? 'unknown' : `${wrapType(inner)} | undefined`;
  }

  if (obj.nullable) {
    const inner = formatModelType(obj.nullable, ctx, nextSeen);
    return inner === 'unknown' ? 'unknown' : `${wrapType(inner)} | null`;
  }

  if (obj.arrayOf) {
    const item = formatModelType(obj.arrayOf, ctx, nextSeen);
    return `${wrapType(item)}[]`;
  }

  if (obj.oneOf) {
    if (isEnumOneOf(obj.oneOf)) {
      return sortEntries(obj.oneOf)
        .map(([k]) => formatStringLiteral(k))
        .join(' | ');
    }

    const entries = sortEntries(obj.oneOf);
    if (!entries.length) return 'never';

    const props = entries.map(
      ([k, variant]) =>
        `${formatKey(`_on_${k}`)}: ${formatModelType(variant, ctx, nextSeen)}`
    );
    return `{ ${props.join('; ')} }`;
  }

  if (obj.object) {
    if (isArray(obj.object)) {
      const items = (obj.object as any[]).map(item =>
        formatModelType(item, ctx, nextSeen)
      );
      if (obj.defaultType !== undefined) {
        const rest = formatModelType(obj.defaultType, ctx, nextSeen);
        items.push(`...${wrapType(rest)}[]`);
      }

      return `[${items.join(', ')}]`;
    }

    return formatModelObject(
      obj.object,
      obj.defaultType,
      namedType,
      ctx,
      nextSeen
    );
  }

  if (obj.type !== undefined) {
    return formatModelType(obj.type, ctx, nextSeen, namedType, obj.typeInput);
  }

  return 'unknown';
};

const formatQueryFields = (props: string[], inputProp: string | undefined) => {
  const allProps = inputProp ? [inputProp, ...props] : props;
  return allProps.length ? `{ ${allProps.join('; ')} }` : '{}';
};

const formatNamedQueryRef = (
  name: string,
  outerInputProp: string | undefined,
  stripInnerInput: boolean,
  ctx: CodegenContext
) => {
  if (ctx.scalarNames.has(name)) {
    if (outerInputProp) return `{ ${outerInputProp} }`;

    if (stripInnerInput) return leafType;

    return ctx.namedHasInput.has(name) ? queryRef(name) : leafType;
  }

  const ref = queryRef(name);
  const shouldStrip =
    (stripInnerInput || outerInputProp !== undefined) &&
    ctx.namedHasInput.has(name);
  const base = shouldStrip ? `Omit<${ref}, '$'>` : ref;
  return outerInputProp ? `{ ${outerInputProp} } & ${base}` : base;
};

const formatQueryType = (
  node: any,
  ctx: CodegenContext,
  seen: Set<unknown> = new Set(),
  namedType?: string,
  outerInputProp?: string,
  stripInnerInput = false
): string => {
  if (node == null) {
    return outerInputProp ? `{ ${outerInputProp} }` : leafType;
  }

  if (typeof node === 'string') {
    if (node in ctx.schema) {
      return formatNamedQueryRef(node, outerInputProp, stripInnerInput, ctx);
    }

    return outerInputProp ? `{ ${outerInputProp} }` : leafType;
  }

  if (isObject(node) && !isArray(node) && namedType === undefined) {
    const schemaName = ctx.schemaObjectNames.get(node);
    if (schemaName) {
      return formatNamedQueryRef(
        schemaName,
        outerInputProp,
        stripInnerInput,
        ctx
      );
    }
  }

  if (isArray(node)) {
    return outerInputProp ? `{ ${outerInputProp} }` : leafType;
  }

  if (!isObject(node)) {
    return outerInputProp ? `{ ${outerInputProp} }` : leafType;
  }

  if (seen.has(node)) {
    return outerInputProp ? `{ ${outerInputProp} }` : leafType;
  }

  const nextSeen = new Set([...seen, node]);
  const obj = node as { [K: string]: any };

  const hasExplicitInput = obj.input !== undefined;
  let nextInputProp = outerInputProp;
  if (outerInputProp === undefined && !stripInnerInput && hasExplicitInput) {
    const inputTypeStr = formatInputType(obj.input, ctx);
    const required = !isOptionalInput(obj.input, ctx);
    nextInputProp = `$${required ? '' : '?'}: ${inputTypeStr}`;
  }

  if (obj.tsType !== undefined) {
    return nextInputProp ? `{ ${nextInputProp} }` : leafType;
  }

  if (obj.optional) {
    return formatQueryType(
      obj.optional,
      ctx,
      nextSeen,
      undefined,
      nextInputProp,
      stripInnerInput
    );
  }

  if (obj.nullable) {
    return formatQueryType(
      obj.nullable,
      ctx,
      nextSeen,
      undefined,
      nextInputProp,
      stripInnerInput
    );
  }

  if (obj.arrayOf) {
    return formatQueryType(
      obj.arrayOf,
      ctx,
      nextSeen,
      undefined,
      nextInputProp,
      stripInnerInput
    );
  }

  if (obj.oneOf) {
    if (isEnumOneOf(obj.oneOf)) {
      return nextInputProp ? `{ ${nextInputProp} }` : leafType;
    }

    const props: string[] = [`_type?: ${leafType}`];
    for (const [k, variant] of sortEntries(obj.oneOf)) {
      props.push(
        `${formatKey(`_on_${k}`)}?: ${formatQueryType(variant, ctx, nextSeen)}`
      );
    }

    return formatQueryFields(props, nextInputProp);
  }

  if (obj.object) {
    if (isArray(obj.object)) {
      return nextInputProp ? `{ ${nextInputProp} }` : leafType;
    }

    const props: string[] = [];
    const fieldTypes: string[] = [];

    if (namedType !== undefined) {
      props.push(`_type?: ${leafType}`);
      fieldTypes.push(leafType);
    }

    for (const [key, fieldType] of sortEntries(obj.object)) {
      const formatted = formatQueryType(fieldType, ctx, nextSeen);
      props.push(`${formatKey(key)}?: ${formatted}`);
      fieldTypes.push(formatted);
    }

    if (obj.defaultType !== undefined) {
      const defaultStr = formatQueryType(obj.defaultType, ctx, nextSeen);
      const indexTypes = [defaultStr, ...fieldTypes];
      if (nextInputProp) indexTypes.push('any');
      const indexType = [...new Set(indexTypes)].join(' | ');
      props.push(`[K: string]: ${indexType} | undefined`);
    }

    return formatQueryFields(props, nextInputProp);
  }

  const isWrapper =
    hasExplicitInput ||
    obj.resolve !== undefined ||
    obj.type !== undefined ||
    obj.typeInput !== undefined ||
    obj.validate !== undefined;

  if (obj.type !== undefined) {
    return formatQueryType(
      obj.type,
      ctx,
      nextSeen,
      namedType,
      nextInputProp,
      stripInnerInput || isWrapper
    );
  }

  return nextInputProp ? `{ ${nextInputProp} }` : leafType;
};

export const generateDeclaration = ({
  schema
}: {
  schema: Schema<any>;
}): string => {
  const schemaRecord = schema as { [K: string]: any };
  const sortedTypes = sortEntries(schemaRecord);
  const schemaObjectNames = new Map<object, string>();
  for (const [name, def] of sortedTypes) {
    if (isObject(def) && !schemaObjectNames.has(def)) {
      schemaObjectNames.set(def, name);
    }
  }

  const ctx: CodegenContext = {
    imports: new Map(),
    namedHasInput: new Set(),
    scalarNames: new Set(),
    schema: schemaRecord,
    schemaObjectNames
  };

  for (const [name, def] of sortedTypes) {
    if (isScalarNode(def, ctx)) ctx.scalarNames.add(name);
    if (hasOwnInput(def, ctx)) ctx.namedHasInput.add(name);
  }

  const schemaEntries: string[] = [];
  const queryEntries: string[] = [];

  for (const [name, def] of sortedTypes) {
    const key = formatKey(name);
    schemaEntries.push(
      `${key}: ${formatModelType(def, ctx, new Set([name]), name)}`
    );
    queryEntries.push(
      `${key}: ${formatQueryType(def, ctx, new Set([name]), name)}`
    );
  }

  const importLines = [...ctx.imports.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(
      ([source, names]) =>
        `import type { ${[...names].sort().join(', ')} } from '${escapeSingleQuoted(source)}';`
    );

  const lines: string[] = [
    ...importLines,
    schemaEntries.length
      ? `export type GeneratedSchema = { ${schemaEntries.join('; ')} };`
      : 'export type GeneratedSchema = {};',
    queryEntries.length
      ? `export type GeneratedQuery = { ${queryEntries.join('; ')} };`
      : 'export type GeneratedQuery = {};'
  ];

  return `${lines.join('\n')}\n`;
};
