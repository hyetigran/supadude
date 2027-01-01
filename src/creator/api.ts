import type { LevelFile } from "../game/LevelFile";

/** One Level on disk, as the dev server reports it. */
export interface StoredLevel {
  id: string;
  published: LevelFile | null;
  draft: LevelFile | null;
  stamp: string;
  problem?: string;
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/__creator${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiError(0, "The local dev server is not answering. Your work is still kept in this browser."); }
  const result = await response.json().catch(() => ({ error: `The dev server answered with status ${response.status}` })) as T & { error?: string };
  if (!response.ok) throw new ApiError(response.status, result.error ?? `The dev server answered with status ${response.status}`);
  return result;
}

export const fetchLevels = (): Promise<StoredLevel[]> => call("GET", "/levels");
export const saveDraft = (id: string, file: LevelFile, baseStamp: string): Promise<StoredLevel> => call("PUT", `/levels/${id}/draft`, { file, baseStamp });
export const deleteDraft = (id: string): Promise<unknown> => call("DELETE", `/levels/${id}/draft`);
export const publishLevel = (id: string, file: LevelFile, baseStamp: string): Promise<StoredLevel> => call("PUT", `/levels/${id}/publish`, { file, baseStamp });
