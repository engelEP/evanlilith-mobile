import type { IncomingMessage } from "node:http";

export const JSON_TYPE = "application/json";
export const HTML_TYPE = "text/html; charset=utf-8";

export interface Reply {
  status: number;
  contentType?: string;
  body?: string | Uint8Array;
}

export function json(body: unknown, status = 200): Reply {
  return { status, contentType: JSON_TYPE, body: JSON.stringify(body) };
}

export function html(status: number): Reply {
  return {
    status,
    contentType: HTML_TYPE,
    body: "<!doctype html><html><body><h1>Mock HTML page</h1></body></html>",
  };
}

export function mediaType(request: IncomingMessage): string | undefined {
  return request.headers["content-type"]?.split(";")[0]?.trim().toLowerCase();
}

/**
 * The body, or nothing when it is over the limit. The rest is still consumed, so
 * the client gets the answer, but it is never held.
 */
export async function readBody(
  request: IncomingMessage,
  maxBytes: number,
): Promise<Buffer | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of request) {
    const data = Buffer.from(chunk);
    size += data.byteLength;

    if (size <= maxBytes) {
      chunks.push(data);
    }
  }

  return size > maxBytes ? undefined : Buffer.concat(chunks);
}

export function parseJson(data: Buffer): { value: unknown } | undefined {
  try {
    return { value: JSON.parse(data.toString("utf8")) };
  } catch {
    return undefined;
  }
}
