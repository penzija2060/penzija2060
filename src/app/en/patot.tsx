import "@/bootstrap";

import { pathLoader } from "@/features/roadmap/loader";

// The English twin of the roadmap: the same screen, rendered in English because the URL is. Expo
// only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = pathLoader;

export { default, generateMetadata } from "../patot";
