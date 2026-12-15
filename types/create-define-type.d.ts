export function createDefineType<O extends TypeOptions = {}, Scalars extends {
    [K: string]: any;
} = {}>(): <const I extends SubType<O> | undefined = undefined>(definition: ResolveType<O, Scalars, I>) => SubType<O>;
import type { TypeOptions } from '#types/index.js';
import type { SubType } from '#types/index.js';
import type { ResolveType } from '#types/index.js';
