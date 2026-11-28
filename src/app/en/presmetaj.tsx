import "@/bootstrap";

import { calculatorLoader } from "@/features/calculator/loader";

// The English twin of the calculator: the same screen, rendered in English because the URL is.
// Expo only sees a loader declared in the route file itself, so this one is declared here too.
export const loader = calculatorLoader;

export { default, generateMetadata } from "../presmetaj";
