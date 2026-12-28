// Palm Coast Smart Home: the contact form on palmcoastsmarthome.com.
// Backend: PocketBase "palm-coast-smart-home" on the studio VPS, https://smarthomedb.ericolsen.studio
module.exports = {
  site: "palmcoastsmarthome.com",
  siteUrl: "https://www.palmcoastsmarthome.com/",
  // Only posts from the live site reach the business. Anything else (local preview, curl) is
  // marked [TEST] and goes to the studio instead. The bare domain redirects to www.
  liveOrigin: "^https://(www\\.)?palmcoastsmarthome\\.com(/|$)",
  notify: ["palmcoastsmarthome@gmail.com"],
  testNotify: ["info@ericolsen.studio"],
  subject: "New Contact Form Submission",
  fallback: "Please try again or call (386) 848-0879.",
  labels: {},
  required: [],
  honeypots: ["botcheck"],
}
