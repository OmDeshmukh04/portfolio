import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { Entry, Records } from "./model";

const path = "career-dashboard/v1/progress.json";
const token = () => process.env.BLOB_READ_WRITE_TOKEN;

export async function readCareer() {
  const result = await get(path, {
    access: "private",
    useCache: false,
    token: token(),
  });
  if (!result) return { records: {} as Records, etag: undefined };
  if (result.statusCode !== 200)
    throw new Error("Unexpected dashboard storage response.");
  return {
    records: (await new Response(result.stream).json()) as Records,
    etag: result.blob.etag,
  };
}

export async function saveCareer(entry: Entry) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { records, etag } = await readCareer();
    if ((records[entry.key]?.version ?? 0) !== entry.version) return null;
    const next = { ...entry, version: entry.version + 1 };
    try {
      await put(path, JSON.stringify({ ...records, [entry.key]: next }), {
        access: "private",
        contentType: "application/json",
        token: token(),
        addRandomSuffix: false,
        allowOverwrite: false,
        ...(etag ? { ifMatch: etag, allowOverwrite: true } : {}),
      });
      return next;
    } catch (error) {
      if (
        !(error instanceof BlobPreconditionFailedError) &&
        (etag || !(await readCareer()).etag)
      )
        throw error;
    }
  }
  return null;
}
