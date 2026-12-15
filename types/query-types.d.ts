export type UntypedQuery = {
    _?: string;
    $?: any;
    _type?: { [K in keyof any]: never; };
} | {
    [K: string]: UntypedQuery;
};
export type DefaultRoot<S extends {
    [K: string]: any;
}> = "root" extends keyof S ? "root" : "Root" extends keyof S ? "Root" : keyof S;
export type IsAny<T> = 0 extends 1 & T ? true : false;
export type Simplify<T> = { [K in keyof T]: T[K]; } & {};
export type Deref<S extends {
    [K: string]: any;
}, Node> = Node extends keyof S ? S[Node] : Node;
export type PrevDepth = [never, 0, 1, 2, 3, 4, 5, 6, 7];
export type DeepReadonlyInput<T, Depth extends number = 5> = [Depth] extends [never] ? T : T extends readonly unknown[] ? { readonly [K in keyof T]: DeepReadonlyInput<T[K], PrevDepth[Depth]>; } : T extends Record<string, any> ? { readonly [K in keyof T]: DeepReadonlyInput<T[K], PrevDepth[Depth]>; } : T;
export type InputClause<S extends {
    [K: string]: any;
}, Node, IgnoreInput extends boolean = false> = IgnoreInput extends true ? {} : Deref<S, Node> extends {
    input: infer I;
    inputRequired: true;
} ? {
    $: DeepReadonlyInput<I>;
} : Deref<S, Node> extends {
    input: infer I;
} ? {
    $?: DeepReadonlyInput<I>;
} : {
    $?: never;
};
export type LooseNodeQuery<S extends {
    [K: string]: any;
}, Node, Seen extends keyof S = never, IgnoreInput extends boolean = false> = Node extends keyof S ? Node extends Seen ? InputClause<S, S[Node], IgnoreInput> & Record<string, any> : LooseNodeQuery<S, S[Node], Seen | Node, IgnoreInput> : Node extends {
    kind: "wrap";
    of: infer Of;
} ? InputClause<S, Node, IgnoreInput> & LooseNodeQuery<S, Of, Seen, true> : Node extends {
    kind: "nullable" | "optional" | "array";
    of: infer Of;
} ? LooseNodeQuery<S, Of, Seen, IgnoreInput> : Node extends {
    kind: "scalar";
} ? InputClause<S, Node, IgnoreInput> & {
    _type?: Record<string, never>;
} : Node extends {
    kind: "oneOf";
    variants: infer V extends Record<string, any>;
} ? InputClause<S, Node, IgnoreInput> & {
    _type?: Record<string, never>;
} & { [K in keyof V & string as `_on_${K}`]?: LooseNodeQuery<S, V[K], Seen>; } : Node extends {
    kind: "object";
    fields: infer F extends Record<string, any>;
} ? InputClause<S, Node, IgnoreInput> & {
    _type?: Record<string, never>;
} & { [K in keyof F]?: LooseNodeQuery<S, F[K], Seen>; } & {
    [alias: string]: any;
} : Record<string, any>;
export type AliasedFieldError<Fields extends Record<string, any>> = {
    _: keyof Fields & string;
};
export type ValidateAliasEntry<S extends {
    [K: string]: any;
}, Fields extends Record<string, any>, DefaultType, Entry, Depth extends number> = Entry extends {
    _: infer Target extends string;
} ? Target extends keyof Fields ? {
    _: Target;
} & ValidateNodeQuery<S, Fields[Target], Omit<Entry, "_">, false, PrevDepth[Depth]> : [DefaultType] extends [never] ? AliasedFieldError<Fields> : {
    _: Target;
} & ValidateNodeQuery<S, DefaultType, Omit<Entry, "_">, false, PrevDepth[Depth]> : [DefaultType] extends [never] ? AliasedFieldError<Fields> : ValidateNodeQuery<S, DefaultType, Entry, false, PrevDepth[Depth]>;
export type ValidateObjectEntries<S extends {
    [K: string]: any;
}, Fields extends Record<string, any>, DefaultType, Q, Depth extends number> = { [K in keyof Q]: K extends "$" | "_" ? Q[K] : K extends "_type" ? Record<string, never> : Q[K] extends {
    _: string;
} ? ValidateAliasEntry<S, Fields, DefaultType, Q[K], Depth> : K extends keyof Fields ? ValidateNodeQuery<S, Fields[K], Q[K], false, PrevDepth[Depth]> : ValidateAliasEntry<S, Fields, DefaultType, Q[K], Depth>; };
export type ValidateOneOfEntries<S extends {
    [K: string]: any;
}, Variants extends Record<string, any>, Q, Depth extends number> = { [K in keyof Q]: K extends "$" | "_" ? Q[K] : K extends "_type" ? Record<string, never> : K extends `_on_${infer V}` ? V extends keyof Variants ? ValidateNodeQuery<S, Variants[V], Q[K], false, PrevDepth[Depth]> : never : never; };
export type ValidateScalarEntries<Q> = { [K in keyof Q]: K extends "$" | "_" ? Q[K] : K extends "_type" ? Record<string, never> : never; };
export type ValidateNodeQuery<S extends {
    [K: string]: any;
}, Node, Q, IgnoreInput extends boolean = false, Depth extends number = 6> = IsAny<Q> extends true ? any : [Depth] extends [never] ? Q : Q extends unknown ? string extends keyof Q ? Q extends Record<string, infer V> ? IsAny<V> extends true ? Q : ValidateNodeQueryCore<S, Node, Q, IgnoreInput, Depth> : ValidateNodeQueryCore<S, Node, Q, IgnoreInput, Depth> : ValidateNodeQueryCore<S, Node, Q, IgnoreInput, Depth> : never;
export type ValidateNodeQueryCore<S extends {
    [K: string]: any;
}, Node, Q, IgnoreInput extends boolean, Depth extends number> = Deref<S, Node> extends {
    kind: "wrap";
    of: infer Of;
} ? InputClause<S, Deref<S, Node>, IgnoreInput> & ValidateNodeQuery<S, Of, Q, true, Depth> : Deref<S, Node> extends {
    kind: "nullable" | "optional" | "array";
    of: infer Of;
} ? ValidateNodeQuery<S, Of, Q, IgnoreInput, Depth> : Deref<S, Node> extends {
    kind: "scalar";
} ? InputClause<S, Deref<S, Node>, IgnoreInput> & ValidateScalarEntries<Q> : Deref<S, Node> extends {
    kind: "oneOf";
    variants: infer V extends Record<string, any>;
} ? InputClause<S, Deref<S, Node>, IgnoreInput> & ValidateOneOfEntries<S, V, Q, Depth> : Deref<S, Node> extends {
    kind: "object";
    fields: infer F extends Record<string, any>;
} ? InputClause<S, Deref<S, Node>, IgnoreInput> & ValidateObjectEntries<S, F, Deref<S, Node> extends {
    defaultType: infer D;
} ? D : never, Q, Depth> : Record<string, never>;
export type FieldResult<S extends {
    [K: string]: any;
}, Fields extends Record<string, any>, DefaultType, Key extends PropertyKey, Entry, Depth extends number> = Entry extends {
    _: infer Target extends string;
} ? Target extends keyof Fields ? InferNodeResult<S, Fields[Target], Omit<Entry, "_">, never, PrevDepth[Depth]> : [DefaultType] extends [never] ? unknown : InferNodeResult<S, DefaultType, Omit<Entry, "_">, never, PrevDepth[Depth]> : Key extends keyof Fields ? InferNodeResult<S, Fields[Key], Entry, never, PrevDepth[Depth]> : [DefaultType] extends [never] ? unknown : InferNodeResult<S, DefaultType, Entry, never, PrevDepth[Depth]>;
export type QueriedKeys<Q> = Exclude<keyof Q, "$" | "_" | "_type">;
export type ObjectResult<S extends {
    [K: string]: any;
}, Fields extends Record<string, any>, DefaultType, Q, Name extends string, Depth extends number> = Simplify<{ -readonly [K in QueriedKeys<Q>]: FieldResult<S, Fields, DefaultType, K, Q[K], Depth>; } & ("_type" extends keyof Q ? {
    _type: [Name] extends [never] ? string | null : Name;
} : [Name] extends [never] ? {} : [QueriedKeys<Q>] extends [never] ? {} : {
    _type: Name;
})>;
export type InferNodeResult<S extends {
    [K: string]: any;
}, Node, Q, Name extends string = never, Depth extends number = 6> = IsAny<Q> extends true ? any : [Depth] extends [never] ? unknown : Q extends unknown ? string extends keyof Q ? Q extends Record<string, infer V> ? IsAny<V> extends true ? any : InferNodeResultCore<S, Node, Q, Name, Depth> : InferNodeResultCore<S, Node, Q, Name, Depth> : InferNodeResultCore<S, Node, Q, Name, Depth> : never;
export type InferNodeResultCore<S extends {
    [K: string]: any;
}, Node, Q, Name extends string, Depth extends number> = Node extends keyof S ? InferNodeResult<S, S[Node], Q, Node & string, Depth> : Node extends {
    kind: "wrap";
    of: infer Of;
} ? InferNodeResult<S, Of, Q, Name, Depth> : Node extends {
    kind: "nullable";
    of: infer Of;
} ? InferNodeResult<S, Of, Q, Name, Depth> | null : Node extends {
    kind: "optional";
    of: infer Of;
} ? InferNodeResult<S, Of, Q, Name, Depth> | undefined : Node extends {
    kind: "array";
    of: infer Of;
} ? InferNodeResult<S, Of, Q, Name, Depth>[] : Node extends {
    kind: "scalar";
    value: infer V;
} ? V : Node extends {
    kind: "oneOf";
    variants: infer V extends Record<string, any>;
} ? { [K in keyof V & string]: `_on_${K}` extends keyof Q ? InferNodeResult<S, V[K], Q[`_on_${K}`], never, PrevDepth[Depth]> : Record<string, never>; }[keyof V & string] : Node extends {
    kind: "object";
    fields: infer F extends Record<string, any>;
} ? ObjectResult<S, F, Node extends {
    defaultType: infer D;
} ? D : never, Q, Name, Depth> : unknown;
export type TypedClient<S extends {
    [K: string]: any;
}, Client extends {
    execute: (options: any) => Promise<any>;
} = {
    execute: (options: {
        query: any;
    }) => Promise<any>;
}, Node = DefaultRoot<S>> = {
    cache: {
        [K: string]: any;
    };
    cacheExecute: <const Q extends LooseNodeQuery<S, Node>>(options: {
        key?: string;
        query: Q & ValidateNodeQuery<S, Node, NoInfer<Q>>;
    }) => InferNodeResult<S, Node, Q> | undefined;
    cacheUpdate: (options: {
        data: any;
    }) => TypedClient<S, Client, Node>;
    execute: <const Q extends LooseNodeQuery<S, Node>>(options: Omit<Parameters<Client["execute"]>[0], "query"> & {
        query: Q & ValidateNodeQuery<S, Node, NoInfer<Q>>;
    }) => Promise<InferNodeResult<S, Node, Q>>;
    update: <const Q extends LooseNodeQuery<S, Node>>(options: {
        data: any;
        query: Q & ValidateNodeQuery<S, Node, NoInfer<Q>>;
    }) => TypedClient<S, Client, Node>;
    watch: {
        (options: {
            data?: undefined;
            onChange: (data: {
                [K: string]: any;
            }) => void;
            query?: undefined;
        }): {
            data?: undefined;
            unwatch: () => boolean;
        };
        <const Q extends LooseNodeQuery<S, Node>>(options: {
            data?: InferNodeResult<S, Node, Q>;
            onChange: (data: InferNodeResult<S, Node, Q> | undefined) => void;
            query: Q & ValidateNodeQuery<S, Node, NoInfer<Q>>;
        }): {
            data: InferNodeResult<S, Node, Q> | undefined;
            unwatch: () => boolean;
        };
    };
};
