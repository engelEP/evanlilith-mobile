/** The shared stand-in of `expo-file-system`, plus what photos use. */
import * as shared from "@/test-support/fake-file-system";

export const { files } = shared;

/** Sizes in bytes, when they matter. */
export const sizes = new Map<string, number>();

export const UploadType = { BINARY_CONTENT: 0 };

export interface Upload {
  uri: string;
  url: string;
  options: {
    httpMethod?: string;
    headers?: Record<string, string>;
    signal?: AbortSignal;
    onProgress?: (data: { bytesSent: number; totalBytes: number }) => void;
  };
}

export const uploads: {
  calls: Upload[];
  reply: (upload: Upload) => Promise<{ status: number }>;
} = { calls: [], reply: async () => ({ status: 200 }) };

export class File extends shared.File {
  get size() {
    return sizes.get(this.uri) ?? 1000;
  }

  createUploadTask(url: string, options: Upload["options"] = {}) {
    const upload = { uri: this.uri, url, options };
    return {
      uploadAsync: () => {
        uploads.calls.push(upload);
        return new Promise<{ status: number }>((resolve, reject) => {
          options.signal?.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
          uploads.reply(upload).then(resolve, reject);
        });
      },
      release: () => undefined,
    };
  }
}

export class Directory extends shared.Directory {
  list() {
    return [...files.keys()]
      .filter((uri) => uri.startsWith(`${this.uri}/`))
      .map((uri) => new File(uri));
  }
}

export const Paths = {
  document: new Directory("file:///document"),
  cache: new Directory("file:///cache"),
};
