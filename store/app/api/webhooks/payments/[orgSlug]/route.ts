import { hook } from "../../../../../lib/hooks";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ orgSlug: string }> },
) {
  return hook(req, (await params).orgSlug);
}
