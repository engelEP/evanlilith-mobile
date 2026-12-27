import { settingsUpdate, type SettingsResponse } from "@/contracts/admin-v1";

export type Channel = keyof SettingsResponse["contact"];

export const CHANNELS = [
  "whatsappNumber",
  "email",
  "instagramUrl",
  "facebookUrl",
  "tiktokUrl",
] as const satisfies readonly Channel[];

type ProfileChannel = Exclude<Channel, "whatsappNumber" | "email">;

interface Network {
  hosts: readonly string[];
  /** Goes before a bare user name. */
  base: string;
  handle: RegExp;
}

const NETWORKS: Record<ProfileChannel, Network> = {
  instagramUrl: {
    hosts: ["instagram.com", "www.instagram.com"],
    base: "https://www.instagram.com/",
    handle: /^[a-z0-9._]{1,30}$/i,
  },
  facebookUrl: {
    hosts: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com"],
    base: "https://www.facebook.com/",
    handle: /^[a-z0-9.]{1,50}$/i,
  },
  tiktokUrl: {
    hosts: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"],
    base: "https://www.tiktok.com/@",
    handle: /^[a-z0-9._]{1,30}$/i,
  },
};

/** Its short links are not `/@name`. */
const TIKTOK_SHORT_HOST = "vm.tiktok.com";
/** A bare word ending like this may be a web address: not guessed. */
const LOOKS_LIKE_DOMAIN = /\.(com|net|org|me|co|io|ni)$/i;
const SCHEME = /^https?:\/\//i;

/**
 * The shortest with a country code. The contract accepts eight digits, but a
 * local number would open the chat of somebody else.
 */
const WHATSAPP_MIN_DIGITS = 10;

function whatsapp(text: string): string | undefined {
  const plain = text.replace(/[\s()\p{Pd}]/gu, "");
  if (!/^\+?\d+$/.test(plain)) return undefined;
  const digits = plain.replace(/^\+/, "").replace(/^00/, "");
  // No country code starts with 0: a local number is not guessed.
  if (digits.startsWith("0") || digits.length < WHATSAPP_MIN_DIGITS) {
    return undefined;
  }
  return digits;
}

function profile(channel: ProfileChannel, text: string): string | undefined {
  if (/\s/.test(text)) return undefined;
  const network = NETWORKS[channel];
  const hasScheme = SCHEME.test(text);
  const address = text.replace(SCHEME, "");
  const host = (address.split(/[/?#]/)[0] ?? "").toLowerCase();
  const rest = address.slice(host.length);
  const path = rest.split(/[?#]/)[0] ?? "";

  if (network.hosts.includes(host)) {
    if (path === "" || path === "/") return undefined;
    const isTikTok = channel === "tiktokUrl" && host !== TIKTOK_SHORT_HOST;
    if (isTikTok && !/^\/@./.test(path)) return undefined;
    return `https://${host}${rest}`;
  }
  if (hasScheme) {
    const elsewhere = Object.values(NETWORKS).some((other) =>
      other.hosts.includes(host),
    );
    if (elsewhere || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) {
      return undefined;
    }
    return `https://${host}${rest}`;
  }
  const named = text.startsWith("@");
  const handle = named ? text.slice(1) : text;
  if (!named && LOOKS_LIKE_DOMAIN.test(handle)) return undefined;
  if (!network.handle.test(handle) || /^\.|\.$/.test(handle)) return undefined;
  return `${network.base}${handle}`;
}

/**
 * What is typed, as what is sent. `null` hides the channel; `undefined` is
 * something that cannot be understood or that the contract refuses.
 */
export function normalizeContact(
  channel: Channel,
  input: string,
): string | null | undefined {
  const text = input.trim();
  if (text === "") return null;
  const value =
    channel === "whatsappNumber"
      ? whatsapp(text)
      : channel === "email"
        ? text
        : profile(channel, text);
  if (value === undefined) return undefined;
  const accepted = settingsUpdate.safeParse({ contact: { [channel]: value } });
  return accepted.success ? value : undefined;
}
