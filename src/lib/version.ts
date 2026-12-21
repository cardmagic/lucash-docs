function parts(version: string): number[] {
  return version.split(".").map((part) => Number.parseInt(part, 10) || 0);
}

export function isOlder(version: string, than: string): boolean {
  const left = parts(version);
  const right = parts(than);
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) {
      return difference < 0;
    }
  }
  return false;
}

export function showsVersionNote(homebrewVersion: string | undefined, since: string): boolean {
  return homebrewVersion !== undefined && isOlder(homebrewVersion, since);
}

export function rendersVersionNote(homebrewVersion: string | undefined, since: string): boolean {
  return homebrewVersion === undefined || showsVersionNote(homebrewVersion, since);
}
