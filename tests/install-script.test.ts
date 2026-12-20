import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = resolve(__dirname, "../public/install.sh");
const DOWNLOADS = "https://github.com/cardmagic/lucash/releases/download/";

const CURL = `#!/bin/sh
output=""
write_out=""
url=""
while [ $# -gt 0 ]; do
  case "$1" in
    -o) output="$2"; shift ;;
    -w) write_out="$2"; shift ;;
    --proto | --proto-redir | --retry) shift ;;
    -*) ;;
    *) url="$1" ;;
  esac
  shift
done
echo "$url" >>"$CURL_LOG"
if [ -n "$write_out" ]; then
  [ -n "\${FAKE_LATEST:-}" ] || exit 22
  printf '%s' "https://github.com/cardmagic/lucash/releases/tag/$FAKE_LATEST"
  exit 0
fi
file="$FAKE_RELEASES/\${url#${DOWNLOADS}}"
[ -f "$file" ] || exit 22
cp "$file" "$output"
`;

const UNAME = `#!/bin/sh
case "$1" in
  -s) echo "$FAKE_OS" ;;
  -m) echo "$FAKE_ARCH" ;;
esac
`;

interface Fixture {
  root: string;
  bin: string;
  releases: string;
  log: string;
  home: string;
}

interface Run {
  status: number | null;
  stderr: string;
  urls: string[];
}

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

function executable(path: string, text: string) {
  writeFileSync(path, text);
  chmodSync(path, 0o755);
}

function fixture(): Fixture {
  const root = mkdtempSync(join(tmpdir(), "lucash-install-test-"));
  roots.push(root);
  const paths = { root, bin: join(root, "stubs"), releases: join(root, "releases"), log: join(root, "curl.log"), home: join(root, "home") };
  for (const folder of [paths.bin, paths.releases, paths.home]) {
    mkdirSync(folder);
  }
  executable(join(paths.bin, "curl"), CURL);
  executable(join(paths.bin, "uname"), UNAME);
  writeFileSync(paths.log, "");
  return paths;
}

interface ReleaseOptions {
  version?: string;
  runs?: boolean;
  checksum?: string;
}

function publish(paths: Fixture, tag: string, target: string, options: ReleaseOptions = {}) {
  const { version = tag.slice(1), runs = true } = options;
  const staging = mkdtempSync(join(paths.root, "staging-"));
  for (const name of ["lucash", "lsc"]) {
    executable(join(staging, name), `#!/bin/sh\n${runs ? `echo "${name} ${version}"` : "exit 1"}\n`);
  }
  writeFileSync(join(staging, "LICENSE"), "MIT\n");
  const folder = join(paths.releases, tag);
  mkdirSync(folder, { recursive: true });
  const archive = `lucash-${target}.tar.gz`;
  execFileSync("tar", ["-czf", join(folder, archive), "-C", staging, "lucash", "lsc", "LICENSE"]);
  const hash = options.checksum ?? createHash("sha256").update(readFileSync(join(folder, archive))).digest("hex");
  writeFileSync(join(folder, `lucash-${target}.sha256`), `${hash}  ${archive}\n`);
}

interface InstallOptions {
  shell?: string;
  latest?: string;
  os?: string;
  arch?: string;
  path?: string[];
  env?: Record<string, string>;
}

function install(paths: Fixture, args: string[], options: InstallOptions = {}): Run {
  const { shell = "sh", latest, os = "Darwin", arch = "arm64", path = [], env = {} } = options;
  const result = spawnSync(shell, [SCRIPT, ...args], {
    encoding: "utf8",
    env: {
      PATH: [...path, paths.bin, "/usr/bin", "/bin"].join(":"),
      HOME: paths.home,
      CURL_LOG: paths.log,
      FAKE_RELEASES: paths.releases,
      FAKE_OS: os,
      FAKE_ARCH: arch,
      ...(latest ? { FAKE_LATEST: latest } : {}),
      ...env,
    },
  });
  const urls = readFileSync(paths.log, "utf8").split("\n").filter(Boolean);
  return { status: result.status, stderr: result.stderr, urls };
}

function version(command: string): string {
  return execFileSync(command, ["--version"], { encoding: "utf8" }).trim();
}

const SHELLS = ["sh", "dash", "bash"].filter((shell) => spawnSync("sh", ["-c", `command -v ${shell}`]).status === 0);

describe("install.sh", () => {
  it.each(SHELLS)("installs lucash, lsc, lv, and lvx from one newest release with %s", (shell) => {
    const paths = fixture();
    publish(paths, "v9.9.9", "aarch64-apple-darwin");
    const folder = join(paths.root, "bin");

    const run = install(paths, ["--dir", folder], { shell, latest: "v9.9.9" });

    expect(run.stderr).not.toContain("error");
    expect(run.status).toBe(0);
    expect(version(join(folder, "lucash"))).toBe("lucash 9.9.9");
    expect(version(join(folder, "lsc"))).toBe("lsc 9.9.9");
    expect(readlinkSync(join(folder, "lv"))).toBe("lucash");
    expect(readlinkSync(join(folder, "lvx"))).toBe("lucash");
    expect(run.urls).toEqual([
      "https://github.com/cardmagic/lucash/releases/latest",
      `${DOWNLOADS}v9.9.9/lucash-aarch64-apple-darwin.tar.gz`,
      `${DOWNLOADS}v9.9.9/lucash-aarch64-apple-darwin.sha256`,
    ]);
    expect(run.stderr).toContain("verified the SHA-256 hash");
    expect(run.stderr).toContain(`installed lucash 9.9.9 and lsc 9.9.9 in ${folder}`);
    expect(readdirSync(folder).sort()).toEqual(["lsc", "lucash", "lv", "lvx"]);
  });

  it("installs the release that --version names, without a look at the newest release", () => {
    const paths = fixture();
    publish(paths, "v9.8.0", "aarch64-apple-darwin");
    const folder = join(paths.root, "bin");

    const run = install(paths, ["--version", "9.8.0", "--dir", folder]);

    expect(run.status).toBe(0);
    expect(version(join(folder, "lucash"))).toBe("lucash 9.8.0");
    expect(run.urls.every((url) => url.startsWith(`${DOWNLOADS}v9.8.0/`))).toBe(true);
  });

  it.each([
    ["Darwin", "arm64", "aarch64-apple-darwin"],
    ["Darwin", "x86_64", "x86_64-apple-darwin"],
    ["Linux", "x86_64", "x86_64-unknown-linux-gnu"],
    ["Linux", "aarch64", "aarch64-unknown-linux-gnu"],
  ])("downloads the build for %s on %s", (os, arch, target) => {
    const paths = fixture();
    publish(paths, "v9.9.9", target);

    const run = install(paths, ["--dir", join(paths.root, "bin")], { latest: "v9.9.9", os, arch });

    expect(run.status).toBe(0);
    expect(run.urls).toContain(`${DOWNLOADS}v9.9.9/lucash-${target}.tar.gz`);
  });

  it.each([
    ["FreeBSD", "x86_64"],
    ["Linux", "riscv64"],
  ])("refuses %s on %s, before a download", (os, arch) => {
    const paths = fixture();

    const run = install(paths, ["--dir", join(paths.root, "bin")], { latest: "v9.9.9", os, arch });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("error: no lucash build for");
    expect(run.urls).toEqual([]);
  });

  it("stops, and installs nothing, when the hash of the archive does not match", () => {
    const paths = fixture();
    publish(paths, "v9.9.9", "aarch64-apple-darwin", { checksum: "0".repeat(64) });
    const folder = join(paths.root, "bin");

    const run = install(paths, ["--dir", folder], { latest: "v9.9.9" });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("error: the SHA-256 hash of lucash-aarch64-apple-darwin.tar.gz does not match");
    expect(existsSync(folder)).toBe(false);
  });

  it("stops when the release has no archive for the system", () => {
    const paths = fixture();
    publish(paths, "v9.9.9", "x86_64-unknown-linux-gnu");

    const run = install(paths, ["--dir", join(paths.root, "bin")], { latest: "v9.9.9" });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain(`error: cannot download ${DOWNLOADS}v9.9.9/lucash-aarch64-apple-darwin.tar.gz`);
  });

  it("stops when it cannot find the newest release", () => {
    const paths = fixture();

    const run = install(paths, ["--dir", join(paths.root, "bin")]);

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("error: cannot find the newest release");
  });

  it("keeps the installed lucash when the new build does not run on the system", () => {
    const paths = fixture();
    publish(paths, "v9.9.9", "aarch64-apple-darwin", { runs: false });
    const folder = join(paths.root, "bin");
    mkdirSync(folder);
    executable(join(folder, "lucash"), "#!/bin/sh\necho 'lucash 1.0.0'\n");

    const run = install(paths, ["--dir", folder], { latest: "v9.9.9" });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("error: the aarch64-apple-darwin build of lucash does not run on this system");
    expect(version(join(folder, "lucash"))).toBe("lucash 1.0.0");
    expect(readdirSync(folder)).toEqual(["lucash"]);
  });

  it("installs in LUCASH_BIN, else in ~/.local/bin", () => {
    const paths = fixture();
    publish(paths, "v9.9.9", "aarch64-apple-darwin");
    const lucashBin = join(paths.root, "lucash-bin");

    expect(install(paths, [], { latest: "v9.9.9", env: { LUCASH_BIN: lucashBin } }).status).toBe(0);
    expect(install(paths, [], { latest: "v9.9.9" }).status).toBe(0);

    expect(version(join(lucashBin, "lucash"))).toBe("lucash 9.9.9");
    expect(version(join(paths.home, ".local/bin/lucash"))).toBe("lucash 9.9.9");
  });

  it("tells the user when the install folder is not in PATH", () => {
    const paths = fixture();
    publish(paths, "v9.9.9", "aarch64-apple-darwin");
    const folder = join(paths.root, "bin");

    expect(install(paths, ["--dir", folder], { latest: "v9.9.9" }).stderr).toContain(`note: ${folder} is not in your PATH`);
    expect(install(paths, ["--dir", folder], { latest: "v9.9.9", path: [folder] }).stderr).not.toContain("note:");
  });

  it("refuses an unknown option", () => {
    const paths = fixture();

    const run = install(paths, ["--canary"]);

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("error: unknown option: --canary");
    expect(run.urls).toEqual([]);
  });

  it("prints its usage for --help", () => {
    const paths = fixture();

    const result = spawnSync("sh", [SCRIPT, "--help"], { encoding: "utf8" });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh");
    expect(readFileSync(paths.log, "utf8")).toBe("");
  });

  it.skipIf(spawnSync("sh", ["-c", "command -v shellcheck"]).status !== 0)("passes shellcheck as a POSIX sh script", () => {
    const result = spawnSync("shellcheck", ["--shell=sh", "--severity=style", SCRIPT], { encoding: "utf8" });

    expect(result.stdout).toBe("");
    expect(result.status).toBe(0);
  });
});
