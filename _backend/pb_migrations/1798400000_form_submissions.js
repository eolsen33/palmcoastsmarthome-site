/// <reference path="../pb_data/types.d.ts" />

// Site form kit: where website form submissions are kept. Written only by the hook route
// (no public API rules). Files are served only to someone holding the record's file link.

migrate(
  (app) => {
    try { app.findCollectionByNameOrId("form_submissions"); return } catch (_) { /* not there yet */ }
    app.save(new Collection({
      type: "base",
      name: "form_submissions",
      listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
      fields: [
        { name: "name", type: "text", max: 120 },
        { name: "email", type: "text", max: 200 },
        { name: "phone", type: "text", max: 40 },
        { name: "message", type: "text", max: 8000 },
        { name: "fields", type: "json", maxSize: 200000 },
        { name: "form", type: "text", max: 60 },
        { name: "files", type: "file", maxSelect: 3, maxSize: 10485760,
          mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif", "application/pdf",
            "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] },
        { name: "ip", type: "text", max: 64 },
        { name: "test", type: "bool" },
        { name: "mailed", type: "bool" },
        { name: "source_page", type: "text", max: 200 },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE INDEX idx_form_submissions_ip_created ON form_submissions (ip, created)"],
    }))
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("form_submissions"))
  }
)
