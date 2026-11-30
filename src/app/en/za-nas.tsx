import "@/bootstrap";

import { aboutLoader } from "@/features/about/loader";

// The English twin of the about page: the same screen, rendered in English because the URL is.
// Expo only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = aboutLoader;

export { default, generateMetadata } from "../za-nas";
