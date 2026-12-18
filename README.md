# Haokun Ren — Open Source

A bilingual Jekyll portfolio built on [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io) and its Minimal Mistakes theme foundation.

| Language | Route |
| --- | --- |
| English (default) | `/` |
| Chinese | `/zh/` |

The previous `/en/` route redirects to `/`; `/about/` and `/about.html` redirect to `/zh/`.

## Content

- Drag the mountain or timeline, use the previous/next controls, or press the arrow keys on the slider to explore merged pull requests. Expand a project to browse five more entries at a time. Without JavaScript, the full project lists remain available.
- Use the copy button beside the email address. If clipboard access is blocked, the address opens for manual copying.
- `_data/projects.yml` describes the four pinned repositories. `_data/merges.csv` is a snapshot of public PRs by `J4ck1e2000`, newest first by UTC merge time and PR number. The counts are derived from those rows, not fetched from GitHub on page load.

- Edit the headline, education, and collaborators in `_pages/about.md` and `_pages/en.md`. The profile and contact links share the footer.
- Keep masthead labels in `_data/navigation.yml`.
- The profile name and localized biography are stored under `author` in `_config.yml`.

## Framework

The shared layout, masthead, sidebar profile, and Sass theme use the AcadHomepage/Minimal Mistakes component structure. Upstream theme assets are based on AcadHomepage commit [`2cc1577`](https://github.com/RayeRen/acad-homepage.github.io/tree/2cc1577eeaf2f74dede6d016a70722dbd409ea2f). This project retains the upstream MIT license and notices for its theme dependencies.

The mountain uses [Canvas UI Asciify](https://canvasui.dev/docs/components/asciify) by David Haz. The shipped JavaScript includes its MIT + Commons Clause notice. Libre Franklin is served locally under the SIL Open Font License. GitHub Pages needs no JavaScript build step.

## Local development

```bash
bundle install
bash run_server.sh
bundle exec jekyll build
```

There is no automated test suite. Verify changes by building and inspecting `_site/index.html` and `_site/zh/index.html`.

## Optional integrations and deployment

Google Analytics and Scholar citation display are disabled until their IDs and data source are configured. `google_scholar_crawler/` remains a standalone utility and has no active homepage workflow. Pushing to `master` triggers GitHub Pages deployment.
