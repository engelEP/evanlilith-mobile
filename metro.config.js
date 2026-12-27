const http = require("node:http");

const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

/* Only `pnpm phone` sets it. */
const mockPort = Number(process.env.MOCK_API_PORT);
const MOCK_PATHS = /^\/(api\/admin\/v1|auth\/v1|storage\/v1)\//;

/** Passes the requests of the fake API on, so that one tunnel serves both. */
function toMockApi(request, response) {
  const forwarded = http.request(
    {
      host: "127.0.0.1",
      port: mockPort,
      path: request.originalUrl ?? request.url,
      method: request.method,
      headers: request.headers,
    },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  forwarded.on("error", () => response.destroy());
  request.pipe(forwarded);
}

if (mockPort) {
  config.server.enhanceMiddleware = (metro) => (request, response, next) =>
    MOCK_PATHS.test(request.originalUrl ?? request.url)
      ? toMockApi(request, response)
      : metro(request, response, next);
}

module.exports = config;
