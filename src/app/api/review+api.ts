import { reviewRoute } from "@/features/review/api.server";

// POST { action: "login" | "logout" | "decideEndorsement" | "setRoadmap" | "setMpPosition" |
// "recordLetter", … }: the review page's only endpoint. See handleReview.
export const POST = reviewRoute;
