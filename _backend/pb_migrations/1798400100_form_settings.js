/// <reference path="../pb_data/types.d.ts" />

// Site form kit: mail + proxy settings for an instance that exists ONLY to run a website form.
// Do NOT copy this file into an instance that already has its own settings (an app backend):
// there, only the form_submissions migration and the hook files are added.
// Values come from the service's environment file, never from the repository.
// FORM_SENDER_NAME must be plain words (letters, digits, spaces): punctuation breaks the
// From header and Gmail then sends without the DKIM signature (AOL/Yahoo bounce it).

migrate(
  (app) => {
    const s = app.settings()
    s.meta.appName = $os.getenv("FORM_APP_NAME") || "Website form"
    s.meta.appURL = $os.getenv("FORM_APP_URL") || s.meta.appURL
    s.meta.senderName = ($os.getenv("FORM_SENDER_NAME") || "Website form").replace(/[^A-Za-z0-9 ]/g, "")
    s.meta.senderAddress = "info@ericolsen.studio"
    const pass = $os.getenv("FORM_SMTP_PASS")
    if (pass) {
      s.smtp.enabled = true
      s.smtp.host = "smtp.gmail.com"
      s.smtp.port = 587
      s.smtp.username = "info@ericolsen.studio"
      s.smtp.password = pass
      s.smtp.tls = false // STARTTLS on 587
    }
    // Caddy is the only thing in front; it appends the visitor's address to X-Forwarded-For.
    s.trustedProxy.headers = ["X-Forwarded-For"]
    s.trustedProxy.useLeftmostIP = false
    app.save(s)
  },
  (app) => {}
)
