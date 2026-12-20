# lucash-docs

The source of https://lucash.org, the site of [lucash](https://github.com/lucash-org/lucash): a regular old bash shell with modern gradual typing.

```sh
pnpm install
pnpm dev
```

The site is a static [Astro](https://astro.build) site with Tailwind CSS. It also serves the install script of lucash, [`public/install.sh`](public/install.sh), at https://lucash.org/install.sh. Cloudflare Workers Builds deploys each push to `main`. [AGENTS.md](AGENTS.md) has the commands, the content rules, and the deploy settings.
