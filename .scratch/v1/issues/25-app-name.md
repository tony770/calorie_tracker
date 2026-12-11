# 25: App name

**What to build:** Replace the working name "Calorie Tracker" with the app's real name everywhere a user or an installer sees it. Do it early: an installed PWA keeps the name it was installed with, and phones (iOS especially) are slow to pick up a change, so every install before the rename shows the old name for a while. See PRODUCT.md (Users: daily users and evaluators).

**Blocked by:** none (needs the name chosen)

**Status:** needs-info

- [ ] The developer has chosen a name and a short name (12 characters or fewer, for the home screen label)
- [ ] PWA manifest: `name`, `short_name`, and a `description`
- [ ] `index.html`: `<title>`, `apple-mobile-web-app-title`, and the `<meta name="description">`
- [ ] The app header `<h1>` and the sign-in screen show the name
- [ ] DESIGN.md frontmatter `name`, PRODUCT.md, README title
- [ ] The Google OAuth consent screen's app name (Google Cloud console, done by hand; name only, no logo, so it needs no brand verification)
- [ ] Playwright and unit tests that assert on "Calorie Tracker" still pass (or are updated)

Out of scope: the logo and icons (ticket 26), the Railway domain, the repository name.
