import "@/bootstrap";

import { dobredojdeLoader } from "@/features/supporters/loader";

// The English twin: the same screen, rendered in English because the URL is. Expo only sees a
// loader declared in the route file itself, so this one is declared here too.
export const loader = dobredojdeLoader;

export { default, generateMetadata } from "../dobredojde";
