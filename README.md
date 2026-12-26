# Dhruv Patel, portfolio

Live at https://unfortunatelyhuman.github.io/portfolio/. Plain HTML, CSS and JavaScript, with no build step.

## Change the words, pictures, resume or theme

Open https://unfortunatelyhuman.github.io/portfolio/#edit on a phone or computer. Change anything, watch it on the page, and press **Save**.

The first save on a device asks for a GitHub key. The editor links to the right page on GitHub: choose "Only select repositories", pick `portfolio`, press "Generate token", and paste the key. It works for a year, only for this repository, and is kept in that browser only. To cancel it, delete it under GitHub Settings, Developer settings, Personal access tokens.

Every save is a commit to `main`, so an old version can always be brought back. You can also edit `content.json` by hand.

## Files

- `content.json`: every word, link, picture and the theme
- `js/content.js`: puts `content.json` on the page
- `js/page.js`, `js/models.js`: scrolling and the 3D phone
- `js/palettes.js`: the five themes, and the maths for your own colours
- `js/editor.js`, `js/store.js`: the editor and saving to GitHub

To run it on your computer: `python3 -m http.server`, then open http://localhost:8000.
