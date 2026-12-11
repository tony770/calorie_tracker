# 25: App name

**What to build:** Replace the working name "Calorie Tracker" with the app's real name everywhere a user or an installer sees it. Do it early: an installed PWA keeps the name it was installed with, and phones (iOS especially) are slow to pick up a change, so every install before the rename shows the old name for a while. See PRODUCT.md (Users: daily users and evaluators).

**Blocked by:** none

**Status:** ready-for-human

- [x] The developer has chosen a name and a short name (12 characters or fewer, for the home screen label)
- [x] PWA manifest: `name`, `short_name`, and a `description`
- [x] `index.html`: `<title>`, `apple-mobile-web-app-title`, and the `<meta name="description">`
- [x] The app header `<h1>` and the sign-in screen show the name
- [x] DESIGN.md frontmatter `name`, PRODUCT.md, README title
- [ ] The Google OAuth consent screen's app name (Google Cloud console, done by hand; name only, no logo, so it needs no brand verification)
- [x] Playwright and unit tests that assert on "Calorie Tracker" still pass (or are updated)

Out of scope: the logo and icons (ticket 26), the Railway domain, the repository name.

## Comments

**2026-12-11.** The name is **Spoonlift** (also the short name, 9 characters): a spoon for eating, a lift in the gym. "Two Plates" was chosen first and dropped: an iPhone and Apple Watch strength-training log already uses that name, and "TwoPlates" is a meal-planning app. "Repast" was dropped because it mostly means the meal after a funeral. A quick App Store and web search found no app called Spoonlift (not a trademark clearance). The code and docs are done. The browser tab now reads "<screen> · Spoonlift" through a router `TitleStrategy` (`app-title.ts`), because route titles used to replace the whole document title. **Left for the developer:** rename the app on the Google OAuth consent screen in the Google Cloud console (name only), then mark this resolved.

Not renamed, on purpose: the `calorie_tracker` database and repository, the `com.calorietracker` Java package, and the walking skeleton's status message "Calorie tracker is up and connected to Postgres". That message is stored by migration V1, so changing it needs a new migration; it is a leftover that ticket 06 already plans to remove from the shell.

