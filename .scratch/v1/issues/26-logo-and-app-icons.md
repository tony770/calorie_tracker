# 26: Logo and app icons

**What to build:** A simple mark for the app and the full set of icons made from it, so the home screen, splash screen, browser tab and sign-in screen stop showing Angular's default icon before evaluators see the app (ticket 24). It comes after the main screens and celebrations, when the app's look has settled. See DESIGN.md (palette, Only-Floaters-Cast and the rest of the visual rules) and PRODUCT.md.

**Blocked by:** 23 (Celebrations), 25 (App name)

**Status:** ready-for-agent

- [ ] Two or three candidate marks as SVG, drawn from DESIGN.md's palette, for the developer to choose from; the chosen one is recorded in DESIGN.md
- [ ] The mark reads at 48 px on a phone home screen and at 16 px as a favicon
- [ ] Icons generated from the chosen SVG: manifest icons with separate `any` and `maskable` entries (maskable keeps the mark inside the 80% safe zone), 192 and 512 px at least; `apple-touch-icon` 180 px; `favicon.ico` and an SVG favicon
- [ ] Manifest `theme_color` and `background_color`, and `<meta name="theme-color">`, from DESIGN.md tokens
- [ ] The sign-in screen shows the mark and the name above "Sign in with Google" and "Try demo"
- [ ] Checked by hand: installed on Android and iOS, the home screen icon is uncropped and the splash screen matches
- [ ] The source SVG is kept in the repo, so icons can be regenerated

Out of scope: a logo on the Google consent screen (needs Google's brand verification, which takes days; revisit only if the app is opened to the public).
