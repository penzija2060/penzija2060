import "@/bootstrap";

import { recipeLoader } from "@/features/recipe/loader";

// The English twin of the recipe: the same screen, rendered in English because the URL is. Expo
// only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = recipeLoader;

export { default, generateMetadata } from "../../recept/index";
