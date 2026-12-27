export interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
  signal: AbortSignal | null;
}

type Reply = (call: Call) => Response | Promise<Response>;

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

export const failure = (status: number, code: string, fields?: object) =>
  json({ error: { code, message: "Server words", fields } }, status);

/** Replaces `fetch`. An aborted signal rejects, as the real one does. */
export function mockFetch(reply: Reply) {
  const calls: Call[] = [];
  jest.spyOn(global, "fetch").mockImplementation((input, init) => {
    const call: Call = {
      url: String(input),
      method: init?.method ?? "GET",
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: typeof init?.body === "string" ? JSON.parse(init.body) : init?.body,
      signal: init?.signal ?? null,
    };
    calls.push(call);
    return new Promise((resolve, reject) => {
      call.signal?.addEventListener("abort", () =>
        reject(new Error("aborted")),
      );
      Promise.resolve(reply(call)).then(resolve, reject);
    });
  });
  return calls;
}

export const never = () => new Promise<Response>(() => undefined);
