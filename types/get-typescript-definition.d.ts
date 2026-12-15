export function getTypeScriptDefinition({ header, scalars, schema, typeName }: {
    header?: string;
    scalars?: {
        [K: string]: ScalarRenderer;
    };
    schema: Schema<any>;
    typeName?: string;
}): string;
export type ScalarRenderer = string | ((node: any, helpers: {
    formatLiteral: (value: unknown) => string;
}) => string | undefined);
import type { Schema } from '#types/index.js';
