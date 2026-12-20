export const SITE_URL = "https://lucash.org";
export const TAGLINE = "A regular old bash shell with modern gradual typing.";
export const DESCRIPTION =
  "Start from a bash script, and add types one step at a time. lsc finds type errors before a script runs, and the runtime checks the data that comes in.";
export const REPOSITORY_URL = "https://github.com/lucash-org/lucash";
export const SPEC_URL = `${REPOSITORY_URL}/blob/main/docs/lucash/language.md`;
export const COMMITS_URL = `${REPOSITORY_URL}/commits/main`;
export const RELEASES_URL = `${REPOSITORY_URL}/releases`;
export const INSTALL_COMMAND = `cargo install --locked --git ${REPOSITORY_URL} lucash-shell lsc`;
export const CONTRACTS_SINCE = "0.2.0";
export const PACKAGES_SINCE = "0.3.0";
export const HOMEBREW_COMMAND = "brew install cardmagic/tap/lucash";
export const HOMEBREW_HEAD_COMMAND = "brew install --HEAD cardmagic/tap/lucash";
export const INSTALL_SCRIPT_COMMAND = `curl --proto '=https' --tlsv1.2 -fsSL ${SITE_URL}/install.sh | sh`;
export const NEW_ISSUE_URL = `${REPOSITORY_URL}/issues/new`;
export const HOMEBREW_FORMULA_URL = "https://github.com/cardmagic/homebrew-tap/blob/main/Formula/lucash.rb";
export const PLAYGROUND_URL = "https://play.lucash.org";
export const PLAYGROUND_SHELL_URL = `${PLAYGROUND_URL}/#shell`;
export const EMBED_URL = `${PLAYGROUND_URL}/embed`;
