/** Checks the odds of the games played away from the casino floor: the pool deck and the Velvet Ledger. */
let failures = 0;
const check = (ok, message) => { if (!ok) failures += 1; console.log(`${ok ? "ok" : "FAIL"} ${message}`); };

for (const venue of ["pool", "velvet_ledger"]) await (await import(`./odds-checks/${venue}.mjs`)).default(check);
if (failures) { console.error(`${failures} venue odds check(s) failed`); process.exit(1); }
console.log("venue odds: all checks passed");
