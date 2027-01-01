import type { IncomingMessage, ServerResponse } from "node:http";
import { StoreError, type LevelStore } from "./levelStore";

const MAX_BODY_BYTES = 4_000_000;
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

/** Only the game's own page, on this computer, may change files. */
export function isSameOrigin(headers: IncomingMessage["headers"]): boolean {
  try {
    const origin = new URL(headers.origin ?? "");
    return origin.host === headers.host && LOCAL_HOSTS.includes(origin.hostname);
  } catch { return false; }
}

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new StoreError(413, "That Level is too large to save");
    chunks.push(chunk);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (typeof body === "object" && body !== null) return body as Record<string, unknown>;
  } catch { /* reported below */ }
  throw new StoreError(400, "The request was not valid JSON");
}

/** Handles `GET /levels` and `PUT` or `DELETE /levels/:id/draft`, and `PUT /levels/:id/publish`. */
export function createCreatorHandler(store: LevelStore) {
  const route = async (request: IncomingMessage): Promise<unknown> => {
    const path = (request.url ?? "").split("?")[0];
    if (request.method === "GET" && path === "/levels") return store.list();
    if (!isSameOrigin(request.headers)) throw new StoreError(403, "Only the game's own page can change Levels");
    const [, rawId, action] = /^\/levels\/([^/]+)\/([a-z]+)$/.exec(path) ?? [];
    if (rawId) {
      let id: string;
      try { id = decodeURIComponent(rawId); } catch { throw new StoreError(400, "That is not a valid Level id"); }
      if (request.method === "PUT" && (action === "draft" || action === "publish")) {
        const { file, baseStamp } = await readBody(request);
        return action === "draft" ? store.saveDraft(id, file, baseStamp) : store.publish(id, file, baseStamp);
      }
      if (action === "draft" && request.method === "DELETE") { store.deleteDraft(id); return {}; }
    }
    throw new StoreError(404, "Unknown Level Creator request");
  };
  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    let status = 200;
    let body: unknown;
    try { body = await route(request); } catch (error) {
      status = error instanceof StoreError ? error.status : 500;
      body = { error: (error as Error).message };
    }
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(body));
  };
}
