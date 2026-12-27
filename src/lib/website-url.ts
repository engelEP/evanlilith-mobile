import { env } from "@/config/env";

/** The website serves the API, so it lives at its origin. */
export function websiteUrl(apiUrl: string = env.apiUrl): string {
  return /^https?:\/\/[^/]+/i.exec(apiUrl)?.[0] ?? apiUrl;
}
