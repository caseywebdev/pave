export function validateSchema({ extensions, schema }: {
    extensions?: {
        [K: string]: any;
    };
    schema: Schema<any>;
}): any;
import type { Schema } from '#types/index.js';
