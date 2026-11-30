import "@/bootstrap";

import { mpsLoader } from "@/features/mps/loader";

// The English twin of the MPs page: the same screen, rendered in English because the URL is.
// Expo only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = mpsLoader;

export { default, generateMetadata } from "../pratenici";
