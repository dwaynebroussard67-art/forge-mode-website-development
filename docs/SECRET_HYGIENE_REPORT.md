# WP0 secret hygiene — October 24, 2026

## Scan performed

Fetched full history (`git fetch --unshallow origin`; repository is no longer shallow). At scan time 107 commits were reachable. Ran TruffleHog 2.2.1 with regex and entropy enabled, one-million-commit depth, against fetched origin history:

```sh
PYTHONPATH=/home/user/tools/trufflehog python3 -m truffleHog.truffleHog \
  --repo_path . --json --regex --entropy True --max_depth 1000000 --cleanup .
```

The scanner returned **exit 1 because findings were detected**, not a clean scan: 22 entropy findings across 11 commits, no regex findings. This is the legacy Python TruffleHog scanner, installed outside project dependencies from PyPI. Current Gitleaks release download was attempted but the sandbox could not access its redirected release-assets host; do not misrepresent this as a modern Gitleaks scan. No history rewriting or token verification was performed.

Raw output contains sensitive historical diff material and is deliberately not attached to a PR or committed. The attached `docs/SECRET_SCAN_REDACTED.json` lists detector, path, commit and classification only.

| Paths | Findings | Classification |
|---|---:|---|
| `server/data/staff.json` | 6 | Historical staff credential material (salted password hashes); treat as compromised credential exposure |
| `package-lock.json` | 7 | Package-integrity values; not credentials |
| `.github/workflows/maintenance-foundation.yml` | 2 | Pinned GitHub Action commit hashes; not credentials |
| `src/pages/Admin.tsx`, `src/pages/admin/TeamTab.tsx` | 6 | Password-generator character alphabets; not actual passwords |
| `scripts/api-security.mjs` | 1 | Synthetic order ID; not a credential |

## Tracked-file history checks

- `git log --all -- server/owner-credentials.txt`: no matching committed history found in fetched refs. This does not prove absence from unreachable/deleted history, another repository, chat or external backups.
- `server/data/staff.json`: **was committed**. Relevant history includes `f4a53e7` (September 4), `6ac708d` and `03e3141` (September 23), and `9c77bcf` (October 3, removed/hardened). It is no longer tracked at HEAD.
- Other JSON data paths in history: `additions`, `gifts`, `pipeline_runs`, `sales`, `sentinel`, `targets`, `training_progress`. At HEAD `gifts.json`, `sentinel.json`, and `training_progress.json` remain tracked; do not claim all runtime data has always been excluded. No data-file deletion or production migration was performed in this audit.

## Required owner follow-up

1. Reset all passwords associated with historically committed staff accounts; invalidate old sessions and avoid reusing the historical credentials. Review deployed instances/clones, not just current Git files. No live credential values were fetched or tested.
2. Revoke the GitHub token the owner reports was pasted in chat on October 15. A Git history scan cannot validate revocation of a chat-exposed token. Do this in GitHub settings; do not paste replacement tokens in chat.
3. If an old deployment used a leaked or default signing secret, rotate it securely and invalidate those sessions. No actual signing-key exposure was established by this scan.
4. Run a modern maintained scanner in normal CI/operations as a follow-up; legacy regex/entropy coverage is not exhaustive. No live Stripe/Gmail/API key was confirmed by this scan, and no key was rotated automatically.
5. History rewriting, if desired, requires explicit owner approval. Removing a file in a later commit is not revocation and does not remove earlier copies.

Contact removal is complete in the current source/documents: a repository search for the removed number has no matches. This does not erase the old phone from Git history or update the deployed site until release.
