import Constants from "expo-constants";
import { z } from "zod";

const VARIABLE = "EXPO_PUBLIC_API_URL";
const API_PATH = "/api/admin/v1";
/** The fake API behind the development server: see `scripts/phone.ts`. */
const MOCK = "mock";
/** Tunnels of Expo only answer over https. */
const TUNNEL_HOST = /\.exp\.direct$/;

/** The address of the fake API, from the `host:port` of the development server. */
export function mockApiUrl(host: string): string {
  return `${TUNNEL_HOST.test(host) ? "https" : "http"}://${host}${API_PATH}`;
}

export function parseApiUrl(value: unknown, allowHttp: boolean): string {
  const protocol = allowHttp ? /^https?$/ : /^https$/;
  const result = z.url({ protocol }).safeParse(value);
  if (!result.success) {
    const expected = allowHttp ? "an http or https" : "an https";
    throw new Error(
      `${VARIABLE} must be ${expected} address. See .env.example.`,
    );
  }
  return result.data.replace(/\/+$/, "");
}

function configuredUrl(): string | undefined {
  // Static access: Expo only inlines the variable written this way.
  const value = process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri;
  return __DEV__ && value === MOCK && host ? mockApiUrl(host) : value;
}

export const env = { apiUrl: parseApiUrl(configuredUrl(), __DEV__) };
