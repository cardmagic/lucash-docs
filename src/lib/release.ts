export interface ReleaseArchive {
  name: string;
  url: string;
  checksumUrl: string | undefined;
}

export interface Release {
  tag: string;
  url: string;
  date: string;
  archives: ReleaseArchive[];
}

const LATEST_RELEASE_URL = "https://api.github.com/repos/lucash-org/lucash/releases/latest";

const PLATFORMS: Record<string, string> = {
  "aarch64-apple-darwin": "macOS, Apple silicon",
  "x86_64-apple-darwin": "macOS, Intel",
  "x86_64-unknown-linux-gnu": "Linux, x86-64",
  "aarch64-unknown-linux-gnu": "Linux, ARM64",
};

interface ReleaseResponse {
  tag_name: string;
  html_url: string;
  published_at: string;
  assets: { name: string; browser_download_url: string }[];
}

// Cache entries and release metadata can still contain the pre-transfer URL.
function canonicalReleaseUrl(url: string): string {
  return url.replace(/^https:\/\/github\.com\/cardmagic\/lucash(?=\/releases(?:\/|$))/i, "https://github.com/lucash-org/lucash");
}

export function canonicalRelease(release: Release): Release {
  return {
    ...release,
    url: canonicalReleaseUrl(release.url),
    archives: release.archives.map((archive) => ({
      ...archive,
      url: canonicalReleaseUrl(archive.url),
      checksumUrl: archive.checksumUrl === undefined ? undefined : canonicalReleaseUrl(archive.checksumUrl),
    })),
  };
}

export async function latestRelease(fetcher: typeof fetch = fetch): Promise<Release | undefined> {
  let response: Response;
  try {
    response = await fetcher(LATEST_RELEASE_URL, {
      headers: { Accept: "application/vnd.github+json" },
    });
  } catch (error) {
    console.warn(`lucash release: the request failed: ${String(error)}`);
    return undefined;
  }
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    const reason =
      response.headers.get("x-ratelimit-remaining") === "0"
        ? "the GitHub rate limit stopped the request"
        : `GitHub answered HTTP ${response.status}`;
    console.warn(`lucash release: ${reason}`);
    return undefined;
  }
  const body = (await response.json()) as ReleaseResponse;
  const urls = new Map(body.assets.map((asset) => [asset.name, asset.browser_download_url]));
  return canonicalRelease({
    tag: body.tag_name,
    url: body.html_url,
    date: body.published_at.slice(0, 10),
    archives: body.assets
      .filter((asset) => asset.name.endsWith(".tar.gz"))
      .map((asset) => ({
        name: asset.name,
        url: asset.browser_download_url,
        checksumUrl: urls.get(asset.name.replace(/\.tar\.gz$/, ".sha256")),
      })),
  });
}

export function releaseText(release: Release | undefined): string {
  if (!release) {
    return "Releases on GitHub";
  }
  return `Latest release: ${release.tag}, ${release.date}`;
}

function isArchive(value: unknown): value is ReleaseArchive {
  const archive = value as Partial<ReleaseArchive> | null;
  return (
    typeof archive?.name === "string" &&
    typeof archive.url === "string" &&
    (archive.checksumUrl === undefined || typeof archive.checksumUrl === "string")
  );
}

export function isRelease(value: unknown): value is Release {
  const release = value as Partial<Release> | null;
  return (
    typeof release?.tag === "string" &&
    typeof release.url === "string" &&
    typeof release.date === "string" &&
    Array.isArray(release.archives) &&
    release.archives.every(isArchive)
  );
}

function targetOf(archive: string): string {
  return archive.replace(/^lucash-/, "").replace(/\.tar\.gz$/, "");
}

function isWasi(archive: ReleaseArchive): boolean {
  return targetOf(archive.name).startsWith("wasm32-wasi");
}

export function platformName(archive: string): string {
  const target = targetOf(archive);
  return PLATFORMS[target] ?? target;
}

/** The archives that install on a system. The WebAssembly archive is not one of them. */
export function nativeArchives(archives: ReleaseArchive[]): ReleaseArchive[] {
  return archives.filter((archive) => !isWasi(archive));
}

/** The archive with lucash.wasm and lsc.wasm for a WASI runtime. */
export function wasiArchive(archives: ReleaseArchive[]): ReleaseArchive | undefined {
  return archives.find(isWasi);
}
