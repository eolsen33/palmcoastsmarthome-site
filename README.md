# Palm Coast Smart Home & Handyman Services

Static marketing website for **Palm Coast Smart Home and Handyman Services** — a licensed & insured handyman and smart home business serving Palm Coast, FL.

Converted from an Express/EJS app to a fully static **HTML / CSS / JS** site (no server runtime required).

## Structure

```
index.html          Single-page site (nav, hero, trust strip, services, gallery, contact)
css/styles.css      Styles (brand palette: navy #2a5252 / orange #bd4d28)
js/main.js          Mobile nav, smooth scroll, AJAX contact form
images/             Logo + work gallery (jpg + webp), grouped by category
favicon.ico
robots.txt
sitemap.xml
```

## Contact form

The form posts via AJAX to the site's own form backend (a PocketBase instance on
the studio server; source and settings in `_backend/`):

```
https://smarthomedb.ericolsen.studio/api/form/send
```

Messages are emailed to `palmcoastsmarthome@gmail.com`. A post from anywhere but
the live domain (a local preview, for example) is marked [TEST] and goes to the
studio instead. Hidden `_honey` and `botcheck` honeypot fields filter bots.
If the form's host ever changes, update the CSP in both `.htaccess` and
`index.html`. (Formsubmit.co was used until 2026-12.)

## Contact info

- **Phone:** (386) 848-0879
- **Email:** palmcoastsmarthome@gmail.com
- Serving Palm Coast & surrounding communities

## Local preview

It's a static site — open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Deploy

Upload the folder contents to any static host (Hostinger, Netlify, etc.).
Root paths (`/css`, `/js`, `/images`) assume the project root is the web root.
