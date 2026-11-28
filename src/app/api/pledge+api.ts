import { handlePledge, liveDeps } from "@/features/supporters/api.server";

// POST { email, language, source, website }: the join form. See handlePledge.
export function POST(request: Request) {
  return handlePledge(request, liveDeps());
}
