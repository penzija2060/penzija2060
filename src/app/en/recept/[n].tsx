import "@/bootstrap";

import { stepLoader } from "@/features/recipe/loader";

// The English twin of a step page: the same screen, rendered in English because the URL is. Expo
// only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = stepLoader;

export { default, generateMetadata } from "../../recept/[n]";
