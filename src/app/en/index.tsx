import "@/bootstrap";

import { homeLoader } from "@/features/home/loader";

// The English twin of the home page: the same screen, rendered in English because the URL is.
// Expo only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = homeLoader;

export { default, generateMetadata } from "../index";
