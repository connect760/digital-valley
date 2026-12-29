import { hook } from "../../../../../lib/hooks";
export async function POST(req: Request) {
  return hook(req);
}
