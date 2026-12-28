// Site form kit: shared helpers. Handlers run in isolated VMs, so each handler must
// require() this file itself. Per-site values live in siteform_config.js, never here.

module.exports = {
  PER_IP_LIMIT: 5, // requests per address in PER_IP_MINUTES
  PER_IP_MINUTES: 10,
  HOURLY_LIMIT: 120, // whole instance; a backstop, the per-address limit does the work
  MAX_FIELDS: 40,
  MAX_VALUE: 4000,
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  MAX_FILES: 3,

  clean(v, max) {
    if (Array.isArray(v)) v = v.join(", ")
    return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max)
  },
  oneLine(v, max) {
    return this.clean(v, max).replace(/[\r\n]+/g, " ")
  },
  validEmail(v) {
    return /^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[a-z]{2,}$/i.test(v) && v.length <= 200
  },
  esc(v) {
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  },
  label(key, cfg) {
    if (cfg.labels && cfg.labels[key]) return cfg.labels[key]
    const s = key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim()
    return s.charAt(0).toUpperCase() + s.slice(1)
  },

  /** Picks the visitor's answers out of the request body. Keys starting with "_" are form
   *  plumbing (subject, redirect, bot trap) and never shown as answers. */
  answers(body) {
    const out = []
    const keys = Object.keys(body || {})
    for (let i = 0; i < keys.length && out.length < this.MAX_FIELDS; i++) {
      // "services[]" (checkbox groups) is the same field as "services"; labels may carry
      // punctuation ("Business / Occupation"). The label is escaped when the email is built.
      const k = keys[i].replace(/\[\]$/, "")
      if (!/^[A-Za-z][^\u0000-\u001f<>]{0,79}$/.test(k)) continue
      if (k === "attachment" || k === "website" || k === "access_key" || k === "subject") continue
      const v = this.clean(body[keys[i]], this.MAX_VALUE)
      if (v) out.push([k, v])
    }
    return out
  },

  build(app, cfg, d) {
    const meta = app.settings().meta
    const rows = d.answers.map((a) => [this.label(a[0], cfg), a[1]])
    const row = (k, v) => '<tr><td style="padding:6px 16px 6px 0;color:#4a5563;vertical-align:top;white-space:nowrap">' +
      this.esc(k) + '</td><td style="padding:6px 0;color:#111827">' + this.esc(v).replace(/\n/g, "<br>") + "</td></tr>"
    const lead = "Someone filled in the " + (d.formName ? this.esc(d.formName) + " " : "") + "form on " + this.esc(cfg.site) + "."
    const links = (d.fileUrls || []).map((u, i) => '<a href="' + this.esc(u) + '">file ' + (i + 1) + "</a>").join(", ")
    const filesHtml = links ? "<p>They sent " + links + (d.attached ? " (also attached)" : "") + ".</p>" : ""
    const tail = d.email ? "Reply to this email to answer them." : "They left no email address."
    const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111827">' +
      "<p>" + lead + "</p>" + '<table style="border-collapse:collapse">' + rows.map((r) => row(r[0], r[1])).join("") + "</table>" +
      filesHtml + '<p style="font-size:13px;color:#4a5563;margin-top:24px">' + tail + "</p></div>"
    const text = lead + "\n\n" + rows.map((r) => r[0] + ": " + r[1]).join("\n") +
      ((d.fileUrls || []).length ? "\n\nFiles: " + d.fileUrls.join("  ") : "") + "\n\n" + tail
    const who = d.name ? ": " + d.name : ""
    const msg = {
      // cfg.senderName: for an instance whose own sender name belongs to another part of the
      // business. Plain words only (punctuation breaks the DKIM signature).
      from: { address: meta.senderAddress, name: String(cfg.senderName || meta.senderName || "Website form").replace(/[^A-Za-z0-9 ]/g, "") },
      to: (d.live ? cfg.notify : cfg.testNotify).map((a) => ({ address: a })),
      subject: (d.live ? "" : "[TEST] ") + (d.subject || cfg.subject || "New website message") + who,
      html, text,
    }
    if (d.live && cfg.cc && cfg.cc.length) msg.cc = cfg.cc.map((a) => ({ address: a }))
    if (d.email) msg.headers = { "Reply-To": d.email }
    return msg
  },

  /** Never throws. True only when the mail server accepted the message.
   *  Tries with the files attached first; if that fails, sends again with just the links. */
  notify(app, cfg, d, files) {
    if (files && files.length) {
      try {
        const m = this.build(app, cfg, Object.assign({}, d, { attached: true }))
        m.attachments = {}
        files.forEach((f, i) => { m.attachments[(i + 1) + "-" + f.originalName.replace(/[^A-Za-z0-9._-]/g, "_").slice(-80)] = f.reader.open() })
        app.newMailClient().send(new MailerMessage(m))
        return true
      } catch (err) {
        console.log("siteform mail with files failed, retrying without:", String(err))
      }
    }
    try {
      app.newMailClient().send(new MailerMessage(this.build(app, cfg, d)))
      return true
    } catch (err) {
      console.log("siteform mail failed:", String(err))
      return false
    }
  },
}
