import { lookup as lookupCallback } from "node:dns";
import { resolve4 } from "node:dns/promises";
import { request } from "node:https";
import { BlockList } from "node:net";
import { decodeHTML } from "entities";
import { ApiError } from "./su-kien.ts";

const blocked = new BlockList();
for (const [address, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const)
  blocked.addSubnet(address, bits, "ipv4");
const cache = new Map<string, { expires: number; value: LinkMetadata }>();
export type LinkMetadata = {
  url: string;
  domain: string;
  title?: string;
  description?: string;
  image?: string;
};
export function safePostUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError(400, "invalid_link");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.href.length > 2000
  )
    throw new ApiError(400, "invalid_link");
  return url;
}
async function publicAddress(url: URL) {
  if (url.port && url.port !== "443") throw new Error("port");
  const addresses = await resolve4(url.hostname);
  if (
    !addresses.length ||
    addresses.some((address) => blocked.check(address, "ipv4"))
  )
    throw new Error("address");
  return addresses[0];
}
async function readPage(
  url: URL,
  redirects = 0,
  signal = AbortSignal.timeout(8000),
): Promise<{ html: string; url: URL }> {
  if (url.protocol !== "https:" || redirects > 2) throw new Error("protocol");
  const address = await publicAddress(url);
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        signal,
        headers: {
          "User-Agent": "VLU-Alumni-LinkPreview/1.0",
          Accept: "text/html",
          "Accept-Encoding": "identity",
        },
        lookup: (_hostname, options, callback) =>
          lookupCallback(address, options, callback),
      },
      (response) => {
        if (
          [301, 302, 303, 307, 308].includes(response.statusCode ?? 0) &&
          response.headers.location
        ) {
          response.resume();
          void readPage(
            new URL(response.headers.location, url),
            redirects + 1,
            signal,
          ).then(resolve, reject);
          return;
        }
        if (
          response.statusCode !== 200 ||
          !response.headers["content-type"]?.includes("text/html")
        ) {
          response.resume();
          reject(new Error("content"));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > 256 * 1024) {
            req.destroy(new Error("size"));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () =>
          resolve({ html: Buffer.concat(chunks).toString("utf8"), url }),
        );
        response.on("error", reject);
      },
    );
    req.setTimeout(3000, () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}
export async function linkMetadata(value: string): Promise<LinkMetadata> {
  const url = safePostUrl(value),
    fallback = { url: url.href, domain: url.hostname };
  const previous = cache.get(url.href);
  if (previous && previous.expires > Date.now()) return previous.value;
  try {
    // Bound DNS, redirects, response bytes and total time; no cookies or authorization are forwarded.
    const page = await Promise.race([
      readPage(url),
      new Promise<never>((_, reject) => {
        const timer = setTimeout(() => reject(new Error("timeout")), 10000);
        timer.unref();
      }),
    ]);
    const meta: Record<string, string> = {};
    for (const tag of page.html.match(/<meta\b[^>]*>/gi) ?? []) {
      const attrs: Record<string, string> = {};
      for (const match of tag.matchAll(
        /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
      ))
        attrs[match[1].toLowerCase()] = decodeHTML(match[2] ?? match[3]);
      const name = attrs.property ?? attrs.name;
      if (name && attrs.content) meta[name.toLowerCase()] = attrs.content;
    }
    const clean = (text: string | undefined, max: number) =>
      text
        ?.replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, max);
    const result: LinkMetadata = {
      ...fallback,
      title: clean(
        meta["og:title"] ??
          decodeHTML(
            page.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "",
          ),
        200,
      ),
      description: clean(meta["og:description"] ?? meta.description, 500),
    };
    if (meta["og:image"]) {
      try {
        const image = new URL(meta["og:image"], page.url);
        if (image.protocol === "https:") {
          await publicAddress(image);
          result.image = image.href;
        }
      } catch {}
    }
    if (cache.size >= 200) cache.delete(cache.keys().next().value as string);
    cache.set(url.href, { expires: Date.now() + 300000, value: result });
    return result;
  } catch {
    return fallback;
  }
}
