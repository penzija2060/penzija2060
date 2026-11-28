import type { en } from "./en";

type Widen<T> = T extends string ? string : { readonly [K in keyof T]: Widen<T[K]> };

export type Translation = Widen<typeof en>;
