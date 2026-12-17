## Summary

<!-- 1–3 sentences: what changed and why -->

## Type

- [ ] Feature
- [ ] Fix
- [ ] Docs
- [ ] Refactor
- [ ] Chore / CI

## Surfaces touched

- [ ] Python CLI (`mandalay_bay` / `blackjack` / `poker`)
- [ ] Web terminal (`docs/`)
- [ ] Pixel RPG (`docs/rpg/`)
- [ ] Docs / Quarto site (`docs/*.md`, `wiki/`, `*.qmd`)
- [ ] Tests / tooling

## Test plan

- [ ] `python3 -m pytest -q` (or scoped tests for this change)
- [ ] `ruff check mandalay_bay blackjack poker tests`
- [ ] Web/RPG changes: `node scripts/validate-docs-imports.mjs`, the `scripts/smoke-test-*.mjs` / `scripts/test-*-regressions.mjs` loop, and the browser suites (`smoke-test-web.py`, `test-terminal-browser-regressions.py`, `test-web-interaction-gaps.py`, `smoke-test-site-bundle.py`)
- [ ] Packaging changes: `python3 scripts/smoke-test-packages.py` (needs `build` and `setuptools>=77`)
- [ ] Manual check of affected surface(s) above

See `scripts/README.md` for what each script covers; the Checks workflow runs all of the above.

## Notes

<!-- Breaking changes, follow-ups, screenshots/links if useful -->
