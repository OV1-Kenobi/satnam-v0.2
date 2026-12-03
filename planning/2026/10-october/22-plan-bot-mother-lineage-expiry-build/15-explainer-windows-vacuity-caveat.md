---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [invariants, ci, vacuity, windows, verification, s10, security-posture, satnam-v0.2]
---

# The Windows Vacuity Caveat, Explained

You asked for this in depth before deciding how to resolve it. It is worth the depth, because the defect is not what its name suggests. The name says "Windows vacuity", which sounds like a platform quirk. What is actually wrong is that **every error path in the invariant checker returns the answer that means nothing is wrong.** That is a design property of the script, not a property of Windows.

---

## 1. What the checker is supposed to do

`scripts/check-invariants.mjs` enforces twelve security invariants on every push. They are the spine of Satnam's stated posture: no key material in any column, no JWTs, no nsec in localStorage, no CMAC reaching the server, no OPFS reference in functions, no NFC data server-side, no external font CDN, a dependency cap, a function cap, every NIP-98 function calling `verifyNip98()`, no secret-named console logging, and no `unsafe-eval`.

Each check produces a pass or a fail, and the script exits non-zero if any fail. The script's authority comes entirely from its ability to say "no".

---

## 2. The defect, precisely

Two helper functions do the actual looking, and both are wrong in the same direction.

`grepFiles` is documented at lines 48 to 50 as: "Returns null on actual grep error (exit 2), '' when no matches (exit 1)." That is a correct and careful contract. The implementation at lines 63 to 68 is:

The catch block tests for exit status 1 and returns an empty string, which correctly means "no matches found, the code is clean". Then, under a comment that reads "exit 2 is a real error", it returns **an empty string as well**.

So the function's own comment names the distinction it is about to destroy. Exit 1 and exit 2 both produce the identical value, and both are read by every caller as "clean". The null that the docblock promises is never returned by any path, which means the callers' handling of null is dead code and the intended error signal does not exist.

`countFiles` at lines 88 to 102 is blunter. Its entire error path is a bare `catch { return 0 }`. Zero is then compared against a cap. The function cap invariant asks "at most eight Netlify functions", the count returns zero, and zero is not more than eight, so the invariant passes. **Zero is the most permissive possible answer to a ceiling check**, and it is what every failure returns.

That is the whole defect in one sentence: the checker treats "I could not look" as "I looked and found nothing", and then as "everything is fine".

On Windows specifically, three things trigger it. `grep` is not present on the default PATH, so `execSync` throws with no numeric exit status and the catch falls through to the empty string. `find` resolves to the Windows `find.exe`, which is a different program with different syntax and does not behave as the script assumes, and any failure returns zero. And PowerShell is not the shell the script was written against.

But the important point is that the same collapse would occur on any platform if `grep` were missing, if permissions blocked the read, if the path were wrong, or if the command timed out. Windows is simply where it was noticed.

---

## 3. Why it is silent

Three layers of suppression, and each one alone would have been enough.

The child process's error output goes to a caught exception that discards it, so nothing is printed. The returned value is indistinguishable from a genuine clean result, so no caller can detect the difference. And the script's closing line reports success, so the operator sees a green sentence.

The only trace is that the shell's own stderr may leak to the console when `execSync` inherits the error stream. That is what the implementer saw — "prints a shell error and passes" — and it is the sole reason this was discovered at all. Nothing in the design of the checker surfaced it.

---

## 4. What it actually costs, and what it does not

The good news first, and it is genuinely good: **your CI runs on `ubuntu-latest` for all four jobs.** I verified this in `.github/workflows/ci.yml`. On Ubuntu, `grep` and `find` exist, the checks execute, and a violation is caught before merge. The production gate is real.

So this is not "your security invariants are unenforced". That would be the wrong conclusion and it would overstate the problem.

What is actually lost is narrower and still serious.

**Local verification is worthless as evidence.** A developer or an agent runs the checker, sees twelve passes, and concludes the tree is clean. It is not evidence of anything. We did exactly this during WP-A: the implementation return reported "All 12 invariants passed, exit code 0", and that report was hollow. Our own evidence chain had a link that could not bear weight, and I passed it on without checking. That is the concrete cost, and it has already happened once in this session.

**The feedback loop is slower and worse.** A violation is found at push rather than at the moment it is introduced, which is the difference between a five-second fix and reconstructing which of twenty edits caused it.

**The invariant layer is one environment change from decorative.** If CI ever moves to `windows-latest`, or a runner image drops `grep`, or someone runs the checker inside a container without coreutils, the entire layer silently stops enforcing while continuing to report success. Nothing would alert anyone.

**A hollow pass can be cited in a gate.** This is the one that should worry you most. Security verdicts, QA reports and founder briefings all say "invariants pass". If that phrase can mean "could not look", then the sentence is not evidence, and a gate that rests on it is resting on nothing.

---

## 5. The other half of the same file, which runs the other way

With Git's binaries on the PATH, the checks actually execute — and S10 fails. S10 is "every NIP-98 function calls `verifyNip98()`". It flags three files: `_lib/nip98-replay.ts`, `_lib/rate-limit.ts` and `_lib/supabase-client.ts`.

Those are helper modules. They reference NIP-98 in comments and imports but define no request handler, so they have no handler to verify. The check's heuristic appears to be "any file mentioning NIP-98 must call `verifyNip98()`", which is too coarse.

So the file has **two opposite defects**. On Windows it says yes when it means "I don't know". On Linux it says no when the answer is wrong. One hides real violations; the other invents fake ones.

The second is not harmless. A false positive creates pressure to satisfy it. The obvious way to make S10 green is to add a `verifyNip98()` call to those helper modules — which would be adding an authentication step where no request exists, to please a regex. That is how a broken check gets a real defect introduced in its name. I have seen this pattern enough to flag it before it happens here.

---

## 6. The principle the file is missing

A test suite that cannot fail is not a test suite. The same is true of an invariant checker, and it is a stronger requirement, because the checker is the thing you rely on when you are not looking.

The standard technique is a **canary**: the checker must be run against a fixture that deliberately violates each invariant, and must report failure for it. If the check cannot detect its own planted violation, its pass means nothing. This is the negative test for the test, and it is cheap — one fixture file and one assertion per invariant.

I would put this above every other fix, because it converts "the checker passed" from a claim into evidence, and because it would have caught the Windows vacuity the first time anyone ran it on a machine without `grep`.

---

## 7. The options

**Option A — fail closed.** In `grepFiles`, return a distinct error signal for any status other than 1, and make every caller treat that signal as a failure rather than as clean. In `countFiles`, distinguish "counted zero files" from "could not count", and fail on the latter. This is roughly a dozen lines and it removes the vacuity entirely. It does not fix the Linux false positive.

**Option B — add a canary.** A fixture tree containing one deliberate violation of each invariant, asserted to fail. This proves the checker can fail, on whatever platform it runs. It would have exposed the Windows bug immediately.

**Option C — rewrite the scanning in pure Node.** Replace `execSync('grep …')` with `readdirSync` plus a regex pass. Removes the platform dependency and the shell entirely, and makes the checker hermetic. It is the correct end state and the largest change of the three.

**Option D — narrow S10's heuristic** so it only inspects files that actually export a handler. Fixes the false positive, and removes the pressure to add spurious `verifyNip98()` calls.

**Option E — do nothing locally, rely on CI.** Defensible and cheap, but it leaves every local and agent-run claim of "invariants pass" meaningless, which is the exact failure we just experienced.

---

## 8. My recommendation

**A and B now, C and D as a second small pass.**

A and B together are the smallest change that restores the checker's authority: it must refuse to answer when it cannot look, and it must prove it can fail. They are perhaps forty lines including the fixture.

C is the right end state because a security checker should not depend on a shell tool being installed, but it is a rewrite of a script that currently works on CI, and it should not be bundled with the current change-group.

D matters because the S10 false positive is currently the only thing the checker says when it is finally able to speak, and a checker whose first real output is a wrong answer loses the trust it needs.

**Where this belongs:** not in the current change-group. It is a defect in the verification layer, not in the identity layer, and folding it in would break the discipline that has kept this programme coherent. I would scope it as its own small gated pass immediately after this one closes — and I would put the canary in first, before any of the other fixes, so that the remaining work is done under a checker that can be trusted.

**One thing to decide separately:** whether a local run of the checker may be cited as evidence in a gate at all between now and when A and B land. My recommendation is that it may not, and that gate language should say "invariants verified in CI on `ubuntu-latest`" rather than "invariants pass". That is a wording discipline, but it is the difference between a true statement and a hollow one.

---

## 9. Addendum — a second, independent failure mechanism, measured during WP-A

The sections above were written from reading the script. During the WP-A implementation the implementer did something better than reading it: it reproduced each shell invocation individually, recorded its exit status, and measured which invariants actually execute. The result corrects and deepens what is above.

**Even with Git's GNU `grep` and GNU `find` first on the PATH, five of the twelve checks still do not execute.** The measured split is:

**Genuine on this host: S3, S4, S7, S8, S9, S10 and S12 — seven of twelve.** S9 reported eight Netlify functions, exactly at the cap, which is the correct answer.

**Hollow on this host: S1, S2, S5, S6 and S11 — five of twelve.** Each returned status 255 and never ran its search.

The cause is not the missing binary, and it is not the exit-2 collapse. It is that `execSync` on Windows routes the command through `cmd.exe`, which does not honour the script's single quotes. The patterns are built as `-E 'a|b|c'`, and `cmd.exe` splits that on the pipe. The child process receives a malformed invocation, dies, and the catch converts the death into an empty result — which every caller reads as clean.

The one grep-based check that does run, S10, is the one whose pattern happens to be double-quoted. That is why S10 is also the only check that produces a real answer on this host, and its real answer is the false positive on the three `_lib` helper modules described in section five.

**What this changes.**

The problem is larger than "Windows lacks grep", and larger than the exit-2 collapse. There are three stacked defects: the quoting is wrong for the shell `execSync` uses, the error handling converts every failure into a clean result, and the one check that survives produces a false positive. Installing GNU coreutils fixes none of them.

It also changes the fix, and strengthens the case for the canary. A canary would have caught all three at once, on any platform, the first time the checker ran: a fixture that deliberately violates S1 would have passed, and a passing canary is immediately visibly wrong. Option A — return a distinct error and fail closed — remains necessary but is not sufficient on its own, because with broken quoting the check would then fail closed on *every* run, which is safe but useless and would be "fixed" by loosening it again.

**A third measurement, from WP-E, which changes the count again.** Measured on the **plain PATH** rather than with Git's binaries prepended, the vacuous set is **eight of twelve — S1, S2, S4, S5, S6, S9, S10 and S11** — and only S3, S7, S8 and S12 genuinely execute. So the answer depends on the PATH: four genuine on a bare Windows PATH, seven with GNU tools prepended, and never more than seven.

That is the strongest argument for the canary, and it is a methodological point worth carrying beyond this file: **a vacuity measurement is not a durable fact, it is an observation about one environment.** Re-measure it rather than citing the previous slice's number, because both prior counts in this document were wrong in the optimistic direction.

**Revised recommendation: B first, then A, then C.**

Put the canary in before anything else, because it is the instrument that proves whether a fix worked. Then fail-closed handling. Then the pure-Node rewrite, which removes the shell, the quoting and the platform dependency in one move and is the only one of the three that makes the checker hermetic.

**Two smaller points worth recording.**

S1 was checked by hand on the new migration during WP-A, because the script could not check it. The result is clean: the migration introduces no key-material column. That is a manual check and it should be recorded as manual, not folded into "invariants pass".

And the operator checklist for migration `015` now carries a numbered parse-and-execute step against a disposable Postgres instance, because the SQL has never been through an engine. That is the same principle as the canary, applied one layer down: a text assertion proves the file, never the SQL.
