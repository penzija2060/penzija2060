import { handleUnsubscribe, liveDeps } from "@/features/supporters/api.server";

// POST { m }: the button on /odjavi. Deletes the pledge the manage token belongs to.
export function POST(request: Request) {
  return handleUnsubscribe(request, liveDeps());
}
