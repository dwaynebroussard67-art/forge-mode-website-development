# Training PDFs are PUBLIC

These files are committed to the public repository and served from the public
frontend at `/training/*.pdf`. Anyone with the URL can download them — the
intake "stamp" only gates the UI and counts accesses; it does **not** control
file access (see `docs/API_HOSTING.md` § "Static-only behavior and access
boundary").

**Do not add confidential training material here.** If real file-level access
control is ever needed, the assets must move out of the public frontend
(e.g. private authenticated storage behind the API) — that would be a new
feature, not a setting.

The "Forge Mode-Sales-Training-Guide" may be referenced by public hiring
material; treat everything in it as world-readable.
