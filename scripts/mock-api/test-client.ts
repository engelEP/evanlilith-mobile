/** Requests with `node:http`: the Jest preset may replace `fetch`. */
import { request } from "node:http";

export interface TestResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  data: Buffer;
  text: string;
}

export function send(
  url: string,
  {
    method = "GET",
    headers = {},
    body,
  }: {
    method?: string;
    headers?: Record<string, string>;
    body?: string | Buffer;
  } = {},
): Promise<TestResponse> {
  return new Promise((resolve, reject) => {
    const outgoing = request(
      url,
      { method, headers, agent: false },
      (incoming) => {
        const chunks: Buffer[] = [];

        incoming.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        incoming.on("error", reject);
        incoming.on("end", () => {
          const data = Buffer.concat(chunks);

          resolve({
            status: incoming.statusCode ?? 0,
            headers: incoming.headers,
            data,
            text: data.toString("utf8"),
          });
        });
      },
    );

    outgoing.on("error", reject);
    outgoing.end(body);
  });
}
