# Metis website

Static Astro site at `/metiswww/`. Use Node 22.12+ and a Git checkout of
[Metis](https://github.com/techspeque/metis) alongside this repository.
Set `METIS_SOURCE` to use another checkout.

```sh
# Only if ../metis is missing:
git clone --depth 1 https://github.com/techspeque/metis.git ../metis
npm ci
npm run dev
```

## What stays in sync

Every build reads the installer commands from the Metis README and renders
the top-level Markdown files in `docs/`. Edit the originals in Metis. Restart
the dev server after changing the sibling checkout. Each page links to the
source at the checkout's HEAD; uncommitted local edits appear in the preview
but won't appear on GitHub.

The Pages workflow checks out Metis `main` on website releases, manual
runs on `main` and a daily schedule (04:23 UTC). This tracks development
docs, which can get ahead of published binaries. No tokens or API requests
are needed in the browser. The homepage example and guide descriptions are
handwritten; review them when the workflow or terminology changes.

## Acceptance checks

Run `npm run verify` for TypeScript, static generation and internal link
and fragment validation. A failure prevents deployment. Use `npm run preview`
to check the production build at the project base path.

- New visitor: find the right installer and copy it without the shell prompt.
  Follow **Get started** to the local walkthrough.
- Returning developer: open **Docs**, press `/`, enter `metis next` and
  press Enter to jump to the CLI entry. Search covers section titles and CLI
  command names. Verify that copying a multiline example preserves line breaks.
- Test both themes and narrow screens. Code and wide tables should scroll
  independently. With JavaScript disabled all installers and guides remain
  readable through ordinary links.
