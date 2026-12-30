# Dhruv Patel, portfolio

Live at https://unfortunatelyhuman.github.io/portfolio/. Plain HTML, CSS and JavaScript, with no build step.

## Change the words, pictures, resume or theme

Open https://unfortunatelyhuman.github.io/portfolio/#edit on a phone or computer. Change anything, watch it on the page, and press **Save**.

Saving asks for a GitHub key. The editor links to the right page on GitHub: choose "Only select repositories", pick `portfolio`, press "Generate token", and paste the key. It works for 90 days and only for this repository. The site never stores it, so keep it in your password manager. To cancel it, delete it under GitHub Settings, Developer settings, Personal access tokens.

Every save is a commit to `main`, so an old version can always be brought back. You can also edit `content.json` by hand.

## How it is kept safe

- There is no server, database or login to break into. The only way in is your GitHub account, so keep two-factor sign-in on.
- The browser may only run and load files from this site, and may only contact this repository and the message form (the Content-Security-Policy in `index.html`). If you add an outside service, add its address there.
- The editor never stores the GitHub key, refuses keys that open more than they should, and won't open inside another site.
- Words from `content.json` are always shown as text, links must start with `https://`, and pictures must be files of this site.
- The 3D library and fonts are copies kept here, so nobody else can change them.

If a key ever leaks, delete it under GitHub Settings, Developer settings, Personal access tokens. It stops working at once.

## Files

- `content.json`: every word, link, picture and the theme
- `js/content.js`: puts `content.json` on the page
- `js/page.js`, `js/models.js`: scrolling and the 3D phone
- `js/palettes.js`: the five themes, and the maths for your own colours
- `js/editor.js`, `js/store.js`: the editor and saving to GitHub

To run it on your computer: `python3 -m http.server`, then open http://localhost:8000.
