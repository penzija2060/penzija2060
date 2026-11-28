import { handleConfirm, liveDeps } from "@/features/supporters/api.server";

// POST { t }: the button on /potvrdi. Only this request confirms a pledge.
export function POST(request: Request) {
  return handleConfirm(request, liveDeps());
}
