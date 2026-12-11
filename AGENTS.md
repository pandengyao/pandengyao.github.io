# AGENTS.md

Rules for AI coding agents working in this repo. For humans, see [README.md](./README.md).

**This repo is public.** Everything committed is world-readable and stays in git history.

## Never

- Show the owner's Chinese name anywhere (pages, PDFs, images, metadata, this repo). Use "Pandeng Yao" in both languages.
- Commit a phone number, any email other than `pandeng.yao@outlook.com` (the only public one, set in `cv.yaml`), salary data, or anything from `drafts/` (git-ignored, private notes).
- Commit `src/content/notes/`, `.ai-garden/`, `public/cv/` or `cv/build/`. They are generated.
- Edit notes here. Notes live in [ai-garden](https://github.com/pandengyao/ai-garden); fix them there.
- Add a certificate scan or photo. An award gets a link only when the organizer published an official record.
- Use a third-party image or GIF without a licence that allows reuse (MIT, CC BY, …). Credit it in the caption and keep the licence file next to it in `public/papers/`.
- Invent facts for the CV or the About page: numbers, dates, titles, PR status. Check PRs and papers against GitHub, arXiv or Crossref.
- Create anything under `/open-llm-notes/`: that path belongs to the separate Open LLM Notes site.
- Push, change GitHub Pages settings, or touch ai-garden without the owner's OK.

## Conventions

- Every visible string exists in Chinese and English: `{ zh, en }` in `src/data/*.yaml`, `t` in `src/i18n.ts`.
- `src/data/cv.yaml` is the single source for the About page and both PDFs. `cv: false` keeps an item off the PDF. After editing it, run `npm run cv` and check both PDFs still fit on two pages.
- Styling: Tailwind utilities for layout, `src/styles/global.css` for tokens and note typography. Colours come from the CSS variables, never hard-coded.
- Before committing, `npm run build` must pass.
