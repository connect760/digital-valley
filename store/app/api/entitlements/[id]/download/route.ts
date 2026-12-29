import { order, db, take } from "../../../../../lib/db";
import { ensure } from "../../../../../lib/core";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const f = await req.formData(),
      e = (await params).id;
    const {
      id: k,
      org_id: o,
      payment_status,
    } = await order(String(f.get("order")), String(f.get("token")));
    ensure(payment_status === "paid");
    const row = take(
      await db()
        .from("digital_entitlements")
        .select("*")
        .eq("org_id", o)
        .eq("order_id", k)
        .eq("id", e)
        .single(),
    );
    ensure(
      row.storage_ref.startsWith(o + "/") && !row.storage_ref.includes(".."),
    );
    const ttl = Math.min(
      90,
      Math.floor((Date.parse(row.expires_at) - Date.now()) / 1000),
    );
    ensure(ttl > 0);
    const url = await getSignedUrl(
      new S3Client({ region: process.env.AWS_REGION }),
      new GetObjectCommand({
        Bucket: process.env.DV_BUCKET,
        Key: row.storage_ref,
        ResponseContentDisposition: "attachment",
      }),
      { expiresIn: ttl },
    );
    ensure(take(await db().rpc("dv_download", { o, k, e })));
    return Response.json(
      { url, sha256: row.sha256_checksum, expiresIn: ttl },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return new Response("Grant unavailable", { status: 403 });
  }
}
