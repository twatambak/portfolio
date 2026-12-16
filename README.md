# portfolio

Personal portfolio of Thiago L. Watambak, gameplay engineer (Unity & C#), live at **https://watambak.dev**.

Plain HTML, CSS and JavaScript, with no build step. The projects live in `projects.json`, and `main.js` builds the cards from it.

## Run locally
`fetch` does not work from `file://`, so serve the folder:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Add a project
Add an entry to `projects.json`:
- `category`: `professional`, `indie` or `prototype`
- `cover`: path to an image or GIF in `assets/` (optional; a placeholder is drawn if it is missing)
- `demo`: URL of a WebGL/HTML5 build, opened in the in-page player (optional)
- `playableOn: "itch"` together with `links.itch`, for games that are playable on itch.io
- `hidden: true` keeps an entry off the page

## Hosting (GitHub Pages + custom domain)
The site is served by GitHub Pages from the root of `main`. The `CNAME` file holds the custom domain (`watambak.dev`); do not delete it.

1. **Repository → Settings → Pages:** Source *Deploy from a branch*, branch `main`, folder `/ (root)`. Custom domain `watambak.dev`.
2. **DNS at the registrar:**
   | Type | Name | Value |
   |---|---|---|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | AAAA (optional) | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
   | CNAME | `www` | `twatambak.github.io` |
3. **Account → Settings → Pages → Add a domain:** verify `watambak.dev` with the TXT record GitHub shows. This stops anyone else from claiming the domain on GitHub Pages.
4. When the DNS check passes, tick **Enforce HTTPS**. `.dev` domains only work over HTTPS (HSTS preload), so the site will not open until the certificate is issued, which can take up to an hour.
