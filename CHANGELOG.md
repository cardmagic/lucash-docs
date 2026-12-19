# Changelog

## Unreleased

- Add a contracts page for `requires` and `ensures`, and a contracts step on the home page.
- Show functions without parameters, rest parameters, names with a hyphen, expressions with operators, and the new import forms.
- Show the newest lucash release and its archives when a GitHub release has archives.
- Put the Homebrew install first, with the version that the formula installs. Remove the text that said that lucash has no release.
- Show a note on contracts while Homebrew installs a version older than the one that added them.
- Show `rustup update stable` before the install from source, and the vim package.
- Make `llms.txt` at build time, so that its install facts follow the release state.
- Show "A real shell, not a compiler" under the tagline.
- Change the tagline to "A regular old bash shell with modern progressive typing."
- Add the lucash.org site: a landing page and six docs pages (getting started, typed functions, data and blocks, modules, levels, and lsc).
- Show the newest commit of lucash `main` instead of a version number.
- Check each docs example with `lsc` (`pnpm run check:examples`).
