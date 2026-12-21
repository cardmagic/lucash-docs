import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = resolve(__dirname, "../public/install.sh");
const DOWNLOADS = "https://github.com/lucash-org/lucash/releases/download/";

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
  printf '%s' "https://github.com/lucash-org/lucash/releases/tag/$FAKE_LATEST"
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

const GH = `#!/bin/sh
if [ "$1 $2 \${3:-}" = "attestation verify --help" ]; then
  echo "  --signer-workflow string"
  echo "  --source-ref string"
  exit 0
fi
echo "$*" >>"$GH_LOG"
if [ -n "\${FAKE_GH_LEGACY:-}" ]; then
  case " $* " in
    *" --owner cardmagic "*)
      case "$FAKE_GH_LEGACY" in
        verified) echo verified; exit 0 ;;
        wrong-repo-id | wrong-owner-id) exit 0 ;;
        *) echo "gh: historical verification failed" >&2; exit 1 ;;
      esac ;;
  esac
  echo "gh: no attestation matched" >&2
  exit 1
fi
if [ -n "\${FAKE_GH_PASS_REF:-}" ]; then
  case " $* " in
    *" --source-ref $FAKE_GH_PASS_REF "*) exit 0 ;;
  esac
  echo "gh: no attestation matched" >&2
  exit 1
fi
status="\${FAKE_GH_STATUS:-0}"
[ "$status" -eq 0 ] || echo "gh: verification failed" >&2
exit "$status"
`;

interface Fixture {
  root: string;
  bin: string;
  ghBin: string;
  hostBin: string;
  releases: string;
  log: string;
  ghLog: string;
  home: string;
}

const HOST_COMMANDS = [
  "basename",
  "bash",
  "cat",
  "chmod",
  "cp",
  "cut",
  "dash",
  "dirname",
  "grep",
  "gzip",
  "head",
  "ln",
  "mkdir",
  "mktemp",
  "mv",
  "rm",
  "sh",
  "sha256sum",
  "shasum",
  "tar",
];

function hostBin(folder: string) {
  mkdirSync(folder);
  for (const name of HOST_COMMANDS) {
    const found = spawnSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" });
    if (found.status === 0) {
      symlinkSync(found.stdout.trim(), join(folder, name));
    }
  }
}

interface Run {
  status: number | null;
  stderr: string;
  urls: string[];
  ghCalls: string[];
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
  const paths = {
    root,
    bin: join(root, "stubs"),
    ghBin: join(root, "gh-stub"),
    hostBin: join(root, "host-bin"),
    releases: join(root, "releases"),
    log: join(root, "curl.log"),
    ghLog: join(root, "gh.log"),
    home: join(root, "home"),
  };
  for (const folder of [paths.bin, paths.ghBin, paths.releases, paths.home]) {
    mkdirSync(folder);
  }
  hostBin(paths.hostBin);
  executable(join(paths.bin, "curl"), CURL);
  executable(join(paths.bin, "uname"), UNAME);
  executable(join(paths.ghBin, "gh"), GH);
  writeFileSync(paths.log, "");
  writeFileSync(paths.ghLog, "");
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

interface GhOptions {
  status?: number;
  passRef?: string;
  legacy?: "verified" | "wrong-repo-id" | "wrong-owner-id" | "wrong-source-digest" | "wrong-signer-digest" | "wrong-workflow" | "wrong-asset-digest";
}

interface InstallOptions {
  shell?: string;
  latest?: string;
  os?: string;
  arch?: string;
  path?: string[];
  env?: Record<string, string>;
  gh?: GhOptions;
}

function install(paths: Fixture, args: string[], options: InstallOptions = {}): Run {
  const { shell = "sh", latest, os = "Darwin", arch = "arm64", path = [], env = {}, gh } = options;
  const ghPath = gh ? [paths.ghBin] : [];
  const result = spawnSync(shell, [SCRIPT, ...args], {
    encoding: "utf8",
    env: {
      PATH: [...path, ...ghPath, paths.bin, paths.hostBin].join(":"),
      HOME: paths.home,
      CURL_LOG: paths.log,
      GH_LOG: paths.ghLog,
      ...(gh?.status === undefined ? {} : { FAKE_GH_STATUS: String(gh.status) }),
      ...(gh?.passRef ? { FAKE_GH_PASS_REF: gh.passRef } : {}),
      ...(gh?.legacy ? { FAKE_GH_LEGACY: gh.legacy } : {}),
      FAKE_RELEASES: paths.releases,
      FAKE_OS: os,
      FAKE_ARCH: arch,
      ...(latest ? { FAKE_LATEST: latest } : {}),
      ...env,
    },
  });
  const lines = (file: string) => readFileSync(file, "utf8").split("\n").filter(Boolean);
  return { status: result.status, stderr: result.stderr, urls: lines(paths.log), ghCalls: lines(paths.ghLog) };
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
      "https://github.com/lucash-org/lucash/releases/latest",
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
    expect(install(paths, ["--dir", folder], { latest: "v9.9.9", path: [folder] }).stderr).not.toContain("is not in your PATH");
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

  describe("the build attestation", () => {
    const VERIFY = (ref: string) =>
      new RegExp(
        `^attestation verify \\S+/lucash-aarch64-apple-darwin\\.tar\\.gz --repo lucash-org/lucash --signer-workflow lucash-org/lucash/\\.github/workflows/lucash-release\\.yml --source-ref ${ref} --deny-self-hosted-runners$`,
      );

    it("checks the attestation of the tag with gh before an install", () => {
      const paths = fixture();
      publish(paths, "v9.9.9", "aarch64-apple-darwin");
      const folder = join(paths.root, "bin");

      const run = install(paths, ["--dir", folder], { latest: "v9.9.9", gh: {} });

      expect(run.status).toBe(0);
      expect(run.ghCalls).toHaveLength(1);
      expect(run.ghCalls[0]).toMatch(VERIFY("refs/tags/v9.9.9"));
      expect(run.stderr).toContain("verified the build attestation of lucash-aarch64-apple-darwin.tar.gz");
    });

    it("accepts the attestation of a rebuild of the tag on main", () => {
      const paths = fixture();
      publish(paths, "v9.9.9", "aarch64-apple-darwin");

      const run = install(paths, ["--dir", join(paths.root, "bin")], { latest: "v9.9.9", gh: { passRef: "refs/heads/main" } });

      expect(run.status).toBe(0);
      expect(run.ghCalls[1]).toMatch(VERIFY("refs/heads/main"));
      expect(run.stderr).toContain("verified the build attestation");
    });

    it("verifies the pre-transfer v0.5.0 attestation only against the original signed identity", () => {
      const paths = fixture();
      publish(paths, "v0.5.0", "aarch64-apple-darwin");
      const folder = join(paths.root, "bin");

      const run = install(paths, ["--dir", folder, "--require-attestation"], { latest: "v0.5.0", gh: { legacy: "verified" } });

      expect(run.status).toBe(0);
      expect(run.ghCalls).toHaveLength(3);
      expect(run.ghCalls[0]).toMatch(VERIFY("refs/tags/v0.5.0"));
      expect(run.ghCalls[1]).toMatch(VERIFY("refs/heads/main"));
      expect(run.ghCalls[2]).toContain("--owner cardmagic --signer-workflow cardmagic/lucash/.github/workflows/lucash-release.yml --source-ref refs/tags/v0.5.0");
      expect(run.ghCalls[2]).toContain("--source-digest fee62cea85e52ebfb405f1ef98d93238447fb96e --signer-digest fee62cea85e52ebfb405f1ef98d93238447fb96e --deny-self-hosted-runners");
      expect(run.ghCalls[2]).toContain('sourceRepositoryIdentifier == "16277" and .verificationResult.signature.certificate.sourceRepositoryOwnerIdentifier == "1264"');
      expect(run.stderr).toContain("verified the build attestation");
    });

    it.each([
      "wrong-repo-id", "wrong-owner-id", "wrong-source-digest", "wrong-signer-digest", "wrong-workflow", "wrong-asset-digest",
    ] as const)("rejects a historical attestation with %s", (legacy) => {
      const paths = fixture();
      publish(paths, "v0.5.0", "aarch64-apple-darwin");
      const folder = join(paths.root, "bin");

      const run = install(paths, ["--dir", folder], { latest: "v0.5.0", gh: { legacy } });

      expect(run.status).toBe(1);
      expect(run.ghCalls).toHaveLength(3);
      expect(existsSync(folder)).toBe(false);
    });

    it("never accepts the previous owner for a later release", () => {
      const paths = fixture();
      publish(paths, "v0.5.1", "aarch64-apple-darwin");
      const folder = join(paths.root, "bin");

      const run = install(paths, ["--dir", folder], { latest: "v0.5.1", gh: { legacy: "verified" } });

      expect(run.status).toBe(1);
      expect(run.ghCalls).toHaveLength(2);
      expect(run.ghCalls.every((call) => call.includes("--repo lucash-org/lucash"))).toBe(true);
      expect(existsSync(folder)).toBe(false);
    });

    it("stops, and installs nothing, when the attestation does not match", () => {
      const paths = fixture();
      publish(paths, "v9.9.9", "aarch64-apple-darwin");
      const folder = join(paths.root, "bin");

      const run = install(paths, ["--dir", folder], { latest: "v9.9.9", gh: { status: 1 } });

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("gh: verification failed");
      expect(run.stderr).toContain("error: the build attestation of lucash-aarch64-apple-darwin.tar.gz does not match the release workflow of lucash-org/lucash");
      expect(existsSync(folder)).toBe(false);
    });

    it("installs with a note when gh is not installed or not logged in", () => {
      const paths = fixture();
      publish(paths, "v9.9.9", "aarch64-apple-darwin");

      const missing = install(paths, ["--dir", join(paths.root, "a")], { latest: "v9.9.9" });
      const loggedOut = install(paths, ["--dir", join(paths.root, "b")], { latest: "v9.9.9", gh: { status: 4 } });

      expect(missing.status).toBe(0);
      expect(missing.stderr).toContain("note: the GitHub CLI (gh) is not installed, so the script did not check the build attestation");
      expect(loggedOut.status).toBe(0);
      expect(loggedOut.stderr).toContain("note: the GitHub CLI (gh) is not logged in, so the script did not check the build attestation");
    });

    it("stops with --require-attestation when gh cannot check the attestation", () => {
      const paths = fixture();
      publish(paths, "v9.9.9", "aarch64-apple-darwin");
      const folder = join(paths.root, "bin");

      const missing = install(paths, ["--require-attestation", "--dir", folder], { latest: "v9.9.9" });
      const loggedOut = install(paths, ["--require-attestation", "--dir", folder], { latest: "v9.9.9", gh: { status: 4 } });

      expect(missing.status).toBe(1);
      expect(missing.stderr).toContain("error: cannot check the build attestation: the GitHub CLI (gh) is not installed");
      expect(loggedOut.status).toBe(1);
      expect(loggedOut.stderr).toContain("error: cannot check the build attestation: the GitHub CLI (gh) is not logged in");
      expect(existsSync(folder)).toBe(false);
    });

    it("does not look for an attestation of a release from before attestations", () => {
      const paths = fixture();
      publish(paths, "v0.4.0", "aarch64-apple-darwin");

      const run = install(paths, ["--version", "0.4.0", "--dir", join(paths.root, "bin")], { gh: {} });
      const required = install(paths, ["--version", "0.4.0", "--require-attestation", "--dir", join(paths.root, "strict")], { gh: {} });

      expect(run.status).toBe(0);
      expect(run.ghCalls).toEqual([]);
      expect(run.stderr).toContain("note: lucash v0.4.0 has no build attestation");
      expect(required.status).toBe(1);
      expect(required.stderr).toContain("error: lucash v0.4.0 has no build attestation");
    });

    it("compares each part of the version as a number", () => {
      const paths = fixture();
      publish(paths, "v0.10.0", "aarch64-apple-darwin");

      const run = install(paths, ["--version", "0.10.0", "--dir", join(paths.root, "bin")], { gh: {} });

      expect(run.status).toBe(0);
      expect(run.ghCalls[0]).toMatch(VERIFY("refs/tags/v0.10.0"));
    });
  });

  it.skipIf(spawnSync("sh", ["-c", "command -v shellcheck"]).status !== 0)("passes shellcheck as a POSIX sh script", () => {
    const result = spawnSync("shellcheck", ["--shell=sh", "--severity=style", SCRIPT], { encoding: "utf8" });

    expect(result.stdout).toBe("");
    expect(result.status).toBe(0);
  });
});
