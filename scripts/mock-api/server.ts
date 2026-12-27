import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { setTimeout as wait } from "node:timers/promises";

import { AUTH_BASE, createAuth } from "./auth.ts";
import {
  CONTROL_PATH,
  handleControl,
  noControls,
  takeFault,
} from "./control.ts";
import { createState } from "./data/fixtures.ts";
import { html } from "./http.ts";
import type { Reply } from "./http.ts";
import { API_BASE, handleApi } from "./router.ts";
import { handleStorage, STORAGE_BASE, UPLOADS_PATH } from "./storage.ts";

const DEFAULT_TOKEN_SECONDS = 3600;
const HOST_HEADER = /^(\[[\da-f:]+\]|[\w.-]+)(:\d{1,5})?$/i;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, apikey, Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
};

interface MockOptions {
  tokenSeconds?: number;
  /** Besides the ones that cover each case. */
  extraProducts?: number;
  /** One line per request: method, path and status. Nothing secret. */
  log?: (line: string) => void;
}

export interface MockApi {
  /** Port 0 picks a free one. */
  start: (port: number, host?: string) => Promise<{ port: number }>;
  stop: () => Promise<void>;
}

export function createMockApi({
  tokenSeconds = DEFAULT_TOKEN_SECONDS,
  extraProducts = 0,
  log = () => {},
}: MockOptions = {}): MockApi {
  const auth = createAuth(tokenSeconds);
  const controls = noControls();
  let state = createState(extraProducts);

  async function answer(
    request: IncomingMessage,
    url: URL,
  ): Promise<Reply | "drop"> {
    const { pathname } = url;
    const method = request.method ?? "GET";

    if (method === "OPTIONS") {
      return { status: 204 };
    }

    if (pathname === CONTROL_PATH) {
      return handleControl(request, {
        auth,
        controls,
        state,
        reset: () => {
          state = createState(extraProducts);
          Object.assign(controls, noControls());
        },
      });
    }

    if (controls.latencyMs > 0) {
      await wait(controls.latencyMs);
    }

    const fault = takeFault(controls, method, pathname);

    if (fault) {
      return fault;
    }

    if (pathname.startsWith(`${API_BASE}/`)) {
      const host = request.headers.host ?? "";
      // Behind a tunnel the phone talks https.
      const protocol =
        request.headers["x-forwarded-proto"] === "https" ? "https" : "http";
      const baseUrl = `${protocol}://${
        HOST_HEADER.test(host) ? host : `localhost:${request.socket.localPort}`
      }`;

      return handleApi({ request, url, baseUrl, state, auth });
    }

    if (pathname.startsWith(`${AUTH_BASE}/`)) {
      return auth.handle(request, url);
    }

    if (pathname.startsWith(`${STORAGE_BASE}/`)) {
      return handleStorage(request, url, state);
    }

    return html(404);
  }

  async function serve(request: IncomingMessage, response: ServerResponse) {
    let path = "?";

    try {
      const url = new URL(`http://mock${request.url ?? "/"}`);
      // The rest of an upload address is as secret as its token.
      path = url.pathname.startsWith(UPLOADS_PATH)
        ? `${UPLOADS_PATH}…`
        : url.pathname;

      const reply = await answer(request, url);

      if (reply === "drop") {
        log(`${request.method} ${path} dropped`);
        request.socket.destroy();
        return;
      }

      response.writeHead(reply.status, {
        ...CORS,
        "Cache-Control": "no-store",
        ...(reply.contentType && { "Content-Type": reply.contentType }),
      });
      response.end(reply.body);
      log(`${request.method} ${path} ${reply.status}`);
    } catch (error) {
      console.error(
        `${request.method} ${path} failed:`,
        error instanceof Error ? error.message : "unknown error",
      );
      response.destroy();
    }
  }

  const server = createServer((request, response) => {
    void serve(request, response);
  });

  return {
    start: (port, host = "0.0.0.0") =>
      new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, host, () => {
          const address = server.address();

          server.off("error", reject);
          resolve({
            port: typeof address === "object" && address ? address.port : port,
          });
        });
      }),
    stop: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}
