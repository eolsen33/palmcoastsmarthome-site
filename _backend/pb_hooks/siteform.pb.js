/// <reference path="../pb_data/types.d.ts" />

// Site form kit. POST /api/form/send  (JSON, urlencoded or multipart)
//   Any named fields are the visitor's answers. Understood by name: name, email (or _replyto),
//   phone, message. Plumbing: _subject, _form (which form on the site), _next (where a no-script
//   post goes afterwards), _honey / website (bot traps), attachment (optional files).
// Saves the submission, then emails the business. Answers { ok: true, success: true } only when
// the mail server accepted the message, so a page never thanks a visitor for a lost message.
// A browser post with no script (no "Accept: application/json") is redirected to _next instead.
routerAdd("POST", "/api/form/send", (e) => {
  const L = require(`${__hooks}/siteform_lib.js`)
  const cfg = require(`${__hooks}/siteform_config.js`)
  const b = e.requestInfo().body || {}
  const wantsJson = /json/i.test(e.request.header.get("Accept") || "") || /json/i.test(e.request.header.get("Content-Type") || "")
  const from = e.request.header.get("Origin") || e.request.header.get("Referer") || ""
  // A site whose own server relays the form (PHP, Node) has no browser Origin to show. It proves
  // itself with the X-Form-Key header instead; the key lives in the FORM_SERVER_KEY environment
  // value on this instance and in that site's private server config, never in a repository.
  const serverKey = $os.getenv("FORM_SERVER_KEY")
  const keyed = !!serverKey && serverKey.length >= 24 && e.request.header.get("X-Form-Key") === serverKey
  const live = keyed || new RegExp(cfg.liveOrigin, "i").test(from)
  const call = cfg.fallback || "Please call or email us instead."

  const next = L.oneLine(b._next, 300)
  const nextOk = next && new RegExp(cfg.liveOrigin, "i").test(next) ? next : ""
  const page = (title, line) => e.html(200, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    "<title>" + L.esc(title) + '</title><body style="font-family:Arial,Helvetica,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1rem;line-height:1.5">' +
    "<h1>" + L.esc(title) + "</h1><p>" + L.esc(line) + "</p>" + (cfg.siteUrl ? '<p><a href="' + L.esc(cfg.siteUrl) + '">Back to the website</a></p>' : "") + "</body>")
  const done = () => wantsJson ? e.json(200, { ok: true, success: true })
    : (nextOk ? e.redirect(303, nextOk) : page("Thank you", "Your message was sent."))
  const fail = (code, msg) => wantsJson ? e.json(code, { ok: false, success: false, error: msg, message: msg })
    : page("That didn’t go through", msg)

  // bot traps: bots fill every field. Pretend it worked.
  if (L.clean(b._honey, 200) || L.clean(b.website, 200)) return done()
  const traps = cfg.honeypots || []
  for (let i = 0; i < traps.length; i++) if (L.clean(b[traps[i]], 200)) return done()

  const answers = L.answers(b).filter((a) => traps.indexOf(a[0]) < 0)
  // field names are matched loosely: "First Name", "first-name" and "first_name" are the same field
  const norm = (k) => String(k).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")
  const get = function () {
    for (let a = 0; a < arguments.length; a++)
      for (let i = 0; i < answers.length; i++) if (norm(answers[i][0]) === arguments[a] && answers[i][1]) return answers[i][1]
    return ""
  }
  const d = {
    answers,
    name: L.oneLine(get("name", "full_name", "your_name", "fullname") || [get("first_name", "firstname", "fname", "first"), get("last_name", "lastname", "lname", "last")].join(" "), 120),
    email: L.oneLine(get("email", "email_address", "your_email") || b._replyto, 200).toLowerCase(),
    phone: L.oneLine(get("phone", "tel", "phone_number", "telephone", "mobile", "cell"), 40),
    message: L.clean(get("message", "comments", "comment", "details", "notes", "how_can_we_help"), 8000),
    formName: L.oneLine(b._form, 60),
    subject: L.oneLine(b._subject || b.subject, 150),
    live,
  }
  if (d.email && !L.validEmail(d.email)) return fail(400, "That email address doesn’t look right. Please check it and send again.")
  const phoneOk = d.phone.replace(/\D/g, "").length >= 10
  if (!answers.length || (!d.email && !phoneOk)) return fail(400, "Please add an email address or a phone number with area code so we can answer you.")
  const need = cfg.required || []
  for (let i = 0; i < need.length; i++) {
    if (!get(need[i].toLowerCase())) return fail(400, "Please fill in: " + L.label(need[i], cfg) + ".")
  }

  const ip = e.realIP()
  const ago = (min) => new Date(Date.now() - min * 60000).toISOString().replace("T", " ")
  // If the instance is not told to trust the proxy header, every visitor looks like 127.0.0.1;
  // the per-address limit would then lock everyone out, so it only runs on a real address.
  const realAddr = ip && ip !== "127.0.0.1" && ip !== "::1"
  // a keyed server relay always arrives from that server's one address: only the hourly cap applies
  if ((realAddr && !keyed && e.app.countRecords("form_submissions", $dbx.exp("ip = {:ip} AND created >= {:since}", { ip, since: ago(L.PER_IP_MINUTES) })) >= L.PER_IP_LIMIT) ||
      e.app.countRecords("form_submissions", $dbx.exp("created >= {:since}", { since: ago(60) })) >= L.HOURLY_LIMIT) {
    return fail(429, "Too many messages in a short time. " + call)
  }

  let files = []
  try { files = (e.findUploadedFiles("attachment") || []).slice(0, L.MAX_FILES) } catch (_) { files = [] } // none sent
  for (let i = 0; i < files.length; i++) {
    if (files[i].size > L.MAX_FILE_BYTES) return fail(400, "That file is too large (10 MB at most). Try a smaller one.")
  }

  const fields = {}
  answers.forEach((a) => { fields[a[0]] = a[1] })
  const rec = new Record(e.app.findCollectionByNameOrId("form_submissions"))
  rec.set("name", d.name); rec.set("email", d.email); rec.set("phone", d.phone); rec.set("message", d.message)
  rec.set("fields", fields); rec.set("form", d.formName); rec.set("ip", ip)
  rec.set("test", !live); rec.set("mailed", false); rec.set("source_page", L.oneLine(from, 200))
  if (files.length) rec.set("files", files)
  try {
    e.app.save(rec)
  } catch (err) {
    console.log("siteform save failed:", String(err))
    return fail(400, files.length ? "That file isn’t one we can take. Try a PDF or a photo, or send without it." : "That didn’t go through. " + call)
  }

  const saved = rec.getStringSlice("files")
  const base = e.app.settings().meta.appURL.replace(/\/+$/, "")
  d.fileUrls = saved.map((f) => base + "/api/files/form_submissions/" + rec.id + "/" + f)

  if (!L.notify(e.app, cfg, d, files)) return fail(502, "That didn’t go through. " + call)
  try {
    rec.set("mailed", true)
    e.app.save(rec)
  } catch (err) {
    console.log("siteform mark-mailed failed (mail was sent):", String(err))
  }
  return done()
})
