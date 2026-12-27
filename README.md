# Haokun Ren — Open Source

A bilingual Jekyll portfolio built on [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io) and its Minimal Mistakes theme foundation.

| Language | Route |
| --- | --- |
| English (default) | `/` |
| Chinese | `/zh/` |

The previous `/en/` route redirects to `/`; `/about/` and `/about.html` redirect to `/zh/`.

## Content

- Drag the mountain or timeline, use the previous/next controls, or press the arrow keys on the slider to explore all public PRs in submission order. Green marks open PRs (including drafts), purple marks merges, and gray marks PRs closed without merging. A status change updates the color without moving the PR.
- On load, the page refreshes public PRs directly from GitHub's search API so new PRs and status changes appear without waiting for the scheduled sync. If the API is unavailable or rate-limited, the committed snapshot remains on screen.
- Use the copy button beside the email address. If clipboard access is blocked, the address opens for manual copying.
- The timeline shows the original submission date. Project lists show the merge or closing date when applicable, otherwise the submission date. Dates are in UTC. Expand a project to browse five more entries at a time. Without JavaScript, the full lists remain available.
- `_data/projects.yml` pins projects and supplies bilingual descriptions. Other repositories appear automatically with their latest PR title.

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

GitHub Pages publishes from the root of `master`. With Actions enabled, **Sync public pull requests** runs on an hourly schedule (GitHub may delay scheduled runs). It commits `_data/pull_requests.csv` only when the snapshot changes and requests a Pages rebuild. The committed CSV is the no-JavaScript and offline fallback; browsers also fetch the latest public PRs from GitHub's unauthenticated search API on page load and re-render the timeline, counts and project lists. No personal token is needed.

To refresh on demand or retry a failed build, use **Actions → Sync public pull requests → Run workflow** on `master`. For a local preview, sign in with `gh auth login`, run `ruby .github/sync_prs.rb`, then build the site. Pull the latest `master` before editing because automated updates can advance the branch.

Google Analytics and Scholar citation display are disabled until their IDs and data source are configured. `google_scholar_crawler/` remains a standalone utility and has no active homepage workflow.
