# Publishing the Quarto docs site (Posit Connect Cloud)

The project docs site (`index.qmd`, `play.qmd`, `rpg.qmd` and the guides in `docs/`) is a Quarto website published to Posit Connect Cloud:

**https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/**

This is a developer note. It is not part of the rendered site.

## Target

| Field | Value |
|-------|-------|
| Content id | `019f9a67-d5c9-226b-b6b1-a86d1655be69` (recorded in [`_publish.yml`](../_publish.yml)) |
| Public share URL | https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/ |

`scripts/publish_posit_degen_llms.py` only updates content ids on its allowlist (`ALLOWED_CONTENT_IDS`, which holds the id above). It refuses any other id, including one edited into `_publish.yml`. `--force-new` creates a brand-new content item; add the printed id to the allowlist before publishing to it again.

The script does not edit `_quarto.yml`. `site-url` there is set by hand to the public share URL.

## Local render

Requires Quarto ≥ 1.10 and a Python environment with the repo root on `PYTHONPATH` plus `jupyter` for the code cells in `index.qmd` and `rpg.qmd`. The cells use only the standard library and `mandalay_bay`.

```bash
quarto check
quarto render    # writes _site/
```

`index.qmd` and `rpg.qmd` set `freeze: false`, so their numbers are worked out again on every render and there is no cached output to commit.

## Publish

```bash
python scripts/publish_posit_degen_llms.py               # render, then update the allowlisted content id
python scripts/publish_posit_degen_llms.py --skip-render # publish the existing _site/
python scripts/publish_posit_degen_llms.py --screenshot out.png  # also save a screenshot of the live page
```

Authentication, in order of preference:

1. Environment variables: `POSIT_CONNECT_CLOUD_REFRESH_TOKEN` (enough on its own), optional `POSIT_CONNECT_CLOUD_ACCESS_TOKEN`, `POSIT_CONNECT_CLOUD_ACCOUNT_ID` and `POSIT_CONNECT_CLOUD_ACCOUNT_NAME`.
2. A local dotenv file at `~/.config/posit-connect-cloud.env` (mode `600`) with the same keys.
3. Device-code OAuth: the script prints a URL and code and waits for approval.

After a refresh or device login the script caches the token response in `~/.config/posit-connect-cloud/tokens.json` (or under `$XDG_CONFIG_HOME`), readable only by you (file `600`, directory `700`). Never commit tokens.

## Verify

The script fetches the public share URL after publishing and checks for HTTP 200 and the expected page text (`--expect` to override).

## Relationship to the other surfaces

| Surface | Host | Source |
|---------|------|--------|
| The casino and the resort walk | GitHub Pages (`gh-pages` branch `/docs`) | `main/docs/**` HTML/JS, published with `bash scripts/deploy-gh-pages.sh` |
| Project docs site | Posit Connect Cloud | Quarto (`index.qmd`, `docs/*.md`) |
| GitHub Wiki | github.com/Exios66/degen-llms/wiki | `wiki/`, published with `bash scripts/sync-github-wiki.sh` |

The Quarto site documents the game; it does not replace the GitHub Pages deploy.
