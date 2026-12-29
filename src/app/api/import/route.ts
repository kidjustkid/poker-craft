import { getSession } from "@/lib/session";
import { parseGG, type ExportGG } from "@/lib/gg";
import { database, saveExports } from "@/lib/poker-db";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  if (request.headers.get("x-poker-import") !== "1") return new Response(null, { status: 403 });
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 26 * 1024 * 1024) return new Response(null, { status: 413 });
  const form = await request.formData().catch(() => null);
  const files = form?.getAll("files");
  if (!files?.length || files.length > 100) return new Response(null, { status: 400 });
  const parsed: ExportGG[] = [];
  const skipped: string[] = [];
  for (const file of files) {
    if (!(file instanceof File)) return new Response(null, { status: 400 });
    try {
      if (!/\.txt$/i.test(file.name)) throw new Error("Unsupported format");
      parsed.push(parseGG(await file.text()));
    } catch {
      skipped.push(file.name);
    }
  }
  if (!parsed.length) return Response.json({ hands: 0, results: 0, skipped });
  try {
    const counts = await database().begin(tx => saveExports(tx, session.githubUserId, parsed));
    return Response.json({ ...counts, skipped });
  } catch {
    return new Response(null, { status: 503 });
  }
}
