import {
  files,
  uploads,
} from "@/features/photos/test-support/fake-photo-files";
import {
  resetPhone,
  upload,
  UPLOAD_PATH,
  UPLOAD_URL,
} from "@/features/photos/test-support/setup";
import type { UploadState } from "@/features/photos/unfinished-store";
import { UploadError, uploadPhoto } from "@/features/photos/upload-photo";
import { failure, json, mockFetch, never } from "@/test-support/fake-fetch";
import { testImage } from "@/test-support/fixtures";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/features/photos/test-support/fake-photo-files"),
);

const URI = "file:///document/drafts/photos/a.jpg";
const alt = { es: "Uñas", en: "Nails" };

/** The API: each entry answers one `POST /images`. */
function api(...images: (() => Response | Promise<Response>)[]) {
  return mockFetch((call) => {
    if (call.url.endsWith("/uploads")) return json(upload, 201);
    const reply = images.shift();
    if (!reply) throw new Error("Unexpected request");
    return reply();
  });
}

const created = () => json(testImage, 201);
const refused = () =>
  failure(400, "VALIDATION_FAILED", { uploadPath: "INVALID" });

const paths = (calls: { url: string }[]) =>
  calls.map((call) => call.url.replace(/.*\/v1/, ""));

function attempt(start: UploadState = { step: "upload" }) {
  const controller = new AbortController();
  const states: UploadState[] = [];
  const progress: number[] = [];
  const result = uploadPhoto({
    uri: URI,
    alt,
    state: start,
    signal: controller.signal,
    onState: (state) => states.push(state),
    onProgress: (value) => progress.push(value),
  });
  return { controller, states, progress, result };
}

const rejection = async (result: Promise<unknown>) => {
  const error = await result.then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!(error instanceof UploadError)) throw new Error("Expected UploadError");
  return error;
};

const createState = { step: "create", uploadPath: UPLOAD_PATH } as const;

beforeEach(() => {
  resetPhone();
  files.set(URI, "jpeg");
});

it("asks for an address, sends the file and makes the photo", async () => {
  const calls = api(created);
  uploads.reply = async ({ options }) => {
    options.onProgress?.({ bytesSent: 50, totalBytes: 100 });
    return { status: 200 };
  };
  const { result, states, progress } = attempt();

  await expect(result).resolves.toEqual(testImage);
  expect(paths(calls)).toEqual(["/uploads", "/images"]);
  expect(calls[1]?.body).toEqual({ uploadPath: UPLOAD_PATH, alt });
  expect(states).toEqual([createState]);
  expect(progress).toEqual([0.5]);
});

it("sends the file without the session token", async () => {
  api(created);
  await attempt().result;
  const [put] = uploads.calls;
  expect(put?.url).toBe(UPLOAD_URL);
  expect(put?.options.httpMethod).toBe("PUT");
  expect(put?.options.headers).toEqual({ "Content-Type": "image/jpeg" });
});

it.each([400, 403, 409])(
  "starts again after the address answers %i",
  async (status) => {
    api();
    uploads.reply = async () => ({ status });
    const { result, states } = attempt();
    expect((await rejection(result)).reason).toBe("refused");
    expect(states).toEqual([]);
  },
);

it("starts again when the answer of the PUT is lost", async () => {
  api();
  uploads.reply = async () => {
    throw new Error(`Failed to reach ${UPLOAD_URL}`);
  };
  const { result, states } = attempt();
  const error = await rejection(result);
  expect(error.reason).toBe("failed");
  expect(error.source?.code).toBe("NETWORK");
  expect(error.source?.message).not.toContain("token");
  expect(states).toEqual([]);
});

it("only makes the photo again when that step failed", async () => {
  const first = api(() => failure(503, "STORAGE_UNAVAILABLE"));
  const { result, states } = attempt();
  expect((await rejection(result)).reason).toBe("failed");
  expect(states.at(-1)).toEqual(createState);
  expect(paths(first)).toEqual(["/uploads", "/images"]);

  const second = api(created);
  uploads.calls.length = 0;
  second.length = 0;
  await attempt(createState).result;
  expect(paths(second)).toEqual(["/images"]);
  expect(uploads.calls).toEqual([]);
});

it("says that a new file the server refuses is unusable", async () => {
  api(refused);
  const { result, states } = attempt();
  expect((await rejection(result)).reason).toBe("unusable");
  expect(states.at(-1)).toEqual({ step: "upload" });
});

it("sends the file again when an old address is refused", async () => {
  const calls = api(refused, created);
  await expect(attempt(createState).result).resolves.toEqual(testImage);
  expect(paths(calls)).toEqual(["/images", "/uploads", "/images"]);
});

it("does not know the outcome of a lost answer and starts over", async () => {
  const calls = api(() => Promise.reject(new TypeError("Network failed")));
  const { result, states } = attempt();
  expect((await rejection(result)).reason).toBe("lost");
  expect(states.at(-1)).toEqual({ step: "upload" });
  // A POST is not repeated by itself.
  expect(paths(calls)).toEqual(["/uploads", "/images"]);
});

it("cancels while the file is sent", async () => {
  api();
  uploads.reply = () => new Promise(() => undefined);
  const { result, controller, states } = attempt();
  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.abort();
  expect((await rejection(result)).reason).toBe("cancelled");
  expect(states).toEqual([]);
});

it("cannot tell the outcome when cancelled while making the photo", async () => {
  api(never);
  const { result, controller, states } = attempt();
  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.abort();
  expect((await rejection(result)).reason).toBe("lost");
  expect(states.at(-1)).toEqual({ step: "upload" });
});
