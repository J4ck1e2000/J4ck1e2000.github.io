# AGENTS.md

Repository guidance for coding agents working on this project.

## Project overview

This is Haokun Ren's bilingual static academic homepage, built with Jekyll (via the `github-pages` gem) and published with GitHub Pages from `J4ck1e2000/J4ck1e2000.github.io`. The theme is AcadHomepage on a Minimal Mistakes foundation, with upstream theme assets pinned to AcadHomepage commit `2cc1577`. The English homepage is `_pages/en.md` served at `/`; the Chinese homepage is `_pages/about.md` served at `/zh/`. The legacy `/en/` route redirects to `/`; `/about/` and `/about.html` redirect to `/zh/`. Use only user-provided or cited professional information.

## Development commands

```bash
bundle install
bash run_server.sh   # bundle exec jekyll liveserve (hawkins)
bundle exec jekyll build
```

There is no automated test suite or JavaScript build step. Verify changes with a Jekyll build and inspect both generated routes (`/` and `/zh/`). `_site/` is generated output and ignored by Git. Changes to `_config.yml` require a server restart. `docs/` (upstream AcadHomepage docs plus local planning notes) and `AGENTS.md` are excluded from the build.

## Content and localization

- `_pages/en.md` (English, `/`) and `_pages/about.md` (Chinese, `/zh/`) are the two homepages. Keep their front matter aligned: `locale`, `lang`, `alternate_url` (drives the language switch), `title`, `description`, and `hero_title` (sidebar tagline). Both pages must keep the same section anchors — `about-me`, `research`, `publications`, `collaborators`, `educations` — and section headings carry emojis by convention.
- `_config.yml` stores the profile under `author`: localized `name.zh/en`, `location.zh/en`, `bio.zh/en`, plus the user-provided `avatar` (`images/avatar.png`), `email`, `github`, and `googlescholar`. Do not add new photos, affiliations, contact details, locations, awards, talks, internships, or social profiles unless the user provides them.
- `_data/navigation.yml` maps each `page.locale` to the masthead labels and in-page anchors (Research / Publications / Collaborators / Educations). `_includes/masthead.html` additionally renders a Home item and a language switch that must link directly to `page.alternate_url`.
- `_data/publications.yml` is the single source for publication records: `id`, `title`, `date`, optional `image` / `image_alt` / `venue`, ordered `authors` (mark the homepage owner with `owner: true`), bilingual `summary.zh/en`, and `arxiv_url` / `pdf_url`. Paper figures live in `images/`.
- `_includes/publication.html` renders each record using the framework's `.paper-box` structure. Only show a venue badge or figure when the record provides real publication data.
- In advisor/collaborator lists, the person's name itself is the hyperlink (homepage or Scholar profile); never print the raw URL as text.
- Do not restore template placeholder sections or sample content.

## AcadHomepage / Minimal Mistakes framework

- `_layouts/default.html` is the shared theme shell: compressed output, skip link, page language, masthead, sidebar, article, and scripts.
- `_includes/sidebar.html` and `_includes/author-profile.html` use Minimal Mistakes author/profile classes: localized name/bio/location, the avatar (a circular `author__avatar-fallback` initials block renders if `author.avatar` is ever unset), and a details row for location, Email, GitHub, and Google Scholar.
- `_includes/seo.html` emits localized `<title>`/description/OG tags, canonical URLs, and `zh-CN`/`en`/`x-default` hreflang links.
- `assets/css/main.scss` imports the upstream theme modules from `_sass/`, then defines the site-specific styles (`.paper-box`, venue `.badge`, masthead layout, language switch, avatar fallback, author details). `_includes/head.html` cache-busts the compiled stylesheet with `?v=site.time`, so no manual version bump is needed after style changes.
- `_includes/head/custom.html` adds the favicon set, site manifest, theme color, `academicons.css`, and conditional MathJax (`page.mathjax: true`). `assets/js/main.min.js` drives the greedy masthead nav; the fonts under `assets/fonts/` and the vendor assets support the upstream theme. `assets/css/collapse.css` and `assets/js/collapse.js` are unused leftovers.
- Keep the project license and upstream attribution notices.

## Optional integrations

Google Analytics is conditional and disabled while `google_analytics_id` is empty. Google Scholar citation stats are also conditional: they require `google_scholar_stats_enabled: true` plus `author.googlescholar`, and fetch `google-scholar-stats/gs_data.json` from the site repository (jsDelivr CDN when `google_scholar_stats_use_cdn: true`, otherwise raw.githubusercontent.com); that data file is not present and no workflow generates it. `google_scholar_crawler/` is retained separately with no active homepage workflow. Do not claim citations update automatically.
