export const SITE_URL = "https://lucash.org";
export const TAGLINE = "Lucash: Provably Safe Bash for Agents";
export const DESCRIPTION =
  "Lucash is bash with types, contracts, and Z3 proofs: a guardrail against AI hallucinations in the scripts that agents run.";
export const REPOSITORY_URL = "https://github.com/lucash-org/lucash";
export const SPEC_URL = `${REPOSITORY_URL}/blob/main/docs/lucash/language.md`;
export const COMMITS_URL = `${REPOSITORY_URL}/commits/main`;
export const RELEASES_URL = `${REPOSITORY_URL}/releases`;
export const INSTALL_COMMAND = `cargo install --locked --git ${REPOSITORY_URL} lucash-shell lsc`;
export const CONTRACTS_SINCE = "0.2.0";
export const PACKAGES_SINCE = "0.3.0";
export const VERIFY_SINCE = "0.6.0";
export const HOMEBREW_COMMAND = "brew install cardmagic/tap/lucash";
export const HOMEBREW_HEAD_COMMAND = "brew install --HEAD cardmagic/tap/lucash";
export const INSTALL_SCRIPT_COMMAND = `curl --proto '=https' --tlsv1.2 -fsSL ${SITE_URL}/install.sh | sh`;
export const NEW_ISSUE_URL = `${REPOSITORY_URL}/issues/new`;
export const HOMEBREW_FORMULA_URL = "https://github.com/cardmagic/homebrew-tap/blob/main/Formula/lucash.rb";
export const PLAYGROUND_URL = "https://play.lucash.org";
export const EMBED_URL = `${PLAYGROUND_URL}/embed`;
