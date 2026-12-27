/** In-memory stand-in for the parts of `expo-file-system` that the app uses. */
export const files = new Map<string, string>();

type Part = string | { uri: string };

const join = (parts: Part[]) =>
  parts.map((part) => (typeof part === "string" ? part : part.uri)).join("/");

export class Directory {
  readonly uri: string;

  constructor(...parts: Part[]) {
    this.uri = join(parts);
  }

  get exists() {
    return [...files.keys()].some((uri) => uri.startsWith(`${this.uri}/`));
  }

  create() {}

  delete() {
    for (const uri of [...files.keys()]) {
      if (uri.startsWith(`${this.uri}/`)) files.delete(uri);
    }
  }
}

export class File {
  readonly uri: string;

  constructor(...parts: Part[]) {
    this.uri = join(parts);
  }

  get exists() {
    return files.has(this.uri);
  }

  create() {
    files.set(this.uri, "");
  }

  textSync() {
    return files.get(this.uri) ?? "";
  }

  writeSync(content: string) {
    files.set(this.uri, content);
  }

  moveSync(destination: File) {
    files.set(destination.uri, this.textSync());
    files.delete(this.uri);
  }

  delete() {
    files.delete(this.uri);
  }
}

export const Paths = { document: new Directory("file:///document") };
