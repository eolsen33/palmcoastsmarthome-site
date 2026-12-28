# Contact form backend

The contact form posts to `https://smarthomedb.ericolsen.studio/api/form/send` (PocketBase instance
`palm-coast-smart-home` on the studio VPS, port 8135). It saves each message in `form_submissions`
and emails it to the business. Shared kit: `/Volumes/External 1/DevStorage/site-forms-kit/`.

- Who gets the email: `pb_hooks/siteform_config.js` (`notify`). Copy the file to
  `/opt/pocketbase/palm-coast-smart-home/pb_hooks/` after a change (one file at a time).
- A post from anywhere but the live site is marked [TEST] and goes to the studio.
- Admin login: `SUPERUSER.local` (not in git).
- This folder is in the web root (the repo is deployed whole); `.htaccess` answers 404 for `/_backend`.
