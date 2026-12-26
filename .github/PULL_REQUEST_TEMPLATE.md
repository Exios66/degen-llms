## Summary

<!-- One to three sentences: what changed and why -->

## Type

- [ ] Feature
- [ ] Fix
- [ ] Docs
- [ ] Refactor
- [ ] Chore / CI

## Surfaces touched

- [ ] The Python CLI (`mandalay_bay` / `blackjack` / `poker`)
- [ ] The casino (`docs/`)
- [ ] The resort walk (`docs/rpg/`)
- [ ] Docs / Quarto site (`docs/*.md`, `wiki/`, `*.qmd`)
- [ ] Tests / tooling

## Test plan

- [ ] `python3 -m pytest -q` (or scoped tests for this change)
- [ ] `ruff check .`
- [ ] Casino or walk changes: `node scripts/validate-docs-imports.mjs`, the `scripts/smoke-test-*.mjs` and `scripts/test-*-regressions.mjs` loop, and the browser suites that cover the change
- [ ] Room changes: `node scripts/check-rooms.mjs <mapId>`
- [ ] Rule or price changes: made in both `docs/js/` and the Python engine, and `node scripts/smoke-test-odds.mjs` passes
- [ ] Packaging changes: `python3 scripts/smoke-test-packages.py` (needs `build` and `setuptools>=77`)
- [ ] Played by hand on each surface ticked above, on a phone-sized screen too if it is in the browser

See `scripts/README.md` for what each script covers. The Checks workflow runs all of the scripts above.

## Notes

<!-- Breaking changes, follow-ups, screenshots/links if useful -->
