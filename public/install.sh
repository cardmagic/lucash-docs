#!/bin/sh
#
# Installs lucash, lsc, lv, and lvx from a GitHub release of lucash-org/lucash.
#
#   curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh
#   curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh -s -- --version 0.4.0
#
# The script checks the SHA-256 hash of the archive before it installs a file. When the
# GitHub CLI (gh) is logged in, it also checks the build attestation of the archive.
# It uses only POSIX sh, so dash, busybox ash, bash, and zsh can run it.

set -eu

REPOSITORY="lucash-org/lucash"
RELEASE_WORKFLOW="${REPOSITORY}/.github/workflows/lucash-release.yml"
# Only v0.5.0 was attested before the repository moved to lucash-org.
LEGACY_RELEASE_TAG="v0.5.0"
LEGACY_RELEASE_COMMIT="fee62cea85e52ebfb405f1ef98d93238447fb96e"
LAST_UNATTESTED="0.4.0"
OTHER_WAYS="read https://lucash.org/docs/getting-started/ for other ways to install"

usage() {
    cat <<'EOF'
Installs lucash, lsc, lv, and lvx from a release of lucash.

Usage:
  curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh
  curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh -s -- [options]

Options:
  --version <version>  The release to install, such as 0.4.0. The default is the newest release.
  --dir <folder>       The folder for the commands. The default is $LUCASH_BIN, else ~/.local/bin.
  --require-attestation
                       Stop when gh cannot check the build attestation of the archive.
  -h, --help           Print this help.

The script checks the SHA-256 hash of the archive before it installs a file. When the
GitHub CLI (gh) is logged in, it also checks that the release workflow of lucash-org/lucash
built the archive on a GitHub-hosted runner.
EOF
}

say() {
    echo "lucash-install: $*" >&2
}

die() {
    say "error: $*"
    exit 1
}

fetch() {
    curl --proto '=https' --proto-redir '=https' --tlsv1.2 -fsSL --retry 3 "$@"
}

download() {
    fetch -o "$2" "$1" || die "cannot download $1"
}

sha256() {
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$1" | cut -d ' ' -f 1
        return
    fi
    shasum -a 256 "$1" | cut -d ' ' -f 1
}

check_version() {
    case "$1" in
        "" | *[!0-9A-Za-z.+-]*) die "the version '$1' is not valid" ;;
    esac
}

parse_args() {
    version=""
    install_dir="${LUCASH_BIN:-}"
    require_attestation=""
    while [ $# -gt 0 ]; do
        case "$1" in
            --version)
                [ -n "${2:-}" ] || die "--version needs a value"
                version="$2"
                shift
                ;;
            --dir)
                [ -n "${2:-}" ] || die "--dir needs a value"
                install_dir="$2"
                shift
                ;;
            --require-attestation)
                require_attestation=1
                ;;
            -h | --help)
                usage
                exit 0
                ;;
            *)
                die "unknown option: $1 (see --help)"
                ;;
        esac
        shift
    done
    if [ -n "${install_dir}" ]; then
        return
    fi
    [ -n "${HOME:-}" ] || die "HOME is not set; use --dir <folder>"
    install_dir="${HOME}/.local/bin"
}

detect_target() {
    os="$(uname -s)"
    arch="$(uname -m)"
    case "${arch}" in
        x86_64 | amd64) arch="x86_64" ;;
        aarch64 | arm64) arch="aarch64" ;;
        *) die "no lucash build for the ${arch} architecture; ${OTHER_WAYS}" ;;
    esac
    case "${os}" in
        Darwin) target="${arch}-apple-darwin" ;;
        Linux) target="${arch}-unknown-linux-gnu" ;;
        *) die "no lucash build for ${os}; ${OTHER_WAYS}" ;;
    esac
}

resolve_tag() {
    if [ -n "${version}" ]; then
        check_version "${version}"
        tag="v${version#v}"
        return
    fi
    latest_url="$(fetch -I -o /dev/null -w '%{url_effective}' "https://github.com/${REPOSITORY}/releases/latest")" ||
        die "cannot find the newest release"
    tag="${latest_url##*/}"
    case "${tag}" in
        v[0-9]*) check_version "${tag}" ;;
        *) die "cannot find the newest release" ;;
    esac
}

download_archive() {
    archive="lucash-${target}.tar.gz"
    base="https://github.com/${REPOSITORY}/releases/download/${tag}"
    say "downloading ${base}/${archive}"
    download "${base}/${archive}" "${tmp_dir}/${archive}"
    download "${base}/lucash-${target}.sha256" "${tmp_dir}/${archive}.sha256"
    expected="$(cut -d ' ' -f 1 <"${tmp_dir}/${archive}.sha256")"
    actual="$(sha256 "${tmp_dir}/${archive}")"
    if [ -z "${expected}" ] || [ "${expected}" != "${actual}" ]; then
        die "the SHA-256 hash of ${archive} does not match the checksum file of ${tag}"
    fi
    say "verified the SHA-256 hash of ${archive}"
}

older_than() {
    left="${1#v}."
    right="${2#v}."
    for _ in 1 2 3; do
        left_part="${left%%.*}"
        right_part="${right%%.*}"
        left="${left#*.}"
        right="${right#*.}"
        left_part="${left_part%%[!0-9]*}"
        right_part="${right_part%%[!0-9]*}"
        if [ "${left_part:-0}" -lt "${right_part:-0}" ]; then
            return 0
        fi
        if [ "${left_part:-0}" -gt "${right_part:-0}" ]; then
            return 1
        fi
    done
    return 1
}

find_gh() {
    gh_problem=""
    if ! command -v gh >/dev/null 2>&1; then
        gh_problem="the GitHub CLI (gh) is not installed"
        return
    fi
    if ! gh attestation verify --help 2>/dev/null | grep -q -- --source-ref; then
        gh_problem="the GitHub CLI (gh) is too old"
    fi
}

check_attestation() {
    for source_ref in "refs/tags/${tag}" refs/heads/main; do
        gh_status=0
        gh attestation verify "${tmp_dir}/${archive}" \
            --repo "${REPOSITORY}" \
            --signer-workflow "${RELEASE_WORKFLOW}" \
            --source-ref "${source_ref}" \
            --deny-self-hosted-runners \
            >/dev/null 2>"${tmp_dir}/gh.err" || gh_status=$?
        if [ "${gh_status}" -eq 0 ]; then
            return
        fi
        if [ "${gh_status}" -eq 4 ]; then
            gh_problem="the GitHub CLI (gh) is not logged in"
            return
        fi
    done
    if [ "${tag}" = "${LEGACY_RELEASE_TAG}" ] && check_legacy_attestation; then
        return
    fi
    cat "${tmp_dir}/gh.err" >&2
    die "the build attestation of ${archive} does not match the release workflow of ${REPOSITORY}"
}

check_legacy_attestation() {
    # GitHub retains the release attestation under the original owner. Verify
    # the original tag and commit, exact signer, and immutable certificate IDs.
    gh attestation verify "${tmp_dir}/${archive}" \
        --owner cardmagic \
        --signer-workflow cardmagic/lucash/.github/workflows/lucash-release.yml \
        --source-ref "refs/tags/${LEGACY_RELEASE_TAG}" \
        --source-digest "${LEGACY_RELEASE_COMMIT}" \
        --signer-digest "${LEGACY_RELEASE_COMMIT}" \
        --deny-self-hosted-runners \
        --format json \
        --jq '.[] | select(.verificationResult.signature.certificate.sourceRepositoryIdentifier == "16277" and .verificationResult.signature.certificate.sourceRepositoryOwnerIdentifier == "1264") | "verified"' \
        >"${tmp_dir}/gh.result" 2>"${tmp_dir}/gh.err" &&
        grep -qx 'verified' "${tmp_dir}/gh.result"
}

verify_attestation() {
    if ! older_than "${LAST_UNATTESTED}" "${tag}"; then
        no_attestation="lucash ${tag} has no build attestation, because attestations start after v${LAST_UNATTESTED}"
        [ -z "${require_attestation}" ] || die "${no_attestation}"
        say "note: ${no_attestation}"
        return
    fi
    find_gh
    if [ -z "${gh_problem}" ]; then
        check_attestation
    fi
    if [ -z "${gh_problem}" ]; then
        say "verified the build attestation of ${archive}"
        return
    fi
    [ -z "${require_attestation}" ] || die "cannot check the build attestation: ${gh_problem}"
    say "note: ${gh_problem}, so the script did not check the build attestation. A logged-in gh also checks that the release workflow built the archive."
}

stage() {
    cp "${tmp_dir}/$1" "$2" || die "cannot write to ${install_dir}"
    chmod 755 "$2"
    "$2" --version >"${tmp_dir}/$1.version" 2>/dev/null ||
        die "the ${target} build of lucash does not run on this system; ${OTHER_WAYS}"
}

install_binaries() {
    tar -xzf "${tmp_dir}/${archive}" -C "${tmp_dir}" lucash lsc || die "cannot extract ${archive}"
    mkdir -p "${install_dir}" || die "cannot make ${install_dir}"
    staged_lucash="$(mktemp "${install_dir}/.lucash.tmp.XXXXXX")" || die "cannot write to ${install_dir}"
    staged_lsc="$(mktemp "${install_dir}/.lsc.tmp.XXXXXX")" || die "cannot write to ${install_dir}"
    stage lucash "${staged_lucash}"
    stage lsc "${staged_lsc}"
    mv -f "${staged_lucash}" "${install_dir}/lucash" || die "cannot write to ${install_dir}"
    mv -f "${staged_lsc}" "${install_dir}/lsc" || die "cannot write to ${install_dir}"
    ln -sf lucash "${install_dir}/lv" || die "cannot write to ${install_dir}"
    ln -sf lucash "${install_dir}/lvx" || die "cannot write to ${install_dir}"
    say "installed $(head -n 1 "${tmp_dir}/lucash.version") and $(head -n 1 "${tmp_dir}/lsc.version") in ${install_dir}"
}

physical_path() {
    echo "$(cd "$(dirname "$1")" && pwd -P)/$(basename "$1")"
}

check_path() {
    found="$(command -v lucash)" || true
    if [ -z "${found}" ]; then
        say "note: ${install_dir} is not in your PATH. Add it to PATH in the startup file of your shell."
        return
    fi
    if [ "$(physical_path "${found}")" != "$(physical_path "${install_dir}/lucash")" ]; then
        say "note: the command lucash runs ${found}, not ${install_dir}/lucash"
    fi
}

remove() {
    if [ -n "$1" ]; then
        rm -rf "$1"
    fi
}

cleanup() {
    remove "${tmp_dir}"
    remove "${staged_lucash}"
    remove "${staged_lsc}"
}

main() {
    parse_args "$@"
    detect_target
    resolve_tag
    staged_lucash=""
    staged_lsc=""
    tmp_dir="$(mktemp -d)"
    trap cleanup EXIT
    trap 'exit 129' HUP
    trap 'exit 130' INT
    trap 'exit 143' TERM
    download_archive
    verify_attestation
    install_binaries
    check_path
}

main "$@"
