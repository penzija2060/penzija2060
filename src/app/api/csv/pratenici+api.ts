import { handleMpsCsv } from "@/features/mps/csv.server";

// GET ?partija=<party>: the MPs table as a CSV download. See handleMpsCsv.
export function GET(request: Request) {
  return handleMpsCsv(request);
}
