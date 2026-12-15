/** @import {ResolveType, SubType, TypeOptions} from '#src/index.js'; */

/**
 * @template {TypeOptions} [O={}] Default is `{}`
 * @template {{ [K: string]: any }} [Scalars={}] Default is `{}`
 * @returns {<const I extends SubType<O> | undefined = undefined>(
 *   definition: ResolveType<O, Scalars, I>
 * ) => SubType<O>}
 */
export const createDefineType = () => definition => definition;
