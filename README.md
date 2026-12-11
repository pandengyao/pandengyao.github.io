# pandengyao.github.io

Personal website of Pandeng Yao: <https://pandengyao.github.io>

English at `/`, Chinese at `/zh/` (old `/en/…` links redirect from the 404 page). Built with [Astro](https://astro.build), deployed to GitHub Pages by GitHub Actions.

## Where things live

| What | Where |
| --- | --- |
| Profile, experience, papers, awards, skills | `src/data/cv.yaml` (feeds the About page **and** the PDF CV) |
| Projects | `src/data/projects.yaml` |
| Paper illustrations | `public/papers/`, referenced by `media` in `cv.yaml`. Third-party files keep their licence next to them |
| Notes | Not in this repo. Read at build time from [ai-garden](https://github.com/pandengyao/ai-garden) |
| Page templates | `src/views/`, routes in `src/pages/` |
| Colours, fonts, note typography | `src/styles/global.css` |
| UI strings in both languages | `src/i18n.ts` |

## Local development

```bash
npm install
npm run dev        # clones ai-garden into .ai-garden/ on first run
npm run cv         # builds public/cv/*.pdf (needs tectonic and Noto CJK fonts)
npm run build      # full build plus the Pagefind search index
npm run preview
```

To preview unpublished notes, point the build at a local ai-garden checkout: `AI_GARDEN_DIR=../ai-garden npm run dev`.

The CV needs [Tectonic](https://tectonic-typesetting.github.io) and the Noto CJK fonts:

```bash
brew install tectonic
brew install --cask font-noto-serif-cjk-sc font-noto-sans-cjk-sc
```

## How notes get here

`scripts/sync-notes.mjs` reads `notes/<topic>/X.md` and `X_en.md` from ai-garden and writes `src/content/notes/` (git-ignored). It never writes to ai-garden. It:

- takes the H1 as the title and drops the `中文 | English` switcher line
- reads the source link and date from the metadata list, and the one-line summary from the topic README
- converts GitHub math (`` $`x`$ ``, ```` ```math ````) for KaTeX
- rewrites links between notes to site URLs and copies `img/` so Astro can optimise the images
- takes "date added" from ai-garden's git history

Notes not listed in a topic README (chapter files such as `X-Ch04.md`) get pages but stay out of lists and RSS.

## Deploying

Every push to `main` builds and deploys. The workflow also rebuilds every 6 hours, so new ai-garden notes appear within a few hours.

For instant updates, ai-garden can trigger a rebuild on push:

1. Create a fine-grained personal access token with access to **this repo only** and the permission **Contents: Read and write**.
2. In ai-garden, add it as an Actions secret named `SITE_DISPATCH_TOKEN`.
3. In ai-garden, add `.github/workflows/notify-site.yml`:

```yaml
name: Notify site
on:
  push:
    branches: [main]
    paths: ['notes/**']
jobs:
  dispatch:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST \
            -H "Authorization: Bearer ${{ secrets.SITE_DISPATCH_TOKEN }}" \
            -H "Accept: application/vnd.github+json" \
            https://api.github.com/repos/pandengyao/pandengyao.github.io/dispatches \
            -d '{"event_type":"ai-garden-updated"}'
```

`/open-llm-notes/` is a separate project site ([open-llm-notes](https://github.com/pandengyao/open-llm-notes)); this repo must never create a path with that name.
