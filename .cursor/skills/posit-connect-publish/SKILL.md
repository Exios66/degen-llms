---
name: posit-connect-publish
description: >-
  Render the degen-llms Quarto docs site and publish it to Posit Connect Cloud
  (the content id in _publish.yml). Use when the user asks to publish, render,
  or deploy the Quarto site, or to update the Posit Connect Cloud copy of the
  Mandalay Bay / degen-llms docs.
---

# Posit Connect Cloud publish (degen-llms docs site)

End-to-end workflow: **update Quarto pages → `quarto render` → publish to the allowlisted content id → verify**.

Public URL: https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/

## Hard rule: only the allowlisted content id

`scripts/publish_posit_degen_llms.py` updates the id in `_publish.yml` only if it is on the script's `ALLOWED_CONTENT_IDS` allowlist (the degen-llms docs site). It refuses every other id. Never edit the allowlist or `_publish.yml` to point at other content unless the user explicitly asks. `--force-new` creates a brand-new content item.

## Workflow

### 1. Update content

Edit `index.qmd`, `play.qmd`, `rpg.qmd`, and/or the guides listed in `_quarto.yml`. Add new pages to `project.render` plus navbar/sidebar when user-facing.

### 2. Render

```bash
export PYTHONPATH="$PWD${PYTHONPATH:+:$PYTHONPATH}"
quarto check
quarto render
```

Needs Jupyter + pandas/matplotlib for the executable cells in `index.qmd`. Commit the updated `_freeze/` after editing a page with code cells.

### 3. Authenticate

Use environment variables (or the session's secret store):

| Name | Value |
|------|--------|
| `POSIT_CONNECT_CLOUD_REFRESH_TOKEN` | From device OAuth (enough for unattended publish) |
| `POSIT_CONNECT_CLOUD_ACCOUNT_ID` | Optional; the account to create new content under |
| `POSIT_CONNECT_CLOUD_ACCOUNT_NAME` | Optional; picks the account when the login has several |
| `POSIT_CONNECT_CLOUD_ACCESS_TOKEN` | Optional; the script refreshes from the refresh token |

If none are set, the script reads `~/.config/posit-connect-cloud.env` (mode `600`) or falls back to device-code OAuth:

```bash
python scripts/publish_posit_degen_llms.py --skip-render
# prints https://login.posit.cloud/oauth/device?user_code=…
# on success caches tokens in ~/.config/posit-connect-cloud/tokens.json (0600)
```

Never print or commit token values.

### 4. Publish

```bash
python scripts/publish_posit_degen_llms.py
python scripts/publish_posit_degen_llms.py --skip-render            # reuse _site/
python scripts/publish_posit_degen_llms.py --screenshot shot.png    # also capture the live page
```

The script does not touch `_quarto.yml`; `site-url` there is the public share URL and is maintained by hand.

### 5. Verify

The script fetches the public share URL and asserts the title/body markers (`The Mandalay Bay`, guide links). Override with `--expect`.

## Related paths

- Site config: `_quarto.yml`, `styles.scss`
- Publish target: `_publish.yml`
- Helper: `scripts/publish_posit_degen_llms.py`
- Notes: [`dev-notes/posit-publish.md`](../../../dev-notes/posit-publish.md)
