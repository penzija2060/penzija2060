import "@/bootstrap";

import { alliesLoader } from "@/features/allies/loader";

// The English twin of the allies page: the same screen, rendered in English because the URL is.
// Expo only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = alliesLoader;

export { default, generateMetadata } from "../sojuznici";
