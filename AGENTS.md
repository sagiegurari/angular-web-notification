# AGENTS.md

## Project
angular-web-notification — Web Notifications AngularJS Service Language: JavaScript, version: 3.0.0.

## Commands
- Build: `npm ci`
- Test: `npm test`
- Lint/format: `npm run lint (if defined)` (zero warnings)

## Rules
- No workarounds, fix root cause. Add regression tests.
- All CI green before merge; skipped job = not green. CI cancels only PR runs, ignores tags; publish never cancels.
- Changelog entry for every change; thanks only PR contributors, never issue authors.
- Badges: dynamic only, single line. No static badges.
- Generated files: edit template/source, not generated output.
- Dependencies: latest compatible; audit runtime and dev separately.
- Verify issue is real before fixing; comment fixed-in version and close fixed issues. Report before closing any PR.

## Release
Branch/PR per change; changelog in docs/CHANGELOG.md (or README Release History). Publish to npm via Trusted Publishing publish.yml (provenance, no NPM_TOKEN); bare version tag.

## Repo specifics
Browser-supported code must have browser tests, not only Node tests. Keep package.json/package-lock.json formatting minimal when bumping.
