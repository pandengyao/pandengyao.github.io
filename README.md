# pandengyao.github.io

Personal website of Pandeng Yao: <https://pandengyao.github.io> (English at `/`, Chinese at `/zh/`).

Built with [Astro](https://astro.build). GitHub Actions deploys it to GitHub Pages on every push to `main`, and every 6 hours to pick up new notes.

## Where to edit

| What | Where |
| --- | --- |
| About page and both PDF CVs | `src/data/cv.yaml` |
| Projects | `src/data/projects.yaml` |
| UI strings (zh / en) | `src/i18n.ts` |
| Pages and styles | `src/views/`, `src/pages/`, `src/styles/global.css` |
| Notes | [ai-garden](https://github.com/pandengyao/ai-garden), pulled in at build time by `scripts/sync-notes.mjs` |

## Develop

```bash
npm install
npm run dev     # clones ai-garden into .ai-garden/ on first run
npm run cv      # PDF CVs into public/cv/
npm run build   # site plus the Pagefind search index
```

The CV needs Tectonic and the Noto CJK fonts: `brew install tectonic` and `brew install --cask font-noto-serif-cjk-sc font-noto-sans-cjk-sc`.

To preview unpublished notes from a local checkout: `AI_GARDEN_DIR=../ai-garden npm run dev`.

<details>
<summary>Optional: rebuild as soon as ai-garden changes</summary>

1. Create a fine-grained token with access to this repo only and the permission **Contents: Read and write**.
2. In ai-garden, save it as the Actions secret `SITE_DISPATCH_TOKEN` and add `.github/workflows/notify-site.yml`:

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

</details>
