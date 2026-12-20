const FORMULA_URL = "https://raw.githubusercontent.com/cardmagic/homebrew-tap/main/Formula/lucash.rb";

const TAG_URL = /\/(?:archive\/refs\/tags|releases\/download)\/v([0-9][^/"]*?)(?:\.tar\.gz|\/)/;

export async function homebrewVersion(fetcher: typeof fetch = fetch): Promise<string | undefined> {
  let response: Response;
  try {
    response = await fetcher(FORMULA_URL);
  } catch (error) {
    console.warn(`lucash Homebrew version: the request failed: ${String(error)}`);
    return undefined;
  }
  if (!response.ok) {
    console.warn(`lucash Homebrew version: GitHub answered HTTP ${response.status}`);
    return undefined;
  }
  const version = TAG_URL.exec(await response.text())?.[1];
  if (!version) {
    console.warn("lucash Homebrew version: the formula has no tagged version");
  }
  return version;
}

export function homebrewText(version: string | undefined): string {
  if (!version) {
    return "Homebrew installs lucash";
  }
  return `Homebrew installs lucash ${version}`;
}
