# Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

- Units 1–11 complete. Unit 2 core flow verified working by user (a few minor checklist items still outstanding — see below). Unit 3 fully verified by user, including the RLS cross-learner test. Unit 4 fully verified by user against the spec's complete checklist. Unit 5 fully verified by user, including the migration/Storage apply, the cross-learner Storage RLS test, and the full in-browser checklist. Unit 6 fully verified by user, including the migration apply, RLS direct test, in-browser feedback check, and Langfuse trace check. Unit 7 fully verified by user, including the migration apply, a real triggered run, the mid-job kill/restart durability test, live chat UI status updates, and the cross-learner Realtime RLS test. Unit 8 fully verified by user against the spec's complete checklist, including the migration apply, RLS direct test, and full live click-through. Unit 9 fully verified by user against the spec's complete checklist, including the migration apply, RLS direct test on all four new tables, and full live click-through. Unit 10 fully verified by user against the spec's complete checklist, including the migration apply, RLS direct test, and live document generation/rendering check for both doc types. Unit 11 fully verified by user against the spec's complete checklist, including the migration apply, `anomaly_templates` seed data, RLS direct test on the new/changed tables, and the full live click-through (out-of-order multi-part timing, window-expiry behavior, qualitative scoring output, live status checklist UI).

## Current Goal

**Direction change (2026-08-19).** The user shared the full record of the live pilot training program this product is modeled on (Teams group chat: diagnostic → targeted batches → explain/review/judge → capstone → graduation to live client work, run with a real trainee), plus the actual training content: `BlossomRetail_Variant_A` pack (Opening TB, Sales Register, Purchase Register, Bank Statement xlsx), `AI Accountant's_VA_House_Practices_Rulebook_v0.2.docx`, and 8 training-module docs (in the user's Downloads folder). Three decisions confirmed with the user:

1. Diagnostic (and later capstone) switch to **authored file packs with authored answer keys**; LLM generation remains for adaptive drills between batches.
2. **Free-form chat Q&A** becomes a core feature (grounded in Rulebook + module docs + current exercise, never the answer key).
3. The group chats + pack folder are the complete context (meeting transcript was truncated; user confirmed nothing further needed from it).

`project-overview.md` and `architecture.md` updated 2026-08-19 to reflect this. Unit 13 (AIA transition) is deferred; new unit order proposed:

- **Unit 13R — Rulebook + module-doc grounding**: extract text from the real .docx files into `/lib/llm/grounding/`, replace `RULEBOOK_GROUNDING_PLACEHOLDER` in coaching/hint prompts. Small, unblocks everything else.
- **Unit 14R — Pack-based diagnostic**: seed BlossomRetail Variant A (B later) files to Storage + authored answer key; diagnostic flow serves the pack as download cards instead of calling exercise generation. **Open item: no answer key exists in the pack folder — it must be authored** (derived from the registers + bank statement + Rulebook) and reviewed by the user before seeding; this is real accounting content work, not just code.
- **Unit 15R — Free-form Q&A in chat**: composer accepts free text anytime; new `qa` call type + schema, grounded per architecture.md.
- AIA transition and capstone re-slot after these.

## Session log — 2026-12-10: ANOTHER MONTH'S DAY BOOK WAS SCORED (NETHRAAN), UNFINISHED TOPICS NEVER CAME BACK (PRAJWAL), BOTH FIXED

**1. Another month's Day Book is refused (commit 576d116).** Nethraan sent his December export (`dbdsend.xml`, 12 December vouchers) against his January exercise at 11:05. The voucher count was inside the band and the dates were inside the allowed window, so the gate passed it and it scored 43.8% with 47 errors. His real January upload an hour later (100%) then counted as a corrected pass on 11 topics, and his mastered topics fell from 9 to 1.
- `lib/tutor/submission-gate.ts`: new `checkDayBookMonth`. When the exercise's transactions name dates and no voucher in the Day Book falls in any of those months, the upload is rejected with `day_book_wrong_month` (message names the month asked and the month sent). A mixed export that contains the month passes. Exercises that name no dates (pack, older drills) are not checked. The count check is skipped when this one fires, so the learner sees one reason.
- `lib/chat/export-instructions.ts`: guidance for the new code (re-export both files).
- An invalid upload does not use a correction round, so this mistake now costs the learner nothing.

**2. Unfinished topics come back every month (commit 73bf0da).** After 16 months Prajwal had 10 of 19 topics mastered. The advances, on account, TDS on receipt, the GST set-off and the GST payment had been given once or twice in his first week and never again: the target moves one topic at a time, and the new-topic slot only carries topics never attempted.
- `lib/tutor/select-batch-concepts.ts`: after the target, the failed topics and the new topic, the free weakness slots go to topics that were attempted, are not mastered and were not in the latest month, the one unseen the longest first. The cap of three stays, counted on topics the model has to plan.
- The GST set-off and GST payment return whenever unfinished, on top of the three (the system writes them, they take no slot). An unfinished payment always brings the set-off, even a mastered one: with no set-off there is no payable to pay.
- Nothing changes for a learner with nothing unfinished outside the latest month.
- Dry run on Prajwal's real books (`scripts/dry-run-planned-batch.ts`): built first attempt, 13 transactions, weaknesses purchase basics, GST set-off, GST payment, customer advance, supplier advance; both advances raised and adjusted, set-off appended. No GST payment line because nothing was payable from the prior month.

**3. Nethraan's data (production write, owner's go-ahead "Fix all 3").** The 11 failed `concept_attempts` rows of the wrong upload `f8354d50` were deleted and mastery recomputed with `recomputeMasteryAndModuleProgress`. Mastered went from 2 to 13. The submission row and its 43.8% result stay as history; no score, key or stored export was edited. Backup of the deleted rows: `C:/Users/MRINAL~1.MAN/AppData/Local/Temp/nethraan_wrong_upload_backup_20261210.json` (Temp may be cleaned). His February and the explain month issued at 14:58 were generated before the fix and are left as they are.

**Checks.** Selection and gate suites green; `tsc` and `eslint` clean. Full suite: one unrelated failure, `lib/documents/party-directory.test.ts` "prints only valid GSTINs", a 5 s timeout under load that passes when run alone (untouched code). Note: `npx vitest run` also collects the copy under `.claude/worktrees/` (another session's worktree), which doubles the run; use `--exclude ".claude/**"`.

**Not deployed yet:** 576d116 and 73bf0da need `git push` and a rebuild on the VPS.

## Session log — 2026-12-09: A NOTE SET AGAINST ITS BILL WAS MARKED WRONG (EVERY LEARNER, EVERY GENERATED CREDIT AND DEBIT NOTE), FIXED

Owner asked what was happening with G Nethraan. Read-only: 6 months in 7 days, all uploads scored, no issues raised. Two findings.

His side: he has never sent the written explanation. June (explain month) was scored after the review window closed with "your explanation never arrived"; September (explain month) upload of 09 Dec 10:20 was `validating`, waiting for the same part. Owner given a plain message for him.

Our side, the defect: generated keys write a note as `INV-025 (Against Ref), CN-09` (the bill, then the note's own number). `billReferencesCorrect` required BOTH tokens on the party leg. In Tally the note's number is the voucher number and the whole amount goes against the bill, so the correct posting carries INV-025 alone and was BILL_REFERENCE_WRONG on every upload. Nethraan spent all three August correction rounds on it (99.5% four times) and one of July's; Prajwal hit it in May (all three rounds), June, July, September and October, and cleared October only by splitting Rs 1 onto `New Ref CN-12`, wrong bookkeeping the scorer taught him. The pack's notes (seq 43 `INV-001`, seq 51 `DN-M1`, one number each) were never affected.

Fix (efb1a57): `requiredReferences` in `lib/tutor/score-submission.ts`. On a credit or debit note whose key names at least one `against` reference, the key's own-number references (kind `bill`) stop being required; they may still be allocated, and alone they are still wrong. Any other voucher type, and a note whose key names one number, behave as before. Tests: four in score-submission-audit.test.ts (the first red before the fix): bill alone correct, bill plus note number correct, other bill / note number alone / extra bill / nothing still wrong, a receipt naming two bills still needs both. 1214 tests, tsc, eslint clean. Replayed every stored upload of both learners through the fixed scorer, read-only: every finding identical to the stored one except the note references, which are now correct (Nethraan August 99.5 -> 100, July round 2 99.4 -> 100; Prajwal May 99.4 -> 100, October rounds 0-2 98.8 -> 100).

Nothing in production was rewritten: stored scores, feedback and mastery stay as scored (owner principle: measured on the current month). Stored keys untouched.

Closes 2026-12-08 open item (c): Prajwal uploaded November (100%, GST payment and set-off both accepted) and December (100%).

Open: (a) NOT deployed until `git push` and the VPS deploy; (b) Prajwal should undo the Rs 1 split on DN-M3 and CN-12 in October (and wherever else he used it) once deployed; the split still scores as correct, so nothing forces it; (c) `bill_by_bill_referencing` mastery for both learners lost clean passes to this, not recomputed; (d) allocation AMOUNTS are not checked by the scorer at all (a Rs 1 / Rs 5,899 split passes), not changed here.

## Session log — 2026-12-08: PRAJWAL'S NOVEMBER NEVER GENERATED (GST SET-OFF AND PAYMENT AS THE ONLY WEAKNESSES), FIXED AND GENERATED BY HAND

Owner asked for a check of Prajwal. Read-only checks first: 7 months (April pack + 6 from the planned engine), 31 documents, `audit-delivered-documents.ts` 0 differences, every document file present in storage, every upload scored, no issues. `audit-answer-keys.ts` warnings on his generated months are artefacts of the audit, checked one by one: June's "Rs 1,50,000 not in the key" is the advance figure (the replay passes no open advances), and the "journal text states no amount" warnings read the stored pointer lines ("post month-end note 1...") while the amounts sit in the month-end notes sheet. Sweep of every learner: G Nethraan mid-upload on an explain month (waiting for the written explanation, normal), Prathiba no upload since 23 Sept, Praveen none since 21 Sept.

The defect: his October round-3 upload scored 100% at 10:06 and November never came. `selectBatchConcepts` gave target `gst_payment` with weaknesses `[gst_payment, gst_set_off]`. Both are appended by `appendMonthEndJournals` AFTER `checkBatchComposition`, and the plan prompt tells the model to plan no event for them, so the rule "at least 4 transactions carry a weakness concept" counted 0 on every attempt of every Inngest retry (reproduced with `dry-run-planned-batch.ts`: 3 of 3 attempts rejected). Unsatisfiable in code, for any learner whose weaknesses are only those two.

Fix (6687911): `SYSTEM_BUILT_CONCEPT_TAGS` (`gst_set_off`, `gst_payment`) and `plannableConcepts` in `lib/schemas/exercise.ts`; `checkBatchComposition` counts only plannable weaknesses and skips the weakness floor when none is plannable (strength side, size and trading mix unchanged; a mixed plan such as `[gst_set_off, contra_voucher_basics]` behaves as before); the plan prompt's COMPOSITION line says the same. Tests: three in generate-exercise.test.ts (red first). 1210 tests, tsc, eslint clean. Dry run on his real books: built first attempt in 59s. Then `scripts/advance-learner.ts` generated November for real with the owner's go-ahead: adaptive ba5c7a34, documents-only, 14 transactions, 8 documents (3 vendor invoices, 2 sales invoices, sales register, bank statement, month-end notes), key balanced at Rs 3,85,669.34, GST payment Rs 1,93,870.34 on the bank statement (the payable accumulated since April, first payment ever), set-off as note 3. Document audit after: 8 months, 39 documents, 0 differences.

Open: (a) NOT deployed: until `git push` and the VPS deploy, production still has the old rule, and Prajwal's December will most likely carry the same two weaknesses (a concept needs three clean passes); (b) the Inngest `run-scoring` run queued 10:06 was still retrying, its next retry returns `already-exists`; (c) this is the first live month with a GST payment and the first set-off scored for him: review the scoring of entries 13 and 14 on his first upload (the key's figures come from the keys, his from his own ledgers); (d) seen in the notes, not changed: the model's depreciation rate on Office Equipment moves between months (15% July, 20% August, 15% October and November), the amount is stated each time; (e) the audit artefacts above could be removed by giving the replay the open advances and the notes sheet.

## Session log — 2026-12-07: PRAJWAL'S JUNE NEVER GENERATED (ADVANCES), FIXED AND GENERATED BY HAND

Prajwal used all 3 correction rounds on May (99.4%, only `bill_by_bill_referencing` on INV-016/CN-08 failing); the round-3 upload advanced him, and `generatePlannedExercise` threw on all 12 plans (3 attempts x 4 Inngest retries, ~33 min). Causes, all in code, none the model could fix by retrying: (1) `advanceToAdjust` took the plan's `adjust_advance_ref` verbatim, but the system numbers advances, so the model guessed ("ADV-03", "Bharat Machinery advance ADV-02", "advance received this month") and `adjustAdvance` rejected it; now a ref the books do not hold falls back to the party's ONE open advance on that side (none or several: rejected as before). (2) a credit/debit note at a slab other than its bill's was rejected; the books now decide the note's slab (`allowedGstRates` match on the bill's taxable ratio; a non-standard mixed rate is still rejected). (3) once (1) let advance adjustments through, `checkTextMatchesKey` rejected "adjusting advance X of Rs N" because advances are not open BILLS: `runGenerationChecks` takes optional `openAdvances` (passed by `assertKeyValid`), and advances taken in the same batch (receipt/payment `(Advance)` refs) count as batch figures. (4) the document-backed pointer for a sale/purchase stated the advance amount and failed DOCUMENT_BACKED_TEXT: the pointer now names the advance ref only. Tests: build-key (advance fallback for three wrong guesses; note built at the bill's 18% slab, replacing the old rejection test) and generation-checks (prior and in-batch advance figures). 861 tutor tests, tsc clean. Dry run on Prajwal's real books built June first attempt; then `scripts/advance-learner.ts` generated June for real (explain batch dec58af4, 13 transactions, key balanced at Rs 6,26,200, 3 vendor invoices + bank statement). Open: (a) the deployed app still has the old code until redeployed, so the next learner who reaches an advance month hits the same failure; (b) the run's `inngest/function.failed` event fired but NO onFailure run exists in Inngest Cloud, so `recordNextMonthFailure` never wrote the "next month could not be prepared" notice; the learner saw nothing. Check the failure handler is synced (app resync after deploy) before relying on it.

Later the same day: Prajwal's July (d0b3e496, documents-only, 7 documents) loaded live showing only 4 cards, and the chat tutor told him to flag it. Cause: `attachSourceDocuments` inserted the document rows one at a time (~0.25s each, 06:06:14.2 to 15.7) after the exercise row (06:06:14.0), and the client's next-month poll landed mid-way; a refresh showed all 7. Fix: `insertSourceDocuments` writes a batch's rows in ONE multi-row insert (all or none), and `getNextExercise` returns not-found (keep polling) for a documents-only month that has no documents yet (`documentsStillArriving`). Remaining gap, accepted: a non-documents-only batch with some vendor invoices can still be caught in the single round-trip between the exercise insert and the document insert, and a full page reload in that same instant shows no cards; a refresh fixes both. Tests: source-documents.test.ts (6). 1207 tests, tsc clean. Not deployed.

## Session log — 2026-12-03: TIE-OUT HELP STEP NAMES THE LEDGERS THAT ARE OFF

Prajwal (new intern, April diagnostic, 98.9% partial) failed only `trial_balance_tie_out`; the correction round's pushed step 1 told him to watch "Exporting the Detailed Day Book and Trial Balance". His export was fine: a sales return was posted to Sales and a purchase return to Purchases, so Sales, Purchases, Sales Returns and Purchase Returns were off. Step 1 for a concept is fixed code text (video + guiding question) with no scoring signal. Fix: `openCorrectionRoundOrAdvance` now takes the scored `tb_tie_out_mismatches` (passed from `run-scoring.ts` and `wait-for-submission.ts`) into `HintPromptContext.tieOutMismatches`. For the tie-out concept with mismatches, step 1 names each ledger with its difference and side (a missing ledger with no figure, the coaching invariant), says the cause is a posting not the export, and drops the video; steps 2-3 get it as a `T1` fact (`kind: 'check'`) whose ledger names the grounding check allows, and the fallback opens with it. With no mismatches (a structure-only failure) the video step is unchanged. Open: the help button path (`app/(chat)/chat/actions.ts`) does not carry mismatches (scoring_results does not store them), so a manual help click on a tie-out failure still gets the generic step.

## Session log — 2026-09-30 (later): PACK COMPANY MASTER NOW SAYS BOOKS BEGIN 1 APRIL 2024

Owner instruction. The Company Master sheet of the April pack said "Books beginning from 1-January-2024" while the walkthrough, the Day 1 message and the app say 1 April 2024 (found by the 2026-09-29 pack check). Both stored copies were replaced in the `packs` bucket, `variant-a/1-opening-tb.xlsx` and `variant-a-edu/1-opening-tb.xlsx`: cell B11 of "Company Master" only, every other cell of every sheet compared equal before and after, uploaded with `cacheControl: '0'`, re-downloaded and confirmed (the first re-download after the upload still served the old bytes from the CDN cache; the listing's size and timestamp, and a download a minute later, showed the new file). Originals backed up in `%TEMP%\pack-backup-2026-09-30\`. The owner's own source folder (`Downloads\BlossomRetail_Variant_A`, read by `scripts/seed-pack.mjs`) is not on this machine and still carries the old value: correct it before any re-seed. Learners who already downloaded the sheet keep their copy; the three interns created their companies long ago.

## Session log — 2026-09-30: PRODUCTION AUDIT, AND THE THREE FIXES BEFORE PRATHIBA STARTS

**Audit.** Six ECC reviewers (security, silent failures, database, scoring edge cases, screens, test coverage) plus an operations pass, all read-only. The security reviewer did not finish (session restart); the other five reported. Top items, each confirmed in the code before being reported to the owner:
- Database: the 2026-09-15 column REVOKEs on `exercises.answer_key` and the score columns are probably no-ops (a table-level SELECT grant makes a column-level REVOKE ineffective, and the tracker records the migration was never verified live). Owner asked to run `select has_column_privilege('authenticated','public.exercises','answer_key','select')`; if true, replace the revokes with an allow-list grant. Also: the `submissions` INSERT policy pins only `learner_id` (a learner could insert a scored row); no uniqueness on open submissions or on one batch per month (the 2026-09-07 double batch can recur from two tabs); `learner_profile.license_mode` and `books_begin_date` are learner-writable.
- Silent failures: a run that fails after the score is saved stranded the learner for good (fixed below); a coaching LLM outage discards the scoring run; concept attempts are logged before the run finishes; a storage hiccup is blamed on the learner.
- Scoring edge cases: exact voucher count rejected legitimate splits (fixed below); one receipt against two bills marked wrong on both; ledgers differing only by a number match ("Sales 18%" for "Sales 12%"); a longer name passes for a shorter one; dates never used in matching.
- Screens: no scroll to the newest message (fixed below); no reset-password path; the AI Accountant popup cannot scroll or be closed; the dashboard card is stale; placeholder video panel.
- Tests: strong on pure logic, nothing on the seams (`submitFiles`, the jobs, `buildPlannedBatch`, `assertKeyValid`); three real-data tests silently skip on a fresh clone; one test expires on 2031-01-05.
- Operations: the deploy runs no check; old images are pruned so there is no quick rollback; the health check proves only the process; five commits were unpushed.

**The three fixes (owner: "Fix the 3 ... dont break any code").** Failing test first, then the fix, then an ECC code review whose one HIGH finding (the delay clock ran from upload time, not score time) was corrected before commit.
1. **Stranded learner.** `lib/chat/next-month-status.ts` (pure) decides preparing / delayed (15 minutes after the `scoring_results` row, `getScoredAt`) / completed (`isProgrammeComplete`, the generator's own question). `getNextExercise` returns `{ status: 'note' }` only for a finished programme; the chat's own 12-minute poll budget posts the delayed line, and the poll now survives a dropped request. Both "already scored" refusals and the chat reload say the truthful line instead of "in a minute or two". Both jobs' `onFailure` call `recordNextMonthFailure` when the submission was already scored: one `learner_issues` row per submission (the learner sees it in their list, the owner in the open-issues query; regenerate with `scripts/advance-learner.ts`). Read failures degrade to "preparing", never to a crash.
2. **Scroll.** `ChatShell.tsx` scrolls a sentinel into view on every new message, pending submission, error line or card.
3. **Gate.** `checkVoucherCount` gives generated months the same ceil(10%) band as packs, so a split or combined voucher reaches the scorer (which already reads composites); an empty Day Book is still refused.
- Gates: tsc clean, eslint clean, vitest 1195/1195 (86 files), `next build` compiles. Not checked on screen (needs a fresh account against the live database).

## Session log — 2026-09-29 (night): PART 2b, FOUR ACCURACY GUARDS

The four narrow gaps found while answering "will every exercise stay accurate", each closed with tests. No stored key, document or score was touched, and no existing party's identity changed (the new snapshot proves it).

1. **A near spelling is the same party.** `partyNameViolation` (`lib/tutor/build-key/validate.ts`) already refused "M/s X" and "X LLP"; it now also refuses a name one letter away (two for names of ten letters or more) from a party of the books or from another new party in the same plan (`isNearSpelling`). "Bharath Machinery" beside "Bharat Machinery" used to become a second party with its own GST number.
2. **Delivered identities are locked.** `lib/documents/__snapshots__/party-directory.test.ts.snap` pins the GSTIN, PAN, state and address of all 37 directory parties (`KNOWN_PARTY_KEYS`). The three interns' stored keys were read: every party they have been delivered is in the directory. **If this snapshot ever changes, do not update it: undo the change that moved a party.**
3. **The documents' identity is the books' identity.** A document prints `partyIdentityFor(name)`, the books resolve the same name against the registry; the two differ only if a new name's first GST number is already another party's. `assertKeyValid` now has an `IDENTITY` check for parties new in the batch (a retry with another name settles it). Deviation from the approved plan, on purpose: the builders were NOT given a registry parameter, because the check makes the two agree without changing what any builder prints. An existing party is not checked at generation (no retry could change it); `scripts/audit-delivered-documents.ts` reports it as `IDENTITY_SPLIT`.
4. **A new party is named after a place the books can place.** A new party whose name carries a town or state the directory has no city for ("Pune Textiles", "Lucknow ...") is refused and the message lists the sixteen cities to use (`unplaceablePlaceIn`, `PLACEABLE_CITIES`); the prompt states the same rule. It used to be placed in Karnataka with a Karnataka GST number. Whole words only, so "Agrawal Traders" is not Agra. A new party with no place in its name is a Karnataka party, as before.

- One existing test described the old behaviour of point 4 ("Pune Furnishings" accepted) and was updated.
- **Verification:** tsc clean, eslint clean, vitest 1180/1180 (85 files), `next build` compiles. With the guards active each intern's next month was built again with the real model and audited with their history: 24 documents, 0 differences, nothing saved.
- **Noted for the owner, not changed:** "Sharma Legal (individual)" carries a firm-type PAN letter (F) in its GST number, because the directory pins it as a firm. Changing it would move a delivered identity; it has no effect on any posting (legal fees fall under 194J at the same rate).
- `context/architecture.md` §2 lists the new modules (`lib/reports/`, `lib/chat/export-instructions.ts`) and the owner's read-only scripts.

## Session log — 2026-09-29 (evening): PART 3, EXPORT STEPS ON EVERY REJECTION

Owner instruction: a wrong upload must be answered with the exact steps to export the file again (the F12 / Ledger-wise steps the interns were given by hand), and instructions must be clear everywhere. Before this the app held no export steps at all, and the upload wording was repeated in six places.

- **One source:** `lib/chat/export-instructions.ts` (pure, client-safe): `DAY_BOOK_EXPORT_STEPS`, `TRIAL_BALANCE_EXPORT_STEPS`, `exportSteps`, `exportStepsFor`, `guidanceFor(code)`, `formatRejection(errors)`, `EXPORT_NOTE`. 13 tests, including no em dash and nothing about the answers.
- **Every rejection = the problem, then the steps for the file involved, then "attach both files here again".** A wrongly exported file gets that file's steps (`trial_balance_too_sparse`, new `day_book_not_detailed`); a problem inside the vouchers gets both (`voucher_count_mismatch`, `voucher_dates_out_of_period`, `blank_vouchers`, `parse_failed`); our own failure (`processing_failed`, `no_parts_received`) gets no steps and is no longer wrapped in "Fix these in Tally". The wrapper is shared by `PendingSubmission.tsx` and `lib/chat/build-timeline.ts` (it was copied), and works from the stored code, so rejections already in a learner's history show the steps too.
- **Gate (`lib/tutor/submission-gate.ts`):** a Day Book in which NO voucher carries a ledger line is `day_book_not_detailed`, not a list of blank vouchers to delete (inference: no such export has been seen yet, the rule only fires when every voucher is empty); blank voucher dates read 30-Apr-2024 instead of 20240430.
- **Upload time:** `pairTallyUploads` says which export is missing and gives that file's steps; a file that is not XML gets both.
- **Before the first upload:** every exercise answered with files carries `EXPORT_NOTE` (added in `formatExerciseContent` at display time, so months already issued and the pack's Day 1 message carry it; no SQL needed), and the walkthrough's last step says where the steps are.
- **Checked on real files:** the pilot Day Book and Trial Balance under `xmls/pilot-submission/` (99 vouchers, 71 rows) are accepted; a group-level Trial Balance, half a month and a Day Book without detail each print the matching steps.
- **Open, owner:** the key presses are Tally Prime's as given to the interns (Alt+F2 period, Alt+F5 Detailed, F5 Ledger-wise, F12 Show Opening Balance, Alt+E export as XML). One intern must confirm them on a live Tally; any correction is a one-file change.
- **Deferred:** a feedback line when the Trial Balance has no opening column. The coaching text is fact-grounded and validated; the export note and the steps now ask for the opening column up front, and the tie-out already handles its absence.
- Gates: tsc clean, eslint clean, vitest 1164/1164, `next build` compiles.

## Session log — 2026-09-29 (later still): PART 2a, AUDIT OF DELIVERED DOCUMENTS ACROSS ALL MONTHS

Owner question: will every exercise stay accurate (one GST number and address per party, invoice numbers never wrong or reused, figures equal to the key)? Until now nothing looked ALONG a learner's months; every check looked at one month.

- **Tool.** `scripts/audit-delivered-documents.ts` (read-only) with the checks as pure functions in `lib/reports/document-audit.ts` (14 tests): party GSTIN and address against the directory and across months, GSTIN validity, the company block on every document, a number printed twice (compared by `canonicalRef`, so INV-005 is INV-5), invoice arithmetic, GST head against the printed GSTIN's state, each sales register row against its invoice, each bank statement opening against the previous closing, the documents' identity against the books' identity (`partyIdentityFor` with and without the registry), plus the existing key-against-document checks of `scripts/lib/replay-answer-keys.ts`. `--with-next-month` builds the learner's next month with the real generator and model, saves nothing, and audits it together with the delivered months.
- **Result, three interns, 145 stored documents, all from the deleted generator:** 184 differences (party GSTIN differs from the directory 78, GSTIN not valid 73, key against document 14, GST head 11, bank statement continuity 8). These are the known defects of the old generator (GSTINs drafted by the model, later a check character computed by an earlier rule: Mumbai Suppliers printed `...1ZM` in April 2025, the directory says `...1ZC`). Months May and June 2025 print the directory's identities. Praveen's June invoice numbers (ADV-C01, ADV-C02, ADV-S01 printed as document numbers) were re-found by the tool; known since 2026-09-15, interns were told the right numbers. **Nothing was changed: scored months stay as delivered (owner principle).**
- **Result, the generator in use today:** each intern's next month built and audited with their history: 23 documents, **0 differences** on every check, including the bank statement opening at the previous closing.
- **April pack (files read from storage):** all 36 parties carry the same state in the pack registers as in the directory; the company GSTIN, bank name, branch, account number and IFSC equal the code's constants. The pack carries no party GSTINs. Two wording points for the owner, not changed: the Company Master sheet says "Books beginning from 1-January-2024" while the walkthrough and the Day 1 message say 1 April 2024; the sheet's address has no ", Karnataka" at the end while printed invoices do.
- Gates: tsc clean, eslint clean, tests pass.

## Session log — 2026-09-29 (later): REVIEW MEETING ACTIONS, PART 1: LEARNER HISTORY REPORT

The owner shared the review meeting transcript. Pending from the meeting: one full flow by Prathiba (reviewed from her laptop and from the owner's logs) and the video modules. Owner decisions taken the same day: the AI Accountant stage stays as it is (a new harder month, no repeat of a month already done by hand); graduation is at 90% of topics mastered (not built yet). Approved plan, in order: (1) learner history report, (2) audit of delivered documents, (3) clear export instructions on every rejection, (4) four accuracy guards.

- **Part 1 shipped.** `scripts/learner-report.ts` (read-only, service role) writes one self-contained HTML file per learner: progress over the five modules, then each month with level, documents delivered, every upload with its chance number, rejection reasons, score, result, tie-out, findings, topics passed and failed, the feedback the learner read, help steps, questions asked, issues, and the time from issue to first upload and to the last scored upload. `npx tsx scripts/learner-report.ts --learner <email or uuid> [--out file.html]`. Default output is `~/Documents/AIA-Academy-reports/`, OUTSIDE the repository: the file holds learner data and must not be committed.
- The grouping and the HTML are pure functions in `lib/reports/learner-report.ts` (12 tests); every learner-typed string is escaped. Reuses the existing per-learner loaders in `lib/db/queries/`; the only new selects are the score columns of `scoring_results` and the snapshot columns of `learner_issues`.
- **Limits, stated in the report itself:** times run from the moment a month was issued (the platform does not record when work started), and a refusal shown only on the upload screen is never stored.
- Verified on Praveen's real data: 15 months, 56 KB file, figures agree with his chat. Gates: tsc clean, eslint clean, the new tests pass.

## Session log — 2026-09-29: BOOKS BEGIN DATE NO LONGER ASKED AT SIGN-UP

Owner instruction: the company always begins on 1 April 2024, so a new learner must not be asked for it.

- `app/(auth)/onboarding/OnboardingForm.tsx`: the Books Begin Date box is removed; the form asks for the name and the Tally license mode only.
- `app/(auth)/onboarding/actions.ts`: `submitOnboarding` always saves `BOOKS_BEGIN_DATE` from `lib/tutor/timeline.ts` and never reads a date from the browser. The date the learner typed was used only by the validity gate (`checkVoucherDatesInPeriod`), so a wrong choice could only reject correct vouchers.
- Unchanged on purpose: `OnboardingInputSchema`, `completeOnboarding`, the `learner_profile.books_begin_date` column, and the walkthrough step that tells the learner to set the date in Tally.
- Gates: tsc clean, eslint clean, vitest 1125/1125. Not checked in a browser: the onboarding screen needs a fresh account and the local app points at the production database.

## Session log — 2026-09-22 (late night): LANGFUSE ON THE CURRENT SDK, LEGACY GENERATOR DELETED

Owner instruction after migration `20260922140000` and the deploy: fix the Langfuse logging and delete the old generator now rather than after the first live batches.

- **Langfuse.** The `langfuse` v3 package posts trace-create / generation-create events to `/api/public/ingestion`, which the self-hosted server (v4, `events_only`) rejects, so no LLM call had been traced. `lib/llm/tracing.ts` now uses `@langfuse/tracing` + `@langfuse/otel` (OpenTelemetry) for traces and `@langfuse/client` for scores; `langfuse` was uninstalled. Isolated tracer provider (nothing global), `exportMode: 'immediate'`, 3 second timeout, fire-and-forget flushes; same three exported functions and signatures, so no caller changed. The learner id, trace name and metadata are set on the span directly (`LangfuseOtelSpanAttributes`): `propagateAttributes` needs a global context manager and silently dropped them (proved with an in-memory exporter). Verified live: a real traced completion was read back from the server through `/api/public/v2/observations` with its user id, token usage and cost. The server's v3 read endpoints (`/api/public/traces/:id`, `/api/public/scores`) return 404 in this mode, so scores could not be read back by API; they go through the supported client without error.
- **Legacy generator deleted.** Removed `generateAdaptiveExercise`, `lib/llm/prompts/adaptive-exercise.ts` (+ test), `lib/tutor/advance-adjustment.ts` and its tests (the rest of that test file lives on as `open-advances.test.ts`). `advance-learner.ts` always calls `generatePlannedExercise`; `learner_profile.generation_engine` is no longer read (column and trigger left in place, harmless). Kept in `generate-exercise.ts` because the final invariant and the LLM-generated diagnostic use them: `runGenerationChecks` and every check, `finalizeBatch`, `planSourceDocuments`, `prepareSourceDocuments`, `attachSourceDocuments`, `generateDiagnosticExercise`. **Carried over:** the legacy generator dropped one difficulty level when reinforcement was active; the planned path did not. `buildPlannedBatch` now does (`dropOneLevel`).
- **Consequence, stated to the owner before doing it:** there is no fallback generator. A batch that cannot be built after three plans throws; the Inngest step retries with a fresh plan; if every retry fails, `npx tsx scripts/advance-learner.ts --learner <email>` regenerates by hand.
- Gates: tsc clean, eslint clean, vitest 1125/1125 (81 files; fewer than before because the legacy prompt and patcher tests went with their code), `next build` compiles, and Garima's dry run builds first attempt with her rectification, with no Langfuse errors.

## Session log — 2026-09-22 (night): PRE-LAUNCH REVIEW OF THE PLANNED ENGINE (DRY RUN + SIX REVIEWERS)

**Method.** Six read-only reviewer agents in parallel (builder accounting, silent failures and orchestration, party identity and documents, LLM hallucination surface, scorer compatibility, database), each required to cite file, line and a concrete failing input; every finding re-verified before any change. In parallel a new tool, `scripts/dry-run-planned-batch.ts`, runs the REAL pipeline (`buildPlannedBatch`, split out of `generatePlannedExercise`) for a learner against their real books with the real model and saves nothing. All three interns were already switched to `planned`, so these were production defects waiting for the first batch.

**Found by the dry run (each would have hit the first live batch):**
1. The provider's strict JSON mode refused the plan schema ("The compiled grammar is too large": an `anyOf` of eight event variants with nested settlement unions), then refused an enum on a nullable type. EVERY planned generation would have thrown and, with no fallback, left the learner scored with no next month. Fix: a flat wire format (one event object, nullable fields, enums only on non-nullable fields) converted to the typed union by `lib/schemas/batch-plan-wire.ts` (`batchPlanFromWire`), violations named by the flat field; regression tests pin "no anyOf/oneOf/allOf, no enum on a nullable type".
2. `assertKeyValid` ran the model-text documents-mode check on the post-documents-mode object, where a journal's line is a pointer and the code-appended GST set-off states no figure: every documents-mode batch with a journal failed all three attempts. It now checks what matters there: every sales and vendor invoice builds.
3. The derived RCM journal counted against the model's event limit (12 events + 1 journal = "13 transactions, max 12"). `buildAnswerKey` reports `derivedSequences`; composition counts the plan's events only.
4. A bill for a party holding an open advance was booked as plain credit (Praveen's Bharat Machinery, again). The builder now ALWAYS adjusts the party's open advance on its next sale or purchase (what the legacy `adjustOpenAdvances` did), and the rule, including "the document must total more than the advance", is stated in the prompt. The April advances ADV-01 (Kerala, 1,50,000) and ADV-02 (Bharat, 50,000) carry no GST on advance, so the plain adjustment is the right entry.
5. The prompt never listed the two contra directions; both first runs lost an attempt to it.

**Found by the reviewers and confirmed:**
- Free text the model could decide: `lib/tutor/build-key/validate.ts` now refuses party names that read as cash, bank, tax or income/expense ledgers ("HDFC Ergo", "Cash & Carry"), second spellings of a party ("M/s Karnataka Emporium LLP"), unknown parties without `new_party`; ledgers that are parties, cash/bank or GST/TDS control ledgers; document numbers the reference parser would misread ("ADV-C05", "INV-1 (Against Ref)", "A, B": these crashed the sales invoice builder after the loop); amounts, codes and dates in line descriptions; figures with paise (the line states whole rupees, the scorer is exact); an expense ledger that hides the TDS section the lines imply ("Office Expenses" for a statutory audit fee) and services billed as goods; a note at another slab than its bill (slab read back from the taxable ratio); depreciation for several months or on a non-asset; a scenario with figures, bill numbers, dashes or tax words. `menu.allowTds` is enforced. An import of services is refused (no foreign party identity exists).
- TDS withheld by a customer was accepted on a GOODS invoice (wrong law, 194J/194C apply to services). A sale now has `nature` goods|service (service posts to "Service Income"), LedgerState remembers service invoices (`serviceBills`) and `tds_withheld` is refused on anything else. The taxable ratio is now taxable / gross document total (was / net-of-TDS party leg).
- Vendor invoice on the fallback engine's looser keys: a credited Round Off or Discount leg listed before the vendor WAS the vendor (invoice to "Round Off", total 0.48, no throw); fixed in `deriveInvoiceFigures`, a settlement discount is added back like TDS, the company's own RCM legs are not vendor tax, a "round-off" of a rupee or more is refused, only Purchase vouchers are vendor bills, and `checkVendorInvoicesBuildable` runs inside `runGenerationChecks` so an unprintable bill is a retry, not a crash after the loop.
- Orchestration: no fallback existed when the planned engine threw; `generatePlannedExercise` now hands the month to the legacy generator when the batch cannot be BUILT (nothing written yet). A rectification could ride in two batches when the stamp after `insertExercise` failed and the step retried into "already exists": the saved key now lists what it carried (`answer_key.carried_rectification_ids`, same row), such a row is never pending again and its stamp is repaired; a badly written row is skipped with a loud log instead of blocking both engines forever. `answer_key.engine` records which engine built the key.
- Database (migration `20260922140000_protect_generation_engine.sql`, OWNER MUST RUN): learners could update their own `generation_engine` through the row-scoped update policy (trigger pins it for `authenticated`; a trigger rather than column grants because onboarding upserts); `exercises` had no index on `learner_id` (`exercises_learner_created_idx`).
- Rules: GST slabs from 22-Sep-2025 drop 12% and 28% (the table only added 40%); "GST Late Fee and Interest" is an expense, not a tax control ledger, in `isTaxLedgerName` and both opening-balance filters (no stored key has such a ledger, so nothing delivered changes).

**Judged and NOT changed:** on-account credits masking bills at read time (party net is right; ported from the legacy replay and parity-proven); TDS Receivable/Payable excluded from openings (Stage 1b, deferred); documents and registry writes after `insertExercise` not individually retried, and orphaned PDFs on a retried step (pre-existing on the legacy path, unchanged); the literal bank-ledger fallback; HSN gaps; city inference for unknown party names.

**Result.** Final dry runs, all fixes in: Praveen (July 2025, L4, on-account + TDS on receipt), Garima (June 2025, L4 escalation, carries her Suspense rectification as the last journal) and Yeshas (June 2025, L4 escalation) each built on the FIRST attempt in 60 to 110 seconds; every vendor invoice's GSTIN state agrees with the GST head on the key; ADV-01 and ADV-02 adjusted. Gates: tsc clean, eslint clean, vitest 1147/1147 (82 files). Noted for the owner: the self-hosted Langfuse rejects this SDK's events (v4 "events_only" mode), so LLM traces are currently not recorded; tracing is fire-and-forget and affects nothing else.

## Session log — 2026-09-22 (evening): PRAVEEN JUNE FEEDBACK RE-CHECKED, SCORER ACCEPTS EARLIER OPEN ADVANCES

Praveen's June result (submission 7d2b4937, scored 2026-09-21, pass 0.946, correction round open, no re-upload yet) re-checked line by line against his posted allocations and the June documents, read-only:
- **Ours, already fixed:** the "Bad Debts Written Off has no ledger" books line. A local re-score under current code returns no books differences; it disappears on his next upload.
- **Ours, fixed now:** the stored June key names Bharat Machinery's bill as plain "BM/2025-06" (generated before advances were adjusted in code), so a learner who adjusts the April advance ADV-02 by its proper name was marked BILL_REFERENCE_WRONG for the extra allocation and could never clear the line. `scoreSubmission` now takes `openAdvanceReferences` (canonical refs of advances open BEFORE the batch, `loadOpenAdvanceReferences` in advance-learner.ts via LedgerState) and both scoring jobs pass it; an extra allocation is accepted only under the advance's real name. Names stay strict (owner decision): Praveen's own label "17" is still wrong.
- **His:** advances named "4", "3" and the NEFT number instead of ADV-C01, ADV-C02, ADV-S01 (each printed on the bank statement narration), the Karnataka Emporium invoice never raised as INV-3002, the Mumbai Suppliers bill booked whole without adjusting ADV-S01, and the bank reference missing from two narrations.
- Noted: the June documents' structured data still carry the 2026-09-15 numbering defect (sales invoices numbered ADV-C01/ADV-C02, the Mumbai bill ADV-S01); he posted INV-3001 and MS/990 correctly regardless.
- Gates: tsc clean, eslint clean, vitest 1126/1126. Owner must deploy before Praveen re-uploads.

## Session log — 2026-09-22 (later): HISTORICAL KEYS RE-JUDGED, CARRIED RECTIFICATIONS

**Owner status:** migration `20260922120000_generation_engine.sql` run and deployed. Owner told to flip all three interns to `generation_engine = 'planned'` now (takes effect at each one's next generated batch; I review each first planned batch by hand before they post it).

**Part B re-judged against the data, not the audit's word.** The plan's "correct the old keys" SQL (backup table, whole-key replace, opening chain recompute) was NOT built, on purpose: every audited defect was re-read against what the intern actually posted, and rewriting a key the intern's books mirror would make every later books comparison report false differences. Findings, with the party master (`buildPartyMaster`) as the authority on states:

- The 10 "GST head vs printed GSTIN" items (Sharma Legal SL/118, SL/119; Mehta MA/205, MA/206; Hero Rentals HR/101; Deccan DT/334, DT/2026-12, DT/2027-01, DT/640; Signage SA-105): the master says every one of these vendors is Karnataka, so the KEYS were right (CGST/SGST) and the LLM-drafted PDFs printed a wrong GSTIN. The printed tax lines themselves were CGST/SGST, so the interns posted correctly. Cosmetic document defect, no books effect: nothing to correct. (Stage 5's code-built vendor invoice removes the cause.)
- Negative cash in the first May 2024 batches (Praveen, Garima): the contras were posted; cash recovered by June and is positive now. Removing them would desync books and key. Left.
- Settlements of bills that never existed (Praveen KE/2026/018, MA/2026/09; Yeshas CS/612): the replay already treats them as on-account credits absorbed by the party's later bills; party balances match the interns' books. Left.
- Praveen Apr-25 TDS below the FY26 thresholds, Garima DT-114 at 10%+10% and CS-089 at 12%, Yeshas INV-024 reuse and Deccan IGST in June 2024, Praveen Feb-25 set-off to rate-suffixed GST ledgers (`gstPositionFromKeys` reads them by head): posted as instructed, scored, no wrong balance carried forward. Left.
- **One real carried error:** Garima May 2025 month-end note 1 cleared 39,900 from Suspense (held 5,000) against KE-305 → Suspense Dr 34,900 and KE-305 closed though 34,900 is still due. Treated by a carried rectification (below).

**Built (Part B step 5, the only correction instrument):**
- `supabase/migrations/20260922130000_carried_rectifications.sql`: table `carried_rectifications` (learner_id, source_exercise_id snapshot, reason, learner_text, legs jsonb, carried_in_exercise_id/carried_at), RLS on with no policies, revokes from anon/authenticated. **Owner must run it.**
- `lib/tutor/carried-rectifications.ts` (pure): `validateRectification` (balanced, paise, no date in the sentence, every Rs figure a leg amount, every bill token a leg reference), `describeRectification` (dated line + journal spelled leg by leg), `appendCarriedRectifications` (Journal transactions appended after the batch's own, tags `journal_voucher_basics`, GST head from the ledger name; throws on a row it refuses).
- `lib/db/queries/carried-rectifications.ts`: `getPendingRectifications`, `markRectificationsCarried` (service role).
- Both generators: legacy appends after the model's batch passed the checks and before `finalizeBatch` (so month-end journals, bank walk and Educational dating include it); planned appends after `buildAnswerKey` + composition, before `finalizeBatch`, so `assertKeyValid` checks it too. Rows stamped carried after `insertExercise`.
- Bill references: `parseBillReferences` now records an explicit "New Ref" (`newRef`), `formatBillReference`/`allocationsFromReference` carry it, so a journal that reopens a settled bill round-trips. `checkSettlementReferences` requires no open bill for a New Ref journal; `applyVoucher` raises the bill on the party the books know, on the leg's side.
- `scripts/corrections/2026-09-22-garima-suspense.sql`: the one row to insert (Dr Kolkata Emporium 34,900 "KE-305 (New Ref)" / Cr Suspense 34,900). Fixture-backed test proves the replay ends with Suspense nil and KE-305 open 34,900 receivable.
- Gates: tsc clean, eslint clean, vitest 1132/1132 (79 files).

**Stage 5 built (same day):** `lib/documents/build-vendor-invoice.ts` `buildVendorInvoiceContent(legs, description, companyName, { lines })`: vendor name/GSTIN/address from `partyIdentityFor`, number from `documentNumberOf`, date from the line, one printed line per expense leg (or the plan's own quantity x rate lines when they add up to the one goods leg), tax from the GST legs, total = party leg + TDS withheld, round-off, Rule 46 particulars; throws when the legs cannot be printed. `prepareSourceDocuments` calls it for BOTH engines (optional `vendorLines` map; the planned path passes `buildAnswerKey`'s new `documentLines`). Deleted: `generateVendorInvoiceDocument`, `checkVendorInvoiceContent`, `alignLineItemsToLegs`, `stampVendorInvoiceFromKey` and `lib/llm/prompts/source-document.ts`; the pure helpers (`deriveInvoiceFigures`, `extractTransactionDate`, `formatInvoiceDate`, the input types) moved to `lib/documents/invoice-figures.ts`. No LLM call remains in document generation. `applyBankReferences` already ran before `assertKeyValid` on the planned path. Gates: tsc clean, eslint clean, vitest 1118/1118 (80 files).

**Stage 6 built (same day):** the builder now covers every concept tag, so `supportsConcepts` is always true and no batch falls back to the legacy generator for its concepts. Reverse charge is decided by CODE (`reverseChargeCategoryFor` on the vendor and expense ledger: advocate/law firm, goods transport agency), never by the plan: such a purchase carries no vendor GST and a derived RCM journal (Dr Input GST RCM / Cr Output GST RCM at the slab, split by the vendor's state) follows it under the next sequence (`EventResult.derived`; sequences stay contiguous). Receipt gains `tds_withheld` ('194J' | '194C' | null): the deduction is computed on the taxable value of the invoices settled (LedgerState now remembers each raised bill's taxable ratio, `billTaxableRatioOf`) and booked to `TDS Receivable — u/s <section>` with tds fields, the bank taking the net; refused on advances/on-account. New events `credit_note` (Dr Sales Returns, Dr Output GST reversed, Cr customer; reference "INV (Against Ref), CN-01") and `debit_note` (mirror on Purchase Returns / Input GST), both against ONE open bill and within its balance. The GST late fee is a direct expense payment on "GST Late Fee and Interest". Tags: `tds_on_receipt`, `rcm_and_late_fee`, notes as sales/purchase basics. Menu: notes from L1, TDS on receipt from L2 or when targeted. Vendor invoice prints "reverse charge: yes" from the rulebook category. The builder tests run the Stage 6 batch through checkReverseCharge, checkBillNumberUniqueness and the rest. Gates: tsc clean, eslint clean, vitest 1124/1124. **The legacy generator is kept as the code fallback until each intern's first planned batch has been checked live; deleting it is the last step of Stage 6.**

**Not built / still open:** deleting the legacy generator (after the first live planned batches), Stage 1b (tax ledgers in openings), the 43 negative tests as a suite, the stored-keys-score-identically contract test. The plan's `answer_key_corrections` backup table and apply/rollback SQL generator are dropped as unnecessary; if a future defect ever needs a key rewrite, that is a fresh owner decision.

## Session log — 2026-09-22: ANSWER-KEY GENERATION REBUILD, STAGES 0-4 + AUDIT HARNESS

**Why (user):** "Why the issue occurs, we have cross checked everything still the issue is there the answer key generated wrong why?" Three investigations found the structural cause: the LLM authored the whole ledger, code only rejected some output, meaning lived in free text parsed three ways, and the checks ran before four post-validation mutations. A live audit found 43 key errors across the interns. Decisions: full rebuild now; correct old keys (owner-run SQL); switch each intern at their next batch (hand-reviewed first batch); key fixtures local only.

- **Audit harness (b07b85a):** `scripts/audit-answer-keys.ts` + `scripts/lib/replay-answer-keys.ts`, read-only. Re-runs `runGenerationChecks` per stored key with the context rebuilt from prior keys, plus printed-document vs key (number, gross total, GSTIN state vs head), one-sided ledgers driven past their balance (Garima's Suspense 39,900), stamped-vs-replayed openings, created_at ties. Confirmed from data: negative cash (Praveen/Garima May-24), KE/2026/018, MA/2026/09, BR/S/098, INV-024 reuse, DT-114 arithmetic, Praveen Apr-25 TDS trio, Deccan IGST vs Karnataka, the "Output CGST 9%" phantom ledgers, and 11 CGST/SGST keys against out-of-state printed GSTINs.
- **Stage 0 (8952179, 222826f):** `lib/tutor/bill-reference.ts` owns parse/normalize/`looksLikeDate` and the only formatter, `formatBillReference` (round-trip tested). Corpus parity test: the three normalizers agree on every reference in the interns' keys.
- **Stage 1 (fcc590a):** `lib/tutor/ledger-state.ts`, one incremental replay (`applyVoucher`), bills keyed by canonical reference, advances typed. Prefix parity over all three interns' keys against the five company.ts replays: exact. Stage 1b (tax ledgers in openings) deferred: v1 stamps openings as today.
- **Stages 2-3 (f70bf2c):** `party-master.ts` (in memory from the registry); `lib/schemas/batch-plan.ts` + `lib/llm/prompts/batch-plan*.ts` (events only, `additionalProperties:false`); `lib/tutor/build-key/` (event menu, GST from party state, TDS from the dated rules with FY exposure, allocations from open items, advance minting ADV-Cnn/ADV-Snn, depreciation from the ledger balance, concept tags from the built shape, text from the key). Built keys pass every legacy check in `build-key.test.ts`.
- **Stage 4 (this commit):** `key-invariants.ts` (legacy checks with the master as the state/payee authority + replay: no overpaid bill, openings equal the books, reference round-trip) runs on the final object; `generate-planned-exercise.ts` (plan -> build -> composition -> finalizeBatch -> stamp -> documents mode -> bank statement -> assertKeyValid, ≤3 story retries, same persist path; `'unsupported'` falls back to legacy for rcm_and_late_fee / tds_on_receipt / notes until Stage 6); migration `20260922120000_generation_engine.sql` (`learner_profile.generation_engine`, default legacy); branch at `advance-learner.ts`. NOT YET APPLIED to any database; nothing changes for the interns until the owner runs the migration and flips a learner.
- **Next:** Part B correction manifest + SQL generator + verify script; Stage 5 deterministic vendor invoice; Stage 6 remaining events; hand-review each intern's first planned batch.

Gates: tsc clean, eslint clean, 1117/1117 tests.

## Session log — 2026-09-21: CARRIED ADVANCES IN KEYS + JOURNAL EXPENSE LEGS ARE NOT PARTIES (f960fd6)

**Why (user):** Praveen's June feedback had two findings that were our fault; advance *names* stay strict (user decision).

1. **Advance from an earlier month now named on the next bill (`lib/tutor/advance-adjustment.ts`, new).** April's pack paid Bharat Machinery Rs 50,000 as ADV-02; June's key raised BM/2025-06 as a plain new bill, so his correct "Agst Ref advance + New Ref balance" posting was BILL_REFERENCE_WRONG. `openAdvancesFromKeys` (company.ts, same replay as `openBillsFromKeys`) lists unadjusted advances; `advancesToAdjust` caps them by the party's opening balance on the advance side (a turned balance, like Bharat after June, offers nothing); `adjustOpenAdvances` rewrites the next same-party purchase/sale reference to "ADV-02 (Advance), BM/2025-06" in `generate-exercise.ts` after validation. Names stay strict: "17" for ADV-02 is still wrong.
2. **Bad Debts Written Off no longer a party (`partyAccountsOf`).** A journal has no party side, so its expense leg carrying the invoice reference became a balance-sheet ledger and a month-only export was told "no ledger in your export". Journal legs that classify as profit-and-loss are no longer parties.

Real data (read-only): only Praveen's Bad Debts ledger changes class; his June Trial Balance now reconciles clean. Garima and Yeshas still hold ADV-02 (Bharat Dr 50,000), so their next Bharat bill will expect the adjustment. Praveen's stored June result is unchanged (not re-scored). Gates: tsc clean, eslint clean, 1079/1079 tests.

## Session log — 2026-09-21: "POWERED BY AI ACCOUNTANT" LANDING ATTRIBUTION

**Why (user):** the landing page reads as a standalone product with no visible link to the
parent brand; user wants visitors to be able to tell AIA Academy is a product of AI Accountant,
without a redesign.

- New `POWERED_BY` copy in `site-content.ts`, new shared `PoweredByAiAccountant.tsx` component
  (logo + text, links to https://www.aiaccountant.com/, `target="_blank"`).
- First placed in `SiteNav.tsx` next to the wordmark; that version caused the compact
  (scrolled-down) pill to overflow — it faded to `opacity-0` but still reserved flex space,
  squeezing "How it works"/"Log in" into wrapping. Fixed by unmounting it entirely when
  `compact` (no reserved space), but then removed from the nav altogether per user follow-up.
- Final placement, after the user pointed at a reference site's hero badge: a second export,
  `PoweredByAiAccountantPill` (bordered pill, arrow icon), as the hero eyebrow in `Hero.tsx`
  directly above the `<h1>`, fading/lifting in with the headline block. `SiteFooter.tsx` keeps
  the original inline-text variant beside the copyright line.
- Logo asset: AI Accountant's real mark fetched from their live site's header SVG, decoded from
  its embedded base64 PNG and re-exported at 64x64 via a one-off `sharp` script (deleted after
  use) to `public/ai-accountant-mark.png` (1KB vs the source SVG's 526KB).
- Kept monochrome on purpose — see the new note in `ui-context.md` under "Dark mode is still
  removed on purpose": do not recolour toward AI Accountant's own `#314DD0`, which is already a
  retired colour in this codebase.

## Session log — 2026-09-17: SCORER AUDIT ROUND 2 (TDS, GST AMOUNTS, SET-OFF FROM OWN BOOKS, PAYABLES, TIE-OUT, PACK TAGS)

**Why (user):** remaining confirmed audit findings. No commit, no DB writes, no LLM calls. (A first attempt was cut off mid-edit and committed broken as 860a1ad; restored in 4d6c2cd and redone item by item, compiling after each.)

- **TDS (`diffTds`/`tdsError`):** a posted TDS ledger naming another section is `TDS_SECTION_WRONG` (194-I for 194J at the same 10%, 194J on a 194C bill). The deduction must equal tds_base x tds_rate rounded to the rupee (or the key's TDS legs) within Rs 1; another known rate on the base is `TDS_RATE_WRONG`, the rate on the GST-inclusive total `TDS_BASE_WRONG`, anything else the new `TDS_AMOUNT_WRONG` (E11, `lib/schemas/scoring.ts`). Tax legs of generated keys are amount-checked within Rs 1 (only set-off tax legs stay unscored at leg level).
- **GST amounts (`expectedGstByHead`):** keys with GST only as metadata (the whole pack) now derive per-head tax from the base-side legs and `combinedGstRate` (generation-checks' reading: per-head 9 or combined 18 both mean 18%).
- **Set-off (`judgeGstSetOff`):** judged against the learner's own GST ledgers (Day Book minus the set-off, openings from the TB opening column else the key): credit used per head within the books, a Rule 88A-legal flow (IGST credit first, never CGST against SGST; head by head with head-wise payables), outputs cleared, cash equal to `optimiseSetOff`'s least cash, payable = cash + RCM. Books with no GST besides the journal keep the old head check. A GST payment is also accepted at the payable the learner's TB opens with.
- **Head-wise payables:** "IGST/CGST/SGST Payable" (one, or several merged) fill the key's GST Payable leg (`headWisePayableHead`, `isGenericGstPayable` in account-names); "Output IGST" as payable stays ACCOUNT_WRONG; tie-out rows likewise.
- **Tie-out:** tax exemption by word (`isTaxLedgerName`); alias rows go through `aliasAcceptsLedger`/`namesCompatible`; a row named like a Tally group counts when the key names it; an export whose opening column starts before this month (`opensBeforeThisMonth`, vs the previous export) is read against the previous closing.
- **Bank references:** `KEY_BANK_REFERENCE` takes "&", "." and lower case, stamps of 8 or 9 digits (`keyBankReference`).
- **Rulebook 12.4:** thresholds dated per FY (194J 30,000 in FY 2024-25, 50,000 from FY 2025-26; 194-I 2,40,000/yr then 50,000/month; 194H 15,000 then 20,000, 5% then 2% from 1-Oct-2024; 206AA). Section ids unchanged.
- **Pack key:** #2 journal tag, #44/#58 tds_classification removed; #99 legs carry gst_head. `checkConceptTagsMatchContent` and `checkGstHeadMetadata` clean. Review doc: assumptions A1 (Sharma Legal a consultancy, forward charge) and A2 (Delivery Direct, s. 194C(6)); A2 flags the 18% GST rate as open. `scripts/fix-pack-answer-key-tags.mjs` written, NOT run.
- **Replay (Elina, updated seed):** 0.9824 -> 0.9816, partial; #99 `account#6 ACCOUNT_WRONG` -> `gst GST_RATE_WRONG` (her own books leave 5,720 CGST and 5,720 SGST credit unused, 1,70,280 paid against a least cash of 1,58,840). Tie-out mismatches unchanged.
- **Found, not fixed (not owned):** `lib/tutor/tax-rules.ts` header still says rulebook 12.4 quotes 50,000; `lib/llm/grounding/module-docs.ts` says 194J 50,000; `build-bank-statement.ts` comment says the scorer lacks "&"; `derive-blossom-answer-key.py` would re-derive the old tags.

## Session log — 2026-09-17: SCORER AUDIT FIXES (REFERENCES, PAIRING, TYPES, NAMES, WEIGHTS, JUDGE)

**Why (user):** "numbers and accuracy matter, fix everything" (confirmed audit findings). No commit, no DB writes, no LLM calls.

- **Bill references (`score-submission.ts`):** tokens compared exactly after removing annotations, prefixes, case, punctuation and leading zeros per numeric group (`canonicalBillReference`: INV-18 = INV-018; "1", "INV", INV-010 for INV-01, DT-115 for DT-11 no longer pass). Every expected reference must sit on the party leg (`referenceLegIndexes`/`referenceEntries`), allocations on other legs are ignored, and an allocation against a bill the key does not name is wrong unless it is an advance (batch advance refs or Tally BILLTYPE Advance: pack seq 87 ADV-01 against INV-009). Credit/debit notes accept the note's own number or the bill it is against only when the key narration links both; pack seq 51 (key DN-M1, narration names only DN-M1) stays BILL_REFERENCE_WRONG for "Agst Ref MS-B1".
- **Pairing:** best score first over all (transaction, voucher) pairs, ties by key order then Day Book order. New signals: bill reference token (+4), statement stamp / 8+ digit number from the key narration (+4). A pair needs the base voucher type OR a distinctive leg on the same side. Any bank ledger (`isBankLedger`), cash and tax ledgers are generic. The key has no date, so no date signal.
- **Voucher types:** `baseVoucherType` maps a custom type naming exactly one base ("GST Sales", "Sales - Local") and "... Return(s)" to the note type; the Day Book export carries no parent type (VCHTYPE/OBJVIEW/PERSISTEDVIEW checked on the pilot export). Used for the type diff, the GST side, pairing and split merges.
- **Parser (`daybook.ts`):** `parseTagValue: false` (bill ref "001", ledger "0123", narration "00123" kept); amounts via `parseTallyAmount`, a non-numeric amount names the ledger in a `DayBookParseError`; ISOPTIONAL/ISCANCELLED Yes vouchers dropped before scoring and the gate's voucher count; `billType` added (optional) to allocations.
- **Names (`account-names.ts`):** balance-sheet markers (payable, outstanding, receivable, advance, prepaid, accrued) must agree; income vs expense words must not conflict; GST head / GST / TDS identity must agree; "Bank Charges" never equals Bank; 5-char names contained only as whole words; accrual family only when one side is generic; optional `keyAccounts` stops typo tolerance equating two accounts of the same key; aliases go through `aliasAcceptsLedger`; tax ledgers by word (`isTaxLedgerName`: "Kingston Traders" is a party).
- **Weights:** VOUCHER_MISSING carries `weight` = full transaction weight; a leg whose account did not match has its side and amount recorded as not scored (`weight: 0`, vacuous), so the account error is the whole penalty. `VoucherDiff` gained optional `leg` and `weight`.
- **Judge (`adjudicate-findings.ts`, `prompts/adjudication.ts`):** code decides what may be excused (`accountDismissalAllowed`, `billReferenceDismissalAllowed`), only those findings are sent, and every dismissal is re-checked. Dismissals are keyed per leg (verdict `leg`), and excusing a leg's account scores its side and amount. Trainee text sits in `<trainee_data>` blocks declared data. The judge sees the voucher after composite resolution (`resolveScoredVouchers`). `adjudicateScoringResult` takes injected `deps.complete`; `applyAdjudicationVerdicts` now needs the Day Book.
- **Replay (Elina pilot, blossom key, inherited aliases):** 0.9759 → 0.9824, still partial (tie-out). No longer flagged: #40, #60 (INV-18 = INV-018). Newly flagged: #88 (INV-005 allocated where the key says INV-016), #99 account leg 6 (IGST Payable where the key says GST Payable, the requested guard). #43/#51/#86/#94 keep only the account finding (the dr_cr/amount cascades are gone). A dismiss-all judge would now flip nothing on this submission.
- **Tests:** `score-submission-audit.test.ts` (new, 16), account-names (+6), daybook (+3, two expectations gained `billType`), adjudicator tests rewritten on real scored scenarios with an injected completion (13). Red first against HEAD (24 failing); `lib/tutor` + `lib/parsing` 663/663 green.
- **Open for the tie-out agent:** `TIE_OUT_EXEMPT_PATTERN` (/gst|tds/) still exempts parties such as "Kingston Traders" from the tie-out; `rowsForAccount` still reads aliases without `aliasAcceptsLedger`.

## Session log — 2026-09-17: ONE PARTY, ONE GSTIN, ONE ADDRESS; INVOICES STAMPED FROM THE KEY

**Why (user):** "for all the vendors there will be different GST numbers and each GST number has the same address: one vendor, one address, one GST number." The directory keyed identity on the name the model printed and moved a party to another state to fit the GST head.

- **`lib/documents/party-directory.ts`:** `partyIdentityFor(canonicalName, registry?)` returns one fixed identity per canonical party key (`normalizePartyName`: tags and trailing Pvt Ltd/Ltd stripped, then `normalizeAccountName`): GSTIN, PAN (= GSTIN chars 3-12), state, state code, address, entity type. Never depends on the tax head. `resolvePartyIdentities(orderedNames)` probes the next seed on a GSTIN/PAN collision, first-seen stable (proved over 60,000 names). `partyTaxClassFor(name)` gives intra/inter from the fixed state for the generation checks. `partyDetailsFor` kept as a deprecated wrapper (regime argument ignored). A name with no directory row and no city in it is a Karnataka party. Directory parties keep the GSTIN they printed before when their city matched (seed 0 = old digest).
- **`company-details.ts`:** company GSTIN now `29AABCB1234H1Z0` (the pack's `...1Z5` failed the check digit). **Open:** the pack's Company Master sheet and learners' Tally companies still carry `...1Z5`; update the sheet or revert if that mismatch matters. A test scans lib/app/components/scripts/supabase for GSTIN literals with a wrong check digit.
- **Vendor invoices (`generate-source-document.ts`):** after validation `stampVendorInvoiceFromKey` overwrites vendor name (key party ledger), GSTIN/address (identity), bill number, date, every figure, qty x rate, round-off, and adds recipient block + Rule 46 fields. Invoice-number check no longer strips punctuation. `missingBillNumbers(generated)` lists credit sales/purchases with no own number; `generateVendorInvoiceDocument` throws on one. Dead LLM bank-statement path deleted (function, check, prompts, tests).
- **Sales invoices (`documents-mode.ts`):** only a cash sale gets a CM number; a credit sale with no number throws (surfaced to the retry loop by `checkSalesInvoicesBuildable`). Buyer block from `partyIdentityFor`. Rule 46: HSN/SAC per line (`gst-invoice-fields.ts` table), place-of-supply code, reverse charge, tax rate, amount in words (lakh/crore, paise). All new schema fields optional; old documents render unchanged (render test covers all six vendor layouts).
- **Bank statement:** several settled bills joined with " & " (was "/"), "&" in party names printed as AND. **Scorer follow-up (not edited):** `KEY_BANK_REFERENCE` in `score-submission.ts` needs `&` in both character classes or multi-bill narrations are not recognised.

## Session log — 2026-09-16 (late night): DIAGNOSTIC PACK MOVED TO 2024 (prepared, not applied)

**Why:** the 2026-09-09 timeline shift (April 2024) never reached the diagnostic pack. The four shared xlsx in `packs/variant-a/` and `packs/variant-a-edu/` and `exercise_packs.day1_message` ("Books Begin Date as 1-Apr-2026", "Trial Balance as on 30-Apr-2026") still said 2026 while `learner_profile.books_begin_date` is 2024-04-01. The educational copy's Month-end Notes also pointed at "30-Apr" bank lines that were re-dated to 02-Apr.

- **`scripts/shift-pack-year.py` (new):** moves every 2026 date token back two years in all sheets (DD-Mon-YYYY, D-Month-YYYY, Month YYYY, "dt 25-Mar-26", bank refs `/N26MMDDnn/` and `/26MMDDnn/` when MMDD is a real date, FY labels, the CIN's incorporation year). Bill numbers (CA26-101), GSTIN/PAN/TAN, amounts and styles untouched. Verifies cell by cell, styles, no 2026 left, running balances. 157 cells changed; idempotent.
- **`scripts/build-educational-pack.py`:** also re-dates a line-leading day-month pointer of the batch month in a Month-end Notes sheet ("30-Apr" -> "02-Apr"); other months ("7-May-2024") and mid-line dates are left and reported. From the 2024 pack: 94 date cells + 2 notes.
- **`scripts/apply-pack-year-shift.mjs` (new, not run):** dry run by default; with `--confirm` backs up live objects to `packs/backup-2026/`, replaces `variant-a/*` and `variant-a-edu/*` (sha256-verified), backs up and updates the `exercise_packs` row (day1 dates + 88 narration refs) with shape and concurrency guards. Idempotent.
- **`scripts/shift-existing-pack-exercises.sql` (new, not run):** preview + rollback-guarded shift of unscored pack exercises' day1 copy and key narrations. All three current pack exercises are scored, so it should update 0 rows.
- **Repo seeds moved to 2024:** `answer_key.json` narrations, `answer_key_review.md` dates, `seed-pack.mjs` Day-1 message, `derive-blossom-answer-key.py` (BANK_MAP keys, month-end voucher dates). Re-deriving from the shifted files gives the same entries (aliases aside, the known drift) and a byte-identical review doc.
- **Found, not fixed:** one educational learner still has `books_begin_date` 2026-04-01 (the gate would reject 2024 vouchers); `lib/llm/grounding/rulebook.ts` and `seed/rulebook_extract.txt` examples still use N26/UPI 26 refs; `seed/manager_spec_extract.txt` says 01-Apr-2026 (source extract); the Company Master's "Books beginning from 1-January-2024" disagrees with the Day-1 message's 1-Apr (pre-existing).

**Gates:** `vitest` 753 tests, `tsc` clean. Nothing written to Storage or the database.

## Session log — 2026-09-16 (late night): EDUCATIONAL MODE DATES ENFORCED IN CODE

**Why:** most learners run TallyPrime Educational Mode. Official Tally help: vouchers save only on the 1st, 2nd and 31st; "for the last day of the month, you can record transactions only on the 31st" and the 28th, 29th and 30th are refused even when they are the month end. So April, June, September, November and February allow only the 1st and 2nd. Until now generated batches relied on a prompt line no code checked (the same prompt also said to spread dates across the month), the GST set-off was dated the real month end (30-Jun, 28-Feb: unpostable), and the diagnostic pack's 99 April vouchers sat on 2nd to 30th.

- **`lib/tutor/educational-dates.ts` (new, pure):** allowed days per month, a monotonic day map (1 stays 1; 2 to 16 become 2; 17 to 31 become 31 when the month has one, else 2), `redateDescription` for both date styles (formatting kept), `enforceEducationalDates` (re-date, then assert), and `checkDatesExist` (31-Jun, 30-Feb) as a hard check for every learner.
- **Generated batches:** for educational learners the batch is re-dated right after `appendMonthEndJournals` and before documents mode, the bank statement and every document, so invoices, cash memos, bank rows, reference date stamps, notes and the sales register all carry allowed dates. Tested end to end on a June batch. The prompt now lists the exact allowed dates and drops the spread-the-dates sentence and mid-month examples for these learners; the licensed prompt is byte-identical.
- **GST journals:** set-off on the last allowed day (31st, or the 2nd in a short month), payment stays on the 2nd with the lower sequence.
- **Generated diagnostic fallback** takes `licenseMode` and is re-dated the same way.
- **Diagnostic pack:** `scripts/build-educational-pack.py` writes educational copies of the four shared xlsx (94 date cells moved to 01/02-Apr; every other cell, style and row identical; running balances verified). `assignPackDiagnostic` serves `variant-a-edu/` to educational learners only when all four copies exist in Storage, otherwise the original files, so the code is safe before upload. `scripts/upload-educational-pack.mjs` was run with the user's approval on 2026-09-16: `packs/variant-a-edu/` now holds the four copies, and an educational learner resolves to them (checked against live Storage). `scripts/repoint-educational-pack-exercises.sql` (preview, then a rollback-guarded update) is for the user to run for learners assigned the pack before the upload.
- **Copy:** onboarding now states the 1st/2nd/31st rule correctly. The walkthrough's educational step now tells learners to post on the dates shown in the files, shipped after the upload.
- **Found, not fixed:** the Storage pack files and `exercise_packs.day1_message` still say 2026 while `timeline.ts` and the walkthrough use 2024. The pack's Month-end Notes sheet still mentions "30-Apr" for two bank lines now dated 02-Apr.

**Gates:** `tsc`, `eslint`, `vitest` 753 tests.

## Session log — 2026-09-16 (late night): LANDING NAV SCROLL SQUEEZE

`app/components/site/SiteNav.tsx` only. The dark pill is a `motion.div` that narrows to 48rem and loses 0.5rem of height while the page scrolls down, and expands back on any scroll up or within 80px of the top (8px direction threshold). Uses `useScroll` + `useMotionValueEvent` like `site-motion.ts`, `SITE_DURATION.settle` / `SITE_EASE`, starts expanded on server and client, and stays full size under `useReducedMotion()`. Nav content, Learn dropdown and the mobile panel are unchanged; the mobile panel keeps aligning with the pill. Verified in the browser pane at 1024px and 375px by measuring the pill (945x68 to 768x60 desktop, 343x56 to 343x48 mobile) and with the mobile menu open while squeezed; `tsc`, `eslint`, `next build` clean.

## Session log — 2026-09-16 (late night): GROUNDED FEEDBACK — no invented history, no false Trial Balance findings

**Trigger:** Template595's first scored batch (elina pilot XMLs on the Blossom pack) got a review that was mostly right but said things the data did not support. A read-only replay of the engine on the stored files traced each one to code, not to the learner's files.

**Engine fixes (`lib/parsing`, `score-submission.ts`, `account-names.ts`, `answer-key-aliases.ts`, `books-reconciliation.ts`):**

- **Blank signed closing lost the opening balance.** A ledger that opened with a balance and closed at nil (a creditor paid off, Deccan Traders Rs 50,000) exported `<DSPCLAMTA></DSPCLAMTA>`; the parser fell to the Dr/Cr branch and dropped `DSPOPAMT`, so the tie-out read a movement of zero and reported "Deccan Traders moved Rs 50,000 less". The signed shape is now detected by the wrapper. The old test had locked the bug in and was corrected.
- **An alias swallowed another account's party row.** Alias "Advertising" (Advertisement & Marketing) embedded the unclaimed "Signage Advertising (firm)" row, a false -216 mismatch. New `fuzzilyReservedRows`: a row matching exactly one expected account by its own name is reserved for it; tie-out and books reconciliation both use it (books reconciliation's balance-sheet-only workaround is gone).
- **Returns need their own ledger (user decision).** `aliasFitsAccount` (returns token must agree) now filters aliases everywhere: alias inheritance, voucher legs, tie-out, books. A return debited to Credit Sales A/c or credited to Trading goods is `ACCOUNT_WRONG`; before, the voucher said right while the Trial Balance said wrong. `derive-blossom-answer-key.py` aliases updated; the seeded JSON still lists the old aliases but the engine ignores them. Pilot calibration: 98.1% to 97.6%, TB mismatches 11 to 9 (Deccan and Advertisement gone).

**Grounded coaching (`generate-coaching.ts`, `prompts/coaching.ts`, `schemas/coaching.ts`, jobs, `rectification.ts`, `llm/client.ts`, `llm/tracing.ts`):**

- **Invented history.** `describeRectification` phrased NEW (first failure) as "failed again, same as last time", which became "flagged in an earlier round, still recurring" and "two rounds running". NEW now produces no rectification fact; FIXED/STILL_FAILING say whether the earlier attempt was the previous round of this batch or the last batch that tested it.
- **Citation contract.** Code builds a closed, numbered fact list; the model returns bullets with `fact_ids`; `checkGrounding` rejects uncited or wrong-section ids, identifiers or figures not in the cited facts, history phrases without an F/S fact, uncited issue facts, numbers or identifiers in the opening line, and em dashes. Violations are fed back (3 attempts, logged to Langfuse); then `composeFallbackCoaching` writes the review from the facts alone and never drops a finding. The silent 6-area cap is gone. History detection is phrase-based: a first version on bare words (again/before/still) rejected ordinary coaching and sent two of three live attempts to retry.
- **Sign-correct Trial Balance wording.** "Sales moved Rs 15,000 more" was backwards for credit ledgers; facts now say "more on the debit side / credit side".
- **Praise next to errors.** A field is praised only when it has no flagged diff in the submission.
- **"Earlier months" drift framing** only when the batch ordinal is above 0.
- **`next_note` is code.** `decideCorrection` runs before coaching in both jobs and `composeNextNote` writes the closing line (open round, advance, missing parts), so it can no longer say "nothing more to send" while a correction round asks for re-upload. Stored `feedback_text` shape unchanged (fact ids stripped).
- **Review findings fixed:** the correction-round fallback to advancing is now logged; OpenRouter requests carry a 5-minute `AbortSignal.timeout` (treated as transient). Also fixed: a literal backspace in a `buildSequenceLabels` regex that never matched.

**Docs:** architecture.md invariant 7 and coaching row; code-standards.md rule 35.

**Verification:** `tsc`, `eslint`, `vitest` and `next build` clean. Offline replay on the elina files + Blossom key (Template595's rows had been reset, so no stored submission): Deccan and Advertisement mismatches gone, returns vouchers flagged, one real coaching call passed grounding on the first attempt with no history words, correct debit/credit wording and a note matching the open round; a planted hallucination (INV-999, Rs 50,000, "again", "last round") was rejected on every count. Stored reviews were not regenerated (user decision: future batches only).

## Session log — 2026-09-16 (night): ONE SURFACE — dashboard, chat, progress and auth on the day look; chat video sidebar; sign-up URL

**P1 from the user:** retire the "two surfaces" split. Every route now renders on the day surface (`.day`, `day-*` colours, Nunito/Urbanist, grey `rounded-card` shells around white `rounded-panel` panels). Three subagents implemented auth, dashboard+progress and chat in parallel on disjoint files; a code reviewer and a React reviewer checked the diff. `ui-context.md` was rewritten in the same change.

- **Shared header:** new `app/components/ProductHeader.tsx`, the dark pill with the wordmark and Log out, used by dashboard, progress, chat and their `loading.tsx`.
- **Dashboard / progress (visual only):** queries, redirects, hrefs, numbers and copy unchanged. Task card is the blue primary shell; Video library stays a non-link "Coming soon" graph-paper card. `ProgressBar` is now `bg-day-line` / `bg-day-blue`. `ConceptStatusBadge` keeps green / amber / neutral (manager framing), now as Urbanist pills. Error pages use inline day pills instead of `buttonVariants`.
- **Chat (styling only, plus the sidebar):** `ChatShell` is `.day flex h-dvh` (was `h-screen`, which let phone browser bars cover the composer). Its layout is header, then `VideoSidebar` beside the chat column. Bubbles are `rounded-panel px-6 py-5 leading-relaxed` Nunito with `space-y-6` between turns; learner bubbles are day blue, tutor bubbles day card. Composer, AnswerConfirmation, ThinkingIndicator, DocumentCard, checklist, ReportIssue, IssueList and AiaOnboarding are re-skinned. The reviewer's diff check found no state, handler, copy or Smart Send change. The only new state is `videosOpen`.
- **VideoSidebar** (`app/(chat)/chat/VideoSidebar.tsx`, data in `video-sidebar-content.ts`): five sample titles. The section says "Sample titles. Videos arrive in a later phase." and each tile has a "Sample" pill; tiles are not links. It is a `w-72` aside from `md` and a drawer below `md` (Escape, backdrop and close button close it; focus moves in, is trapped on the close button, and returns to "Videos" on close; `z-40` under the `z-50` modals).
- **Auth:** the mode is in the URL. `/login` is sign in and `/login?mode=signup` is sign up; `page.tsx` renders `<AuthForm key={mode}>`, so each mode has its own action state, and the switch is a `<Link>`. `signUp` now `redirect`s to `/login?created=1` after ending the auto-session (was a render-time `setMode` flip with an unchanged URL). `accountCreated` was removed from the form state. Sign up is a wider two-panel card (graph-paper steps panel: create account, tell us your background, first batch opens in Tally) so the two modes are distinguishable at a glance. Landing "Get started" and "Start practising" link to sign up.
- **Bugs found and fixed:** (1) `app/auth/callback/route.ts` redirected to `/login?error=…` but nothing displayed it; a fixed notice now shows, never echoing the query. (2) The chat empty state used an em dash in learner copy; it is now a full stop. (3) Review finding: the new drawer lacked a focus trap and focus return; both added. (4) The progress skeleton no longer hides its `main` landmark.
- **Left in place, flagged for cleanup:** the retired shadcn and legacy chat tokens, `font-display`/`font-body`, and `app/components/ui/button.tsx` are still defined but unused by routes (scope rule 6).

**Gates:** `tsc` clean, `eslint .` clean, `vitest run` 62 files / 648 tests, `next build` compiled. Browser pane: `/login`, `/login?mode=signup` (desktop and mobile) and `/login?error=…&created=1` render correctly with no console or server errors. The signed-in pages (dashboard, progress, chat, drawer) were **not** checked in the browser, because that needs a real login; check them by hand.

## Session log — 2026-09-16 (evening): EXPLAIN SUBMISSION STUCK AT "WAITING" — explanation unfileable, checklist wrong, Inngest invisible

Found testing live on an explain exercise. Three subagents traced it read-only, one reading the local Inngest server's run history over its GraphQL API. The job was healthy and **parked waiting for `explain_text`**; both file parts were stored; the explanation never reached the database.

**(0) Inngest showed 0 runs / Not Synced — not a code bug.** Two dev servers were running. `inngest.exe` on 8288 was left over from a background `npx inngest-cli dev -u …` started earlier in this session (stopping the task killed only the `npx` wrapper) and held every registered function. The user's own server found 8288 taken, moved to 8290 and had `functions: []`. `INNGEST_DEV=1` is a boolean, so SDK 4.18 falls back to the hard-coded `http://localhost:8288/` (`node_modules/inngest/components/Inngest.js:134-156`): every event went to the invisible server. The leftover was stopped. Run exactly one dev server, in your own terminal: `npx inngest-cli@latest dev -u http://localhost:3000/api/inngest`.

**(1) Explanation unfileable — Smart Send design flaw.** `"1. Put the entry in the GST etccc"` and `"Entry is done"` match no rule, so they went to the LLM tie-break, which defines an answer as explaining _why_ and so returned `'question'`; it also returned `'question'` on every timeout, invalid output or error. `submitTextPart` is reachable only from the confirmation card and a Q&A reply has no way back, so the explanation could never be filed. The `'question'` default assumed "an answer locks the exercise", but the card already makes an answer reversible. **Fix:** `routeTypedMessage` answers only a rules-clear question; an answer OR unclear text gets the card. The tie-break was deleted (`lib/tutor/classify-message-intent.ts`, `lib/llm/prompts/message-intent.ts`, `lib/schemas/message-intent.ts`, all with tests; `'message-intent'` CallType; `OPENROUTER_INTENT_MODEL`). A wrong card costs one tap; a wrong question verdict cost the explanation. Named regressions for both live messages.

**(2) Checklist showed stored parts as "waiting" — pre-existing since f27be2c.** `PendingSubmission` fetched received parts and passed them as the `useState` initial value of `useSubmissionParts`; React reads that on first render only, when it was `[]`, so the result was dropped and the list changed only on Realtime INSERTs. `submitFiles` writes both parts before the hook subscribes, so those were never seen. "Shows waiting again" was the same stale checklist redrawn under each new message. **Fix:** the hook reads the stored parts when its channel reports SUBSCRIBED (also on reconnect) and unions them with inserts via the pure `mergeReceivedParts`.

**(3) Checklist on plain two-file uploads.** `requiredParts.length > 1` is also true of Day Book + Trial Balance. Now shown only when a typed part is required.

**(4) A failed Inngest send stranded the upload and crashed the chat** — exactly how this submission got stuck. `submitFiles` now catches the send and asks the learner to press Send again (files stay attached; the re-send rejoins, overwrites, re-sends). `submitTextPart` deliberately lets it throw, because a returned error closes the card and discards the draft; its retry of the same stored text now re-sends the event and reports it filed rather than "I already have your explanation", which would have recreated the dead end. `ChatShell` catches unexpected throws from `submitFiles`.

**(5) Re-upload while scoring was a dead end; a crashed job stuck forever.** A `scoring` submission was rejoined, but its files may not be overwritten (20260916150000), so every re-send failed. Both `submitFiles` and `submitTextPart` now reply "being scored right now" instead. Both jobs gained `onFailure`, which calls `markSubmissionFailedIfOpen` — `status in ('validating','scoring')` in the WHERE clause, so a failure after a score was saved can never undo it — moving the row to `invalid`, which a re-send starts clean from.

**(6) An explanation sent right after the files could be missed for 45 minutes.** The job's check and `waitForEvent` were separate steps and `waitForEvent` never looks back. **Fix:** `lib/jobs/wait-for-parts.ts` waits in 2-minute slices that re-read the database, so a missed or never-sent event costs at most one slice. Per-part window unchanged (45 min). Step ids now carry a slice suffix; in-flight production waits re-run their read-only checks once on deploy, which is harmless.

**Gates:** `tsc` clean, `eslint` clean, `vitest run` 62 files / 648 tests, `next build` compiled successfully. No migration.

**To test:** one Inngest dev server on 8288 → upload both files on an explain exercise (checklist shows Daybook ✓ · Trial Balance ✓) → type `Entry is done` → the card appears → Submit → Explanation ✓, job resumes within about 2 minutes and scores.

## Session log — 2026-09-16 (later): RE-SENDING FILES WAS A PERMANENT DEAD END

Found while testing the correction loop live. Not caused by it: this is the
older "rejoin an open submission" path, which the loop merely exercises more
often.

**What happened.** The local Inngest dev server was not running, because
`package.json`'s dev script chained `next dev && npx inngest-cli dev` with
`&&` — sequential, so the second command could never start while the first was
still serving. Every `inngest.send` then failed with `ECONNREFUSED :8288`.
`submitFiles` had by that point already uploaded both XMLs, inserted the
`submissions` row at `'validating'` and written both `submission_parts` rows,
so the failure left a half-finished submission behind. Nothing in the codebase
ever clears a stranded `'validating'` row: there is no timeout and no reaper.

**Why every retry then failed.** `getOpenSubmissionForExercise` matches
`'validating'` and `'scoring'`, so the next upload rejoined that same
submission and reused its id. `submissionXmlPaths` is derived from the id
alone, so the paths were identical, and `.upload()` had no `upsert` — Storage
answered "resource already exists" and the learner was told "just send both
files again", which collided identically every time. The exercise was bricked
for that learner.

**Three collision points, fixed together** — fixing only the visible one moves
the failure down a line each time:

- `lib/db/queries/submission-files.ts` — both `.upload()` calls now pass
  `upsert: true`, so a re-send overwrites.
- `supabase/migrations/20260916140000_submissions_storage_update.sql` — the
  `submissions` bucket had only select-own and insert-own policies on
  `storage.objects`. Supabase implements upsert as INSERT ... ON CONFLICT DO
  UPDATE, so overwriting is checked against the UPDATE policy; without it the
  upsert would have been refused by RLS and produced the same message. Added
  `submissions_storage_update_own` with the same own-folder predicate, scoped
  on both USING and WITH CHECK so a learner cannot move an object into another
  learner's folder.
- `lib/db/queries/submission-parts.ts` — `insertSubmissionPart` was a plain
  insert against `unique (submission_id, part_type)`, so re-recording the same
  part threw and reached the learner as a 500. Now `INSERT ... ON CONFLICT DO
NOTHING` (see the correction below: the first version used DO UPDATE and
  failed live).

Together the retry becomes a genuine self-heal: files overwritten, parts
replaced, and `submitFiles` re-sends `submission/uploaded` at the end as it
already did unconditionally, so the stranded submission finally gets scored.

The dev script is now just `next dev`; the Inngest dev server runs in its own
terminal (`npx inngest-cli@latest dev -u http://localhost:3000/api/inngest`).

**Gates:** `tsc` clean, `eslint` clean, `vitest run` 62 files / 637 tests,
`next build` compiled successfully.

**Correction, same day — the first version of this fix had two bugs of its own.**

1. **The parts upsert failed live** with `42501 new row violates row-level
security policy (USING expression) for table "submission_parts"`. It used
   `ON CONFLICT DO UPDATE`, which Postgres checks against an UPDATE policy,
   and `submission_parts` has only select-own and insert-own. This is the
   identical mistake already caught for Storage, repeated on the table. Fixed
   with `ignoreDuplicates: true` (`ON CONFLICT DO NOTHING`), which needs only
   INSERT, and `.maybeSingle()` so the zero rows returned on a conflict
   resolve to null instead of throwing. Adding an UPDATE policy was rejected:
   it would let a learner rewrite their own parts from the browser, including
   an explanation already confirmed through Smart Send, bypassing every guard
   in `submitTextPart`. DO NOTHING is also simply correct: a file part's
   content is `{ storage_path }`, derived from the submission id, so on a
   rejoin the existing row already holds that exact value, and a text part
   conflict is only ever a race, where the first confirmed answer should win.
2. **The Storage UPDATE policy was far too broad.** Its predicate was only
   "your own folder", so a learner could overwrite ANY of their submission
   files, scored ones included. That broke `architecture.md`'s "immutable once
   submitted" rule and opened a tampering path: the movement tie-out uses the
   most recent SCORED Trial Balance as the next month's baseline, so a learner
   could rewrite it and change what the next batch, and the
   `trial_balance_tie_out` concept's mastery, is measured against.
   `20260916150000_submissions_storage_update_scope.sql` replaces the policy
   with one that allows an overwrite only while the submission is still
   `'validating'` — exactly the stranded case the overwrite exists for. First
   uploads and correction rounds are INSERTs and unaffected.

Both were found by loading `supabase-postgres-best-practices` before choosing
the fix: its upsert rule distinguishes DO UPDATE from DO NOTHING by the
permission each needs, and its least-privilege rule is what flagged the broad
Storage policy. A sweep of every `.upsert(` in `lib/` found no other instance:
the remaining DO UPDATE upserts run through the service role, and
`learner_profile`, the one called as the learner, has an UPDATE policy.

**Gates:** `tsc` clean, `eslint` clean, `vitest run` 62 files / 638 tests,
`next build` compiled successfully.

**Open item:** four 2026-09-16 migrations must be applied, in order:
`20260916120000_correction_rounds`, `20260916130000_scoring_results_off_realtime`,
`20260916140000_submissions_storage_update`,
`20260916150000_submissions_storage_update_scope`.

## Session log — 2026-09-16: LEARNING-FIRST BATCHES — no scores, a correction loop, five modules, one progress bar

Four changes in three commits (e00487f, 0383a67, ff4c454) plus a follow-up landing-copy pass. A batch becomes a learning step rather than a mark: percentages and pass/fail leave the learner's view, a wrong batch opens a correction round instead of moving on, the backend module numbers become five named areas, and the dashboard carries one position bar.

**(1) Percentages and pass/fail removed from the learner's view (e00487f).**

- Before: the feedback bubble showed a Pass / Partial / "Needs work" badge, and the coaching prompt instructed the model to OPEN the message with the weighted score percentage ("Your submission came in at 63 percent"). The prompt literally said "This number IS learner-visible".
- Now: no badge, no number. The opening line is one plain orienting sentence; "What went well" and "What needs work" (which already existed on `CoachingSchema`) carry the message.
- The scoring engine is untouched: `weighted_score`, `overall_result`, `PASS_THRESHOLD` and `CONCEPT_PASS_RATIO` all still drive mastery, reinforcement and adjudication. Only presentation changed.
- Three things make it stick: (a) `overallResult` was removed from the client-facing `ChatMessage` type, not merely unrendered; (b) `checkOpeningLineFacts` now rejects score and verdict language in code and retries, falling back to `composeFallbackOpeningLine`, which is tested to survive its own guard; (c) the feedback queries stopped selecting `weighted_score`/`overall_result` and a migration REVOKEs both from `authenticated` — until now a learner could read their own raw score straight from the browser, which would have made the UI change cosmetic.
- The verdict pattern deliberately allows "passed the entry" (ordinary Indian accounting usage) and catches only verdict shapes, so clean feedback is not thrown into a pointless retry.
- Files: `lib/llm/prompts/coaching.ts`, `lib/tutor/generate-coaching.ts`, `app/(chat)/chat/MessageBubble.tsx`, `lib/chat/message.ts`, `lib/db/queries/scoring-results.ts`, `app/(chat)/chat/actions.ts`, `app/(chat)/chat/PendingSubmission.tsx`, `lib/chat/build-timeline.ts`.

**(2) Five learner-facing modules (0383a67).**

- Before: `CONCEPT_TO_MODULE` mapped 20 concept tags to modules 1..20, and /progress rendered 19 cards literally titled "Module 1" ... "Module 20", one concept each.
- Now: `MAJOR_MODULES` in `lib/schemas/exercise.ts` groups the 19 active concepts into Sales and Receivables (2), Purchases and Payables (5), Banking (3), GST and TDS (6), Month End and Assets (3). The grouping follows `CONCEPT_TO_MODULE_DOC` in `lib/llm/grounding/module-docs.ts` — the content team's own concept-to-training-document mapping — collapsed to five headline areas. A test asserts every active concept is placed exactly once and no retired concept is placed.
- `CONCEPT_TO_MODULE`, `module_progress` and `deriveNextModuleProgress` are deliberately UNCHANGED: they stay the stored backend structure advancement gates on. Regrouping them would have made progression materially harder, because leaving a five-concept module would require all five mastered instead of one.
- New pure helpers in `lib/tutor/major-modules.ts`: `overallProgress`, `majorModuleProgress`, `currentMajorModule`, `activeConceptsOf`.
- This also FIXED a live inconsistency: the chat chip printed a module number derived from the mastered-concept count (`getModuleNumber`) while /progress printed the stored `module_progress.current_module`, so one learner could read "Module 3" in chat and "Module 7" on /progress. Both numbers are gone; all three surfaces now derive their label from one helper over the same mastery map. `getModuleNumber` was deleted.

**(3) One overall progress bar on the dashboard (0383a67).**

- Before: `app/dashboard/page.tsx` loaded no progress data at all and showed no indicator; /progress had NO inbound link from anywhere in the app and was reachable only by typing the URL.
- Now: new `app/components/ui/ProgressBar.tsx` (`role="progressbar"`, `aria-valuenow`, shadcn tokens, width as an inline style, which code-standards rule 24 explicitly permits for a computed progress-bar width — there was no bar/meter component anywhere in the repo before). The dashboard shows "N% complete · X of 19 concepts" plus the current module name, and the card links to /progress. Both `loading.tsx` skeletons were updated to mirror it.
- The bar counts mastered concepts out of `ACTIVE_CONCEPT_TAGS.length` (19). It is a position, not a mark, which is why it survives the same change that removed batch percentages.

**(4) Correction loop (ff4c454 — the big one).**

- Before: a scored exercise was hard-blocked from accepting another submission (`hasScoredSubmissionForExercise`), and the next batch was generated immediately after scoring. Getting something wrong just moved you on.
- Now: a batch with a failing concept does NOT hand out a new exercise. The tutor pushes the next step of the existing 3-step help ladder, aimed at the concept that failed (new optional `focusConceptTag` on `HintPromptContext`), and asks for corrected exports. The learner fixes it in Tally, re-uploads Day Book + Trial Balance, and that submission is scored against the SAME answer key (invariant 6 already allowed this). Three rounds, one per help step; after the third the learner has the worked answer, so the loop closes whatever the result. Nobody is left permanently stuck.
- The concept still counts as weak: the round-0 failure is already in the append-only trail, so the streak is broken and `selectWeakConcept` re-targets it with a different question later. That is the existing mastery model, not new logic.
- Scope: two-file batches (diagnostic and adaptive) only. Explain batches carry a text part the learner already wrote and review batches have no upload at all, so a "send corrected exports" round has nothing coherent to mean for either; both advance exactly as before.
- This closes the open assumption recorded in `lib/tutor/hint-ladder.ts` ("there is no signal distinguishing a genuine retry from an immediate re-click... Revisit if a per-exercise resubmission signal ever gates this"). The re-upload IS that signal.
- The loop survives a refresh, which matters because the learner leaves for Tally between rounds: the help step is a `hint_requests` row and comes back with the timeline, and the line asking for corrected exports is re-derived from rows on every page load rather than stored.
- If a help step cannot be generated, the learner advances rather than being left with neither a hint nor a batch.
- New files: `lib/tutor/correction-round.ts` (+test), `lib/jobs/correction-step.test.ts`, `lib/db/queries/hint-requests.test.ts`. New migration: `supabase/migrations/20260916120000_correction_rounds.sql`.

**Four pre-existing bugs that would have broken under re-upload** — found by analysis before building and fixed in the same change (plus a fifth, related, found in the same pass):

- **H1 — the correction would have been silently discarded.** `concept_attempts` was unique on `(learner_id, exercise_id, concept_tag)` and `insertConceptAttempts` upserted with `ignoreDuplicates`, so a SECOND scoring of the same exercise wrote ZERO rows: mastery would never have moved. Fixed by adding `submission_id` to the uniqueness key, which keeps the Inngest step-retry guard the 2026-09-15 migration added.
- **H2 — a second batch plus a second difficulty bump.** `generateNextExercise` was idempotent on the SUBMISSION's `created_at`. A correction round is newer than the batch round 0 already generated, so the guard would have seen nothing after it and produced a second batch. This is exactly the 2026-09-07 production incident (a learner re-uploaded December and got two January batches plus duplicated concept attempts) that `hasScoredSubmissionForExercise` was added to stop. Fixed by keying on the EXERCISE's `created_at`. Covered by a named regression test.
- **H3 — the tie-out would have measured against the learner's own wrong version.** The movement-based Trial Balance tie-out took its baseline from the most recent scored submission, which on a re-upload is the FAILED round of the same exercise. Fixed with an `excludeExerciseId` parameter on `getPreviousScoredTrialBalancePath`.
- **H4 — nothing would ever have reached 'mastered'.** `hint_rungs_used` was a single per-exercise count charged to EVERY concept in the batch, and `isCleanPass` denies the mastery streak to any pass with 3+ help requests behind it. With help now pushed on every failing batch, that would have denied the streak to everything: module advancement would stall and the new dashboard bar would sit at zero forever. Fixed by adding `concept_tag` to `hint_requests` and counting depth per concept, with untagged rows (legacy rows and the manual help button) still charged to all concepts so existing data scores as it always did.
- **H5 — the score was still readable from the browser.** The 2026-09-15 column-privilege migration revoked `answer_key`/`error_codes`/`qualitative_score` but NOT `weighted_score` or `overall_result`. Fixed by revoking both (see change 1).

**Migration `supabase/migrations/20260916120000_correction_rounds.sql` (NOT YET APPLIED to any database):** adds `submissions.correction_round` (0..3, checked); adds `concept_attempts.submission_id` with a backfill from `scoring_results` and the new 4-column unique constraint, plus a partial unique index preserving the old guarantee for any row the backfill could not resolve; adds `hint_requests.concept_tag` with a backfill from `hint_content->>'concept_tag'`; revokes `weighted_score`/`overall_result` from `authenticated`.

**Landing copy:** `app/components/site/site-content.ts` had "Scored 88%", "three clean runs above 90%" (twice), "5 rungs" and "Hint, rung 2" — advertising a UI that no longer exists, and the rung count was already stale since the ladder became 3 steps. All reworded.

**Review pass (ecc:code-reviewer, same day) — three MEDIUM findings, all confirmed and fixed:**

- **A duplicate run of the correction step would have skipped a help step.** `insertHintRequest` has no conflict key, and `determineNextRung` derives the step from a COUNT of hint rows, so a second run of `openCorrectionRoundOrAdvance` for one submission (an Inngest retry after the insert succeeded, or two concurrent runs) would have written a second hint one step DEEPER than the round deserved. `getLatestHintForExerciseAfter` serves the newest row, so the learner would have been handed the full answer early, and the ladder would have stayed permanently ahead of the round counter for the rest of the loop. Fixed: the step now checks for a hint written after the submission being scored and, finding one, reports the round already open and writes nothing.
- **`run-scoring` had no `singleton` guard.** `submitFiles` can join an already-open submission (`getOpenSubmissionForExercise` matches `'validating'` and `'scoring'`) and re-send `submission/uploaded` with the same id, putting two runs on one submission. Both would read "no exercise newer than this one" before either wrote, and both would generate a batch: the 2026-09-07 two-batch incident again by a different route. `wait-for-submission` has carried this guard since Unit 11; this function never had one, because until correction rounds a second upload for a scored exercise was refused outright. Fixed with `singleton: { key: 'event.data.submissionId', mode: 'skip' }`.
- **The REVOKEs did not close Realtime.** `postgres_changes` payloads are filtered by the table's RLS SELECT policy and by nothing else; a column-level REVOKE does not touch them. Any learner could have opened a subscription to `scoring_results` with their own browser client and received `weighted_score`, `overall_result` and every internal `error_code` on each insert, defeating both the 2026-09-15 hardening and today's removal of percentages. Nothing has ever subscribed to that table (the chat listens to `submissions` and `submission_parts` only), so it is now dropped from the publication: `supabase/migrations/20260916130000_scoring_results_off_realtime.sql`. This gap predates today's work and also covered `error_codes`/`qualitative_score`.

The reviewer raised no CRITICAL or HIGH findings, and confirmed that `decideCorrection`/`isCorrectionOpen` cannot disagree across their four call sites, that the migration's backfill and widened unique key cannot fail on existing rows, and that the module/progress helpers do not throw on a learner with no mastery rows.

**Open items:**

- Migrations `20260916120000_correction_rounds.sql` and `20260916130000_scoring_results_off_realtime.sql` are NOT yet applied to any database.
- The correction loop has not been exercised end to end in a browser.
- Explain and review batches are outside the loop by design.

**Gates (after the review fixes):** `npx tsc --noEmit -p .` clean, `npx eslint` clean, `npx vitest run` 62 files / 634 tests passing, `npx next build` compiled successfully. Landing page verified in a browser (new copy renders, no console errors) and `/dashboard` and `/progress` redirect cleanly when signed out; the chat and dashboard themselves need a signed-in learner and are NOT yet verified.

## Session log — 2026-09-15 (night): CODEBASE PLACEMENT FIXES + SMART SEND

**Placement audit cleanup (2026-09-15):**

- Moved `app/(chat)/chat/message.ts` → `lib/chat/message.ts` (lib no longer imports /app, reducing build-time and test-time coupling)
- Removed unused night-surface components (commit e5fafdf: `Hero.tsx`, `Navbar.tsx`, `Stats.tsx`, `VideoBackdrop.tsx`, `landing-motion.ts`, `.night*` CSS block in globals.css)
- Removed boilerplate `/public` SVGs (next.svg, vercel.svg, window.svg, globe.svg, file.svg) and empty `.gitkeep` files
- Updated `architecture.md` folder map to reflect current file structure and added loading/error states convention

**Smart Send (2026-09-15) — one Send button, intelligent routing:**

Why: on explain/review exercises Send filed ANY typed text as the scored explain/review part, chosen purely by exercise state, and "Ask instead" was the escape hatch for questions. A question sent with Send was scored and locked the exercise ("already scored"); an answer sent with "Ask instead" was never filed and the wait job timed out. Smart Send resolves this: **one Send. Server action `sendTypedMessage` → `routeTypedMessage` → either `answerLearnerQuestion` (if no part owed, or the text is a question) or a needs-confirmation card → Submit answer → `submitTextPart`.**

Invariants: (1) no answer key in the classifier prompt; (2) nothing filed without the Submit tap; (3) classifier output Zod-validated, invalid → question; (4) mastery untouched until Submit.

Files:

- **Message routing:** `lib/chat/route-typed-message.ts` (server-side router; tests: valid/empty/pending parts, injected deps), `lib/tutor/submission-routing.ts` (which text part a typed answer fills; which Inngest events)
- **Intent classification:** `lib/tutor/classify-message-intent.ts` (LLM call wrapper; 2 attempts, 4s timeout via Promise.race, any failure → question, model falls back to OPENROUTER_MODEL; accepts optional deps for testing), `lib/llm/prompts/message-intent.ts` (prompt: learner text clipped to 1500+500 chars, pending part, scenario max 1500 chars; never Rulebook or answer key)
- **Intent schema:** `lib/schemas/message-intent.ts` ({ intent: question|answer, reason }; Zod-validated)
- **Rule-based pre-filter:** `lib/chat/message-intent-rules.ts` (15 cases: if a part is pending and the rules are conclusive, skip the LLM call; saves tokens and latency)
- **Confirmation UI:** `app/(chat)/chat/AnswerConfirmation.tsx` (tutor bubble with "Send this as your explanation? It will be scored." and buttons "Submit answer" / "It's a question"), `app/(chat)/chat/answer-confirmation.ts` (pure reducer: none/pending/submitting/asking; one resolution per draft; failed returns to pending)
- **Free-text Q&A:** `lib/chat/answer-learner-question.ts` (answers learner questions straight away; grounded in Rulebook/docs/context; answers + persists to qa_messages; shared with askQuestion)
- **Submission:** `lib/tutor/pair-tally-uploads.ts` (sorts XML files into Day Book / Trial Balance pair), `lib/db/queries/submission-files.ts` (learner-scoped Storage paths + ordered uploads)
- **Input schemas:** `lib/schemas/chat-actions.ts` (Zod for every chat Server Action + invalid-input wording), `lib/schemas/auth.ts` (credentials for logIn/signUp)
- **Environment:** new optional key `OPENROUTER_INTENT_MODEL` in `.env.example` (must be set on VPS .env if a faster model is wanted; falls back to OPENROUTER_MODEL)

Testing pattern (now in code-standards.md rule 6a): functions accepting LLM or DB calls take an optional last `deps` argument. Tests inject `vi.fn()` doubles; production passes nothing. No module mocking.

Tests: 19 rule cases + schemas + prompt + classifier (valid, retry, invalid x2, throw, timeout, env model) + router + answerLearnerQuestion + reducer + inputSchema validation.

Code review (ECC code-reviewer, same day) found no CRITICAL issues; fixed before hand-off:

- HIGH: a card left open while the next exercise auto-delivered could be filed against the new exercise (PendingSubmission keeps the `onNextExercise` it mounted with, so a dismiss inside `handleNextExercise` read stale state). Now the card turns stale by itself in render (`draftIsStale`: note only, no buttons), Submit refuses a stale draft, and `submitTextPart(text, expectedExerciseId?)` refuses server-side with `TEXT_PART_STALE_MESSAGE` when the latest exercise differs.
- HIGH: one- or two-word answers ("Looks fine", "All correct") were routed straight to Q&A and never filed. Only greetings and help words short-circuit to question now; other short text goes to the LLM tie-break, and review wording ("all correct", "no errors", "looks good") counts as an answer signal.
- MEDIUM: text over the 2000-character Q&A cap now goes straight to the confirmation card instead of paying for an LLM call that could only end in "too long".
- LOW: tutor-note, typed-message and submission ids use `crypto.randomUUID()` (no same-millisecond key collisions).
- Left as is (MEDIUM): the already-received guard in `submitTextPart` is read-then-insert; a true two-tab race still hits the unique constraint, and the client's catch recovers with a retry prompt.

**Open items:**

- Browser check: the chat flow needs a signed-in learner with an explain or review exercise pending (not yet tested in a real browser)
- VPS setup: set `OPENROUTER_INTENT_MODEL` in production .env if a faster model is available
- Remaining audit items deferred: trainee XMLs in xmls/pilot-submission committed; one-off scripts incl. scripts/backfill-tie-out.ts; proxy.ts builds its own Supabase client; Realtime subscriptions in chat hooks

**Gates:** tsc clean, eslint clean, vitest 58 files / 576 tests, `next build` compiled successfully. Not yet committed.

## Session log — 2026-09-15 (evening): LANDING + AUTH REBUILT ON THE "DAY" SURFACE

User request: rebuild the site's UI/UX in the same style, layout and motion as finance-able.com, with AIA Academy's own content. Confirmed with the user: product-true content (no invented prices, salaries, counts, logos or testimonials), restyle the landing page **and** login/onboarding, finance-able blue `#1c76ff` as the accent.

- **Reference teardown:** Webflow + IX2/GSAP + a Spline hero. Section order, colours, radii and fonts (Nunito / Urbanist) read from computed styles; every scroll and hover keyframe read from the Webflow interaction store, so timings match rather than approximate. No reference copy, logos, images or the Spline scene were reused.
- **Built:** `app/components/site/` (SiteNav, Hero + three.js HeroScene, Tracks, Journey, WhySection, ConceptGrid, BuiltDifferent, Categories, TutorVoices, FinalCta, SiteFooter, TrainingCard, CardCarousel, Bubbles, site-motion, site-content, site-icons); `.day` tokens and classes in `globals.css`; `day-*` colours, `card/panel/footer` radii and `nunito/urbanist` fonts in `tailwind.config.ts`; fonts added in `app/layout.tsx`. `app/page.tsx` renders the new sections; `app/(auth)/layout.tsx` and the login/onboarding pages and forms restyled with their logic untouched. Full description in `ui-context.md` ("Day surface").
- **Verified in a real browser** (headless Chrome at 1280x720 and phone width): hero scatter, gathered shell and payoff scale-out; tracks pinned with the journey arching over them; journey beam and its three states; why + stats; a concept tile opened; a built-different block opened; both category rails; voices header travel and masonry; final CTA + footer; login card; no horizontal overflow on phones; no console errors (one benign ANGLE shader-precision warning from three.js). Fixes made during verification: carousel scroll-padding, stat alignment, voices timing, hero scatter and phone fit. Gates: tsc clean, eslint clean, vitest 450/450.
- **Open:** Onboarding not screenshotted (needs a signed-in, un-onboarded account). Not committed. (Update 2026-09-15 night: retired night-surface files removed in commit e5fafdf; `.night*` CSS block removed in the same cleanup.)

## Session log — 2026-09-15 (later): REPORT AN ISSUE, v1

User request: interns were sending issues over WhatsApp and the owner had to ask which batch and upload each one was about. v1 adds a floating "Report an issue" button to the chat.

- **Migration `20260915140000_learner_issues.sql` (NOT YET APPLIED):** `learner_issues` (message 1-2000 chars, status open/resolved, admin_reply, snapshot columns exercise_id / exercise_level / exercise_created_at / submission_id / submission_status). RLS select-own only; learners have no insert/update/delete/truncate grant, so they cannot skip the rate limit, forge the context or resolve their own issue. exercise_id / submission_id carry no foreign keys, so the reset procedure's deletes never touch this table and an issue survives them (ON DELETE SET NULL was dropped in review: submissions cascade from exercises, so one delete would reach the same issue row by two paths). RLS uses `(select auth.uid())`. A trigger stamps `resolved_at` when status becomes resolved and clears it on reopen.
- **`lib/chat/report-issue.ts`:** zod input (control characters stripped, trimmed, 1-2000); the same text within 10 minutes returns the existing row (double click, retry); 5 issues per hour; the context lookup can fail without blocking the insert; every failure is a friendly message. 28 tests in `report-issue.test.ts`.
- **UI:** `ReportIssue.tsx` (modal: draft kept on close, Ctrl+Enter, counter, disabled while sending, Escape/backdrop close) and `IssueList.tsx` (status badge, owner reply). ChatShell wraps the scroll area in a relative container so the button sits over the message area, never the composer. `page.tsx` reads the list with `.catch(() => [])`, so the chat still loads if the migration has not been applied.
- **Owner workflow:** open issues: `select i.created_at, u.email, i.message, i.exercise_level, i.exercise_created_at, i.submission_status, i.id from learner_issues i join auth.users u on u.id = i.learner_id where i.status = 'open' order by i.created_at desc;` Resolve: `update learner_issues set status = 'resolved', admin_reply = '...' where id = '...';`
- **Deferred to v2:** admin page, notifications (email/Slack), screenshot upload.

Gates: tsc clean, eslint clean, 450/450 tests.

## Session log — 2026-09-15: PRODUCTION AUDIT — RLS column leak, escalation-lock, mastery-idempotency, bank-ledger regression

User asked for a full-repo audit for production bugs/edge cases, done via 3 parallel Explore subagents covering (1) scoring/mastery engine, (2) exercise generation + document/XML pipeline, (3) auth/RLS/jobs. Full findings list (7 items, CRITICAL through LOW) written to the session's plan file; user approved fixing the CRITICAL+HIGH set (#1-4) now, deferred #5-7 (submission double-score race, silent submission-file-path RLS no-op, and a batch of LOW-MEDIUM items: test skip masking, unlogged adjudication catch, review-exercise sequence-alignment gap, bundled-LLM-call retry duplication, hint-error-message hardening, requestHint fetch-ordering) to a later pass.

**Fixed:**

1. **RLS column leak (CRITICAL, migration `20260915130000_restrict_hidden_columns.sql`):** row-level security scoped WHICH ROWS a learner can read but never WHICH COLUMNS — any authenticated learner could `supabase.from('exercises').select('answer_key')` straight from the browser and read their own exercise's hidden answer key, bypassing the app-code column-exclusion discipline entirely (defense-in-depth only, not the enforcement boundary architecture.md invariant 4 requires). Same hole on `scoring_results.error_codes`/`qualitative_score` and `ledger_review_items.is_anomaly`/`anomaly_template_id` (a live review exercise's answer key). Fixed with `revoke select (<hidden columns>) on <table> from authenticated` per table — layers on top of RLS without disturbing it (the standard Supabase "column level security" pattern); `service_role`, the only legitimate reader of these columns (verified via grep — every read goes through it), is untouched. `ledger_review_items.source`/`company_transaction_log_id` revoked too: `source === 'real_transaction'` currently implies `is_anomaly === false` with 100% certainty (`generate-review-exercise.ts`'s `selectRealEntries`), so `source` alone already leaked half the review packet's answers. **NOTE: this environment has no Docker/local Supabase running, so the migration's SQL could not be applied and verified live — apply it and confirm `select answer_key` errors for an authenticated non-service-role session before treating this as closed.**

2. **Escalation-lock (CRITICAL, `lib/tutor/mastery.ts` `selectWeakConcept`):** a once-only concept (`masteryStreakTargetFor` 1, e.g. `rcm_and_late_fee`) that masters on its first attempt after accumulating 3 escalation-triggering fails became permanently unreachable — `status !== 'mastered'` was checked before `escalation_active`, so no reinforcement/escalation/fallback path could ever re-target it, `escalation_active` could never clear, and module advancement (`mastered && !escalation_active` on every concept) stalled forever with no learner-facing explanation. Fixed: a concept now stays a candidate once `status !== 'mastered' || escalation_active`; only genuinely un-mastered concepts reach the lowest-status fallback. 2 new regression tests in `mastery.test.ts`.

3. **`concept_attempts` idempotency (HIGH, migration `20260915120000_idempotent_concept_attempts.sql` + `lib/db/queries/mastery.ts`):** `insertConceptAttempts` was a plain `.insert()` with no uniqueness guard — an Inngest step retry after the insert already succeeded (crash/timeout before the step completed) would duplicate an exercise's attempt rows, silently inflating the consecutive-clean-streak and shifting the escalation lookback window. Every other write in this pipeline was already idempotent for exactly this reason (`scoring_results` upserts on `submission_id`, `concept_mastery` upserts on `(learner_id, concept_tag)`) — this one was missed. Fixed with `unique (learner_id, exercise_id, concept_tag)` (verified `computeConceptResults` already rolls up to one row per concept tag per exercise, so this never collides on a legitimate call — only a retry) plus `.upsert(..., { ignoreDuplicates: true })`. New `lib/db/queries/mastery.test.ts` (mocked Supabase client — no existing pattern in this codebase tests query files against a live/mocked client beyond pure-function exports, and no local Supabase instance was available to exercise the DB-level constraint live).

4. **`checkCashFeasibility` bank-ledger regression (HIGH, `lib/tutor/generate-exercise.ts`):** a local, unguarded `BANK_LEDGER_PATTERN = /\bbank\b|hdfc/i` (separate from the already-patched `isBankLedger` in `company.ts`, imported elsewhere in this same file) matched "Bank Charges" as the bank account itself, netting its Dr leg against the real Cr HDFC Bank leg of the same transaction and hiding the exact overdraft this check exists to catch — the same failure mode as the documented 2026-09-02 live incident, reintroduced. Fixed: deleted the local pattern, now uses the shared `isBankLedger`. New regression test in `generate-exercise.test.ts`.

Gates: tsc clean, eslint clean, 408/408 tests (42 files). **Not yet applied to any database — migrations #1 and #3 need `supabase db push` (or equivalent) against dev/prod before they take effect; this session could not do that (no Docker/local Supabase available).**

## Session log — 2026-09-02 (later 2): OVERDRAWN-TILL RECOVERY — no regeneration for the live interns

User decision: Praveen has already completed his current batch in Tally (not yet submitted) and Garima is mid-way; neither batch is to be regenerated. Both posted the impossible deposits, so their books now carry NEGATIVE cash (Garima −20,100; Praveen −55,100 once his key is double-entry). Since the company is one continuous set of books, their next batch must start from that position rather than pretend otherwise.

- **Generator (code):** when the carried-forward cash is negative, the adaptive prompt now states the overdraft and REQUIRES transaction 1 to be a bank→Cash Contra withdrawal of at least the shortfall plus a working float, before any other cash movement — a legitimate "replenish the till" entry, one easy transaction, no rework. `checkCashFeasibility` already enforced it mechanically (any non-restoring tx1 leaves cash negative → rejected); its message now distinguishes "the till OPENS overdrawn, replenish first" from "this transaction drove cash negative". Robust to either learner having skipped the bad deposit instead (extra cash never breaks postability). 4 new tests (203 total), tsc/lint clean.
- **Current keys (SQL, Downloads/patch-current-batches.sql, originals backed up as BACKUP\_{garima,praveen}\_current_answerkey.json):** both get the 31 carried-forward opening balances so the tie-out is fair on submission (the keys predate fix #1); Praveen's 12 single-leg transactions get their counterpart legs (Cash/bank for contras, receipt/payment bank legs, Sales/Purchases net of tax per the GST-as-metadata model — e.g. Deccan 69,620 gross → Purchases 59,000) so both sides are scored and cash nets truthfully. Added legs are flagged requires_source_document=false (their documents already exist).
- Verified pre-run: a perfect submission against each patched key scores 100% / tie_out true / pass and passes checkDoubleEntry.

Sequence for the user: run the SQL → deploy → interns submit current batch → Level 3 auto-generates opening with the replenishment.

## Session log — 2026-09-02 (later): ONE CONTINUOUS SET OF BOOKS — carried-forward openings, double-entry integrity, tie-out matcher

A full audit (every exercise, every learner, code + DB) surfaced two live bugs and, while fixing them, a third that had been silent since the tie-out was written.

**(1) Adaptive batches could never pass.** Generated answer keys carried no `opening_balances`, so `checkTrialBalanceTieOut` expected closing = that batch's movements alone, while a learner's real Tally export is CUMULATIVE (the company never resets). Proved with a synthetic flawless May submission: 100% score, `tb_tie_out` false, capped at 'partial'. Every adaptive/explain batch was affected; only the diagnostic (which ships its own openings) tied out. Fix: `getExpectedOpeningBalances` (company.ts) nets every prior answer key — openings + entries, GST/TDS excluded since those ride as metadata and are tie-out-exempt anyway — and generateAdaptiveExercise stamps the result onto the batch's answer key before persisting, so expected closing = carried-forward position + this batch. Same flawless submission now scores 100% / tie_out true / **pass**.

**(2) Single-leg answer keys.** Praveen's delivered batch had 12/12 transactions with ONE leg ("Dr HDFC Bank 90,000", no credit): the missing side was never scored, TB maths counted half of each transaction, and checkCashFeasibility was blind to the cash legs — which is why his unpostable ₹90,000 deposit passed the cash walk. New `checkDoubleEntry` (generate-exercise.ts) requires ≥1 Dr and ≥1 Cr leg per transaction and, for transactions with no tax metadata, exact Dr/Cr balance. Deliberately tolerant of the documented GST-as-metadata imbalance (a taxed sale is legitimately Dr 118,000 / Cr 100,000) but strict once explicit tax legs are present. Runs before the cash check in the combined retry message, since fixing the legs is what lets the cash walk see anything.

**(3) Tie-out account matcher swallowed sibling accounts (pre-existing).** Containment matching let "Sales" match BOTH "Sales" and "Sales Returns", so each was compared against the SUM of the two and tie-out could never succeed for any submission using a returns ledger — this alone would have kept failing even after fix (1). `checkTrialBalanceTieOut` now resolves exact name matches first and only falls back to the fuzzy split-account rule for rows no other expected account has claimed exactly, preserving the "Credit Sales A/c + Cash Sales A/c both map to Sales" behaviour it was written for.

Verified false alarms (checked, NOT bugs): the diagnostic's 47 "Dr != Cr" transactions are the documented GST-as-metadata design (Dr 112,100 − Cr 95,000 = exactly the 17,100 IGST); diagnostic tie-out failures reflect real learner errors; Inngest's /.netlify and /.redwood 404s are framework auto-discovery.

12 new tests (199 total), tsc/lint/build clean. STILL OPEN: three delivered batches (Garima, Praveen, template595) remain unpostable and need regeneration; template595's invoices still contradict its key.

## Session log — 2026-09-02: CASH/BANK FEASIBILITY — generated batches must be POSTABLE

Garima reported: "I am facing an issue with closing balance cash value in bank statement. According to my previous entry its says i don't have sufficient cash to transfer it to bank." She was right, and it is a generator bug, NOT a scoring or document bug (the answer key and PDF agreed with each other perfectly — the TRANSACTION ITSELF was impossible).

Root cause: batch generation had zero visibility into ledger balances. `company_transaction_log` stores voucher types, ledger names and counts — never amounts — so the model invented plausible-sounding cash figures. Netting her real answer keys: April pack leaves Cash at exactly ₹19,900; her delivered batch opens with a ₹45,000 cash deposit, driving Cash to −₹25,100.

Fix (same grounded-then-verified pattern as the invoice/month/trading-mix fixes):

- `getExpectedCashPosition` (company.ts): nets Cash and Bank across EVERY prior answer key for the learner (opening_balances + entries), i.e. the CORRECT position — deliberately not the learner's own possibly-miskeyed exports, since an exercise must be solvable by someone who posted correctly. Verified against live data: returns 19,900 / 867,186 for Garima.
- Prompt gained an OPENING BALANCES hard-requirement block stating both balances, that cash may never go negative and the bank may never be overdrawn, that deposits are capped by cash on hand at that moment, and to size movements to the position rather than round-sounding figures.
- `checkCashFeasibility` (generate-exercise.ts, pure/exported): walks the batch in sequence order applying cash/bank movements to the opening position and rejects naming the first overdrawing transaction; feeds the same combined retry message as composition/month/doc-pointer. Order-sensitive by design (a deposit before the withdrawal that funds it is correctly rejected).
- 7 new tests incl. Garima's exact numbers, plus a live-data check confirming her delivered batch is caught at transaction 1. 192 total, tsc/lint clean.

NOTE: her CURRENT batch is already delivered and still contains the impossible transaction — needs regeneration or a manual amount adjustment; the fix prevents recurrence only.

## Session log — 2026-09-01 (later 6): EXPIRED PDF LINKS + LIVE ANSWER-KEY/PDF MISMATCH

**(a) Expired document links.** Learners hit Supabase Storage `{"error":"InvalidJWT","message":"\"exp\" claim timestamp check failed"}` on View. Cause: signed URLs are minted when the chat page RENDERS, with a 1-hour TTL — any tab left open longer (or an older batch revisited) served a dead link. Fixed both ways: TTL 1h → 24h in source-documents.ts and exercise-packs.ts, AND sign-on-click — new `freshSignedUrlForDocument` (by ROW ID; the storage path is read server-side, never trusted from the client) / `freshSignedUrlForPackFile` (by path; 'packs' is shared authenticated content), exposed through the `refreshDocumentUrl` server action, called by DocumentCard (now a client component) which opens the tab synchronously BEFORE awaiting so pop-up blockers don't kill it, and falls back to the render-time href if the refresh fails. MessageBubble distinguishes the two card kinds by `id.includes('/')` (pack ids ARE storage paths; document ids are uuids).

**(b) Generated invoices contradict their answer keys.** User caught invoice dates all reading "2024-01-15"; investigation found a worse problem — the vendor-invoice generator is grounded on ONE leg only (unlike the bank statement, which got full per-line grounding on 2026-09-01), so its figures disagree with the key. Audited both live interns: Garima 3/3 invoices wrong (DT-114 70,800→PDF 60,000; MS-331 59,000→PDF 50,000 with IGST 0.00; CS-089 41,300→PDF 35,000), Praveen 1/2 wrong (DT/334 59,000→PDF 69,620). Since doc-backed transaction text carries NO figures (fix #4), the PDF is the learner's only source — posting faithfully would be marked wrong. All 5 PDFs verified internally consistent (lines+tax=total), so answer keys were realigned TO the PDFs; a simulated faithful posting then scores 100% with TB tie-out for both. Applied via SQL handed to the user (direct DB writes from scripts are blocked by the tooling classifier); originals backed up to BACKUP\_{garima,praveen}\_answerkey.json.

**INVOICE-GENERATOR ROOT CAUSE — FIXED (same day):** vendor invoices are now grounded and validated exactly like the bank statement:

- `VendorInvoiceInput` = the transaction's COMPLETE leg set + its description; `planSourceDocuments` carries `{legs, transactionDescription}` for invoices (was one entry + party names).
- `deriveInvoiceFigures` (source-document.ts prompts, pure/exported): base = Dr non-tax legs, tax = GST-named legs by head, total = Cr party leg; single-leg keys split the inclusive party total by gst_rate (default 18%). `extractTransactionDate` pulls the date from the description (same token shapes as checkBatchMonth); `formatInvoiceDate` renders DD-MMM-YYYY.
- `buildVendorInvoicePrompt` states the figures as HARD requirements (exact vendorName, exact invoiceDate, exact bill number, lineItems summing to base, exact per-head tax, exact total). Old single-entry buildSourceDocumentPrompt/RetryPrompt + generateSourceDocument DELETED (only caller migrated).
- `generateVendorInvoiceDocument` + `checkVendorInvoiceContent` (generate-source-document.ts, exported): deterministic post-validation — lineItems sum == base, totalAmount == party total, per-head tax matches (null-vs-0 tolerated on unused heads), invoiceDate == the transaction's own date (DD-MMM/numeric/ISO all accepted), vendorName matches the party account — violations feed the bounded retry, so a document-vs-answer-key contradiction can no longer be RENDERED.
- 13 new tests including the exact live failures (60,000-total DT-114, IGST-0.00 MS-331, "2024-01-15" dates, invented "Shree Traders") — 184 total. tsc/lint clean.

## Session log — 2026-09-01 (later 5): LANGFUSE COST + EVAL WIRING

Langfuse was tracing calls (input/output/errors/latency, userId=learner) but showed NO cost/tokens: the model name never reached trace.generation() and OpenRouter's usage block was discarded by client.ts. Wired end to end:

- client.ts: getStructuredCompletion now returns `{ output, model, usage }` (StructuredCompletionResult); requests OpenRouter usage accounting (`usage: { include: true }`) — response carries prompt/completion/total tokens AND the actual charged `cost` in USD (live-verified: haiku call returned cost 0.000033). `model` echoes the resolved id.
- tracing.ts: generation() gets `model` (requested, overwritten on end with the served id); generation.end() gets `usage {input/output/total, unit TOKENS}` + `costDetails { total: costUsd }` — Langfuse dashboards (cost by model/call-type/user, tokens, latency) light up with ACTUAL OpenRouter-charged cost, no Langfuse price-table entries needed.
- NEW `recordSubmissionScore` (tracing.ts), called fire-and-forget from run-scoring's persist step: each scored submission creates a 'submission-scored' trace (userId=learner, metadata submissionId/overallResult) with Langfuse SCORES weighted_score (0-1), passed (1/0), tb_tie_out (1/0) — model/prompt changes can now be correlated with learner outcomes in Langfuse → Scores.

Gates: tsc/lint clean, 171 tests, live OpenRouter usage smoke test.

## Session log — 2026-09-01 (later 4): SCHEMA-IN-PROMPT — OpenRouter does NOT enforce json_schema for Claude

Adaptive generation failed 3/3 attempts (~7 min wasted) with every transactions[].sequence/description and answer_key entries[].sequence/voucher_type undefined plus an invalid difficulty_level — systematic, not random. Root cause: OpenRouter only natively enforces response_format json_schema for some providers; with Claude the model NEVER SAW the schema (also the true root of the earlier fence issue), so it invented its own field names. Fix in client.ts: the JSON schema is now ALSO appended in-band as a final system message ("SINGLE JSON object... these exact key names... every required field: <stringified schema>"); response_format stays on for providers that do enforce it. Live smoke test against anthropic/claude-sonnet-5 via OpenRouter confirms: no fences, exact keys, valid enum, first attempt. Gates: tsc/lint clean, 171 tests. Failed production runs can be replayed with Inngest's Rerun (completed steps memoize; only generation re-executes).

## Session log — 2026-09-01 (later 3): PRODUCTION SLOWNESS — FENCED-JSON CRASH FIX + PARALLEL DOCS + FAST DOC MODEL + POLL WINDOW

Production Inngest trace (run-scoring 9m20s) exposed the real bug behind the "slow" next-batch step: **Claude Sonnet 5 via OpenRouter returns JSON wrapped in a markdown code fence** ("`json ... `") despite response_format json_schema; client.ts's raw JSON.parse threw `Unexpected token '\`'`, and Inngest retried the WHOLE generation step (attempts of 2m21s + 2m49s + 6m6s — batch + all PDFs regenerated each time). gpt-4o-mini never fenced, so this only surfaced after the model upgrade. Fixes:

1. **client.ts `extractJsonPayload`**: strips a single wrapping `/`json fence before JSON.parse; anything else still fails loudly. THE critical fix — model-portability guardrail.
2. **Per-call model override**: StructuredCompletionParams gains optional `model` (threaded through tracing.ts); both source-document call sites pass `process.env.OPENROUTER_DOCUMENT_MODEL` (set to anthropic/claude-haiku-4.5 in .env.local) — documents are simple structured content, Haiku is ~3-5x faster; falls back to OPENROUTER_MODEL when unset.
3. **prepareSourceDocuments parallelized**: all invoice docs + the combined statement generate CONCURRENTLY via Promise.all (previously strictly sequential — 5 doc calls dominated the tail). Deterministic result order kept.
4. **PendingSubmission NEXT_EXERCISE_POLL_LIMIT 60→144** (5→12 min): generation exceeding the old 5-min poll budget meant the next exercise silently never auto-arrived.

NOTE for VPS deploy: add OPENROUTER_DOCUMENT_MODEL=anthropic/claude-haiku-4.5 to the VPS .env alongside OPENROUTER_MODEL. Gates: tsc/lint clean, 171 tests.

## Session log — 2026-09-01 (later 2): FEEDBACK GUARDRAILS + MODEL UPGRADE TO CLAUDE SONNET 5

After verifying the intern's second attempt scored correctly (84, engine-reproduced exactly), three remaining feedback-prose polish issues were fixed with deterministic guardrails (user's directive: enterprise accuracy via verification, not model trust) plus a model upgrade:

1. **Identifier-echo guard** (`checkFeedbackIdentifiers`, generate-coaching.ts): every identifier-like token (uppercase hyphenated refs: DT-115, INV-M-101, CA26-101) in the model's went_well/needs_work must literally appear in the scoring signal — a live bullet printed "DW-115" for DT-115. Violations retry alongside checkOpeningLineFacts; after MAX_ATTEMPTS the bullet lists are replaced with code-composed ones (needs_work from incorrectConceptDescriptions verbatim, went_well emptied) rather than shipping invented references.
2. **Praise/flag exclusivity** (buildCoachingSignal): transactions with ANY flagged field are dropped from the praise side — "DT-115 handled well" + "revisit DT-115" in one feedback was factually consistent (different fields) but read as self-contradiction.
3. **Label-collision disambiguation** (buildSequenceLabels): duplicate labels (two "Bank Charges payment" sequences) get the transaction amount appended ("of Rs. 350" / "of Rs. 850") — an answer-key fact also present in the learner's own source documents, so no key leakage.
4. **Model**: OPENROUTER_MODEL switched from openai/gpt-4o-mini to **anthropic/claude-sonnet-5** in .env.local. NOTE: the VPS .env must be updated by hand (env files are gitignored) and the first live call should be watched to confirm OpenRouter's structured-output translation for this model.

5 new guardrail tests (171 total). tsc/lint clean.

## Session log — 2026-09-01 (later): DOC-DELIVERY RACE + STATEMENT ACCOUNT-HOLDER FIXES (from the user's local test of the 5 batch fixes)

User's localhost test of a fresh batch surfaced two bugs: (a) the batch arrived in chat with pointer text but NO PDF cards — DB showed the docs WERE generated (4 invoices + exactly 1 combined statement, confirming fix #1 live) but the exercise row landed at 07:00:10 and the last doc row at 07:00:42, while PendingSubmission's 5s next-exercise poll delivers the exercise as soon as its row exists → delivered docless; a refresh (timeline rebuild) showed all cards. (b) the combined statement was titled "Bank Statement — ABC Trading Co." — the batch prompt said "the account holder is the business itself" without naming it.

Fixes in generate-exercise.ts / source-document.ts / generate-source-document.ts: `generateAndAttachSourceDocuments` split into `prepareSourceDocuments` (ALL slow work — LLM + render + upload — now runs BEFORE insertExercise, against a pre-generated batch-id storage folder since the bucket's RLS only scopes the learnerId segment; a doc failure now aborts before any exercise row exists, so a docless batch can never be delivered) + `attachSourceDocuments` (FK-dependent doc-row inserts right after insertExercise — milliseconds). Bank-statement generation now takes companyName (threaded from getCompanyName, 'Blossom Retail Pvt Ltd' fallback; legacy generated-diagnostic path pins the constant) and the prompt pins account holder EXACTLY to it. NOTE: an earlier working-tree copy of these same race-fix edits was silently reverted on disk (OneDrive/editor sync) before gates ran — re-applied and verified; watch for that failure mode in this OneDrive-hosted repo. 166 tests, tsc/lint clean.

## Session log — 2026-09-01: ONE COMBINED BANK STATEMENT PER BATCH (fix #1 of the user's 5-point generated-batch review)

Live Module-2 batch delivered THREE separate "Bank Statement — HDFC Bank.pdf" cards plus nonsense "Invoice — HDFC Bank.pdf"/"Invoice — TDS Payable.pdf" cards. Root cause: generateAndAttachSourceDocuments generated one PDF per flagged answer-key ENTRY (per leg, not even per transaction), and trusted the LLM's source_document_type. Fixed:

- `planSourceDocuments` (generate-exercise.ts, new pure/exported): dedupes flagged entries by sequence (multi-leg transactions previously made duplicate PDFs), deterministically forces Contra/Receipt/Payment voucher types to bank_statement (a transfer/settlement never arrives as an invoice), and splits into per-bill vendor invoices vs. bankLines destined for ONE combined statement.
- `generateBankStatementDocument` (generate-source-document.ts, new): single LLM call for the whole batch's statement via `buildBankStatementBatchPrompt` (source-document.ts, new) — one line per bank transaction, chronological, running balance, real-bank narrations, dates grounded in each transaction's own exercise description (answer-key entries carry no date field); retried when the line count doesn't equal the input transaction count. Schema unchanged (BankStatementContentSchema was always multi-line); renderer unchanged (content-driven).
- Adaptive prompt hardened with the same only-bank_statement-for-Contra/Receipt/Payment rule (defense in depth; the code guard decides regardless).
- 5 new planSourceDocuments tests (146 total). tsc/lint clean.

**#2 TRADING-MIX FLOOR (done, same day):** checkBatchComposition now also counts transactions by answer-key voucher type and requires ≥2 Sales and ≥2 Purchase per non-escalation batch (MIN_SALES_TRANSACTIONS/MIN_PURCHASE_TRANSACTIONS) — the observed pure-bank Module-2 batch is rejected even when concept counts pass. Applies in the no-strengths-yet case too (trading month needs trading activity regardless of the concept plan); escalation stays exempt (deliberately narrow drills). All violations (trading mix + concept split) are now COLLECTED into one retry message instead of surfacing one rule per attempt, so a retry fixes everything in a single pass. Prompt's BATCH COMPOSITION block gained the same rule ("bank-side targets are practiced alongside the month's trading activity, never instead of it") plus a count-by-voucher-type self-check. GST-per-party-state realism stays prompt-enforced only (deliberate: exempt/unregistered cases exist, so gst_head non-null is not hard-required). 3 new tests + 2 updated (149 total). tsc/lint clean.

**#3 MONTH-PER-BATCH TIMELINE (done, same day):** the batch month is now computed in code, never guessed by the LLM (the company log stores no dates, so the old "month following the latest transaction" instruction had nothing to anchor on — observed live as one batch mixing May and June). `exerciseMonthForModule(ordinal)` (generate-exercise.ts, pure/exported): ordinal 1 = the diagnostic pack's April 2026, +1 calendar month per exercise, year rollover handled. run-scoring passes `priorExerciseCount + 1` — DELIBERATELY anchored on exercise count, not getModuleNumber (mastered-concepts+1), so the month advances exactly once per batch regardless of mastery speed (module-number anchoring would repeat April for a slow learner and skip months for a fast one; flagged to user in planning, user approved via "Do the changes" on a plan noting this). Prompt: hard "EVERY transaction inside <Month Year>" rule with explicit per-line dates; the educational-mode "across two consecutive months" line (the direct cause of the May+June mix) removed — educational spreads within the single month's 1st/2nd/last days. `checkBatchMonth` (pure/exported) scans transaction descriptions for dated tokens ("01-Jun-2026" and numeric DD-MM-YYYY) and feeds any wrong-month/year date into the same combined retry message as composition; positive mismatches only (no-date phrasings and bare "the March invoice" mentions don't fail). 8 new tests (157 total). tsc/lint clean.

**#4 DOCUMENT-BACKED TRANSACTIONS ARE POINTERS (done, same day):** when a transaction ships as a PDF, its numbered text line no longer restates the figures (observed live: every doc-backed line spelled out amount + GST, making the PDFs decorative). Prompt gained a DOCUMENT-BACKED TRANSACTION TEXT hard rule: pointer lines carry date + party + what happened + which document to read, NEVER the amount/GST figure or rate; undocumented transactions keep full explicit details. `checkDocumentBackedDescriptions` (generate-exercise.ts, pure/exported) enforces it: scans doc-flagged transactions' descriptions for rupee amounts (₹/Rs patterns) or percentages (GST rates) and feeds violations into the same combined retry message as composition/month. Dates, "HDFC Bank — 1234", and invoice ids like #DT2026 deliberately don't match the leak patterns. 5 new tests (162 total). tsc/lint clean.

**#5 COMPANY PINNED BY NAME (done, same day — closes the 5-point review):** the generation prompt now opens its company block with "THE COMPANY IS: <name> (home state Karnataka, GST state code 29)" in BOTH branches (including the empty-registry first-exercise branch, which previously said "introduce ledger names freely" with no company at all — the exact gap behind the 2026-08-24 fictional-Maharashtra-company incident). Name comes from new `getCompanyName` (company.ts): reads the OLDEST company_transaction_log row's `company` field (written at pack assignment) — the recent-slice query returns the NEWEST 10 rows, so the name silently fell out of the prompt once a learner accumulated 10+ log entries. Fallback 'Blossom Retail Pvt Ltd' for pre-field rows. New adaptive-exercise.test.ts pins company/month prompt content (4 tests, 166 total). tsc/lint clean. ALL FIVE POINTS OF THE 2026-09-01 REVIEW ARE NOW IMPLEMENTED — needs VPS redeploy to reach learners.

## Session log — 2026-08-31 (later 2): SELF-LOCATING FEEDBACK LABELS

The real intern reported verbatim: "INV-M-101 doesn't exist in my Tally but it's asking me to fix it." The flag was genuine (her ₹75,000 Karnataka Emporium receipt was credited to an invented "KAREM MARCH" ledger with no Against Ref) but the label was unfindable: bill references come from the SOURCE PACK, and a learner who skipped the bill-by-bill step has no "INV-M-101" anywhere in their books. `buildSequenceLabels` (generate-coaching.ts) now pairs every bill-ref label with the transaction's party/voucher-type — "INV-M-101 (the Karnataka Emporium receipt)" — so the label locates the entry in the learner's own books even when the ref is absent from them. Verified on the live intern XMLs; tsc/lint/141 tests clean.

## Session log — 2026-08-31 (later): AUTH FLOW SIMPLIFIED — no email confirmation, explicit signup→login cycle, chat Log out

User disabled "Confirm email" in the Supabase dashboard (their step) and asked for a plain intern-friendly flow: sign up → land on login → log in; obvious Log out everywhere; logout fully ends the session. Code changes:

- `app/(auth)/login/actions.ts` signUp: with confirmation off, Supabase returns a live session on signup — the action now signs that auto-session out immediately and returns `accountCreated: true` instead of redirecting to /dashboard, so the learner always logs in explicitly. The confirm-email path is kept as a defensive fallback if the dashboard toggle is ever re-enabled.
- `auth-form-state.ts`: added `accountCreated` to the form state.
- `AuthForm.tsx`: on `accountCreated`, flips to log-in mode (guarded render-time state adjustment) and shows "Account created. Log in below with the email and password you just chose." above the login form. (Superseded 2026-09-16: `signUp` now redirects to `/login?created=1` and the mode lives in the URL; see the "ONE SURFACE" session log.)
- `ChatShell.tsx`: added a slim persistent header (✦ AIA Academy + Log out button calling the existing `logOut` server action) — the chat screen previously had NO logout; the only one lived on the dashboard. Logout semantics unchanged and confirmed: `logOut` signs out and redirects to /login, and proxy.ts bounces any signed-out visit to /dashboard//chat//progress//onboarding back to /login.

Gates: tsc clean, eslint clean, 141/141 tests. NOTE: fixes are local — the VPS still runs the old build until redeployed.

## Session log — 2026-08-31: SCORING-FEEDBACK ACCURACY FIXES — audited against the first real intern submission

The user ran a real intern (Garima) through the Blossom Variant A pack in production and asked whether the 82%/"needs work" feedback was accurate. A full manual audit of her DayBook/TrialBal XMLs (note: Tally exports are UTF-16LE and carry illegal `&#4;` XML entities — 1,006 of them — which must be stripped before any standards parser accepts the file) against the answer key found the grade broadly fair but three citation-accuracy defects in the deterministic signal (the coaching LLM was faithfully phrasing a faulty signal). All three fixed:

1. **Unassessed fields no longer flagged** (`generate-coaching.ts` buildCoachingSignal, now exported): when a leg's account never matched, the dr_cr/amount diffs are emitted incorrect-with-null-error-code; they were feeding the flagged areas, telling the intern to "reconsider the debit and credit direction" on INV-010, whose direction was textbook-correct. The signal now only includes diffs carrying a real error code.
2. **Missing transactions named as missing** (`generate-coaching.ts`): VOUCHER_MISSING (hosted on the account field) read as a "ledger account classification" — or worse, GST — problem. Missing entries now get their own flagged-area line: "entries that appear not to have been recorded in the Day Book at all (AI-201, …)".
3. **Voucher-stealing matcher fixed** (`score-submission.ts` matchVouchersToTransactions): generic ledger legs (Sales/Purchase/Cash/bank/GST heads) scored +4 same as distinctive party legs, so a transaction the intern never posted greedily grabbed any unused voucher sharing a generic "Purchase" leg and every field of that innocent voucher was flagged against the wrong key ("re-check GST on AI-201"). Similarity is now distinctiveness-weighted (distinctive account 4, generic 1, amount 1, type 1) with MIN_MATCH_SCORE 4; the blind positional fallback only applies when vouchers ≤ key transactions (short drills), so pack exports report VOUCHER_MISSING instead.
4. **Half-posted intra-state GST pair now caught** (`score-submission.ts` diffGst): first-match head inference + CGST~SGST equivalence let HR-118's real error (CGST posted twice, SGST absent) pass silently. diffGst now collects ALL posted heads; intra-state requires the complete CGST+SGST pair (no IGST), inter-state requires IGST alone; a split-missed half maps to GST_MISSING (Appendix A E05), wrong regime stays GST_HEAD_WRONG. Side check now fails on ANY contradicting stated side (catches the cash sales credited to "Input CGST/SGST c/f").

Verified: 141/141 tests (5 new regression tests pinning each defect), tsc clean, eslint clean, and a live re-score of the actual intern XMLs through the fixed pipeline — INV-010 now shows as a direction strength, AI-201/Bank Charges/Packing Materials/Output CGST journal correctly reported as never recorded, HR-118 now flagged under GST. Every remaining flagged item hand-verified genuine against the vouchers.

## Session log — 2026-08-28 (later): landing dashboard preview re-contented to OUR product

User (with a screenshot of the fintech mock) asked for the hero's coded dashboard preview to show this tool instead. `DashboardPreview.tsx` content swapped, structure/classes untouched: top-bar CTA "Start Exercise" (was Move Money); sidebar = Home / Tutor Chat (badge 2) / Exercises / Submissions / Progress / Modules / Certificate + a Concepts section (GST, TDS, Bank Entries, Narrations, Settings); action pills = Start Exercise (accent), Upload Day Book, Upload Trial Balance, Ask Tutor, Get a Hint, View Progress; balance card became "Mastery Score" 92.4% with "+8 passed" / "2 to retry" and the same Bézier chart; accounts card became "Concept Areas" (GST Postings 96%, TDS Sections 88%, Bank Reconciliation 74%); transactions became "Recent Submissions" (Batch 7 Bank Statement "Scoring" amber, Batches 6/5/4 Passed, top score green). tsc + lint clean; ui-context.md preview bullet updated.

## Session log — 2026-08-28: NEXORA-STYLE RETHEME — landing, auth, dashboard rebuilt; Wandor theme replaced (frontend only)

User supplied a second, replacing design spec (a "Nexora" SaaS hero): Instrument Serif display headings with italic emphasis words + Inter body, white canvas, dark charcoal ink (`210 14% 17%`), indigo accent (`239 84% 67%` ≈ #6366F1), shadcn-style `hsl(var(--token))` tokens, framer-motion fade-up entrances, and a fully CODED dashboard preview clipped at 100vh. Applied across landing, login, onboarding, and the app dashboard with this project's AIA Academy branding/content. **No backend code touched** — actions, auth logic, redirects, queries unchanged.

- **Fonts**: Google Fonts link swapped to Instrument Serif (400 + italic) + Inter (400/500/600); `font-sans`/`font-body` → Inter, `font-display` → Instrument Serif. Geist/Special Elite retired.
- **Tokens**: `globals.css` now defines the spec's shadcn HSL triplets (`--background/--foreground/--primary/--secondary/--muted/--accent/--border/--ring/--radius/--shadow-dashboard`) mapped in Tailwind as `hsl(var(--token))` (accent/primary/secondary/muted have `foreground` sub-keys; `shadow-dashboard` boxShadow added). Legacy app tokens (`--bg-canvas`, `--text-primary`, `--bg-user-bubble`…) kept and repointed (indigo-50 user bubble, indigo ai-thinking, #e5e5e5 borders) so chat/progress restyle with zero markup churn. All `wandor-*` keys and usages removed (repo-wide grep clean).
- **New landing** (`app/page.tsx`): `h-screen flex flex-col overflow-hidden` = Navbar + Hero at exactly 100vh. `Navbar.tsx` (✦ AIA Academy wordmark, muted nav links, Get started pill → /login). `Hero.tsx` (client): fullscreen CloudFront video, framer-motion fade-up sequence (badge → headline "The Future of _Smarter_ Bookkeeping" → sub → CTAs "Start training" + circular Play → preview), `DashboardPreview.tsx` — the spec's coded fintech mock (top bar/sidebar/balance card with hand-crafted cubic-Bézier SVG area chart in accent/accounts/transactions table), branded "AIA Academy"/"Welcome, Elina"/avatar "ES", "Mercury Balance" renamed "Primary Balance" (real-brand name avoided), spec's "Trake rutes" typo written as "Track routes". Semantic tokens only; status pills use the existing status-success/warning tokens.
- **Auth**: `(auth)/layout.tsx` keeps the shared video backdrop + wordmark; login/onboarding cards are now `rounded-2xl backdrop-blur-xl` frosted panels (`rgba(255,255,255,0.7)` + `--shadow-dashboard`) with Instrument Serif headings; inputs `rounded-lg border-border` with indigo focus ring; submits use the new shadcn-style `Button`.
- **`app/components/ui/button.tsx` (new)**: shadcn-style Button + `buttonVariants()` helper (default/ghost/outline, default/icon sizes), no cva/radix deps. `framer-motion` installed; `tailwindcss-animate` deliberately skipped (v3 plugin, nothing uses it).
- **Hydration fix**: `suppressHydrationWarning` restored on `<html>` and added on `<body>` (it was dropped in the Wandor pass when the theme script was removed; extension-injected attributes then surfaced mismatch warnings). No other mismatch sources found (no Date/random/window-dependent render paths in the changed components).
- **App dashboard**: same content (Modules "Coming soon" / Task → /chat / Log out via existing action), new theme: wordmark header + outline Log out pill, Instrument Serif "Welcome _back_", `rounded-2xl` cards, accent Task eyebrow, primary arrow circle, hover lift + `shadow-dashboard`.
- `context/ui-context.md` rewritten for the new system. Gates: tsc clean, lint clean, 136/136 tests, build clean.

## Session log — 2026-08-27 (later 7): PRODUCTION DEPLOYMENT — LIVE, confirmed working end to end at https://ai-tutor.187-127-173-25.sslip.io

Continuation of the deployment session below: the user actually ran the deploy on the VPS, hit two real infrastructure mismatches versus the first-pass assumptions, both diagnosed live via `docker inspect`/`docker logs` on the VPS and fixed:

1. **`traefik-proxy` network didn't exist** — `docker network ls` on the VPS showed no shared external network at all; every app (`aia-flagged-automation`, `gm-opportunity`, etc.) sits on its own isolated `_default` bridge network. `docker inspect traefik-traefik-1` revealed why: Traefik runs with **`network_mode: host`**, not on any bridge network, and discovers containers purely via Docker labels (socket mounted read-only, `exposedbydefault=false`). It reaches apps through a **fixed `loadbalancer.server.url=http://127.0.0.1:<port>`**, confirmed from `aia-flagged-automation`'s own labels (`http://127.0.0.1:8000`) — not by joining a shared network and using `.server.port`.
2. **Rewired `docker-compose.yml` to match**: dropped the nonexistent `networks: traefik-proxy` block entirely; app now publishes `127.0.0.1:${APP_PORT:-3005}:3000` (loopback-only, matches `AI Accountant's-mis`'s identical 3000-container-port pattern) and the label points `loadbalancer.server.url` at that same loopback port. Committed as `64fd9fd`.
3. **New cert needed one Traefik restart** — the domain landed in `acme.json` (ACME request succeeded) immediately on first `docker compose up -d --build`, but the live TLS handshake kept serving a self-signed fallback until `docker restart traefik-traefik-1`. One-time per new domain; safe (other apps' cached certs aren't re-requested). Documented as an expected step, not a bug to route around.
4. Confirmed live: `docker compose ps` → healthy; `curl -Iv https://ai-tutor.187-127-173-25.sslip.io` → `HTTP/2 200`, valid Let's Encrypt cert, no warnings.
5. **`.env` on the VPS already correct** — user had already removed `INNGEST_DEV` and set real prod `INNGEST_EVENT_KEY`/`INNGEST_SIGNING_KEY` before this session's checklist even flagged it (verified via `grep INNGEST .env`).
6. Docs corrected to match confirmed reality (not the earlier generic-Hostinger-docs assumption): `DEPLOYMENT.md` rewritten with the actual Traefik host-network + fixed-URL wiring, the live URL, the one-time restart step, known-taken ports on this VPS (8000-8003) so a future app picks a free one; `architecture.md` §6 updated; `.github/workflows/deploy.yml` path fixed from the wrong `/opt/apps/ai-tutor` guess to the real `/opt/Training-Module`.

**Still outstanding (user, not yet confirmed this session):** Inngest Cloud app sync at `https://ai-tutor.187-127-173-25.sslip.io/api/inngest`; Supabase Auth Site/Redirect URL update to the same domain; one full live learner submission to confirm scoring actually completes end to end in production (the one thing curl can't verify — needs the Inngest job to fire for real).

## Session log — 2026-08-27 (later 6): PRODUCTION DEPLOYMENT SETUP — Docker + compose + runbook for the Hostinger VPS (code-complete; NOT yet deployed)

User has a Hostinger VPS (`srv1701205.hstgr.cloud` / 187.127.173.25, KVM 8, Docker Manager with existing containers incl. Traefik and Uptime Kuma) and asked for a proper production deployment. Built the full containerization + runbook; **no server-side steps executed yet — deployment itself is the user's next action.**

- `next.config.ts`: `output: 'standalone'` (self-contained `server.js`, no node_modules in the runtime image). Build verified clean with the change.
- `Dockerfile`: 3-stage (npm ci → build → node:22-alpine runner), non-root `nextjs` user, `NEXT_PUBLIC_*` as build ARGs (inlined client-side at build time), `HOSTNAME=0.0.0.0`.
- `.dockerignore`: excludes `.env*` (secrets never enter build context/layers), node_modules, context/, xmls/, seed/, scripts/, supabase/.
- `docker-compose.yml`: **Traefik-routed by default** (user follow-up — wanted the VPS's existing Traefik on from the start, not opt-in). Joins the external `traefik-proxy` network (Hostinger Docker Manager's default template name), labels route `Host(\`${APP_DOMAIN}\`)` on `websecure`/`letsencrypt`. **Corrected mid-session**: first pass wrongly hardcoded `srv1701205.hstgr.cloud` as the fallback domain — user caught it ("the treafic domain is domain name.sllipts.com or somehjing"); Hostinger's actual template uses a per-VPS `TRAEFIK_HOST` (confirmed via WebFetch of Hostinger's own Traefik-in-Docker-Manager doc, plus user confirmation it's a sslip.io address). `APP_DOMAIN` now has NO default and is documented as required, sourced from the Traefik container's own env var or an existing app's "Open app" URL suffix. No `ports:` mapping at all now (was briefly `${APP_PORT:-3005}:3000` as the primary path, causing the user's "3000 already in use" concern) — Traefik reaches the container over the internal Docker network only (`expose: 3000`, never bound to the host), so it cannot collide with any other container's host port 3000; the host-port form survives only as a commented fallback block for if this VPS's Traefik network isn't actually named `traefik-proxy`(must verify with`docker network ls` before first deploy — flagged prominently in DEPLOYMENT.md).
- `app/api/health/route.ts` (new): liveness-only probe (deliberately touches no dependency) for the compose healthcheck + Uptime Kuma.
- `.github/workflows/deploy.yml`: manual-dispatch deploy (SSH → git pull → compose up --build → image prune); needs `VPS_HOST`/`VPS_USER`/`VPS_SSH_KEY` repo secrets. Push-trigger auto-deploy documented as an opt-in one-liner.
- `DEPLOYMENT.md` (new, the runbook): one-time prereqs (production `.env` — **`INNGEST_DEV` must be REMOVED** and real Inngest keys set; Langfuse keys reachable-or-deleted; Supabase Auth Site/Redirect URLs → `https://srv1701205.hstgr.cloud`; `seed-pack.mjs` run from local against prod; **Inngest Cloud app sync at `https://srv1701205.hstgr.cloud/api/inngest` after first boot** — scoring queues forever without it), first-deploy SSH steps (verify with `curl -I` against the domain, not a bare port), update procedure, ops table, troubleshooting (added: 502/404-but-container-healthy → Traefik network mismatch).
- `architecture.md` Deployment section updated with the Traefik-by-default routing detail.
- Gates: build clean (standalone `server.js` emitted, `/api/health` in the route table). Pending (user, on the VPS): clone → `.env` → confirm `traefik-proxy` network name → `docker compose up -d --build` → Inngest sync → live smoke test per DEPLOYMENT.md.

## Session log — 2026-08-27 (later 5): WANDOR REDESIGN — landing, auth, dashboard restyled; dark mode removed (frontend only)

User supplied a full "Wandor" landing-page design spec (Geist body font, Special Elite typewriter wordmark, white minimal palette, terracotta `#905831` accent, pill buttons, frosted-glass card over a looping background video) and asked for it to be applied across the product with this project's content: landing, login/logout, onboarding, dashboard, and the inner surfaces inheriting the same fonts/colors. White only, no dark theme. **No backend code touched** — server actions, auth logic, redirects, queries all unchanged.

- **Fonts**: Google Fonts `<link>` (preconnect + Special Elite 400 / Geist 400-700) in `app/layout.tsx`; Tailwind `font-sans` → Geist, new `font-display` → Special Elite. `lucide-react` installed (Upload, ArrowUpRight icons).
- **Dark mode removed**: theme init script deleted from layout, `.dark` block deleted from `globals.css`, `darkMode: "class"` removed from Tailwind config, `ThemeToggle.tsx` + `TokenSwatches.tsx` deleted (only the old landing used them; no `dark:` variants existed anywhere).
- **Tokens repointed, not renamed** (`globals.css`), so every existing component restyles itself with zero markup churn: ink `#1a1a1a`, accent black `#0a0a0a` (blue `#314DD0` retired), user bubble/accent-subtle warm sand `#f4efe9`, ai-thinking terracotta pulse, warm borders. New Tailwind `wandor.{dark,text,muted,prompt}` colors.
- **New landing** (`app/page.tsx` → `app/components/Hero.tsx` + shared `VideoBackdrop.tsx`): spec-faithful hero — nav (wordmark "AIA Academy", center links, Login + Start Training pills → /login), clamp headline "Ready to run real books?", project subtitle, liquid-glass prompt card with terracotta sample learner prompt, `.xml` upload button, black CTA.
- **Auth**: new `app/(auth)/layout.tsx` renders the same video backdrop + wordmark for login AND onboarding; both pages became `bg-white/[0.55]` glass cards; AuthForm/OnboardingForm inputs restyled (`rounded-2xl` glass inputs, black pill submits, terracotta links/notes). All form behavior identical.
- **Dashboard**: landing-style nav (wordmark + Log out outline pill), "Welcome back." headline, two `rounded-[32px]` cards — Modules placeholder (muted, "Coming soon") and Task (black-bordered, terracotta eyebrow, arrow-circle CTA, hover lift → /chat).
- Chat + progress pages untouched by design (they inherit fonts/tokens); `context/ui-context.md` rewritten for the new system.
- Gates: tsc clean, lint clean, tests pass, build clean (see below). Live check pending: video loads from the external Figma URL (page still reads fine white-on-white if it ever 404s).

## Session log — 2026-08-27 (later 4): pack answer-key leak via help button FIXED (136/136)

Live find: on the Blossom pack, each help click past step 3 generated a FRESH step 3 that solved a different random transaction (the button carries no which-transaction signal against a 99-transaction key) — clicking repeatedly leaked the authored answer key one entry per click. Two fixes:

1. **Step-3 reuse**: `getLatestDeepHintForExercise` (rung >= 3, covers legacy 4-5 rows); requestHint returns the STORED step-3 content on every later click, no LLM call, no new row.
2. **Pack mode** (`exercise.packFiles.length > 0`): the answer key is WITHHELD from the hint prompt entirely — the model only receives a derived summary (transaction_count, voucher_types histogram, concept_areas), so it cannot quote figures it never saw (3 tests assert no party/amount/reference reaches the prompt). Steps re-aimed: step 2 names the set's care-areas and asks which entry is stuck; step 3 teaches the METHOD with an invented example and invites the learner to name the blocking entry in chat (QA then points at the rule, per its existing boundary). Generated drills keep the full-answer step 3 unchanged.

## Session log — 2026-08-27 (later 3): same-file-twice upload crash fixed, 3 layers (133/133, build clean)

Live find: user attached the 5.6 MB Day Book TWICE (11.2 MB total) → Next's PROXY body cap (10 MB default, separate from serverActions.bodySizeLimit) truncated the stream → "Unexpected end of form" 500 + React duplicate-key warning. Fixes:

1. `next.config.ts`: `experimental.proxyClientMaxBodySize: '25mb'` (the current name; `middlewareClientMaxBodySize` is deprecated in this Next version) — kept in lockstep with serverActions.bodySizeLimit.
2. ChatShell client guards BEFORE upload: exact-duplicate pair (same name + size → "you've attached the same file twice" nudge) and total size > 20 MB ("not a backup or a zip" nudge).
3. MessageBubble attachment chips keyed by name+index (duplicate names no longer collide).
   Langfuse network-timeout noise in the logs is the known unreachable-host issue (fire-and-forget already; harmless). For production: point LANGFUSE_HOST at a reachable instance or remove the keys and the noise disappears.

## Session log — 2026-08-27 (later 2): submit-flow error messages humanized (133/133)

User request: error replies must read like GPT/Claude, conversational and helpful. All learner-facing error strings in `app/(chat)/chat/actions.ts` rewritten in the tutor voice (first person, says what to do next, no em dashes). Key one: uploading XMLs on a review exercise now says "No files needed for this one! It's a written review: look through the books... type what you found" instead of the cold "This exercise does not require file uploads." (context-aware: review vs other text-only kinds). Also softened: two-files-needed, non-XML file, upload failures (own the failure: "nothing you did wrong"), no-active-exercise, question-too-long, typed-answer-on-file-exercise.

## Session log — 2026-08-27 (later): live test round 1 — Phases 1/3 verified, Phase 2 composition ENFORCED after live miss (133/133)

User's live run: Phase 1 feedback rendered correctly (98 percent score-first opener, headed sections, real identifiers INV-012/SA-101, no em dashes) and the batch intro named strengths pilot-style. BUT the generated Batch 2 was 10 contra-only cash-bank transfers — the model ignored the 50/50 instruction ("roughly half" was too soft) and produced exactly what the prompt's own words call "not a batch". Fix, two layers:

1. Prompt hardened: "THIS IS A HARD REQUIREMENT", "AT LEAST 4" per side replaces "roughly half", plus a self-count instruction over concept_tags before responding.
2. **Deterministic enforcement**: `checkBatchComposition` (exported from generate-exercise.ts, 6 tests incl. the exact live failure) counts strength/weakness transactions from the answer key's own concept_tags; a violating batch re-enters the existing MAX_ATTEMPTS retry loop with the violation text as the error. Escalation and no-strengths-yet learners are exempt (legitimately one-sided); 10-12 count enforced for all non-escalation batches. If all 3 attempts stay unbalanced, the last schema-valid batch ships anyway (learner always gets SOMETHING, mirroring the review fallback).
   Next live check: resubmit and confirm the next batch carries at least 4 step-up + 4 reinforcement transactions.

## Session log — 2026-08-27: PHASE 4 IMPLEMENTED (spec 16, code-complete; 127/127, build clean; NOT live-verified) — ALL 4 PHASES NOW CODE-COMPLETE

Spec `16-phase-4-ui-and-content.md` implemented. **Variant B confirmed untouched** (user removal decision honored: no Variant B seeding/selection code added; pack selection stays on the any-pack fallback).

- **Light default theme**: `app/layout.tsx` init script now applies dark ONLY on an explicitly stored "dark" choice — OS dark preference no longer flips it, existing togglers keep their choice, still FOUC-safe (runs before paint). ThemeToggle unchanged.
- **Widescreen**: chat messages and composer live in a centered `max-w-[1150px]` column (previously spanned the full window); progress page widened to match with a 2-column module grid at `lg:`.
- **Concept-area graduation view**: `ConceptStatusBadge` gained `lastAttemptResult`; green "Mastered" for consistently-correct areas, amber **"Keep iterating"** (replacing the "Escalation" label) when escalation is active OR the latest attempt failed, neutral "Developing" otherwise. Page subtitle states the framing. No new data model.
- **Document format variety**: 5 new invoice templates alongside the original (A original, B boxed-classic Times, C letterhead-minimal, D GST-portal dense grid, E Courier cash-memo, F modern dark-band + zebra + accent total) + `bank-statement-hdfc.tsx` (HDFC-style: Date / Narration / Chq.Ref.No. / Withdrawal / Deposit / Closing Balance columns, ref extracted deterministically from the narration's own token, training-mock footer). `lib/documents/pick-template.ts` (5 tests): sha256(docType + seed) rotation, seed = `${exerciseId}:${entry.sequence}` so formats vary across documents within a batch AND across exercises while any re-render is reproducible; no Math.random in render paths. `render-source-document.ts` routes through format arrays (append-only ordering is part of the determinism contract). All 8 formats smoke-rendered successfully (distinct byte sizes confirmed real layout differences).
- `context/ui-context.md` updated with the light-default/widescreen/graduation changes.
- Gates: tsc clean, lint clean, **127/127 tests** (+5 picker), build clean. Live verification pending: fresh visitor gets light theme; chat centered at widescreen; progress shows green/keep-iterating; documents across batches show varied formats.

## Session log — 2026-08-26: PHASE 3 IMPLEMENTED (spec 15, code-complete; 122/122, build clean; NOT live-verified)

Spec `15-phase-3-help-flow-and-rules.md` implemented. The manager's verbatim Appendix A error taxonomy and full 16-title Appendix H video list were recovered from the prior session transcript, so both use his real wording, not invented approximations.

- **3-step help flow replaces the 5-rung ladder**: `determineNextRung` caps at 3 (`toHintStep` clamps legacy rung 4-5 rows to step 3); `HintSchema.rung` narrows to 1-3 for new generations while stored rows stay readable; step 1 = video-module pointer by exact title + one guiding question, step 2 = indirect hint (what needs rework, no answer), step 3 = full answer + crisp concept explanation + check question. UI: "Help step N of 3" badge, composer button now "I'm stuck, help me" / "Still stuck? Get more help". ASSUMPTION documented in hint-ladder.ts: no signal distinguishes a genuine retry from a re-click, so each help request advances one step (spec's "advance only on a genuine attempt" has no detectable input).
- **Mastery**: `CLEAN_HELP_STEP_THRESHOLD = 3` (was CLEAN_HINT_RUNG_THRESHOLD=4) — a pass that reached step 3 earns no clean credit; hint_rungs_used is the request COUNT, so legacy deep-ladder rows read as step 3 automatically.
- **`lib/llm/grounding/video-modules.ts` (new)**: all 16 Appendix H titles verbatim ("Create a company and set Books Begin Date" ... "Introduction to AIA and the AIA workflow") with conceptTags into the scored vocabulary; referenced by help step 1 and the Q&A prompt ("where do I learn this" answers name a module by exact title).
- **Educational Mode dates end to end**: `AdaptiveExerciseParams.licenseMode`; educational learners get a hard prompt rule (every date on the 1st/2nd/last day of month); `run-scoring` passes `profile.license_mode`; gate confirmed month-day-agnostic (+ test); educational walkthrough step gained the pack-dates disclosure ("post on the nearest allowed day, scoring never penalizes the date") — authored pack can't re-date, accepted limitation per spec.
- **Voucher-type-aware narration (E09)**: Payments/Receipts require a bank-reference-like token (3+ digit run or NEFT/IMPS/RTGS/UPI/UTR/cheque keyword — only when a bank ledger is on the voucher; cash vouchers exempt) AND a party mention matched against the voucher's own ledger names, including bank-abbreviation forms ("KAREMP" = Karnataka Emporium, "BNGCLEAN" = Bangalore Cleaning: shared 3-char prefix, embedded 4-char prefix, or consonant-skeleton prefix). Journals need a non-trivial why (>=15 chars, >=3 words); Sales/Purchase/Contra stay presence-only. New code `NARRATION_WEAK`. **Recalibrated against Elina's real submission**: naive party-containment flagged 23 false positives (her narrations carry parties inside UPI/NEFT reference strings, which the pilot reviewer accepted); after the abbreviation matcher, 46/50 payment-receipt narrations pass and the 4 flagged are genuine misses of the house standard (electricity payment with no bank ref, BANK CHRG, INT CREDIT, and the UNKNOWN-deposit voucher — itself one of the reviewer's real findings). Score 97.8% -> 97.5%.
- **Appendix A alignment** in `lib/schemas/scoring.ts`: `SPEC_CODE_BY_ERROR_CODE` maps every internal code to its E-code (taxonomy quoted verbatim in the comment; TDS_MISSING/TDS_UNEXPECTED = E08's two halves detected by outcome); `SPEC_CODES_WITHOUT_DETECTOR` documents E13/E14/E15, R01-R05, O01-O03 as undetectable with the reason each.
- **Gate wording verified** (spec item 6): existing messages already tell the learner exactly what to fix per build-spec Section 9.2 (sparse TB -> ledger-level re-export; out-of-period dates -> check and re-export; voucher count band; multi-part wait window handles unanswered qualitative parts). No changes needed.
- Out of scope, noted: review-exercise generation has no date instructions (anomaly-hunt over existing log, learner posts nothing new); the generated-diagnostic fallback path (non-pack) keeps natural dates — only the adaptive path (every real batch) enforces Educational Mode.
- Gates: tsc clean, lint clean, **122/122 tests** (+10: 9 narration/gate + threshold rename), build clean. Live verification pending: request help 4x on one exercise (module pointer -> indirect -> full answer -> step 3 repeats); educational learner's batch dates all 1st/2nd/last.

## Session log — 2026-08-25 (later): PHASE 2 IMPLEMENTED (spec 14, code-complete; 112/112, build clean; NOT live-verified)

Spec `14-phase-2-batch-depth.md` implemented:

- `lib/tutor/select-batch-concepts.ts` (new, pure, 5 tests): `{ strengths, weaknesses }` plan — weaknesses = primary target + concepts whose LATEST attempt failed (a later pass clears an earlier fail); strengths = mastered or clean-streak>=2, escalation excluded, never overlapping weaknesses; both sides capped at 3, deterministic alphabetical order. Note: ConceptMasteryStatus has no 'failing' value (spec text assumed one), so the failing side keys off latest-attempt results.
- Adaptive prompt: BATCH COMPOSITION block — 10 to 12 numbered transactions ("cash-to-bank alone is not a batch"), ~half STEP-UPS on strength concepts at one level above with one genuine new trap each, ~half REINFORCEMENT on weakness concepts at the stated level with scaffolding; per-transaction concept_tags must attribute each rep to its side. Escalation explicitly OVERRIDES: 2-4 focused transactions, single concept, no 50/50.
- `generateAdaptiveExercise` gained `batchPlan` (forced empty under escalation); `run-scoring` computes the plan via `selectBatchConcepts` and derives Phase 1's `recentStrengthDescriptions` from the plan's strengths (single source of truth).
- Live verification pending: next generated batch should show 10-12 transactions with both sides represented; escalation path unchanged.

## Session log — 2026-08-25: PHASE 1 IMPLEMENTED (spec 13, code-complete; 107/107, build clean; NOT live-verified)

Spec `13-phase-1-feedback-voice.md` implemented end to end:

- **Schema**: `CoachingSchema` is now `{ opening_line, went_well[], needs_work[], next_note }`; `normalizeStoredCoaching` compat mapper (in `lib/schemas/coaching.ts`, 4 tests) converts pre-change rows at the two read paths (`getFeedbackForLearner`, `getFeedbackHistoryForLearner`) — no data migration, old chats still render.
- **Prompt**: rewritten with three pilot-message excerpts as voice exemplars; opening_line MUST open with the weighted score percent (now learner-visible; qualitative sub-scores stay hidden); needs_work bullets keep specific identifiers AND state the governing principle in the same breath; rectification weaves into the sections; JSON schema updated to the new fields; hard no-em-dash output rule.
- **Guards renamed**: `checkOpeningLineFacts` / `composeFallbackOpeningLine` (fallback now includes the score, dash-free).
- **Renderer**: MessageBubble shows bold opening line, "What went well" / "What needs work" headed bullet sections, closing note.
- **Batch intro**: adaptive prompt opens by naming what the learner is strong at then what the batch targets; `generateAdaptiveExercise` gained `recentStrengthDescriptions`, computed in run-scoring from mastered concepts.
- **Em-dash sweep**: all static learner-facing strings (gate messages, action errors, ChatShell tutor notes, composer placeholders/hint label, walkthrough Educational note, Day-1 template, rectification phrasing) + no-em-dash output rules added to qa/hint/adaptive/review/source-document prompts. Verification grep over learner-facing files is clean. Accepted exception: the ledger NAME "HDFC Bank — 1234" is pack data (the company's actual account name), not tutor prose.
- **User steps**: `node scripts/seed-pack.mjs` (Day-1 template changed), restart dev, then live-verify: score-first opener, headed sections, teaching bullets, batch intro, old feedback still rendering after refresh.

## Session log — 2026-08-24 (night): manager refinement round SPECCED — four phase specs written

The user shared the manager's formal build spec (`AIA_Tally_Training_Tool_Build_Spec_v1`, extracted to `seed/manager_spec_extract.txt`), meeting notes for the manager demo, and Teams screenshots of the pilot agent's messages (the target voice — score-first opener, "What went well"/"What needs work" headed sections, teaching language). Gap analysis delivered; four phase specs written to `context/specs/` following house spec format:

- `13-phase-1-feedback-voice.md` — score % shown, headed sections, pilot voice with exemplars, batch intro names what it builds on, NO EM-DASHES in any learner-facing text (manager spec hard rule; sweep required incl. Day-1 template → reseed).
- `14-phase-2-batch-depth.md` — 10-12 transactions per batch, 50/50 split (step-up on strengths / dig into weaknesses) via new `selectBatchConcepts`; escalation stays single-concept.
- `15-phase-3-help-flow-and-rules.md` — 3-step query response replaces the 5-rung hint flow (video-module pointer → indirect hint → full answer + explanation); dummy video-module registry (spec Appendix H) NOW; Educational-Mode date rule enforced in generation; voucher-type-aware narration scoring; error-code taxonomy aligned to spec Appendix A; validation wording pass.
- `16-phase-4-ui-and-content.md` — light theme default + widescreen, concept-area graduation view (green / keep-iterating), 5-6 invoice formats + HDFC-style statement. **Variant B REMOVED from scope by user decision** — Variant A remains the only pack.
  Build order: 1 → 2 → 3 → 4. Nothing implemented yet in this round; specs only.

## Session log — 2026-08-24 (latest): re-test VERIFIED both fixes live + polish round (103/103, build clean)

Re-test confirmed both prior fixes working live: feedback now names real identifiers ("GST treatment for INV-012, INV-001, DN-M1", "SA-101", "the Prepaid Software journal" — matching the pilot reviewer's findings) and Batch 2 stayed in-company (HDFC Bank — 1234, Karnataka Emporium, Bangalore Cleaning, 06-May-2026, contra target). Rectification's "recurring failures" note fired correctly on the repeat submission. Three residual blemishes fixed:

1. **Bare "transaction 78/94" labels** — sequences whose every leg is a generic account (Bank Charges, Suspense) got no label; `buildSequenceLabels` now falls back to the most descriptive leg, preferring non-bank/cash ("the Suspense receipt" over "the HDFC Bank — 1234 receipt").
2. **Batch prompt polish** — real-ledgers-only rule (no invented "Wallet" holding accounts; cash moves through actual Cash/bank ledgers) + spread transactions across different dates in the month.
3. **Source-document party invention** ("Invoice — Shree Traders.pdf" for a party in no transaction) — root cause: the doc prompt said "include a plausible vendor name" with zero party grounding. `generateSourceDocument` now receives the transaction's sibling leg accounts and the prompt pins the document's vendor/customer/account-holder name to that list, never invented. Prompt-level fix — verify on the next generated batch with documents.

## Session log — 2026-08-24 (later): full-flow live test findings, 2 root causes fixed (103/103, build clean)

User ran the complete Day-1 flow from scratch (reset → walkthrough → pack → Elina XMLs → feedback → Batch 2). Pipeline worked end-to-end; three issues surfaced in the output, diagnosed and resolved:

1. **Batch 2 invented a fictional company** (Maharashtra Savings/Current accounts) — root cause: the PACK diagnostic path never seeded `company_ledger_registry`/`company_transaction_log` (only `generateAdaptiveExercise` did), so the batch generator was told the company was empty and to "introduce names freely". Fix: `assign-pack-exercise.ts` now registers every answer-key account + logs a pack-month summary (with company name) at assignment; adaptive prompt opens with a COMPANY CONTINUITY IS MANDATORY block.
2. **Feedback went fully generic** ("the relevant transactions") — root cause: the coaching signal only ever carried bare sequence numbers ("transaction 43"), meaningless for pack exercises whose transactions live in files; the earlier specific-sounding run was the model recalling detail by luck. Fix: `buildSequenceLabels` (exported, tested) names each sequence by bill reference ("INV-012") or distinctive party/expense account ("the Advertisement & Marketing purchase"); `generateCoaching` takes optional `answerKey` (passed by both jobs); prompt now forbids vaguer-than-signal phrasing. Unlabeled path (generated drills) keeps the original numeric phrasing byte-for-byte.
3. **"Partial due to Trial Balance mismatch"** — NOT a bug: tie-out genuinely fails on this submission (real errors: gross bank charge, Signage residual), and the result-line guard only blocks TB-blame when tie-out passed. Confirmed working as designed.

## Session log — 2026-08-24: PERSISTENT CHAT HISTORY + GPT-STYLE COMPOSER (102/102, build clean)

User decision: the chat must behave like GPT/Claude — (1) refresh never loses the conversation, (2) one paperclip/text/send composer with conversational file handling. Same engine underneath, new interaction layer.

- **Migration `20260824120000_chat_history.sql` (NOT applied yet)**: `qa_messages` (Q&A exchanges were stored nowhere; RLS select/insert own) + `submissions.daybook_filename`/`trialbalance_filename` (original upload names for history chips).
- **History rebuild**: `lib/chat/build-timeline.ts` — `assembleTimeline` (pure, 3 tests) + `buildChatTimeline` (authenticated client, RLS-scoped) reassemble every exercise/submission/feedback/hint/Q&A into one ordered timeline on every page load; ChatShell opens with it and appends live events. Messages are DERIVED from the same rows that drive scoring, so history can't drift. New list queries: exercises/submissions/feedback-history/hints per learner; `getFeedbackHistoryForLearner` selects learner-facing fields only (same boundary as getFeedbackForLearner). Historical exercise labels use the current module number (historical module values aren't stored — cosmetic).
- **GPT-style composer**: Composer.tsx rewritten — 📎 multi-attach + one text box + one Send; chips removable; ChatShell's `handleSend` routes conversationally: 1 file → tutor asks for the second (files stay attached); 3+ → asks once, second Send proceeds; 2 (or confirmed extra) → submit, and any text alongside becomes a Q&A answered after; server errors render as tutor bubbles, not red text. `submitFiles` now takes generic `files[]` and classifies Day Book vs Trial Balance by CONTENT (`lib/parsing/identify-tally-file.ts` — parse-attempt, filename never consulted); original filenames persisted. `askQuestion` persists exchanges (non-fatal on insert failure).
- **User steps**: apply the migration, restart dev, then test: refresh mid-conversation (history must survive), attach 1 file → nudge, attach 3 → confirm flow, ask a question → refresh → Q&A still there.

## Session log — 2026-08-21: FIRST FULL LIVE RUN of the hybrid + latency fixes (99/99, build clean)

**The hybrid worked live, end to end**: real pilot XMLs → gate pass (99v99) → engine → `adjudicate-findings` (44s) → coaching → feedback rendered ("Partial", TB-mismatch cause — factually correct, tie-out genuinely failed on the learner's real errors) → Batch 2 auto-appended with 4 generated source-document PDFs. Total ~3 minutes, which surfaced three issues, all fixed:

1. **Langfuse blocked every LLM call** — `await langfuse.flushAsync()` per call against an unreachable host meant each of the run's ~8 LLM calls waited out a ~10s network timeout. Now: fire-and-forget flush, `requestTimeout: 3000`, `fetchRetryCount: 0`, disabled when keys are absent.
2. **Feedback held hostage by batch generation** — the mark-scored-last design (2026-08-19's race fix) delayed feedback until the next batch + PDFs finished (~90s extra). Reverted: 'scored' flips inside `persist-scoring-result`; `PendingSubmission` shows feedback immediately and POLLS `getNextExercise` (5s interval, 5-minute budget, loop deliberately survives its own unmount) — fixing the original race properly without the latency.
3. **Batch 2 generated 2023 dates** — the validity gate would reject those (books begin 01-Apr-2026). Adaptive prompt now pins dates: 2026, continuing the company timeline, INR; wrong year called out as gate-fatal in the prompt. NOTE: the adaptive exercise generated during this run still carries 2023 dates in the DB — delete it (`delete from exercises where kind = 'adaptive';`) and resubmit to regenerate correctly.

## Session log — 2026-08-20 (later): HYBRID SCORING — LLM adjudication over engine findings (99/99 tests, build clean)

User decision (after weighing pure-deterministic vs pure-LLM vs hybrid): **hybrid — the engine FINDS, the LLM JUDGES.** Clarified intent: the program design is intern-general, not fitted to the pilot trainee — her submission was regression data, and the adjudicator now replaces hand-authored tolerance (aliases etc.) as the general mechanism for accepting valid practice variations.

- `lib/schemas/adjudication.ts` — per-finding verdict schema (sequence, field, uphold/dismiss, internal reason).
- `lib/llm/prompts/adjudication.ts` — judge brief: strict on substance (GST regime/side, TDS base/thresholds, amounts, credit-vs-cash routing, missing refs, sloppy Suspense), tolerant on form (naming, valid structural alternatives, ref formats, sub-rupee rounding); grounded in the real Rulebook; unsure → uphold. Runs server-side only (answer-key boundary same as hints).
- `lib/tutor/adjudicate-findings.ts` — orchestration (bounded 3-retry + Zod) + pure `applyAdjudicationVerdicts` (exported, 4 tests). **Fail-safe by construction**: missing verdict, validation exhaustion, or thrown error → engine verdicts stand; adjudication can only relax findings, never invent them. Skips when no findings, and when >50 transactions are flagged (a that-broken submission isn't a rigidity problem).
- `score-submission.ts` — exported `rebuildScoringResult` (dismissals rebuild weighted score/overall/concepts through the one scoring path) + `matchVouchersToTransactions`.
- Wired into BOTH jobs: `run-scoring.ts` (new `adjudicate-findings` step between score-submission and the mastery/coaching consumers) and `wait-for-submission.ts` (inside its scoring step). `CallType` + `'finding-adjudication'`; architecture.md LLM table updated.
- NOT live-verified: needs a real submission run (the adjudication call itself is only exercised live, per this codebase's convention for generation code).

## Session log — 2026-08-20: PILOT CALIBRATION — engine scored against the real pilot submission (95/95 tests, build clean)

The user revealed their uploaded XMLs were the pilot trainee's ACTUAL diagnostic submission (now at `xmls/pilot-submission/elina-daybook.xml` + `elina-trialbal.xml`; the repo's original test fixtures they overwrote were reconstructed faithfully to every test assertion). The pilot reviewer scored this submission 173/200 (86.5%) with specific findings. Built `scripts/calibrate-pilot.mjs` and iterated the engine against that ground truth: **43.9% → 97.8% weighted, 98→12 flagged transactions, and the surviving findings match the pilot review nearly 1:1** (INV-012 IGST slip, CN-001 Input-vs-Output GST, gross bank charge, UNKNOWN-vs-Suspense, Signage TDS-on-gross residual, INV-18 ref typo, missing early refs).

Engine bugs found and fixed (each was systematic, not cosmetic):

1. **Parser dropped every accounting-mode voucher's legs** — Tally puts Payment/Receipt/Journal/Contra legs under `ALLLEDGERENTRIES.LIST`, unsupported until now; all ~50 of the pilot's bank vouchers parsed half-empty. Also **real bill allocations were never parsed**: Tally repeats `<BILLALLOCATIONS.LIST>` per allocation with NAME/AMOUNT as direct children — the parser expected an inner wrapper that only existed in this repo's hand-built fixtures.
2. **TB parser: signed single-amount format** (`DSPCLAMT/DSPCLAMTA`, negative=Dr) — the pilot's TB parsed as all-zero balances.
3. **Account matching**: normalized + containment (≥5 chars) + typo tolerance (Levenshtein ≤2 at ≥8 chars, ≤1 at ≥6 — the pilot file really contains "Elecrticity Charges") + `account_aliases` on AnswerKeyEntrySchema (register-nature naming like "Trading goods", netted returns into "Sales", etc. — all accepted by the pilot reviewer). TB tie-out aggregates ALL alias-matching rows (learner may split "Sales" into Cash/Credit Sales A/c).
4. **Own-leg tax false positives**: "unexpected GST/TDS" now ignores entries that ARE the transaction's expected legs (TDS-deposit voucher, GST set-off JV). Tax-named legs are amount-exempt (cascade-proof) — upstream slips legitimately change every set-off figure.
5. **Bill references**: any-allocation vs any-expected-ref matching (normalized containment).
6. **Proportional concept rollup** (`CONCEPT_PASS_RATIO = 0.9`) — identical on 1-3-txn drills, fair on ~100-voucher packs.
7. **Pack gate tolerance** (±10%): the pilot's 99-voucher daybook vs the 98-voucher key was scored by the reviewer, not bounced — now ours too. Exact check retained for generated drills.
8. **Key correction to house practice**: CARESW prepaid modeled as payment + separate month-end apportionment JV (per the pilot's own KT doc), making the key 99 vouchers — matching the pilot submission exactly. TDS deposit needs no bill ref.
   Also this session: 25 MB Server Action body limit (real Tally exports are several MB; 1 MB default rejected them), spinner poll safety-net in PendingSubmission (Realtime gap observed live), any-variant pack fallback in assign-pack-exercise.

Remaining intentional divergences from the pilot review: narration CONTENT quality (bank-ref+party standard) is not judged — presence only; the reviewer's 86.5% is a holistic rubric vs our per-field weighting, so absolute percentages differ while findings align. **User steps to go live with the calibrated key: re-run `node scripts/seed-pack.mjs` (key changed), `delete from exercises;` (old exercise carries the old key — invariant 6), reload /chat → Start my training → re-upload.**

## Session log — 2026-08-19 (latest): full fix-and-complete pass (code-complete, NOT verified live; 90/90 tests, build clean)

User instructed: fix all known issues + pending buildable work through Unit-12 scope, skip AIA. Done in this pass:

**Scoring-engine bugs found by deep review and fixed** (all with tests):

1. **TB tie-out ignored opening balances** — would have failed EVERY pack submission (pack company opens with ₹11L of balances). `AnswerKeySchema` gained optional `opening_balances`; tie-out seeds closings with them (closing = opening + movements); derivation script emits the pack's 11 opening rows.
2. **TB tie-out compared GST/TDS ledgers it can't know** — the leg model carries GST/TDS as metadata, not legs, so Output/Input GST + TDS Payable balances are untrackable; those account names (/gst|tds/i) are now tie-out-exempt (still scored per-voucher), and a fully-settled account absent from the learner's TB only fails on a NON-zero expected closing.
3. **Intra-state GST false errors** — expected CGST vs inferred SGST (ledger order chance) scored GST_HEAD_WRONG at 2x weight; CGST/SGST now equivalent (regime check: IGST-vs-pair still wrong).
4. **Narration was unscoreable** — parser now extracts NARRATION (`VoucherSchema.narration`); scorer checks presence (content-matching deliberately not attempted). Clean pass is now genuinely 1.0, not capped at 0.9; error-code/concept tests updated accordingly.
5. **Positional voucher matching** — voucher N vs transaction N breaks on same-day reordering (cascades across the 98-voucher pack); replaced with greedy similarity matching (account-name +4/leg, amount +1, voucher type +1; ties keep daybook order; positional fallback preserves VOUCHER_MISSING).

**Known issues fixed:** 6. **result_line TB mis-attribution, structural** — `checkResultLineFacts` (exported, tested) treats a Trial-Balance-blaming result_line as a validation failure when tie-out matched → retry; on exhaustion `composeFallbackResultLine` replaces it with a deterministic line. Prompt-only mitigation observed insufficient live. 7. **Blank-chat dead end** — `confirmWalkthrough` is now self-healing (creates the diagnostic when none exists, regardless of walkthrough flag; existence-check remains the duplicate guard) + ChatShell renders a "Start my training" recovery button on the empty state. 8. **No Q&A during explain/review exercises** — Composer shows "Ask instead" beside "Send answer" when the text input is a submission part.

**Pending work completed:** 9. **Explain/review scheduling** — Unit 11's generation was unreachable; `select-exercise-kind.ts` (pure, tested) now schedules: every 3rd exercise 'explain', every 5th 'review' (needs ≥4 company-log entries; failed review generation falls back to adaptive). **ASSUMPTION on cadence flagged for user confirmation** — mirrors the pilot arc, easily retuned. `generateAdaptiveExercise` gained a kind param; wired in `run-scoring.ts`'s generate-next-exercise; `countExercisesForLearner` added. 10. **Module-doc grounding** — all 8 training .docx extracted to `lib/llm/grounding/module-docs.ts` (~40k chars) with `CONCEPT_TO_MODULE_DOC`; hint rung 2 now points at real module docs (was "placeholder video slot"); Q&A grounds in Rulebook + all module docs. 11. Answer key regenerated: 98 vouchers / 202 legs (head-wise GST set-off JV replacing aggregate legs, since aggregate "Output GST" could never match learner books) + 11 opening balances.

**Still user-only:** apply `20260819120000_exercise_packs.sql`, `node scripts/seed-pack.mjs`, answer-key accounting review, live click-through, RLS spot-checks. **Still deferred:** AIA (user instruction), capstone/certificate (beyond Unit-12 scope), Variant B (files not provided), Unit 12's remaining live-verify items.

## Session log — 2026-08-19 (later): Units 14R + 15R implemented (code-complete, NOT yet verified live)

Built in one push on the user's "full execute" instruction; `tsc`/lint/`npm test` (78/78, up from 76) /`npm run build` all clean. **Nothing verified live yet** — see the run-steps below.

- **Answer key derived, needs user review before trusting scores**: `scripts/derive-blossom-answer-key.py` reads the pack xlsx and emits `seed/blossom-variant-a/answer_key.json` (98 vouchers / 198 legs) + `answer_key_review.md` (every authored judgment call flagged: partial-payment allocations, ADV-01/ADV-02 advances, Mumbai 4,50,000 split B1/B2/B3-partial, Signage 216 residual, 850 gross bank-charge split 720.34+129.66, month-end rent provision + GST set-off JV computed as Output 4,34,340 vs Input 2,75,629.66 → net payable 1,58,710.34). Validated against the real Zod schema by `lib/tutor/pack-answer-key.test.ts`. Known engine limitations documented in the review doc: position-based voucher matching (same-day ordering must match register order), single-head GST check (intra-state keyed CGST), narration presence-only.
- **Migration `20260819120000_exercise_packs.sql` (NOT applied)**: `exercise_packs` (server-only, no authenticated policies), `exercises.expected_voucher_count`, `learner_profile.full_name`, shared `packs` Storage bucket (authenticated select, service-role write).
- **Seed**: `scripts/seed-pack.mjs` uploads the 4 xlsx + upserts the Variant A pack row with the generalized Day-1 message (Shruti's, `{{name}}` template; AI-tools note and ask-here note included; Books Begin 1-Apr-2026 — NOTE: pack's Company Master says books begin 1-Jan-2026, flagged to user, template follows the pilot chat's 1-Apr instruction).
- **Pack diagnostic flow**: `assign-pack-exercise.ts` (variant by learner hash → pack fetch → `{{name}}` render → `insertPackExercise` copying the key, invariant 6 preserved), `confirmWalkthrough` tries pack first and falls back to LLM generation if unseeded; pack file download cards served via `getSignedPackFileCards` ('packs' bucket) on both the action and page-load paths; validity gate now uses `expectedVoucherCount ?? transactions.length` (test added).
- **Free-form Q&A (Unit 15R)**: `lib/schemas/qa.ts`, `lib/llm/prompts/qa.ts` (grounded in the REAL Rulebook; two-mode rule: general questions answered directly like the pilot's reviewers, current-exercise transactions never solved — hint ladder owns that), `lib/tutor/answer-question.ts` (bounded retry + Zod), `askQuestion` action, `qa-question`/`qa-answer` message kinds, composer text input now always live (submission part when the exercise needs one, tutor question otherwise), `CallType` + `'qa-response'`.
- **Real Rulebook grounding (Unit 13R, folded in)**: `lib/llm/grounding/rulebook.ts` (24.8k chars extracted from the v0.2 docx) replaces the placeholder in the coaching prompt; Q&A uses it too. Module-doc extraction not done yet (docx set exists in Reference Material).
- **Shruti-style prompts**: coaching voice restyled (what-went-well/needs-work reviewer voice); adaptive generation restyled to the pilot's numbered "batch" format (dates, states, explicit amounts, deliverables line, narration standard reminder).
- **Onboarding**: name field added (form + schema + action + `completeOnboarding`); existing accounts have `full_name` null → greeting falls back to "there".
- **Run-steps to go live (user)**: (1) apply `20260819120000_exercise_packs.sql`; (2) review `seed/blossom-variant-a/answer_key_review.md`; (3) `python scripts/derive-blossom-answer-key.py` if pack files changed, then `node scripts/seed-pack.mjs`; (4) reset test learner (or new signup) and click through Day-1; (5) RLS checks on `exercise_packs` (authenticated select must FAIL) + packs bucket (authenticated select succeeds, insert fails).

## Session log — 2026-08-19 (testing session, bugs found & fixed live)

End-to-end testing by the user (as a developer without Tally, using hand-built XML fixtures) surfaced and fixed seven issues. All verified live by the user in-browser except where noted; build/lint/test clean throughout (76/76 Vitest at session end, up from 66):

1. **Submission-id mismatch (RLS 42501)** — `submitFiles` generated a UUID for Storage paths/`submission_parts` but `insertSubmission` let Postgres generate a different row id, so parts pointed at a nonexistent submission and RLS correctly rejected the insert. Fix: `insertSubmission` now takes the caller's id explicitly (`lib/db/queries/submissions.ts`, both call sites in `app/(chat)/chat/actions.ts`). Pre-fix rows have orphaned Storage files under a different UUID than the row id.
2. **Missed Realtime terminal status (infinite spinner)** — the Inngest job could finish before the client's Postgres Changes subscription opened; the transition event was lost forever. Fix: new `getSubmissionStatus` Server Action + catch-up read on `PendingSubmission` mount, sharing an idempotent `resolveTerminalStatus` with the subscription path.
3. **Coaching hallucinated a missing explanation part** — the system prompt carried the missing-part example sentence on every call and said nothing when the submission was complete; the model invented "your explanation never came through" on a 2-part exercise. Fix (`lib/llm/prompts/coaching.ts`): removed the always-present example, added an explicit only-what-the-signal-says rule, and the user message now states completeness positively. Mitigation, not guarantee — free-text fields can still carry false statements past Zod.
4. **Praise for untested GST/TDS** — scorer emits `is_correct: true` for "expected nothing, got nothing" GST/TDS diffs (correct for the weighted score), and coaching praised them. Fix: `vacuously_correct` marker on `VoucherDiffSchema`, set in `score-submission.ts`'s two null-expectation branches, filtered out of praise in `generate-coaching.ts`. Score math unchanged (test-asserted). 3 new tests.
5. **Flagged-areas dump (14 near-identical bullets)** — one description per incorrect per-voucher diff. Fix: `groupDescriptionsByField` in `generate-coaching.ts` (exported for tests) groups by field with transactions named inside one entry, capped at 4 areas prioritized by field weight (GST/TDS first); prompt instructs exactly one entry per listed area. 7 new tests (`generate-coaching.test.ts`). Verified live: 4 grouped bullets. **Known remaining issue: `result_line` still occasionally mis-attributes failure to the Trial Balance when tie-out passed** — prompt instruction added but not reliable; structural fix (code-derived result line, or post-generation validation against `tb_tie_out`) proposed, not yet built.
6. **Next exercise never appeared (status raced generation)** — `persist-scoring-result` set `status='scored'` before `generate-next-exercise` ran, so the client's `getNextExercise` fetch found nothing; the exercise landed invisibly and the validity gate then checked new submissions against it ("expects 1 transaction, got 4" confusion). Fix: status update moved to a new final `mark-scored` step in `run-scoring.ts` — any future step must go above it. (`wait-for-submission.ts` unchanged: no next-exercise step, no race.)
7. **Chat wiped on next exercise** — `handleNextExercise` cleared the timeline and `messages` re-derived from current exercise only, so feedback vanished when the next exercise auto-delivered. Fix: `ChatShell.tsx` timeline is now append-only; new exercises append as messages (walkthrough diagnostic path included); `exercise` state now only tracks what the composer/hints act on. Verified live: exercise → submission → feedback → next exercise all visible in order.

Also this session: `20260817130000_module_progress.sql` applied live by the user (was outstanding from Unit 12); learner data reset (keeping `learner_profile`, `anomaly_templates`) via reviewed SQL; **known UX gap, flagged not fixed**: a learner with `walkthrough_completed_at` set but zero exercises gets a blank chat with no recovery path (`/chat` only generates via the walkthrough confirm action — recovered manually by nulling `walkthrough_completed_at`). **MCP warning reconfirmed**: the connected "Supabase VA" MCP points at an unrelated project (clients/invoices/vas tables) — verified by table listing; never run writes through it for this app.

## Completed

- **Unit 12 — Progress view + rectification tracking** (spec: `context/specs/12-progress-view-rectification.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 66/66 passing, up from 56 — 15 new tests: `rectification.test.ts` new (9 tests), `module-progress.test.ts` new (6 tests)) all pass clean. Code-complete and self-verified (build/lint/test); **not yet verified live by the user** — no migration apply, no RLS direct test, no live click-through confirmed yet. Do not mark this unit done until the user confirms the spec's verify checklist.
  - **Module-advancement assumption, flagged and confirmed with the user before writing code**, per `ai-workflow-rules.md` rule 14 and the spec's own explicit "confirm this against the original build spec before relying on it" instruction: checked `context/specs/00-build.md` first — it does not resolve the rule either (Unit 12's build-order entry only lists "module progression table" as a deliverable, no advancement rule). Asked the user directly; confirmed to proceed with the spec's own stated assumption: a learner advances to the next module once every concept tagged to their `current_module` has reached `concept_mastery.status === 'mastered'` with no active escalation on any of those concepts.
  - **Second ambiguity flagged and resolved with the user before writing code**: no concept→module grouping exists anywhere in the codebase (Unit 09 deliberately made "module number" a _derived_ progress-label value — mastered-count + 1 — not a stored grouping). This unit's `module_progress.current_module` is a genuinely different, stored concept that needs a real grouping to evaluate advancement against. User confirmed: one concept per module, in `CONCEPT_TAGS` declaration order (module 1 = `sales_voucher_basics` ... module 11 = `trial_balance_tie_out`) — simplest possible static map, no new thematic judgment calls invented.
  - **Data model** (new migration `supabase/migrations/20260817130000_module_progress.sql`, **not yet applied to the live Supabase project**): `module_progress` (`learner_id` primary key references `auth.users`, `current_module` int default 1, `current_level` int default 0, `updated_at`), RLS with only a `select` policy scoped to `auth.uid() = learner_id` — no insert/update policy for `authenticated`, same invariant-5 discipline as `concept_mastery` (all writes go through the service-role client, from exactly one call site).
  - `lib/schemas/exercise.ts` — added `CONCEPT_TO_MODULE` (a `Record<ConceptTag, number>` derived from `CONCEPT_TAGS`'s declaration order), the concept-to-module lookup confirmed above. Cross-boundary touch into a prior unit's file, same pattern as Units 06/09/10/11's own extensions of this file.
  - `lib/tutor/module-progress.ts` — new file, `deriveNextModuleProgress`: pure function, no DB write (same discipline as `mastery.ts`) — takes the current `module_progress` row (or `null`, defaulting to module 1/level 0) and the learner's full `concept_mastery` map, filters `CONCEPT_TO_MODULE` down to concepts tagged to the current module, and advances (`current_module + 1`, `current_level` reset to 0) only if every one of those concepts is `'mastered'` with `escalation_active: false`. A module with no concepts mapped to it (past the last defined module) is a no-op, not an error.
  - `lib/tutor/rectification.ts` — new file, `classifyRectification`/`classifyRectificationsForExercise`: pure functions, no LLM call, per the spec's explicit requirement. Given a concept and its full `concept_attempts` history (sorted oldest-first), classifies the _latest_ attempt against the one immediately prior: `FIXED` (prior failed, latest passed), `STILL_FAILING` (prior failed, latest failed again), `NEW` (no prior attempt at all, and this one failed), or no classification (first-ever attempt passed, or a pass/fail with no prior _failure_ immediately before it — steady progress or a fresh miss, neither is a rectification event worth calling out, matching the spec's explicit "don't spam every passing result" requirement).
  - `lib/db/queries/module-progress.ts` — new file: `getModuleProgress`, `upsertModuleProgress` (the one sanctioned write path, upserts on `learner_id` — confirmed by grep that no other call site exists anywhere in the codebase).
  - **Coaching integration** (per spec: "feed this into Unit 06's `generate-coaching.ts` as additional structured input, not a new LLM call"): `lib/llm/prompts/coaching.ts`'s `CoachingSignal` gained `rectificationDescriptions: string[]`; the system prompt now instructs the model to weave each rectification note into `praise` (for FIXED) or `flagged_areas` (for STILL_FAILING) as a short plain line within the existing feedback bubble — explicitly told not to invent a new section, matching the spec's "no new bubble type" instruction. `lib/tutor/generate-coaching.ts`'s `generateCoaching` gained an optional `rectificationDescriptions` param, defaulted to `[]` everywhere it isn't passed (so `wait-for-submission.ts`'s existing call site, untouched by this unit, keeps working with no rectification notes — see scoping note below).
  - **`lib/jobs/run-scoring.ts` reordered**: Unit 09 originally logged `concept_attempts` and recomputed mastery _after_ `generate-coaching` ran. Rectification needs this exercise's just-logged attempts (classified against their immediately-prior history) as coaching _input_, so the concept-attempt logging + rectification classification step (`log-attempts-and-classify-rectification`) now runs _before_ `generate-coaching`, and the mastery-patch application was consolidated with the new module-progress evaluation into one step (`recompute-mastery-and-module-progress`) that now runs after `persist-scoring-result`, unchanged in effect from Unit 09's original ordering relative to `generate-next-exercise`. No behavior of Unit 09's mastery/reinforcement/escalation logic changed — only where concept-attempt logging happens relative to coaching, and the addition of the module-progress step alongside it.
  - **Scoping note, confirmed by code review**: `lib/jobs/wait-for-submission.ts` (Unit 11's multi-part job) never called mastery recompute at all, even before this unit — it has no `concept_attempts`/`concept_mastery` step of its own, a pre-existing gap unrelated to this spec. Per the spec's explicit instruction ("invoked as an additional step in Unit 09's mastery recompute"), module-progress/rectification wiring was added only to `run-scoring.ts`, where that recompute step actually exists — extending `wait-for-submission.ts` to also recompute mastery was out of scope for this unit and not requested.
  - **Progress page**: `app/(progress)/progress/page.tsx` (Server Component, same auth+onboarding-gate pattern as `dashboard`/`onboarding`/`chat` pages) — fetches `module_progress` and the full `concept_mastery` map, renders "Module N · Level L" prominently at the top, then `CONCEPT_TO_MODULE`-grouped sections (one per module number, in order) listing every concept in that module with its status badge. `app/(progress)/progress/ConceptStatusBadge.tsx` (new, colocated presentational component per code-standards rule 21) — mastered renders the `status-success` bg-tint/text badge, escalation-active (and not mastered) renders the `status-warning` bg-tint/text badge, everything else renders a plain `text-muted` "Developing" label — composed directly from the existing `status-success`/`status-warning` Tailwind colors (same compositional pattern `MessageBubble.tsx`'s `RESULT_BADGE_STYLES` already uses), rather than adding new `mastery-badge`/`escalation-badge` token names to `tailwind.config.ts` that nothing else in the codebase defines as distinct CSS variables — `ui-context.md`'s token table itself describes them as exactly this bg-tint/text composition, not a separate color value. `proxy.ts` — `/progress` added to `PROTECTED_PATHS`.
  - Dependencies: none new — built entirely on Units 06/09's existing coaching/mastery infrastructure, per spec.
  - New test files (colocated per code-standards rule 22): `lib/tutor/rectification.test.ts` (FIXED/STILL_FAILING/NEW classification, the no-spam-on-steady-progress case, order-independence, multi-concept exercise classification — 9 tests), `lib/tutor/module-progress.test.ts` (advancement, blocked-by-not-mastered, blocked-by-escalation, no-row defaults, no-op past the last module, unaffected-by-other-modules — 6 tests).
  - **Environment note**: the full Vitest suite intermittently fails all files with `TypeError: Cannot read properties of undefined (reading 'config')` due to a pre-existing Node/Vitest ESM-vs-CommonJS warning destabilizing the run (`vitest.config.ts` uses ESM syntax but `package.json` has no `"type": "module"`) — unrelated to this unit's code (reproduces identically on pre-existing test files). Workaround confirmed: `VITE_CONFIG_NATIVE_IGNORE_WARNING=true npm test` runs clean. Not fixed as part of this unit (out of scope, pre-existing, not something this spec touches) — flagging here in case it recurs for the user or a later unit.
  - **Outstanding before this unit can be marked done** (per `ai-workflow-rules.md` Section 7 — none of these have been done yet, only self-verified via build/lint/test):
    - [ ] Apply `20260817130000_module_progress.sql` to the live Supabase project
    - [ ] RLS direct test on `module_progress` (cross-learner select denial)
    - [ ] Live click-through: a concept that failed once and passes cleanly next attempt is classified FIXED in the actual generated feedback message
    - [ ] Live click-through: a concept that fails twice in a row is classified STILL FAILING in actual generated feedback
    - [ ] Live click-through: a concept's first-ever failed attempt is classified NEW (confirmed via code review only so far — `NEW` currently has no coaching-signal wiring since only FIXED/STILL_FAILING are described to the prompt, matching the spec's "NEW needs no special callout beyond normal flagged-area treatment" instruction — worth the user confirming this reads correctly live, not just correct in code)
    - [ ] Confirm live that a clean back-to-back pass produces no rectification spam
    - [ ] Simulate a full module's concepts reaching `'mastered'` with no escalation and confirm `module_progress.current_module` actually advances live
    - [ ] `/progress` renders correctly against real data, in both light and dark mode, matching `ui-context.md` tokens
    - [ ] Confirm `module_progress` is only ever written through `upsertModuleProgress` (grepped clean during this session — worth a final check after any future change)

- **Unit 11 — Multi-part submissions + qualitative scoring + anomaly seeding** (spec: `context/specs/11-multipart-qualitative-scoring.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 51/51 passing, up from 40 — 11 new tests across `submission-parts.test.ts` and `score-qualitative.test.ts`) all pass clean. Fully verified working end-to-end by user against the spec's complete checklist: migration applied to the live Supabase project, `anomaly_templates` seeded, RLS confirmed by direct test on all touched/new tables, and the full live click-through (out-of-order multi-part timing, window-expiry behavior, qualitative scoring output, live status checklist UI) confirmed.
  - **Two ambiguities flagged and resolved with the user before writing code**, per `ai-workflow-rules.md` Section 4:
    1. The spec's own flagged open assumption (review-packet-in-chat vs. live-company export): confirmed **review-packet-in-chat**, as the spec builds by default. `context/specs/00-build.md` is silent on the mechanics and doesn't resolve it either, so this was a genuine open question, not something derivable from existing docs.
    2. `exercises.kind` was only `'diagnostic' | 'adaptive'` and `AnswerKeyEntrySchema` is built entirely around double-entry Tally postings — neither had a shape for an explain-the-entry or ledger-review exercise. User confirmed: add `kind` values `'explain'` (direct-entry posting + `explain_text`, same `answer_key` shape as before) and `'review'` (no Tally posting at all — `ledger_review_items` is this kind's answer-key equivalent, `answer_key.entries` persists empty). A follow-up question confirmed `explain_text` is graded against the exercise's own `answer_key` (reused as qualitative grounding, not a separate hand-authored explanation key) — user's choice, since `answer_key` already carries what the explanation needs to be graded against.
  - **A third design fork surfaced mid-implementation and resolved with the user**: `scoring_results.weighted_score`/`tb_tie_out` are `NOT NULL`, sized for the quantitative Tally-posting score — a `'review'` exercise has no Tally posting at all, only a qualitative score. User confirmed: add a nullable `qualitative_score` jsonb column alongside the existing quantitative columns rather than a separate parallel table; for a review exercise, `weighted_score`/`tb_tie_out` are persisted as `0`/`true` purely to satisfy the existing constraints, documented at every write site, and `overall_result` is derived from `qualitative_score` alone via the new `combineOverallResult` (`lib/tutor/score-qualitative.ts`) — takes the worse of the quantitative and qualitative results when both apply (an explain exercise), so a clean voucher posting can't mask a weak explanation and vice versa.
  - **Data model** (new migration `supabase/migrations/20260817120000_multipart_qualitative_scoring.sql`, applied to the live Supabase project by the user):
    - `exercises.kind` check constraint extended to `'diagnostic' | 'adaptive' | 'explain' | 'review'`; new `required_parts text[]` column (default `{daybook_xml,trialbalance_xml}`, unchanged for diagnostic/adaptive).
    - `submission_parts` (`id`, `submission_id`, `part_type` check-constrained to the four part types, `content` jsonb, `received_at`, unique on `(submission_id, part_type)`) — RLS `select`/`insert` policies scoped via a join through `submissions.learner_id` (this table has no `learner_id` column of its own). Unlike `exercises.answer_key`/`scoring_results`, this table needs an **insert** policy for `authenticated` (not service-role-only), since learners post `explain_text`/`review_text` themselves as ordinary chat messages and the authenticated client inserts the file-part rows too, matching how `submissions` itself is already learner-insertable. Added to the `supabase_realtime` publication for the live status checklist.
    - `anomaly_templates` (`id`, `concept_tag`, `anomaly_description` (server-only), `clean_distractor_description`, `difficulty_level`) — **no RLS policies at all**, not even select for `authenticated`; this is server-only library content read only via the service-role client, same discipline as `exercises.answer_key`. Seeded by the user with real data.
    - `ledger_review_items` (`id`, `exercise_id`, `source` (`'real_transaction' | 'generated_distractor'`), `company_transaction_log_id` (nullable FK), `anomaly_template_id` (nullable FK), `is_anomaly`, `presented_text`) — this is the review exercise's answer-key equivalent; RLS select-only via a join through `exercises.learner_id`, no insert/update policy for `authenticated`, same pattern as `exercise_source_documents` (Unit 10).
    - `submissions.daybook_path`/`trialbalance_path` changed from `NOT NULL` to nullable — a `'review'` exercise's submission has no file parts at all. `submission_parts` is now the source of truth for what actually arrived; these two columns remain populated for exercises that do require file parts, unchanged from Units 05-07.
    - `scoring_results.qualitative_score` (nullable jsonb) added, per the third design fork above.
    - Minor cross-boundary touch into Unit 09's `company.ts`: added an `id` field to `CompanyTransactionLogEntry` (was previously omitted from the select) — needed so `ledger_review_items.company_transaction_log_id` can reference a specific log row when a review packet includes a real transaction.
  - **Qualitative scoring**: `lib/schemas/qualitative-scoring.ts` — `QualitativeScoringSchema` (`recall`/`precision`/`reasoning_quality` 0-100, `rationale` internal-only), matching the spec's schema exactly. `lib/llm/prompts/qualitative-scoring.ts` + `lib/tutor/score-qualitative.ts` — genuinely calls the LLM (unlike Unit 06's deterministic `score-submission.ts`), grounded tightly against a server-only issue list passed in by the caller (never the learner-facing packet/scenario text alone), same bounded-3-attempt-retry + Zod-validation discipline as every other LLM call in this codebase. `lib/llm/tracing.ts`'s `CallType` extended with `'qualitative-scoring'` and `'review-exercise-generation'`.
  - **Plain-language framing, never raw numbers**: `lib/tutor/generate-coaching.ts`'s `describeQualitativeSubscore` buckets each 0-100 subscore into strong/mixed/weak and hands the coaching LLM a plain-English description ("caught nearly all of the real issues") — the coaching prompt (`lib/llm/prompts/coaching.ts`) is explicitly instructed to weave this into `praise`/`flagged_areas` and never state a number or the word "score." `generateCoaching`'s signature changed to accept a combined `{overallResult, scoringResult, qualitative, missingPartDescriptions}` params object (single feedback message covering whichever of quantitative/qualitative applies, per the spec's "combine into the exercise's overall result" + reusing Unit 06's one-feedback-bubble UI) — updated both call sites (`run-scoring.ts`, `wait-for-submission.ts`).
  - **Anomaly seeding**: `lib/tutor/generate-review-exercise.ts` — selects up to 4 real entries from `company_transaction_log` (Unit 09) and up to 3 anomaly-template-seeded distractors (half flagged anomalous, half as clean look-alikes, deterministic slice not random), calls the LLM (`lib/llm/prompts/review-exercise.ts`) to phrase them into natural review-packet text — **which items are anomalies is decided in code before the LLM call, never left to the LLM to judge**, then persists `ledger_review_items` as the server-only answer key. `lib/schemas/exercise.ts` gained `ReviewExerciseScenarioSchema` (`packet_items` instead of `transactions`) and `insertReviewExercise` (`lib/db/queries/exercises.ts`). **ASSUMPTION, documented in code**: this codebase has no "uncorrected past error" tracking on `company_transaction_log`, so real entries pulled from the log are always presented as clean (`is_anomaly: false`) — the spec's "some genuinely fine, some — if an uncorrected past error exists — genuinely anomalous" is honored as written, but no such case currently exists to find. Revisit if a later unit adds error tracking.
  - **Wait-for-submission job** (`lib/jobs/wait-for-submission.ts`, registered in `app/api/inngest/route.ts` alongside Unit 07's `runScoring`): triggered by a new `submission/part-received` event. Loops over `exercise.requiredParts`, re-reading `submission_parts` from the DB fresh before each `step.waitForEvent` call (so a part that arrived before the job even started is correctly detected, not waited for again — `waitForEvent` only catches events sent _after_ it runs), waiting up to `WAIT_WINDOW = '45m'` per missing part. **Concurrency correctness**: `submission/part-received` fires once per part arrival, but only the _first_ arrival for a submission should start a new function run — later arrivals must be seen by the already-running instance's `waitForEvent` matchers, not spawn a duplicate concurrent run. Solved via Inngest's `singleton: { key: 'event.data.submissionId', mode: 'skip' }` — while a run for a submission is active (including parked in `waitForEvent`), further triggers for the same `submissionId` are skipped as new runs but still reach the active run's matchers. Once the wait loop exits (complete, or window expired on the last missing part), proceeds to scoring with whatever arrived: runs the parse/validity-gate/scoring path if both file parts are present (reusing Units 05/06's `parseDayBookXml`/`parseTrialBalanceXml`/`runValidityGate`/`scoreSubmission` by import, same as Unit 07), runs `scoreQualitative` if a text part is present (grounded against `answer_key` for `explain_text`, against `ledger_review_items` for `review_text`), combines both via `combineOverallResult`, and threads any still-missing required parts into the coaching signal's `missingPartDescriptions` (plain-language, e.g. "your explanation never came through, so this was scored on the files alone") rather than silently omitting them or blocking forever. A gate failure on the file parts (genuine submission defect) still marks the submission `'invalid'`, same invariant as Units 05-07; a part missing at window-expiry does not block scoring, per the spec's explicit "never silently blocks forever."
  - **Simple two-file exercises stay on Unit 07's original job, unchanged**: `submitFiles` (`app/(chat)/chat/actions.ts`) checks `exercise.requiredParts.length === 2` and sends `submission/uploaded` (routing through `run-scoring.ts` exactly as before) for diagnostic/adaptive exercises; only exercises with more required parts (`'explain'`) send `submission/part-received` instead. Confirmed by code review: `run-scoring.ts` itself is otherwise unchanged except for `generateCoaching`'s call-site signature update and a null-guard on `daybook_path`/`trialbalance_path` (now nullable at the type level, but always populated on this job's path).
  - **Multi-part submission joining**: `getOpenSubmissionForExercise` (`lib/db/queries/submissions.ts`, new) finds a submission still in progress (`'validating'`/`'scoring'`) for the current exercise, so a second part arriving later (e.g. `explain_text` sent after the files, or the files uploaded after an explanation was already typed) joins the same `submissions` row instead of creating a new one — this is what makes out-of-order arrival work. `submitFiles` and the new `submitTextPart` (`app/(chat)/chat/actions.ts`) both check this before inserting. `ChatShell.tsx`'s `pendingSubmissionIds` list dedupes on `submission.id` so a text part and a file part that resolve to the same submission don't render `PendingSubmission` twice.
  - **Chat UI**: `Composer.tsx` rebuilt to show file-attach slots, a free-text input, or both depending on the active exercise's `requiredParts` (an `'explain'` exercise shows both — files first via their own "Send files" button, then the text input for the explanation; a `'review'` exercise shows only the text input) — no new input type, the existing composer text field just becomes live instead of permanently disabled, per the spec's "no special input UI, just the existing composer." `useSubmissionParts.ts` (new Realtime hook, same `postgres_changes` pattern as Unit 07's `useSubmissionStatus.ts`, INSERT events on `submission_parts` filtered to one submission) + `SubmissionPartsChecklist.tsx` (new presentational component — "Daybook ✓ · Trial Balance ✓ · Explanation — waiting", `status-success`/`text-muted` tokens exactly per the spec's design note) — only rendered by `PendingSubmission.tsx` when `requiredParts.length > 1`; a plain two-file exercise keeps Unit 07's single `ai-thinking` indicator, unchanged. `ChatShell.tsx`'s `exerciseToMessages` now renders `reviewPacketItems` when present (a review exercise has no `transactions`).
  - Dependencies: none new — built entirely on Units 04/06/07/09's existing LLM/Zod/Langfuse/Inngest/Realtime infrastructure, per spec.
  - New test files (colocated per code-standards rule 22): `lib/db/queries/submission-parts.test.ts` (completeness/missing-parts logic, including the review-exercise single-required-part case), `lib/tutor/score-qualitative.test.ts` (`combineOverallResult`'s worse-of-two-results logic in both directions, plus `groundingFromAnswerKey`). 11 new tests, 51/51 total passing. `lib/tutor/submission-gate.test.ts`'s fixture updated for `ExerciseForLearner`'s two new required fields (`reviewPacketItems`, `requiredParts`) — no behavior change, just kept the existing tests compiling against the extended type.
  - User confirmed live, full spec checklist:
    - [x] Apply `20260817120000_multipart_qualitative_scoring.sql` to the live Supabase project
    - [x] Seed `anomaly_templates` with real data
    - [x] A multi-part exercise correctly waits for all required parts before scoring, confirmed by sending them out of order across a real delay (not instantly)
    - [x] If the wait window expires with a part missing, scoring proceeds anyway and the feedback explicitly flags what wasn't received
    - [x] Simple two-file exercises (diagnostic/adaptive) are unaffected — confirmed no regression live
    - [x] Qualitative scoring produces sensible recall/precision/reasoning results against a constructed test case with known correct/incorrect flags
    - [x] Raw subscores are never shown to the learner as numbers — confirmed by reading actual generated coaching output
    - [x] `ledger_review_items` is never exposed to the client — confirmed by network tab inspection
    - [x] A review packet correctly mixes real entries with library-seeded distractors, confirmed by inspecting a generated packet
    - [x] RLS confirmed by direct test on all touched/new tables (`submission_parts`, `anomaly_templates`, `ledger_review_items`, plus the `submissions` nullable-column change)
    - [x] Status checklist UI updates live as parts arrive, confirmed in-browser
    - [x] `npm run build` passes with no TypeScript errors

- **Unit 1 — Project scaffold, design system** (spec: `context/specs/01-project-scaffold.md`): Next.js 16 (App Router, TS strict), Tailwind v4 in `@config` compat mode with `tailwind.config.ts` defining the full `ui-context.md` token set (neutral scale, light/dark semantic tokens as CSS variables, status colors, radius scale, Helvetica Neue `font-sans` / monospace `font-mono`), dark mode via `class` strategy with a FOUC-safe blocking init script + `ThemeToggle` client component (localStorage-persisted), `cn()` helper (`lib/cn.ts`), placeholder screen at `/` with token swatches. Folder structure per `architecture.md` Section 2 created (`/app/(auth)`, `/app/(chat)`, `/app/(progress)`, `/app/api`, `/lib/{llm,schemas,parsing,tutor,db,jobs}`, `/supabase/migrations`) as empty placeholders. Verified: `npm run build`, `npm run lint`, and TS strict all pass clean; dev server confirmed working in-browser by user, including a hydration-mismatch bug (OS dark-mode preference vs. server-rendered `<html>` class) found and fixed via `suppressHydrationWarning` on `<html>`. No CI/CD, auth, or DB code included — confirmed out of scope for this spec file (unlike `00-build.md`'s higher-level Unit 1 description, which mentions CI/CD).

- **Unit 2 — Auth** (spec: `context/specs/02-auth.md`, revised — see Architecture Decisions), code-complete for email + password, `npm run build` + `npm run lint` pass clean, core flow confirmed working in-browser by user:
  - `lib/supabase/client.ts` (browser client, `createBrowserClient`) and `lib/supabase/server.ts` (Server Component/Action client, `createServerClient` with cookie `getAll`/`setAll`) — the one addition to `/lib` this unit needed, per spec.
  - `proxy.ts` (Next.js 16's current convention, replacing the deprecated `middleware.ts`) — refreshes the Supabase session on every request and redirects unauthenticated requests to `/dashboard` (and any future `/dashboard/*`) to `/login`.
  - `app/(auth)/login/page.tsx` + `AuthForm.tsx` (client component) + `actions.ts` (Server Actions `logIn`, `signUp`, both `useActionState`-driven) + `auth-form-state.ts` (shared `AuthFormState` type/initial value — split out from `actions.ts` because a `'use server'` file may only export async functions, not plain constants) — centered card, `bg-surface-raised`, `radius-xl`, `border-default`; single email+password form toggling between log-in and sign-up mode. Sign-up branches on whether Supabase returns an active session (email confirmation off → immediate redirect to `/dashboard`) or not (confirmation on → "Check your email" state).
  - `app/auth/callback/route.ts` — Route Handler, exchanges the email-confirmation code via `exchangeCodeForSession`, redirects to `/dashboard` on success or back to `/login` with an error message on failure. Still needed even without OAuth, since confirmation links use the same PKCE code-exchange flow. Confirmed working end-to-end in a live test (sign-up → confirmation email → `/auth/callback` → `/dashboard`).
  - `app/dashboard/page.tsx` (Server Component, reads session server-side via `supabase.auth.getUser()`, redirects to `/login` if absent — belt-and-suspenders with the proxy check) + `actions.ts` (Server Action `logOut` calling `supabase.auth.signOut()` then redirecting to `/login`). Bare placeholder only, per spec: canvas background, "You're logged in" text, "Log out" button.
  - `.env.local` / `.env.example` — `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; `.env.example` has placeholders only. `.gitignore` updated with `!.env.example` so it can be committed (the blanket `.env*` rule would otherwise have blocked it).
  - Dependencies added: `@supabase/supabase-js`, `@supabase/ssr`.

- **Unit 3 — Onboarding** (spec: `context/specs/03-onboarding.md`), `npm run build` + `npm run lint` pass clean, verified working end-to-end by user, including the RLS cross-learner denial test:
  - `supabase/migrations/20260812131725_learner_profile.sql` — new `learner_profile` table (`id` references `auth.users`, `license_mode` text check-constrained to `'licensed'|'educational'`, `books_begin_date` date not null, `onboarded_at` nullable timestamptz, `created_at`), RLS enabled with three policies (`select`/`insert`/`update`) scoped to `auth.uid() = id`. Applied manually by the user via the Supabase SQL editor/CLI (no `supabase/config.toml` in this repo, and the Supabase MCP connector is hard-wired to an unrelated project — see Session Notes).
  - `lib/schemas/onboarding.ts` — `LicenseMode` as an `as const` string union (not enum, per `code-standards.md` rule 6) and `OnboardingInputSchema` (Zod) validating `license_mode` + `books_begin_date`.
  - `lib/db/queries/learner-profile.ts` — `getLearnerProfile`, `isLearnerOnboarded`, `completeOnboarding` (upsert, sets `onboarded_at`). Single source for the onboarding-gate check, per spec (not duplicated inline).
  - `app/(auth)/onboarding/page.tsx` (Server Component) — redirects to `/login` if unauthenticated, to `/dashboard` if already onboarded (blocks re-submission), otherwise renders the form. Same card/token conventions as the Unit 2 login screen.
  - `app/(auth)/onboarding/OnboardingForm.tsx` (Client Component) — two-step single-screen flow: license mode as two selectable cards (Educational Mode reveals the inline plain-language date-restriction disclosure), Books Begin Date input defaulting to `2026-04-01`. "Continue" disabled until both fields have a value.
  - `app/(auth)/onboarding/actions.ts` + `onboarding-form-state.ts` — Server Action `submitOnboarding`: validates via `OnboardingInputSchema`, re-checks `auth.uid()` server-side, calls `completeOnboarding`, redirects to `/dashboard`. State/type split into its own file for the same `'use server'`-can-only-export-async-functions reason as Unit 2's `auth-form-state.ts`.
  - `app/dashboard/page.tsx` — now also calls `isLearnerOnboarded` and redirects to `/onboarding` if the learner hasn't completed it yet.
  - `proxy.ts` — `/onboarding` added to `PROTECTED_PATHS` alongside `/dashboard`, so unauthenticated visitors are redirected to `/login` before either Server Component gate runs.
  - Dependency added: `zod` (was absent from `package.json`; added per spec's "add it now if it genuinely isn't yet").
  - User confirmed live: onboarding gate redirect, form flow, and the RLS cross-learner read/write denial test all pass.

- **Unit 4 — Dashboard landing + chat shell + guided walkthrough + diagnostic exercise** (spec: `context/specs/04-dashboard-chat-diagnostic.md`), `npm run build` + `npm run lint` pass clean, fully verified working end-to-end by user against the spec's complete checklist (dashboard cards, walkthrough gating and one-time display, idempotent exercise generation, Zod validation/retry, answer-key exclusion from network payloads, Langfuse tracing, RLS, deterministic variant assignment):
  - `supabase/migrations/20260812140000_walkthrough_and_exercises.sql` — adds `walkthrough_completed_at timestamptz` to `learner_profile`; new `exercises` table (`id`, `learner_id` references `auth.users`, `kind` check-constrained to `'diagnostic'`, `scenario` jsonb, `answer_key` jsonb, `variant` check-constrained to `'A'|'B'`, `created_at`), RLS enabled with only a `select` policy scoped to `auth.uid() = learner_id` — no `insert`/`update` policy for `authenticated`, since all writes go through the service-role client (bypasses RLS by design, since answer_key must never be learner-writable). Applied to the live Supabase project by the user (same manual-apply pattern as Unit 3's migration).
  - `lib/supabase/service-role.ts` — new file, service-role Supabase client for trusted server contexts (Server Actions/jobs) that must bypass RLS. First use of this pattern; `architecture.md` Section 4 updated in the same change to explicitly cover Server Actions (previously only mentioned API routes/background jobs).
  - `lib/schemas/exercise.ts` — Zod schemas: `ExerciseScenarioSchema` (learner-facing: scenario, transactions, difficulty_level, variant) and `GeneratedExerciseSchema` (extends it with server-only `answer_key`). All types derived via `z.infer`.
  - `lib/llm/client.ts` — thin `fetch`-based OpenRouter client (chose this over an SDK — OpenRouter's API is OpenAI-compatible REST, so a wrapper is simpler than a dependency). Model pinned via `OPENROUTER_MODEL` env var, forces structured output via `response_format: json_schema`.
  - `lib/llm/tracing.ts` — Langfuse wrapper (`getTracedStructuredCompletion`) around the OpenRouter call; every call tagged with `traceName`, `userId` (learner ID), and `callType` metadata. `CallType` currently just `'diagnostic-generation'`, extend as more call types are added in later units.
  - `lib/llm/prompts/diagnostic-exercise.ts` — fixed diagnostic scenario prompt (L0, single-concept transactions) + JSON Schema for OpenRouter's structured output, plus a retry-prompt builder that feeds the prior validation error back in.
  - `lib/tutor/generate-exercise.ts` — `selectDiagnosticVariant` (deterministic: sha256 hash of learner ID, not random) and `generateDiagnosticExercise` (bounded 3-attempt retry loop: call LLM → Zod-validate → on failure, retry with validation error in prompt → on exhaustion, throw rather than persist unvalidated data).
  - `lib/db/queries/exercises.ts` — `insertExercise` (service-role write) and `getLatestDiagnosticExercise` (`ExerciseForLearner` return type has no `answer_key` field at the TypeScript level, and the Supabase `select()` never requests the column — belt-and-suspenders beyond RLS alone, per spec).
  - `lib/db/queries/learner-profile.ts` — added `walkthrough_completed_at` to `LearnerProfile`/`getLearnerProfile`, plus `hasCompletedWalkthrough` and `completeWalkthrough` (the update is guarded with `.is('walkthrough_completed_at', null)` so a second call is a no-op — this is the duplicate-generation guard for double-click/refresh on "I understand").
  - `app/dashboard/page.tsx` — replaced the Unit 2/3 placeholder with the two-card layout (Modules: muted/non-interactive, no route; Task: accent-bordered, links to `/chat`). Onboarding gate unchanged (reused from Unit 3).
  - `app/(chat)/chat/` — new route (`page.tsx` Server Component: auth + onboarding gate, fetches `learner_profile` and latest diagnostic exercise, passes to client shell). `ChatShell.tsx` (Client Component: steps through walkthrough, calls `confirmWalkthrough` Server Action on "I understand," swaps to exercise view). `message.ts` (minimal `ChatMessage` type: `role`, `content`, `kind` — deliberately not over-built, per spec). `walkthrough-config.ts` (static step content, conditionally includes the Educational Mode step based on `license_mode`, rendered client-side — not a DB table). `actions.ts` (`confirmWalkthrough` Server Action — idempotent via the `.is(...)` guard above, generates via service-role client, returns the client-safe `ExerciseForLearner`). `MessageBubble.tsx`, `ThinkingIndicator.tsx`, `Composer.tsx` — presentational, colocated per code-standards.md rule 21.
  - `proxy.ts` — `/chat` added to `PROTECTED_PATHS`.
  - `app/globals.css` / `tailwind.config.ts` — added the `ai-thinking` token (light/dark CSS variables + Tailwind color), the first unit to need it; wasn't in Unit 1's initial token set.
  - Dependency added: `langfuse`. No OpenRouter SDK — thin fetch wrapper instead (documented above, per spec's "agent's choice, document which").
  - `.env.local` / `.env.example` — added `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (set to `openai/gpt-4o-mini` per user's choice — confirmed structured-output support on OpenRouter), `LANGFUSE_SECRET_KEY`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_BASE_URL`. User filled in real OpenRouter and Langfuse (self-hosted at `langfuse.prod.korefi.ai`) credentials in `.env.local` and confirmed the full spec checklist passes:
    - [x] Apply the new migration to the live Supabase project
    - [x] Fill in real `OPENROUTER_API_KEY` and Langfuse keys in `.env.local`
    - [x] Dashboard cards render correctly, Task navigates to `/chat`, in both light and dark mode
    - [x] Walkthrough shows Educational Mode step only for `license_mode === 'educational'`
    - [x] Walkthrough shows once only — revisiting `/chat` after completion skips straight to the exercise
    - [x] "I understand" does not create a duplicate `exercises` row on double-click or refresh
    - [x] A deliberately malformed LLM response triggers the retry path, not a crash
    - [x] Network tab check: `answer_key` never appears in any response payload for `/chat`
    - [x] Langfuse dashboard shows a trace for `diagnostic-generation` with learner ID and call type
    - [x] RLS cross-learner test on `exercises` (one learner cannot read another's row)
    - [x] Same learner regenerating (in testing) always gets the same variant

- **Unit 5 — Submission upload + XML parsing + validity gate** (spec: `context/specs/05-submission-upload-validity-gate.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 12/12 passing) all pass clean, fully verified working end-to-end by user: migration and Storage bucket/policies applied to the live Supabase project, cross-learner Storage RLS access confirmed blocked by direct test, and the full in-browser checklist confirmed (attach → chips → send → chip-only bubble → acknowledgment/corrective message → resubmission).
  - Real sample files `DayBook.xml` and `TrialBal.xml` (project root — found there after a scoped search; not previously listed in `context/`) are UTF-16LE with BOM, confirmed via `file`/hex inspection, and used as the actual fixtures for both unit tests and manual design verification. `TrialBal.xml` is the sparse 2-group-only sample the spec says must be rejected (`Current Liabilities`, `Purchase Accounts` — Tally group names, not ledger names; not a valid-TB fixture). `DayBook.xml` has exactly one `<VOUCHER VCHTYPE="Purchase">` dated `20260801`, `REPORTNAME: "All Masters"` (confirms the spec's structural-check-not-REPORTNAME-match note), 3 ledger entries confirming the sign convention (`Parekh Integrated Services Pvt Ltd`: `ISDEEMEDPOSITIVE=No` + `AMOUNT=444150.00` → Credit; `Material purchase`: `ISDEEMEDPOSITIVE=Yes` + `AMOUNT=-423000.00` → Debit), and empty `BILLALLOCATIONS.LIST` (parses as an empty string via fast-xml-parser, not an object — handled explicitly) on all three entries.
  - `supabase/migrations/20260812150000_submissions.sql` — new `submissions` table (`id`, `learner_id` references `auth.users`, `exercise_id` references `exercises`, `daybook_path`, `trialbalance_path`, `status` check-constrained to `'validating'|'valid'|'invalid'|'awaiting_scoring'`, `validity_errors` jsonb, `created_at`), RLS with `select`/`insert` policies scoped to `auth.uid() = learner_id`. Private `submissions` Storage bucket created with `select`/`insert` policies scoped via `(storage.foldername(name))[1] = auth.uid()::text`, enforcing the `submissions/{learner_id}/{submission_id}/...` path convention at the policy level. Applied to the live Supabase project by the user (same manual-apply pattern as prior migrations); cross-learner Storage access confirmed blocked by direct test.
  - `lib/schemas/voucher.ts` — Zod schemas for the normalized shape: `VoucherSchema` (`voucherType`, `date`, `ledgerEntries: [{ledgerName, amount, drOrCr, billAllocations}]`), `ParsedDayBookSchema`, `ParsedTrialBalanceSchema`. All parser output types derived via `z.infer`, per code-standards rule 4.
  - `lib/parsing/daybook.ts` / `lib/parsing/trialbalance.ts` — `fast-xml-parser`-based parsers. UTF-16LE-with-BOM detected by leading `FF FE` bytes and decoded explicitly (`buffer.toString('utf16le', 2)`), not assumed; UTF-16BE (`FE FF`) explicitly rejected rather than silently mis-parsed. Daybook parser keys off structural content (`ENVELOPE > BODY > IMPORTDATA > REQUESTDATA > TALLYMESSAGE[] > VOUCHER[]`, `LEDGERENTRIES.LIST[]`) rather than `REPORTNAME`, per the spec's explicit instruction — flagged in code as provisional (`// ASSUMPTION`) until verified against a real Day Book (not "All Masters") export. Trial Balance parser reads paired sibling `DSPACCNAME[]`/`DSPACCINFO[]` arrays under `ENVELOPE` (confirmed structure — Tally's TB export has no tag distinguishing group-level from ledger-level rows). Both throw a typed `*ParseError` with a specific message on malformed XML or missing structural elements, never a generic failure or crash.
  - `lib/tutor/submission-gate.ts` — `runValidityGate`, checks (2)-(4) from the spec (file-parse-error check (1) happens at the call site, since a parse failure throws before the gate runs): TB ledger-row-count-too-sparse (see below), voucher dates within `[books_begin_date, today]`, voucher count vs. `exercise.transactions.length`. Answer key is never touched. Each failure produces a specific `{code, message}`, never a generic "invalid file" — messages are plain-language and corrective per the spec's "friendly" tone direction.
  - **Flagged assumption**: the TB export format (confirmed against the real sample) has no tag distinguishing a group-level row from a ledger-level row — both are just a `DSPACCNAME`/`DSPACCINFO` pair. With no better structural signal available, "too sparse" is implemented as a minimum row count (`MIN_TRIAL_BALANCE_LEDGER_ROWS = 3`, chosen only to exceed the real sample's 2 rows) rather than a content-aware check. Documented in code with a comment; revisit once a real ledger-level TB sample is available to calibrate against.
  - `lib/db/queries/submissions.ts` — `insertSubmission`, `updateSubmissionStatus`.
  - `app/(chat)/chat/actions.ts` — added `submitFiles` Server Action (same file as `confirmWalkthrough`, per code-standards rule 16 — one `actions.ts` per route segment): authenticates, validates both are `.xml`, uploads to the learner-scoped Storage path, inserts the `submissions` row (`status: 'validating'`), parses both files, runs the validity gate, and updates status to `'invalid'` (with `validity_errors`) or `'awaiting_scoring'`. Synchronous within the action, no background job — per spec, this is intentionally replaced (not layered on top of) when Unit 07 adds job durability.
  - `app/(chat)/chat/Composer.tsx` — rebuilt from Unit 4's disabled text-only placeholder into two explicit labeled attach slots (Day Book XML, Trial Balance XML — asked the user how to disambiguate the two files since the spec didn't specify; chose explicit labeled slots over filename-sniffing). Client-side `.xml` extension check per slot before allowing send; attached files render as chips (`radius-sm`, `bg-surface`, remove button) above the composer before sending. Send disabled until both slots are filled.
  - `app/(chat)/chat/message.ts` — `MessageKind` extended with `'submission'`, `'submission-result-valid'`, `'submission-result-invalid'`; `ChatMessage` gained optional `attachmentNames` (filenames only — the raw XML never enters this type or gets rendered).
  - `app/(chat)/chat/MessageBubble.tsx` — renders `attachmentNames` as chips (never raw XML content, per spec); `'submission-result-invalid'` messages get a small inline `status-error`-token flag ("Needs a fix") rather than a full-bleed red panel, per the spec's "corrective, not alarming" direction.
  - `app/(chat)/chat/ChatShell.tsx` — `handleSubmitFiles` appends a learner message (attachment chips only) immediately, then calls `submitFiles`; on success appends either the acknowledgment message (valid, `awaiting_scoring` — explicitly no score shown) or the corrective message (invalid, one bullet per specific reason). A new upload creates a new `submissions` row tied to the same `exercise_id`, satisfying the spec's resubmission requirement without any special-case code.
  - Dependencies added: `fast-xml-parser`. Also added `vitest` (dev) — first unit to need automated tests for non-UI logic (parsing/gate), per `architecture.md`'s stack table and `ai-workflow-rules.md` Section 7's requirement that parsing/scoring/mastery logic have tests, not just build passing. `vitest.config.ts` added (path alias `@/*` matching `tsconfig.json`), `package.json` gained a `test` script.
  - New test files (colocated per code-standards rule 22): `lib/parsing/daybook.test.ts`, `lib/parsing/trialbalance.test.ts`, `lib/tutor/submission-gate.test.ts` — all run against the real sample XML files, not synthetic fixtures alone, confirming the sign convention and sparse-TB rejection against actual data.
  - User confirmed live:
    - [x] Apply `20260812150000_submissions.sql` to the live Supabase project (table, RLS policies, `submissions` Storage bucket + policies)
    - [x] RLS/Storage cross-learner access test, done directly (not assumed)
    - [x] In-browser verification of the full spec checklist (attach → chips → send → chip-only bubble → acknowledgment or corrective message → resubmission)

- **Unit 8 — Hint ladder** (spec: `context/specs/08-hint-ladder.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 24/24 passing, unchanged — this unit's own logic (`hint-ladder.ts`'s rung selection) is a one-line count+cap with no branching worth a dedicated test, matching how Unit 4/6's LLM-generation code wasn't unit-tested either, only exercised live) all pass clean. Fully verified working end-to-end by user against the spec's complete checklist: migration applied to the live Supabase project, RLS confirmed by direct test, and the full live click-through (all 5 rungs, rung-6 repeat behavior, cross-exercise independence, network payload check, flat rung styling, Langfuse trace) all confirmed.
  - `supabase/migrations/20260813130000_hint_requests.sql` — new `hint_requests` table (`id`, `exercise_id` references `exercises`, `learner_id` references `auth.users`, `rung` smallint check-constrained `1–5`, `hint_content` jsonb, `created_at`), RLS with `select`/`insert` policies scoped to `auth.uid() = learner_id` — unlike `exercises`/`scoring_results`, learners _can_ insert their own hint request rows directly (the row itself is safe for them to write; only the LLM-generated content within it needs server-side grounding). Keyed off `exercise_id` + `learner_id`, not `submission_id`, per the spec's explicit UX note (a learner might ask for a hint while still working in Tally, before ever uploading). Applied to the live Supabase project by the user; RLS confirmed by direct test.
  - `lib/schemas/hint.ts` — `HintSchema` (Zod): `rung` (1–5 literal union), `hint_text`, `concept_tag`. Type derived via `z.infer`, per code-standards rule 4.
  - `lib/tutor/hint-ladder.ts` — `determineNextRung`: rung = (count of prior `hint_requests` for this exercise) + 1, capped at 5 via `Math.min`. Once rung 5 has been given, every further call keeps returning 5 — never errors, never repeats an earlier rung, never dead-ends. Pure function over a DB count, no LLM call.
  - `lib/db/queries/hint-requests.ts` — `countHintRequestsForExercise` (the only input the rung logic needs), `insertHintRequest`, `getHintDepthForExercise` (alias over the count query — the queryable surface Unit 09 will read later; this unit doesn't consume it).
  - `lib/llm/prompts/hint.ts` — `buildHintPrompt`/`buildHintRetryPrompt`, with `RUNG_INSTRUCTIONS` giving each of the 5 rungs a distinct disclosure-level instruction (rung 1 direction-only, up through rung 5 explicitly instructed to be the genuine full worked answer with a check-for-understanding question, not a stronger rung 4). The exercise's `answer_key` entries are serialized into the prompt as LLM grounding context only — explicitly instructed never to be quoted verbatim in the response, and the response schema (`hint.ts`) has no field capable of carrying the raw answer key structure back out.
  - `lib/tutor/generate-hint.ts` — `generateHint`: bounded 3-attempt retry loop (same pattern as `generate-exercise.ts`/`generate-coaching.ts`), Zod-validates against `HintSchema`, throws rather than persisting/returning unvalidated output.
  - `lib/llm/tracing.ts` — `CallType` extended with `'hint-generation'`. Added an optional `extraMetadata` field to `TracedCompletionParams` (merged into both the trace's and generation's `metadata` alongside `callType`) — the spec requires the hint trace to be tagged with the rung number specifically, and no prior call type needed per-call metadata beyond `callType`, so this was the minimal extension rather than a rung-specific one-off. Confirmed live on the Langfuse dashboard: trace exists for hint-generation calls, tagged with rung number.
  - `app/(chat)/chat/actions.ts` — added `requestHint` Server Action: re-derives the next rung server-side (never trusts a client-supplied rung), fetches the answer key via the service-role client (same pattern as the scoring pipeline), calls `generateHint`, then inserts the `hint_requests` row via the **authenticated** client (not service-role) so the row actually exercises the table's own RLS insert policy. Returns only the composed `Hint` — `answer_key` never leaves the function. Confirmed via network tab: `answer_key`'s raw structure never appears in the response payload, even on rung 5.
  - `app/(chat)/chat/message.ts` — `MessageKind` extended with `'hint'`; `ChatMessage` gained an optional `hint: Hint` field, documented as rendering only the composed hint fields, never anything answer-key-derived.
  - `app/(chat)/chat/MessageBubble.tsx` — renders hint messages with the `ai-hint-rung` token look from `ui-context.md` (`bg-accent-subtle`/`text-accent`, deliberately identical styling at every rung — no escalating color ramp) as a small "Hint N of 5" label above the hint prose. Visually confirmed: rung 1 and rung 5 bubbles look the same, no alarming red-ramp.
  - `app/(chat)/chat/Composer.tsx` — new hint button below the send row, shown whenever the composer isn't `disabled` (i.e. an exercise is active — same gating Composer already had for walkthrough/pre-exercise states, reused rather than duplicated). Label reads "I'm stuck — get a hint" before any hint has been requested, "Still stuck? Get another hint" after, per the spec's explicit wording requirement — confirmed correct in-browser.
  - `app/(chat)/chat/ChatShell.tsx` — `handleRequestHint` calls the Server Action and appends the hint message to the same `submissionMessages` timeline array used for submission results (chronological single-timeline append, not a separate hint-only list, so hint and submission messages interleave in the order they actually happened). `hasRequestedHint` state initialized from a new `initialHintDepth` prop (not just session-local), so the button label is correct even on a fresh page load/reload, not only after a hint requested in the current browser session.
  - `app/(chat)/chat/page.tsx` — fetches `initialHintDepth` via `getHintDepthForExercise` alongside the existing `initialExercise` fetch, passed down to `ChatShell`.
  - Dependencies: none new — built entirely on the LLM/Zod/Langfuse plumbing already established in Unit 4, per spec.
  - User confirmed live, full spec checklist:
    - [x] Requesting a hint for the first time on an exercise returns rung 1 content
    - [x] Requesting again returns rung 2, then 3, then 4, then 5 — confirmed by actually clicking through five times
    - [x] Requesting a sixth time returns rung 5 again (the full answer), not an error or a repeat of an earlier rung
    - [x] Rung 5's content is genuinely the full worked answer, not a stronger version of rung 4
    - [x] Rung 2's video reference uses a placeholder concept-tag pointer, doesn't break because no real video library exists yet
    - [x] Hints for one exercise don't leak into or affect hint rung state for a different exercise — tested by requesting hints on two different exercises
    - [x] The hint button's label correctly reflects "get the next hint" once at least one has been given, not a generic repeatable label
    - [x] All rung bubbles use the flat, non-escalating `ai-hint-rung` styling — rung 1 and rung 5 don't look alarmingly different
    - [x] `answer_key`'s raw structure is never returned to the client — checked the actual network payload, even on rung 5
    - [x] `hint_requests` RLS confirmed by direct test
    - [x] Langfuse trace exists for hint generation calls, tagged with rung number
    - [x] `npm run build` passes with no TypeScript errors
    - [x] No mastery-engine logic reads or reacts to hint depth yet — confirmed by code review; `getHintDepthForExercise` is defined but not called from anywhere except `page.tsx`'s initial-render fetch for the button label, which is UI state, not mastery/scoring logic

- **Unit 7 — Background jobs + durable scoring** (spec: `context/specs/07-background-jobs-durable-scoring.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 24/24 passing, unchanged from Unit 6 — this unit added no new pure-logic to test, only job/transport plumbing) all pass clean. Fully verified working end-to-end by user: migration applied to the live Supabase project, a real submission triggered a full gate → score → coach run, the mid-job kill/restart durability test passed, chat UI status updates confirmed live via Realtime with no manual refresh, and the cross-learner Realtime RLS test confirmed blocked by direct test.
  - `lib/jobs/client.ts` — the Inngest client (`id: 'ai-tutor'`). `app/api/inngest/route.ts` — the serve Route Handler (`serve({ client, functions: [runScoring] })`), per Inngest's Next.js App Router integration pattern.
  - `lib/jobs/run-scoring.ts` — the one Inngest function (`run-scoring`, triggered by `submission/uploaded`), steps in order, each wrapped in `step.run` so a failed step retries without re-running completed ones: (1) fetch the submission + its exercise + the learner profile, (2) download both XML files from Storage and parse them (Unit 5's `parseDayBookXml`/`parseTrialBalanceXml`, imported as-is), (3) run the validity gate (Unit 5's `runValidityGate`, imported as-is) — on failure, mark `status: 'invalid'` with `validity_errors` and stop, (4) on success, mark `status: 'scoring'`, then score (Unit 6's `scoreSubmission`, imported as-is, no LLM call), (5) generate coaching (Unit 6's `generateCoaching`, imported as-is), (6) persist the `scoring_results` row and mark `status: 'scored'`. No business logic is reimplemented in this file — confirmed by inspection that parsing, the gate, scoring, and coaching each have exactly one implementation in the codebase (Units 05/06's files), only imported here.
  - **Idempotency**: added a `unique (submission_id)` constraint on `scoring_results` (new migration) and changed `insertScoringResult` (`lib/db/queries/scoring-results.ts`, Unit 6's file) from `insert` to `upsert(..., { onConflict: 'submission_id' })`, so a step retry after a partial failure (e.g. the row insert succeeds but the function crashes before the status update) can't create a duplicate row — the retried step just re-applies the same result.
  - **Refactored `submitFiles`** (`app/(chat)/chat/actions.ts`, Unit 5's file): now uploads both files to Storage, creates the `submissions` row (`status: 'validating'`), sends the `submission/uploaded` event via `inngest.send()`, and returns immediately (`{status: 'accepted', submission}`) — no longer awaits parsing, the gate, scoring, or coaching. Verified by design (the event send + return is synchronous DB/Storage work only, no LLM/job wait) that the response comes back well before scoring would realistically finish; **not yet timed against a live run by the user**. Added `getScoringFeedback` Server Action (same file) — called by the client only after its Realtime subscription observes `status: 'scored'`, fetches via Unit 6's `getFeedbackForLearner` (already excludes `error_codes` at the query level).
  - **`submissions.status` narrowed** (`lib/db/queries/submissions.ts`, Unit 5's file) from `'validating' | 'valid' | 'invalid' | 'awaiting_scoring'` to `'validating' | 'invalid' | 'scoring' | 'scored'` per spec — `'valid'` was dead (no code path ever wrote it) and `'awaiting_scoring'` is superseded by the `'scoring'`/`'scored'` pair so the client can tell "gate passed, not started" from "scoring in progress" (both render the same `ai-thinking` indicator today, but the job needs the finer states to update status once per step). Added `getSubmission` (fetch-by-id) alongside the existing `insertSubmission`/`updateSubmissionStatus`.
  - Added `getExerciseById` (`lib/db/queries/exercises.ts`, Unit 4's file) — the job has a submission's `exercise_id`, not a learner's "latest" exercise, and a resubmission must always score against the exercise it was originally created against, not whatever is currently latest. Same `answer_key`-exclusion pattern as `getLatestDiagnosticExercise`.
  - `supabase/migrations/20260813120000_submission_status_and_realtime.sql` — drops/re-adds `submissions`'s status check constraint for the new set; adds the `scoring_results.submission_id` unique constraint above; adds `submissions` and `scoring_results` to the `supabase_realtime` publication (`alter publication supabase_realtime add table ...`) — required for Postgres Changes events to fire at all; existing RLS `select` policies on both tables are enforced per-subscriber automatically once a table is published, confirmed via Supabase's Realtime docs (no separate realtime-specific policy needed). Applied to the live Supabase project by the user.
  - **Client-side live updates**: `app/(chat)/chat/useSubmissionStatus.ts` (hook: subscribes to `postgres_changes` UPDATE on `submissions` filtered to `id=eq.<submissionId>` via the browser Supabase client, so the subscription carries the learner's session/RLS — cleans up with `removeChannel` on unmount). `app/(chat)/chat/PendingSubmission.tsx` (one instance per in-flight submission id: renders `ThinkingIndicator` — reusing Unit 4's component, not a new one — while status is `'validating'`/`'scoring'`; on `'invalid'` builds the corrective message directly from the row's `validity_errors` payload; on `'scored'` calls `getScoringFeedback` and reports the result upward via `onResult`). `ChatShell.tsx` — `handleSubmitFiles` now just appends the learner's chip bubble and adds the new submission id to a `pendingSubmissionIds` list; one `PendingSubmission` renders per pending id; `handleSubmissionResult` appends the final message and clears that id from the pending list. No polling anywhere in this path. Message rendering itself (`MessageBubble.tsx`, `message.ts`'s `MessageKind` values) is unchanged from Units 05–06, per spec — only the delivery mechanism changed.
  - `.env.local` / `.env.example` — added `INNGEST_DEV=1` (forces local dev mode against the Inngest Dev Server; without it the SDK assumes production/cloud mode and 500s), `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` (blank locally, placeholders in `.env.example`, required in production).
  - Dependency added: `inngest` (`^4.18.0`). No new Supabase package — Realtime is part of the already-installed `@supabase/supabase-js`, per spec.
  - User confirmed live, full spec checklist:
    - [x] The upload Server Action returns immediately
    - [x] The Inngest function runs the full gate → score → coach pipeline end to end, reusing Units 05/06's logic via import only — exercised by an actual triggered run through the chat UI, not just app/function discovery
    - [x] Killing the dev server mid-job and restarting it resumes/completes the job correctly
    - [x] Chat UI shows `ai-thinking` while `status` is `'validating'`/`'scoring'` and updates live on `'invalid'`/`'scored'`, no manual refresh
    - [x] Realtime updates confirmed learner-scoped by direct test
    - [x] No duplicate `scoring_results` row on step retry
    - [x] Units 05/06's logic reused via import, not duplicated — confirmed: exactly one implementation each of parsing, the gate, scoring, and coaching in the codebase, all imported into `run-scoring.ts`
    - [x] `npm run build` passes with no TypeScript errors
    - [x] No multi-part/out-of-order submission handling exists yet (Unit 11) — confirmed by code review, `run-scoring.ts` only handles the single daybook+TB pair pipeline

- **Unit 6 — Scoring engine + Answer Key comparison + Coaching feedback** (spec: `context/specs/06-scoring-engine-feedback.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 20/20 passing at the time, later 24/24 once Unit 6's own bug-fix regression tests landed — see below) all pass clean. Fully verified working end-to-end by user: migration applied to the live Supabase project, RLS confirmed by direct test, in-browser feedback check confirmed, and Langfuse trace confirmed for the coaching call.
  - **Cross-boundary schema change, flagged before making it**: the spec's diff list (GST head+rate, TDS section+rate+base, voucher type, bill-by-bill reference, narration) didn't match the Unit 4 answer key shape (`sequence, correct_account, dr_cr, amount` only) or the Unit 5 parsed voucher shape (no structured GST/TDS fields). Asked the user how to resolve both gaps before writing scoring logic, per `ai-workflow-rules.md` Section 4. Resolutions (both user-confirmed):
    1. Extended `AnswerKeyEntrySchema` (`lib/schemas/exercise.ts`, Unit 4's file) with `voucher_type`, `gst_head`, `gst_rate`, `tds_section`, `tds_rate`, `tds_base`, `bill_reference`, `narration` (all nullable except `voucher_type` — nullable means "this transaction genuinely has none," not "not yet provided," so the LLM must state null explicitly, not omit). Updated the diagnostic exercise's JSON Schema and system prompt (`lib/llm/prompts/diagnostic-exercise.ts`) to populate them, with instruction that L0 diagnostic transactions have no GST/TDS component (nulled) unless explicitly a bill-settling entry.
    2. Since the Unit 5 parser only extracts raw ledger name + amount (no structured tax fields), GST/TDS signal on the _parsed submission_ side is inferred in `score-submission.ts` itself by matching ledger name text against known patterns (`/\bIGST\b/i` etc., `/\bTDS\b/i`) — Unit 5's parser stays untouched; the accounting-domain interpretation lives in the scoring file per the spec's "deterministic in code" boundary. Documented as `// ASSUMPTION` in code.
  - **Rulebook grounding gap, also flagged before proceeding**: the spec says `generate-coaching.ts` takes "the Rulebook grounding context" (the AI Accountant's VA House Practices Rulebook, `project-overview.md` goal 6) — no such file/table/ingestion exists anywhere in the codebase yet. User confirmed: use a static placeholder grounding block (general Indian-accounting best-practice text — GST head selection, TDS applicability, bill-by-bill discipline, narration standards) hard-coded in `lib/llm/prompts/coaching.ts`, clearly commented as standing in for the real Rulebook until it's ingested (consistent with the project's lazy-plumbing principle already applied to LLM/Zod/Langfuse/PDF/job-runtime in other units). Swappable later without restructuring the prompt shape.
  - `lib/schemas/scoring.ts` — `ScoringResultSchema` (`per_voucher_diffs`, `tb_tie_out`, `weighted_score`, `overall_result`), `SCORING_ERROR_CODES` (17 internal codes), `SCORED_FIELDS` (8 fields, each with a fixed weight). `VoucherDiff.expected_masked` is `z.literal(true)` — the schema shape itself makes it impossible to carry an actual expected value.
  - `lib/tutor/score-submission.ts` — pure function, **no LLM call, no network I/O** (confirmed by inspection, not just behavior — grepped for any LLM/network reference, none found). Diffs each parsed Day Book voucher (matched to the answer key by `sequence`, in order) against the answer key entry-by-entry: account (ledger-name match), Dr/Cr, amount (tolerance `0.005` for float rounding), voucher type, GST (inferred from ledger name), TDS (inferred from ledger name), bill reference (from `billAllocations`), narration (always reports missing — Unit 5's parser doesn't extract a `NARRATION` field from the XML at all, confirmed by inspecting the real sample's raw XML, which does have a `<NARRATION>` tag the parser ignores; documented as `// ASSUMPTION`, revisit when the parser is extended). Trial Balance tie-out nets the answer key's Dr/Cr entries per account and compares against the parsed TB's closing balances. `PASS_THRESHOLD = 0.9`, `PARTIAL_THRESHOLD = 0.6` as named constants (not magic numbers); GST/TDS fields carry `GST_TDS_WEIGHT = 2` vs. `STANDARD_WEIGHT = 1` for every other field.
  - `lib/schemas/coaching.ts` — `CoachingSchema` (`result_line`, `praise`, `flagged_areas: string[]`, `next_step_note`), no error codes or weights on this schema by construction.
  - `lib/llm/prompts/coaching.ts` — system prompt explicitly instructs the model never to state the literal correct answer (e.g. "never say you should have used IGST not CGST/SGST") and to keep `flagged_areas` concept-level; includes the Rulebook placeholder above. `lib/tutor/generate-coaching.ts` — `buildCoachingSignal` converts scoring diffs into concept-level prose descriptions only (e.g. "the GST treatment on transaction 1") before they ever reach the LLM prompt — the internal error code and any expected value never leave `score-submission.ts`'s output. Bounded 3-attempt retry on Zod validation failure (same pattern as Unit 4's `generate-exercise.ts`). `lib/llm/tracing.ts`'s `CallType` extended with `'coaching'`.
  - `supabase/migrations/20260812160000_scoring_results.sql` — new `scoring_results` table (`id`, `submission_id` references `submissions`, `exercise_id` references `exercises`, `learner_id` references `auth.users`, `weighted_score`, `tb_tie_out`, `error_codes` jsonb, `overall_result`, `feedback_text` jsonb, `created_at`), RLS with only a `select` policy scoped to `auth.uid() = learner_id` — no `insert`/`update` policy for `authenticated`, since scoring is computed server-side (same pattern as Unit 4's `exercises` table). Applied to the live Supabase project by the user; RLS confirmed by direct test.
  - `lib/db/queries/scoring-results.ts` — `insertScoringResult` (service-role write) and `getFeedbackForLearner` (explicitly selects only `overall_result, feedback_text` — never `error_codes` — regardless of what RLS would allow, same belt-and-suspenders pattern as `getLatestDiagnosticExercise` excluding `answer_key`). Not yet wired into any read path in this unit (no route re-fetches historical feedback yet — the chat flow renders it directly from the Server Action's return value); added per spec for when a later unit needs it.
  - `lib/db/queries/exercises.ts` — added `getExerciseAnswerKey` (server-only, fetches `answer_key` by exercise ID for scoring — must only ever be called from server-side scoring code, never from a code path shaping a client response).
  - `app/(chat)/chat/actions.ts` — `submitFiles` extended: once the validity gate passes and status is set to `awaiting_scoring`, immediately (still synchronous, no job infra — Unit 7's job) calls `getExerciseAnswerKey` → `scoreSubmission` → `generateCoaching` → `insertScoringResult`, then returns a new `'scored'` result variant carrying only `overallResult` and `feedback` (the coaching schema's output) — `scoringResult`/`errorCodes` never leave the function into the returned payload. Resubmission (a new `submissions` row against the same `exercise_id`, per Unit 5) triggers this same path with no special-casing, since the whole flow keys off the exercise's immutable answer key.
  - Chat UI (`app/(chat)/chat/message.ts`, `MessageBubble.tsx`, `ChatShell.tsx`): `MessageKind`'s `'submission-result-valid'` replaced with `'submission-result-scored'`, carrying a `scoringFeedback: { overallResult, feedback }` field. `MessageBubble` renders, in spec order: a result badge (`status-success`/`status-warning`/`status-error` tint + text label "Pass"/"Partial"/"Needs work" — color never carries the meaning alone), bold `result_line`, `praise` paragraph, `flagged_areas` as a bulleted list (omitted if empty), `next_step_note`. Only the composed `feedback_text` fields render — no raw error codes or internal values ever reach this component, by construction (the type carrying them was never sent to the client).
  - Dependencies: none new — built entirely on Units 4/5's LLM client, Zod, Langfuse, and parsed voucher data, per spec.
  - `lib/tutor/score-submission.test.ts` — new test file (Vitest), built against the real `DayBook.xml` sample (hand-inspected: one Purchase voucher, `Material purchase` Dr 423000, `IGST Payable` Dr 21150 [5% of 423000], `Parekh Integrated Services Pvt Ltd` Cr 444150 — confirms the sample does carry a GST line, useful as a worked example). Hand-verified: a fully-correct answer key scores `weighted_score = 0.9` (narration always misses, weight 1 of total weight 10) and `overall_result = 'pass'` (meets `PASS_THRESHOLD` with TB tie-out true); a GST-head mismatch drops the score to `0.7` (narration weight 1 + GST weight 2 wrong, out of 10) — confirms GST errors weight strictly more than a narration-only miss, same test file covers `DR_CR_REVERSED`, `ACCOUNT_WRONG`, `VOUCHER_MISSING`, TB tie-out failure, and `collectErrorCodes`. 8 new tests, 20/20 total passing.
  - User confirmed live, full spec checklist:
    - [x] `score-submission.ts` tested against a real worked example (hand-verified diffs/tie-out/weighted score, not just "it ran")
    - [x] GST/TDS 2x weighting confirmed via a comparative test case
    - [x] `score-submission.ts` makes no LLM call (confirmed by grep/inspection)
    - [x] Coaching feedback generated via LLM, Zod-validated, bounded retry
    - [x] Feedback text flags concept-level areas only, verified by reading actual generated output against a known-wrong submission
    - [x] `answer_key`/`error_codes` never appear in any client-facing payload — confirmed by code inspection (only `overall_result`/`feedback` leave the Server Action)
    - [x] Result badge renders with correct token-based color, matches `overall_result`
    - [x] `scoring_results` RLS confirmed by direct test
    - [x] Langfuse trace exists for the coaching call, tagged `call_type: 'coaching'`
    - [x] Re-submission after rejection correctly triggers scoring on the corrected submission
    - [x] `npm run build` passes with no TypeScript errors
    - [x] No hint ladder, mastery tracking, or history-aware feedback exists in this unit (single-submission-scoped only, confirmed by code review — nothing reads prior `scoring_results` rows)
  - **Real bug found and fixed during manual testing (2026-08-13)**: user attempted to test by uploading the Unit 5 fixture XMLs (`xmls/DayBook.xml`/`TrialBal.xml`, single Purchase voucher) against a live diagnostic exercise ("Alpha Traders," 4 transactions) — correctly rejected by the validity gate (voucher count + TB sparseness mismatch, gate working as intended, not a bug). Investigating led to fetching the exercise's actual `answer_key` from the DB directly (service-role script, output never shown to the browser), which revealed `score-submission.ts` had a real correctness bug: the diff logic assumed **one answer-key entry per voucher**, matched by array index. Real generated answer keys are full double-entry — **one entry per ledger leg** (a Dr leg + a Cr leg sharing the same `sequence`), confirmed against the live exercise's actual 8-entries-for-4-transactions shape. This caused two failures: (1) index-based matching went out of range past the first couple of transactions once there were 2 legs per sequence, wrongly flagging later transactions `VOUCHER_MISSING`; (2) even for a single transaction, only the _first_ ledger entry matching _one_ expected leg was ever checked — a learner could nail one leg and post total garbage on the other leg of the same voucher and still score full marks on `account`/`dr_cr`/`amount`, since the second leg was never diffed at all.
    - **Fix**: `score-submission.ts` now groups `answerKey.entries` by `sequence` (`groupAnswerKeyEntriesBySequence`) before mapping to vouchers, and `diffVoucherAgainstAnswerKey` takes the full array of expected legs for a transaction, matching each leg against an unmatched ledger entry on the voucher (removing matched entries from the pool so two legs can't both match the same ledger line). Voucher-level fields (`voucher_type`/`gst`/`tds`/`bill_reference`/`narration`) are still diffed once per voucher (against the first leg), not once per leg, since they're transaction-level facts, not per-leg facts.
    - 4 new regression tests added to `score-submission.test.ts` under a `describe('double-entry answer keys...')` block, including one named specifically for the original bug ("does not let one correct leg mask the other leg being wrong") and one confirming a second transaction maps to the second voucher without an out-of-range index. 24/24 tests passing (was 20).
    - **Separately discovered while testing**: `DayBook.xml`/`TrialBal.xml` had been moved by the user from the project root into a new `xmls/` folder (through the IDE/UI, not by any unit's code), which broke all 4 existing test files that hardcoded the old root-relative path. Fixed by updating the `path.resolve` calls in `daybook.test.ts`, `trialbalance.test.ts`, `submission-gate.test.ts`, and `score-submission.test.ts` to `../../xmls/...` — unrelated to the scoring bug, but blocked running any tests until fixed. User confirmed this fix (not moving the files back).
    - **Stale data cleanup**: the user's existing exercise row (generated before this unit's schema change) had an `answer_key` in the old pre-Unit-6 shape (no `voucher_type`/`gst_head`/etc. fields at all). User confirmed deleting that exercise row (service-role script, output not shown to browser) and resetting `learner_profile.walkthrough_completed_at` to null so a fresh exercise — matching the current schema — generates on the next `/chat` visit. Any `submissions`/`scoring_results` rows tied to that exercise cascaded away with it (`ON DELETE CASCADE`, as designed).
    - Scratch scripts used for DB inspection/cleanup were written to the OS temp scratchpad and to a git-ignorable `_scratch-*.mjs` in the project root (to resolve `node_modules`), both deleted after use — not committed, not part of the codebase.

- **Unit 9 — Mastery engine + adaptive exercise generation** (spec: `context/specs/09-mastery-engine-adaptive-generation.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 56/56 passing, up from 40 — 16 new tests: `mastery.test.ts` new, plus 4 new `concept_results` cases in `score-submission.test.ts`) all pass clean. Fully verified working end-to-end by user against the spec's complete checklist: migration applied to the live Supabase project, RLS confirmed by direct test on all four new tables, and the full live click-through (adaptive generation after the diagnostic, mastery streak, hint-rung-heavy pass exclusion, reinforcement level-drop, escalation, company-registry continuity, auto-delivery) confirmed.
  - **Two ambiguities flagged and resolved with the user before writing code**, per `ai-workflow-rules.md` Section 4:
    1. Nothing in the codebase produced a `concept_tag` (the answer key and scoring pipeline only had generic field names like `gst`/`tds`, not accounting concepts). User confirmed: the LLM assigns `concept_tags` per answer-key entry from a new fixed vocabulary (`CONCEPT_TAGS` in `lib/schemas/exercise.ts` — 11 tags spanning the 6 voucher types plus gst/tds/bill-reference/narration/TB-tie-out), not a reuse of `scoring.ts`'s `SCORED_FIELDS`.
    2. No prior spec defined a numbered "module" for the UI's "Module 3 · Level 2" label. User confirmed: `module_number` is derived, not stored — count of concepts at `status: 'mastered'` plus 1 (`getModuleNumber` in `lib/db/queries/mastery.ts`). "Level" maps directly to the existing `difficulty_level` (L0-L4).
  - **Cross-boundary schema changes, flagged before making them** (same pattern as Unit 6's answer-key extension):
    - `lib/schemas/exercise.ts` (Unit 4's file): added `CONCEPT_TAGS`/`ConceptTag`, and `AnswerKeyEntrySchema` gained `concept_tags: z.array(z.enum(CONCEPT_TAGS)).min(1)` (non-empty — every transaction must be attributable to at least one concept).
    - `lib/schemas/scoring.ts` (Unit 6's file): `ScoringResultSchema` gained `concept_results: { concept_tag, result: 'pass' | 'fail' }[]`, computed deterministically in `score-submission.ts`'s new `computeConceptResults` (no LLM judgment, same determinism boundary as the rest of that file) — a transaction "passes" for its concept(s) only if every scored field diffed for that transaction is correct; a concept tagged on more than one transaction in an exercise fails overall if any occurrence fails.
    - `lib/llm/prompts/diagnostic-exercise.ts` (Unit 4's file): JSON Schema and system prompt updated so newly-generated diagnostics populate `concept_tags`. The JSON Schema itself was extracted into a new shared `lib/llm/prompts/exercise-json-schema.ts` so the diagnostic and adaptive prompts (below) can't drift out of sync with each other.
    - `lib/db/queries/exercises.ts` (Unit 4's file): `ExerciseKind` extended to `'diagnostic' | 'adaptive'`; added `getLatestExercise` (latest exercise of either kind — needed because the "current" exercise is no longer always the diagnostic). `app/(chat)/chat/actions.ts`'s `submitFiles` and `requestHint` switched from `getLatestDiagnosticExercise` to this new function; `confirmWalkthrough` still uses the diagnostic-specific fetch since it's fetching the diagnostic it just generated.
  - **Data model** (new migration `supabase/migrations/20260813150000_mastery_engine.sql`, not yet applied to the live project):
    - Alters `exercises`'s `kind` check constraint to add `'adaptive'`.
    - `concept_attempts` (append-only, RLS select-only — written only via service-role from the recompute step), `concept_mastery` (RLS select-only, no insert/update policy for `authenticated` — same pattern as `exercises.answer_key`/`scoring_results`, all writes go through the service-role client), `company_ledger_registry` (unique on `learner_id, ledger_name`), `company_transaction_log` — all four scoped `auth.uid() = learner_id`, matching every prior unit's RLS convention. **Not yet applied or RLS-tested against the live Supabase project.**
  - `lib/schemas/state-patch.ts` — new file, `StatePatchSchema` (`concept_mastery_deltas`, `escalation_changes`). Not an LLM-validated schema like the others (`mastery.ts` is pure deterministic logic, not an LLM call) — exists to keep the recompute step's output shape explicit and typed.
  - `lib/tutor/mastery.ts` — new file, pure functions only, no DB write (invariant 5): `recomputeMastery` (derives `concept_mastery` deltas + escalation flags from the full `concept_attempts` history — idempotent, confirmed by test), `checkReinforcement` (2-of-last-3-failed), `selectWeakConcept` (reinforcement-active concept first, then escalation-active, then lowest-status not-yet-mastered — returns `null` once everything is mastered, which Unit 13/14 will act on). `CLEAN_HINT_RUNG_THRESHOLD = 4` as a named constant per the spec's explicit instruction — a pass with average hint rung ≥4 doesn't count toward the mastery streak. Escalation activates on 3 total failures within a 5-attempt lookback window (not necessarily consecutive, per `project-overview.md`'s framing, distinct from reinforcement's stricter 2-of-3 window) — chose a bounded lookback so a learner who failed 3 times long ago and has since mastered the concept doesn't stay escalated forever; not explicitly specified, flagged as an assumption.
  - `lib/db/queries/mastery.ts` — new file: `insertConceptAttempts`, `getConceptAttempts` (full history, oldest-first), `getConceptMasteryMap`, `applyStatePatch` (the one sanctioned `concept_mastery` write path — upserts on `learner_id, concept_tag`, confirmed by grep that no other write path exists anywhere in the codebase), `getModuleNumber`.
  - `lib/db/queries/company.ts` — new file: `getCompanyLedgerRegistry`, `registerCompanyLedgers` (upsert with `ignoreDuplicates: true` — reusing an existing name on purpose shouldn't error), `getRecentCompanyTransactionLog` (bounded to the last 10 entries — `TRANSACTION_LOG_SLICE_SIZE` — so the generation prompt doesn't grow unboundedly as history lengthens), `appendCompanyTransactionLog`.
  - `lib/llm/prompts/adaptive-exercise.ts` — new file, `buildAdaptivePrompt`/`buildAdaptiveRetryPrompt`. System prompt includes: the target concept tag and an explicit instruction that the scenario must genuinely exercise it; the difficulty level; an escalation-mode block (only included when `escalation_active` — instructs slower pacing/more scaffolding, explicitly "more hand-holding, not harder," per the spec); and the full company-awareness block (ledger registry + recent transaction log, or a "first exercise, no history yet" message when both are empty) with an explicit instruction never to reintroduce an existing name with conflicting details.
  - `lib/tutor/generate-exercise.ts` — added `generateAdaptiveExercise`: fetches company context, calls the adaptive prompt with bounded 3-attempt retry (same pattern as `generateDiagnosticExercise`), persists via `insertExercise('adaptive', ...)`, then registers any new ledgers and appends the transaction summary to the company log — this ordering (persist first, then register) is what keeps the registry accurate for the _next_ call. `dropOneLevel` helper (floored at L0) applies the reinforcement level-drop.
  - `lib/llm/tracing.ts` — `CallType` extended with `'adaptive-generation'`, tagged with `targetConceptTag`/`reason` via `extraMetadata` (the same optional field Unit 8 added for hint rungs).
  - `lib/jobs/run-scoring.ts` (Unit 7's file) — two new steps added after `persist-scoring-result`: `recompute-mastery` (logs one `concept_attempts` row per concept this exercise covered, using the exercise's overall hint depth via `getHintDepthForExercise` — hints in this product are exercise-scoped, not concept-scoped, so this is a deliberate simplification; then re-derives and applies the full `concept_mastery` patch) and `generate-next-exercise` (picks a weak-concept target via `selectWeakConcept`, derives a base difficulty level one step above the just-scored exercise's level via `deriveBaseDifficultyLevel`, capped at L4, then calls `generateAdaptiveExercise` — which applies the reinforcement drop on top if applicable). If `selectWeakConcept` returns `null` (everything mastered), this step is a no-op — confirmed by code review that no AIA-transition/capstone logic exists yet, correctly deferred to Units 13/14. This satisfies the spec's "triggers automatically... the learner doesn't have to ask" requirement, same auto-delivery pattern as the Unit 4 diagnostic.
  - **Chat UI delivery** (`app/(chat)/chat/`): `actions.ts` gained `getNextExercise` (fetches the learner's latest exercise if it differs from the one just submitted against — the adaptive-generation job step has already run server-side by the time the submission's Realtime status flips to `'scored'`, so the fetch is synchronous from the client's perspective, no polling). `PendingSubmission.tsx` calls it immediately after successfully fetching scored feedback, and reports the new exercise upward via a new `onNextExercise` callback. `ChatShell.tsx`'s `handleNextExercise` replaces the active `exercise` state, resets the per-exercise `submissionMessages` timeline and `hasRequestedHint` state (a new exercise has its own independent hint-rung count, same isolation Unit 8 already guaranteed at the query level). `message.ts` gained an optional `progressLabel` field on `ChatMessage`; `MessageBubble.tsx` renders it as a small inline badge using only existing token styles (`bg-bg-canvas`/`text-text-secondary`), no new component — per the spec's explicit "no major new UI" instruction.
  - Dependencies: none new — built entirely on Units 4/6/7/8's existing LLM/Zod/Langfuse/Inngest infrastructure, per spec.
  - User confirmed live, full spec checklist:
    - [x] Apply `20260813150000_mastery_engine.sql` to the live Supabase project
    - [x] RLS direct test on all four new tables (`concept_attempts`, `concept_mastery`, `company_ledger_registry`, `company_transaction_log`)
    - [x] Live click-through: diagnostic scored → next exercise is adaptive, not the diagnostic again, and targets an actual weak concept from the diagnostic's results
    - [x] Simulate 3 consecutive clean passes on one concept in the live environment and confirm `concept_mastery.status` reaches `'mastered'`
    - [x] Confirm a rung-4/5-heavy pass does NOT advance the mastery streak, live (not just in the unit test)
    - [x] Simulate 2-of-3 failures on a concept and confirm the next exercise for it drops a difficulty level
    - [x] Simulate 3 failures and confirm `escalation_active: true` plus visibly more-scaffolded prompt content in the next generated exercise
    - [x] Generate 3-4 adaptive exercises in sequence and confirm no ledger/party name collision against `company_ledger_registry`
    - [x] Confirm `company_transaction_log` accumulates correctly across multiple exercises
    - [x] Langfuse trace check for `adaptive-generation` calls, tagged with target concept
    - [x] Confirm next-exercise generation is fully automatic in the live UI (learner never has to ask)
    - [x] `npm run build` passes with no TypeScript errors

- **Unit 10 — Source document generation** (spec: `context/specs/10-source-document-generation.md`), `npm run build` + `npm run lint` + `npm test` (Vitest, 40/40 passing, unchanged from Unit 9 — this unit's own new logic (document-name derivation, the PDF templates, the generation/render pipeline) is LLM-generation/rendering plumbing, not tested with a dedicated file, matching the established precedent that Units 4/6/8/9's own generation-call plumbing wasn't unit-tested either, only exercised live) all pass clean. Fully verified working end-to-end by user against the spec's complete checklist: migration applied to the live Supabase project, RLS confirmed by direct test, and live document generation/rendering confirmed for both `vendor_invoice` and `bank_statement`.
  - **Ambiguity flagged and resolved with the user before writing code**, per `ai-workflow-rules.md` Section 4: the spec says source documents are "driven by module/difficulty configuration," but no such config exists anywhere in the codebase — Unit 9 established that module number is _derived_ (mastered-concepts + 1), not a stored curriculum table, so there was nothing to hang a difficulty/module → "requires a document" rule on without inventing new structure the spec doesn't ask for. Asked the user, who confirmed: the LLM decides per transaction during exercise generation (not a hardcoded level threshold), and further confirmed the LLM also picks the document type (`vendor_invoice`/`bank_statement`) and count freely per exercise (zero or more), rather than being capped at one document per exercise.
  - **Cross-boundary schema change, flagged before making it** (same pattern as Units 6/9's answer-key extensions): `AnswerKeyEntrySchema` (`lib/schemas/exercise.ts`, Unit 4's file) gained `requires_source_document: boolean` and `source_document_type: SourceDocumentType | null` — the LLM's per-transaction decision, both fields present-and-explicit (never omitted), same discipline as this schema's other nullable fields. `lib/llm/prompts/exercise-json-schema.ts` (Unit 9's shared JSON Schema, used by both diagnostic and adaptive prompts) updated in the same change so the two never drift.
  - `lib/schemas/source-document.ts` — new file, Zod schemas for document _content only_, not layout: `VendorInvoiceContentSchema` (`vendorName`, `vendorGSTIN`, `invoiceNumber`, `invoiceDate`, `lineItems[]`, `taxBreakup` (raw CGST/SGST/IGST amounts as printed, not a classification), `totalAmount`) and `BankStatementContentSchema` (`accountHolderName`, `period`, `transactions[]` with `date`/`narration`/`debit`/`credit`/`balance`). `GeneratedSourceDocumentSchema` is a discriminated union on `doc_type` so a mismatched content/type pairing fails validation rather than silently coercing.
  - `lib/llm/prompts/source-document.ts` — new file, `buildSourceDocumentPrompt`/`buildSourceDocumentRetryPrompt`, one JSON Schema per `doc_type`. Grounds the document's figures in the specific answer-key entry it represents (amount, GST/TDS, bill reference) so a learner correctly reading the document arrives at exactly the posting the answer key expects. Carries an explicit, separately-named `CONTENT_BOUNDARY_INSTRUCTION` block: the document must show only raw commercial facts a real vendor/bank would print, and must never state or imply the accounting classification (e.g. never label a GST amount "IGST Payable" or say which ledger to post to) — the spec's explicit "keep this boundary in the prompt, not just assumed" instruction.
  - `lib/documents/generate-source-document.ts` — new file, `generateSourceDocument`: the new `source-document-generation` LLM call type, same bounded 3-attempt retry pattern as every other generation call in this codebase, validated against `GeneratedSourceDocumentSchema`, throws (never persists/renders unvalidated output) on exhaustion. `lib/llm/tracing.ts`'s `CallType` extended with `'source-document-generation'`, tagged via `extraMetadata` with `docType`/`transactionSequence`.
  - `lib/documents/templates/vendor-invoice.tsx` and `lib/documents/templates/bank-statement.tsx` — new files, `@react-pdf/renderer` components. Purely deterministic: same validated content object always produces the same rendered PDF, confirmed by inspection that neither file makes any LLM/network call — they only consume the already-validated `VendorInvoiceContent`/`BankStatementContent` props. Styled with the `ui-context.md` neutral-scale hex values directly (react-pdf has no access to the app's Tailwind/CSS-variable token system, so the light-mode hex values are hardcoded per style, documented inline).
  - `lib/documents/render-source-document.ts` — new file, `renderSourceDocumentPdf`: dispatches on `doc_type` to the matching template and calls `@react-pdf/renderer`'s `renderToBuffer`, returning a `Buffer`. The one deterministic seam between validated LLM content and PDF bytes.
  - `supabase/migrations/20260814120000_exercise_source_documents.sql` — new `exercise_source_documents` table (`id`, `exercise_id` references `exercises`, `doc_type` check-constrained to `'vendor_invoice' | 'bank_statement'`, `storage_path`, `structured_data` jsonb — learner-facing content, safe to store plainly per the spec, unlike `answer_key`; `created_at`). RLS: only a `select` policy, scoped via an `exists` subquery joining through `exercises.learner_id` (this table has no `learner_id` column of its own, per the spec's explicit design) — no `insert`/`update` policy for `authenticated`, all writes go through the service-role client, same pattern as `exercises.answer_key`. Private `exercise-documents` Storage bucket with a `select` policy scoped via `(storage.foldername(name))[1] = auth.uid()::text`, enforcing the spec's `exercise-documents/{learner_id}/{exercise_id}/{doc_id}.pdf` path convention, same discipline as the Unit 5 `submissions` bucket. **Not yet applied to the live Supabase project — the user needs to apply this migration before any of this unit's live checklist items can be verified.**
  - `lib/db/queries/source-documents.ts` — new file: `insertSourceDocument` (service-role write), `getSourceDocumentsForExercise` (fetches every document for an exercise, derives the client-facing `documentName` from `structured_data` — e.g. "Invoice — Parekh Integrated Services.pdf" — per the spec's card-label example), `getSignedSourceDocumentUrls` (resolves each document's `storage_path` to a time-limited signed URL, using the **authenticated** client rather than service-role — `exercise-documents`'s Storage select policy is scoped to `auth.uid()` via `storage.foldername`, so this call naturally enforces the same learner-scoping as every other Storage read in this codebase, rather than adding a separate application-level check; `SIGNED_URL_TTL_SECONDS = 3600`).
  - `lib/tutor/generate-exercise.ts` — added `generateAndAttachSourceDocuments` (private helper), called from both `generateDiagnosticExercise` and `generateAdaptiveExercise` immediately after `insertExercise`: filters the just-generated `answer_key.entries` down to ones flagged `requires_source_document: true`, and for each, calls `generateSourceDocument` → `renderSourceDocumentPdf` → uploads to `exercise-documents/{learnerId}/{exerciseId}/{docId}.pdf` → `insertSourceDocument`. Awaited by the caller — a document generation/render/upload failure propagates and fails the whole exercise-generation call rather than silently delivering an exercise whose promised document never arrives. `lib/llm/prompts/diagnostic-exercise.ts` (Unit 4's file) updated so the diagnostic explicitly always sets `requires_source_document: false` (the diagnostic is a fixed direct-entry template, per its existing spec) — only the adaptive path (`lib/llm/prompts/adaptive-exercise.ts`, Unit 9's file) actually instructs the LLM to use its judgment per transaction, per the user's confirmed design.
  - **Chat UI delivery** (`app/(chat)/chat/`): `message.ts` gained an optional `sourceDocuments` field on `ChatMessage` (only set on `kind: 'exercise'`), each entry carrying a signed `url`, never the raw `storage_path`. `DocumentCard.tsx` — new presentational component: file icon (inline SVG), document name, `bg-surface`/`radius-md` per the spec's design note, "View" action opening the signed URL in a new tab — a card, not an inline PDF preview, consistent with how a real chat product handles attachments. `MessageBubble.tsx` renders the card list below the scenario/content text, inside the same message bubble — never a separate message, per the spec. `actions.ts` gained a shared `getExerciseSourceDocuments` helper (fetch + resolve signed URLs) called from both `confirmWalkthrough` (initial diagnostic delivery) and `getNextExercise` (auto-delivered adaptive exercises); `page.tsx` resolves the same for the initial page-load exercise. `ChatShell.tsx`/`PendingSubmission.tsx` thread the resolved `sourceDocuments` array through `handleNextExercise`'s new parameter alongside the existing `hintDepth`/`moduleNumber`, and `ChatShell` holds it in its own `sourceDocuments` state, separate from `exercise` state, so a fresh exercise's documents replace the prior exercise's cleanly.
  - Dependency added: `@react-pdf/renderer` (first point it's actually needed, per the project's lazy-plumbing pattern — `architecture.md`'s stack table already named it as a Unit 10 dependency).
  - `architecture.md` updated in the same change: Section 2's folder listing gained `/lib/documents` (`generate-source-document.ts`, `render-source-document.ts`, `templates/`), and the PDF generation stack row confirms `@react-pdf/renderer` as the chosen library (over `pdf-lib`).
  - User confirmed live, full spec checklist:
    - [x] Apply `20260814120000_exercise_source_documents.sql` to the live Supabase project
    - [x] RLS direct test on `exercise_source_documents` (cross-learner select denial, joined through `exercises.learner_id`)
    - [x] Cross-learner Storage access test on the `exercise-documents` bucket, done directly (not assumed)
    - [x] Live click-through: an adaptive exercise whose answer key flags a transaction `requires_source_document: true` actually generates and attaches a PDF, for both `vendor_invoice` and `bank_statement`
    - [x] Spot-check a rendered invoice's total against the underlying transaction it represents (figures match `structured_data`/the answer key exactly)
    - [x] Manually confirmed no generated document states an accounting classification (no ledger name, voucher type, or tax-head label anywhere in the PDF)
    - [x] Confirmed regenerating a PDF from the same structured data produces the same layout (rendering is code-based, not LLM-based)
    - [x] Document card renders correctly in the chat message (icon, name, `bg-surface`/`radius-md`), in both light and dark mode, and the "View" action opens/downloads correctly
    - [x] Confirmed `answer_key`'s raw object never appears in any client-facing response related to document generation — only `structured_data` (via `getSourceDocumentsForExercise`) ever reaches the client
    - [x] `npm run build` passes with no TypeScript errors
    - [x] Confirmed no qualitative scoring, multi-part submission, or anomaly-seeding logic was accidentally introduced — this unit stayed scoped to document generation/rendering/delivery only (Unit 11 is separate)

- **Unit 2 manual verification** — user tested the core flow live and confirmed it works: sign-up (wrong-password error shown correctly), email confirmation via `/auth/callback`, landing on `/dashboard`, and log-in all fired successfully in the dev server logs. Still outstanding before Unit 2 can be marked fully done per `ai-workflow-rules.md` Section 7:
  - [x] Sign up with email + password → confirmation email flow → lands on `/dashboard`
  - [x] Log in with correct email + password → lands on `/dashboard`
  - [x] Log in with wrong password → inline error shown ("Invalid login credentials"), no crash
  - [ ] Refresh on `/dashboard` keeps session (cookie-based, no logout on reload)
  - [ ] Visiting `/dashboard` logged out → redirects to `/login`, never renders protected content
  - [ ] Logout button → returns to `/login`, `/dashboard` inaccessible until logging in again
  - [ ] No console errors across the full sign-up/login → dashboard → logout cycle (browser console, not just server logs)

## Next Up

- Unit 13 — AIA transition + AIA-assisted exercises (Navattic tour). Depends on Unit 9, Unit 12 (code-complete, pending live verification — see Unit 12 entry).
- Unit 14 — Capstone + diagnostic re-run + certificate. Depends on Unit 13, Unit 10, Unit 12.

## Open Questions

- None currently open.

## Architecture Decisions

- **Unit 12 (2026-08-17):** module-advancement rule confirmed as the spec's own stated assumption — a learner advances `module_progress.current_module` once every concept tagged to the current module (via the new `CONCEPT_TO_MODULE` map) is `'mastered'` with no active escalation. `context/specs/00-build.md` was checked first and does not resolve this either (same pattern as Unit 11's own flagged-assumption check) — confirmed directly with the user before writing any code, per the spec's explicit "confirm this against the original build spec before relying on it" instruction and `ai-workflow-rules.md` rule 14.
- **Unit 12 (2026-08-17):** the concept-to-module grouping (`CONCEPT_TO_MODULE` in `lib/schemas/exercise.ts`) is one concept per module, in `CONCEPT_TAGS` declaration order — user's choice when asked, over inventing a thematic grouping (e.g. bundling the 6 voucher-basics concepts into one module). No prior unit defined any such grouping; Unit 09's "module number" is a derived progress-label value (mastered-count + 1), a different concept from this unit's stored `module_progress.current_module`.
- **Unit 11 (2026-08-17):** the spec's own flagged open assumption — review-packet-in-chat vs. live-company export for the ledger-review exercise — is resolved as **review-packet-in-chat**, the spec's default build target. `context/specs/00-build.md` was checked and is silent on the mechanics, so it didn't resolve this either; confirmed directly with the user before writing any code, per the spec's explicit "confirm this against the original spec before building" instruction.
- **Unit 11 (2026-08-17):** `exercises.kind` extended to include `'explain'` and `'review'` (rather than reusing `'adaptive'` with a required-parts flag alone) — user's choice when asked, since `AnswerKeyEntrySchema`'s Tally-posting fields have no natural meaning for a review packet, and stretching that schema to cover a case it wasn't built for would be worse than adding two kind values with their own generation paths. A `'review'` exercise's answer-key equivalent is `ledger_review_items`, not `answer_key` (which persists an empty `entries` array for these rows). A follow-up question confirmed `'explain'` exercises ground their qualitative scoring in the exercise's own `answer_key` (reused, not a new hand-authored explanation-key field) — user's choice, since the answer key already carries what the explanation needs to be graded against.
- **Unit 11 (2026-08-17):** qualitative scoring is stored as a nullable `scoring_results.qualitative_score` column alongside the existing quantitative columns, not a separate parallel table — user's choice when the `NOT NULL` constraint on `weighted_score`/`tb_tie_out` turned out not to fit a review exercise's answer-key-less case. For a review exercise, `weighted_score`/`tb_tie_out` are persisted as `0`/`true` purely to satisfy the existing constraint, and `overall_result` is derived from `qualitative_score` alone; `combineOverallResult` (`lib/tutor/score-qualitative.ts`) takes the worse of quantitative/qualitative when both apply.
- **Unit 11 (2026-08-17):** real entries pulled into a review packet from `company_transaction_log` are always presented as clean (`is_anomaly: false`) — flagged as an assumption, not confirmed with the user, since this codebase has no "uncorrected past error" tracking on that table to draw a genuine anomaly from. The spec's "some genuinely fine, some — if an uncorrected past error exists — genuinely anomalous" is honored as written; there's just currently nothing that qualifies. Revisit if a later unit adds error tracking to `company_transaction_log`.
- **Unit 10 (2026-08-14):** the spec's "driven by module/difficulty configuration" trigger for source documents is implemented as an LLM per-transaction judgment call during exercise generation, not a hardcoded difficulty-level threshold or a new curriculum config table — user's explicit choice when asked, since Unit 9 already established that module number is derived rather than stored, and a new config table would be more structure than the spec actually calls for. The user also confirmed the LLM freely picks document type (`vendor_invoice`/`bank_statement`) and count (zero or more) per exercise, rather than being capped at one document per exercise.
- **Unit 9 (2026-08-13):** `concept_tag` vocabulary and source — user confirmed the LLM assigns `concept_tags` per answer-key entry from a new fixed vocabulary (`CONCEPT_TAGS` in `lib/schemas/exercise.ts`), rather than reusing `scoring.ts`'s generic `SCORED_FIELDS` (account/gst/tds/etc.) as a stand-in for accounting concepts. This is a cross-boundary extension of Unit 4's `exercise.ts` and Unit 6's `scoring.ts`, same pattern as Unit 6's own answer-key extension — flagged to and confirmed by the user before writing code.
- **Unit 9 (2026-08-13):** "module number" for the progress label is derived (count of mastered concepts + 1, `getModuleNumber`), not a stored/manually-advanced column — user confirmed, since no prior spec defines a concrete module-numbering scheme and inventing a concept→module grouping table would be more structure than currently specified.
- **Unit 9 (2026-08-13):** the "persistent vs. fresh Tally company per module" question blocking Unit 9 is resolved — user confirmed treating the spec's stated design constraint (`context/specs/09-mastery-engine-adaptive-generation.md` line 7: one single persistent Tally company for the learner's entire journey, confirmed, may change later) as the answer, rather than reopening it as a fresh decision. This is why exercise generation in this unit is company-aware (`company_ledger_registry`, `company_transaction_log`) — every new exercise must be generated with awareness of everything already posted in that one company.
- **Unit 7 (2026-08-13):** live client updates use Supabase Realtime (Postgres Changes on `submissions`/`scoring_results`), not Inngest's own realtime/streaming feature — the spec's explicit call, kept because it cleanly separates concerns already established in `architecture.md`: Inngest owns job durability, Supabase Realtime owns DB-change delivery to the client, and both ride the same RLS enforcement already in place rather than introducing a second authorization surface.
- **Unit 6 (2026-08-12):** `AnswerKeyEntrySchema` (Unit 4's `lib/schemas/exercise.ts`) extended with `voucher_type`, `gst_head`, `gst_rate`, `tds_section`, `tds_rate`, `tds_base`, `bill_reference`, `narration` — a cross-boundary touch into a prior unit's file, flagged to and confirmed by the user before making it, since the Unit 4 schema didn't carry the fields Unit 6's spec needs to diff against. The diagnostic exercise prompt was updated in the same change so newly-generated exercises populate these fields (nulled for L0's no-GST/TDS single-concept transactions).
- **Unit 6 (2026-08-12):** GST/TDS signal on the _parsed submission_ side (as opposed to the answer key) is inferred from ledger name text patterns in `score-submission.ts`, not extracted as structured fields by Unit 5's parser — user's choice when asked. Keeps Unit 5's XML parsing generic/structural; the accounting-domain interpretation of "which ledger is a GST/TDS line" lives in the scoring file, consistent with the spec's instruction to keep correctness logic deterministic and centralized in `score-submission.ts`.
- **Unit 6 (2026-08-12):** the AI Accountant's VA House Practices Rulebook referenced by `project-overview.md` goal 6 and the Unit 6 spec's "Rulebook grounding" doesn't exist as ingestible content anywhere in this codebase yet. A static placeholder grounding block lives in `lib/llm/prompts/coaching.ts` until real ingestion exists — consistent with this project's lazy-plumbing pattern (LLM/Zod/Langfuse in Unit 4, PDF lib deferred to Unit 10, job runtime deferred to Unit 7). Whichever unit eventually ingests the real Rulebook should replace this placeholder, not restructure the prompt.
- **Unit 5 (2026-08-12):** Vitest introduced (dev dependency) as the first automated test runner used in this project — `architecture.md`'s stack table already named it, but no unit had needed it until parsing/validity-gate logic existed. `vitest.config.ts` mirrors `tsconfig.json`'s `@/*` path alias. Tests are colocated per code-standards rule 22 (`daybook.test.ts` beside `daybook.ts`, etc.), run against the real sample XML files rather than synthetic-only fixtures.
- **Unit 5 (2026-08-12):** the two files a learner attaches (Day Book, Trial Balance) are disambiguated in the composer via two explicit labeled attach slots, not filename-sniffing — asked the user since the spec didn't specify; user chose explicit labeled slots.
- **Unit 4 (2026-08-12):** `lib/supabase/service-role.ts` introduced as the first use of the service-role Supabase client, invoked from a Server Action (`app/(chat)/chat/actions.ts`) rather than only an API route or background job as `architecture.md` Section 4 originally implied — that section's wording was broadened in the same change to explicitly include Server Actions. Chosen because `exercises.answer_key` needs a server-side writer and the `exercises` table intentionally has no `insert` RLS policy for `authenticated` (learners must never be able to write their own answer key).
- **Model choice for Unit 4:** `OPENROUTER_MODEL` defaulted to `openai/gpt-4o-mini` (2026-08-12), user's choice when asked — confirmed OpenRouter structured-output (`response_format: json_schema`) support. Can be swapped later via env var alone, no code change needed.
- **`ai-thinking` design token** (defined in `ui-context.md` but never added to `tailwind.config.ts`/`globals.css` in Unit 1) was added in Unit 4, the first unit to actually need it, rather than upfront in Unit 1 — consistent with the project's "introduce plumbing lazily, at first point of need" principle already applied to LLM/Zod/Langfuse.

- **Unit 2 auth method changed from Google OAuth + magic link to email + password** (2026-08-12), by explicit user request during implementation. Updated in the same change: `context/specs/02-auth.md`, `context/specs/00-build.md` (Unit 2 line), `context/project-overview.md` (sign-up step, Onboarding & Access feature list), `context/architecture.md` (auth stack row, Section 4 auth model). Reason given: avoided needing a working Google Cloud OAuth app (the user had pasted an email/password-style credential into the Google Client ID field, not a real OAuth client) — password auth needs no external provider setup, only Supabase's built-in Email provider. Google OAuth and magic link can be added back later as additional options without restructuring, since both routed through the same `/auth/callback` code-exchange pattern already in place.
- Build order and dependency graph fixed at 14 units (see `context/specs/00-build.md`). No Sentry, no Clerk in v1.
- Plumbing is introduced lazily, at first point of need, not upfront: LLM/Zod/Langfuse in Unit 4, PDF lib in Unit 10, job runtime (Inngest/Trigger.dev) in Unit 7, Navattic in Unit 13.
- Unit 6's scoring call starts as an inline blocking call and is retrofitted to a durable job in Unit 7, rather than building durability upfront.

## Session Notes

- Unit 5 (2026-08-12): the spec's real sample files (`DayBook.xml`, `TrialBal.xml`) weren't found by an initial targeted search of `context/` and the repo tree; asked the user, who said they were "already there" — a broader filesystem search found both at the project root (sibling to `package.json`), not documented anywhere in `context/`. Used directly as test fixtures rather than constructing synthetic ones. Confirmed by hex inspection: both are genuinely UTF-16LE with a `FF FE` BOM, matching the spec's claim.
- Unit 4 (2026-08-12): Langfuse is self-hosted at `langfuse.prod.korefi.ai` (set via `LANGFUSE_BASE_URL`), not the default `cloud.langfuse.com` — `.env.example` documents `LANGFUSE_BASE_URL` as a required override, not just an optional default. User confirmed the full spec verification checklist passed on first try, no fixes needed this round.

- Unit 1 built and verified end-to-end (2026-08-12). `create-next-app` defaults to Tailwind v4 (CSS-first `@theme` config); since the spec explicitly requires tokens in `tailwind.config.ts`, used Tailwind v4's `@config` directive to keep a classic JS/TS config file rather than downgrading to v3 (user's choice when asked).
- Next.js's `agentRules` dev feature auto-appends a block to `CLAUDE.md` on every `next dev` start; disabled via `agentRules: false` in `next.config.ts` to avoid unexpected drift in the user's project instructions file.
- Unit 2 (2026-08-12): the Supabase MCP connector ("Supabase VA") available in this environment is hard-wired to a pre-existing, unrelated project (`kxlrxqewcnwcstzvyrcr`) belonging to a different app (client/VA management — `clients`, `invoices`, `document_uploads`, etc.), not a fresh AIA Academy project. It also has 2 tables (`client_contacts`, `addition_charges`) with RLS disabled, unrelated to this build — flagged to user, not touched. User confirmed they'd already created a separate, correct `AIA Academy` Supabase project (`qshypptxkydplmyrxsou`) and pasted its URL + anon key directly since the MCP connector can't target it; `.env.local` was hand-updated to point there instead. No MCP tool access (list_tables, get_advisors, etc.) to the actual AIA Academy project during this session — only REST/auth via the anon key through the app code itself. Revisit whether a project-specific Supabase MCP connection should be set up before Unit 3, which needs `execute_sql`/migration tooling for the `learner_profile` table.
- User declined automated dev-server/browser verification for Unit 2 ("you dont test i will test maally") — will test manually across all cases and report results back. Don't proactively launch dev servers or drive the browser for auth verification going forward in this project; wait for the user's test report instead.
- During manual testing, "Continue with Google" correctly failed with `Unsupported provider: provider is not enabled` (Google provider wasn't turned on yet) — confirmed the app code path was working. While investigating, user attempted to fill Supabase's Google provider "Client IDs" field with an email/password-shaped credential instead of a real Google Cloud OAuth Client ID/Secret pair, which prompted the switch to email+password auth instead of debugging OAuth setup further.
- Hit a real bug after the email+password rewrite: `actions.ts` (a `'use server'` file) exported `initialAuthFormState`, a plain object constant, alongside the async Server Actions. Next.js requires `'use server'` files to export only async functions — non-function exports throw `A "use server" file can only export async functions, found object.` at runtime (not caught by `npm run build`, only surfaced when actually hitting `/login` in the dev server). Fixed by moving `AuthFormState`/`initialAuthFormState` into a new `app/(auth)/login/auth-form-state.ts` and importing from there in both `actions.ts` and `AuthForm.tsx`. Lesson: `'use server'` files need their state/types split into a separate plain module, not colocated even for small unit-local state.
- `proxy.ts` vs `middleware.ts`: user first asked to keep `middleware.ts` (declined the Next.js 16 codemod), later in the same session asked to "fix the migrate part" — confirmed via a clarifying question that this meant migrating to `proxy.ts` after all. Now on `proxy.ts` (function renamed `middleware` → `proxy`), deprecation warning gone. If asked again, check current state in the file first rather than assuming either direction.
- Also confirmed during this session: `npm run build`/`npm run lint` passing does not guarantee no runtime errors — the `'use server'` export bug and the stale-Turbopack-cache issue (`rm -rf .next` needed after significant file renames while `next dev` was running) both only surfaced by actually running the dev server. Static checks are necessary but not sufficient for this stack.

### 2026-09-02 (session 4) — Scorer fairness fixes surfaced by Garima's Level 2 preview

Previewing Garima's Level 2 exports (correct shape: 12 May vouchers, 69-row
ledger-wise TB, gate valid) against her patched key scored 74%/fail, but a
per-transaction diff showed her posting was largely right. Three scorer
defects in `lib/tutor/score-submission.ts` were penalising correct work and
would have hit every intern on generated (multi-leg) keys:

1. **GST expectation read from the wrong leg.** Generated keys carry
   `gst_head`/`tds_section` only on the tax leg; the party leg says null.
   `diffVoucher` used `expectedLegs[0]` for the whole transaction, so every
   correct GST posting was `GST_UNEXPECTED` (6 of 6 taxed transactions). Now
   the transaction's tax expectation is whichever leg states one.
2. **Annotated bill references never matched.** Keys store
   `"BR-205 (New Ref)"` / `"Against DT-114 (Partial)"`; `diffBillReference`
   compared the whole string, so a learner's correct `BR-205` allocation was
   `BILL_REFERENCE_WRONG` (7 false flags). Parentheticals and the `Against`
   prefix are stripped before comparison; genuinely wrong refs still fail.
3. **GST ledger naming penalised on the tax leg.** Tally/pack ledgers are
   plain `IGST`/`CGST`/`SGST`; keys say `Output IGST`/`Input CGST`. A 4-letter
   name can never clear the 5-char containment floor, so the tax leg was
   `ACCOUNT_WRONG`. `accountNamesMatch` now treats names sharing the same GST
   head token as a match (input/output side is still judged by `diffGst`).

Result on the real files: Garima 74% → 94% (remaining flags are genuine:
2 bank↔cash moves posted as Payment instead of Contra, `Petty Cash` ledger
instead of `Cash`, MS-331 posted as 49,999 + IGST 1, `INV-011`/`DT-115` refs
instead of `BR-205`/`DT-114`); Praveen 85% → 95%. Tie-out still false for
both because uncorrected April balances carry forward (Office Equipment,
Sales Returns netted into Sales, Bank Charges, Software Subscription) — by
design of the one-continuous-books model. Regression tests added under
"scorer fairness fixes from Garima Level 2".

### 2026-09-02 (session 5) — Garima Level 3 verified; multi-rate GST consolidation fix

Garima uploaded Level 2 (scored 95%/partial with the fixed scorer) and Level 3
(`explain`, June 2026, 12 tx) generated at 07:51 UTC. Verified against DB:
all 12 transactions balanced; till opened at -200 and Tx 1 is the forced
Contra withdrawal (cash never negative afterwards); 35 opening balances match
the netting of her diagnostic + Level 2 keys (tax ledgers excluded by design);
all 4 vendor invoices (MS-2201, DT-889, CW-771, VV-556) match the key totals,
tax heads and June dates; the bank statement is pinned to Blossom Retail Pvt
Ltd and its 3 lines match the key receipts/payment exactly.

One scoring risk found and fixed: Tx 7 (Mysore Decor, 9%+9% furniture and
6%+6% packing on one invoice) is stored as two CGST legs + two SGST legs, but
Tally shows ONE combined CGST/SGST line per voucher. The natural posting
scored 76% with two false ACCOUNT_WRONGs. `diffVoucherAgainstAnswerKey` now
consolidates expected legs and posted ledger entries by (account, side)
before leg matching; both consolidated and split postings score 100%, and
the CGST-twice/SGST-missing case is still caught. Real-file previews
unchanged (Garima L2 94%, Praveen L2 95%). Tests: 209 passing.

Cosmetic, not scored: the generated bank statement's running balance column
(1.25L → 1.27L) and its narration refs (N26050108…) do not match the key's
narration UTRs (UTR7788392…) or the true HDFC balance (~17.9L). Narration is
scored for presence only, so no learner impact; candidate for a later
statement-grounding pass.

### 2026-09-02 (session 6) — Praveen's two Level 2/3 complaints → two generator guardrails

1. **Bank statement must show what the key expects (invisible bill reference).**
   Praveen's Level 2 key demanded bill reference `KE/2026/018` (and
   `MA/2026/09`) on bank-backed transactions, but the statement lines only
   read "NEFT/…/KARNATAKA EMPORIUM/RCP" and the question text carried no
   number — the reference existed nowhere the learner could see, so his
   correct allocation against the open April invoices was
   BILL_REFERENCE_WRONG and the coaching quoted the invisible number back.
   New `checkBankStatementContent` in `lib/documents/generate-source-document.ts`
   (mirrors `checkVendorInvoiceContent`): every key transaction must map to
   exactly one statement line on the correct side (debit/credit derived from
   the bank leg's direction), for the exact amount, on the transaction's own
   date, whose narration contains the bill reference (annotations and the
   "Against" prefix stripped). Violations feed the existing retry loop. The
   statement prompt now states the reference-in-narration requirement.
2. **Scenario text duplicating the transaction list.** The chat renders
   scenario + structured transactions as a numbered list; Praveen's Level 3
   scenario prose also contained the 12 numbered items ("Post all twelve…"),
   so he saw them twice. New `stripDuplicateTransactionList` in
   `lib/tutor/generate-exercise.ts` removes numbered scenario lines that
   restate a transaction (prefix/equality match on normalised text), applied
   after validation and before documents/insert; the adaptive prompt now says
   the list lives ONLY in the `transactions` array.

Regression tests added for both (`checkBankStatementContent`,
`stripDuplicateTransactionList`). Praveen's already-scored Level 2 is left
as is (99%, two unfair bill-reference flags explained to him); both Level 3
statements were verified to carry their references, so no live exercise
needed patching.

Follow-up (same session): the new statement check's test caught an ordering
bug shared with the morning's scorer fix — bill-reference annotations were
split on commas BEFORE the parenthetical was stripped, so a key like
`KE/2026/018 (part payment, ₹30,000 balance outstanding)` shredded into
non-references. Both `billReferenceTokens` (documents) and
`diffBillReference` (scorer) now strip parentheticals first, then split.
Regression test added to the scorer suite.

### 2026-09-02 (session 7) — Carried-forward openings double-counted April (Praveen's "-35,200 vs -80,100")

Praveen reported his Level 3 said the till was at -35,200 while his Tally
showed Cash Cr 80,100 (+ a 25,000 petty-cash ledger = -55,100). His books
were right; the key was wrong. `getExpectedOpeningBalances` /
`getExpectedCashPosition` summed EVERY prior key's opening_balances +
entries, but a generated key's openings are already the cumulative position
(stamped from the same function), so April was counted twice: both Level 3
keys opened with HDFC at ~18.2L instead of ~9.5L, Sales at 51L instead of
26L, Garima's till at -200 instead of -20,100 (31 of 35/36 accounts wrong).
The 2026-09-02 (session 5) verification of those openings used the same
flawed netting and therefore passed — a wrong check, corrected here.

Fix: `netAnswerKeys` in `lib/db/queries/company.ts` — a key's non-empty
opening_balances RESET the running position before its entries apply; keys
without openings add on top. `cashPositionFromNet` / `openingBalancesFromNet`
shape the two consumers off the same net. Unit tests in `company.test.ts`.

Live data: `Downloads/patch-level3-openings.sql` (backup JSON alongside)
rewrites both Level 3 keys' opening_balances to the true post-Level-2
position, raises Transaction 1's withdrawal so the till actually turns
positive (Garima 10,000 → 30,000, closing 9,900; Praveen 50,000 → 70,000,
closing 11,400 after his 3,500 cash payment), corrects the "minus Rs …"
figure in the prose, and strips Praveen's duplicated inline list. To be run
by the owner before either uploads Level 3.

### 2026-09-02 (session 8) — "Stock items are optional" note on every exercise

Praveen asked whether Level 3's itemised invoices require stock items. The
evaluator scores ledgers only, so `lib/chat/exercise-content.ts` now composes
the exercise message (scenario + items + a fixed note: stock items optional,
accounting mode is fine, evaluation checks ledgers/amounts/GST/bill
references). Both message builders (`build-timeline.ts` server timeline and
`ChatShell.tsx` live append) use it, so the text cannot drift. Deterministic
UI text, not a prompt change — applies to every exercise including the pack.

### 2026-09-02 (session 9) — Opening figures in the prose are now code-written

Yeshas's Level 2 prose said "Rs 8,67,186 in HDFC Bank" for a carried-forward
balance of 8,66,116 (the model mistyped a digit; scoring never reads the
prose, but the learner does). Three deterministic layers in
`lib/tutor/generate-exercise.ts`: `checkOpeningFigures` (a rupee figure in a
sentence about cash/bank/till/opening that isn't the real cash or bank figure
feeds the combined retry message), `scrubOpeningFigureSentences` (drops any
such sentence that survives via the fallback path) and `stampOpeningPosition`
(appends "Opening position for this batch (system-computed from your
books): Cash-in-Hand Rs …; HDFC Bank — 1234 Rs …", with "(overdrawn)" when
negative). The prompt now tells the model not to quote the figures. Live
fix: `Downloads/patch-yeshas-level2-prose.sql` corrects his stored prose.

Praveen's Level 3 export previewed against his patched key: 12 June
vouchers, 60-row TB, gate valid, 98% partial — the one flag is his own
"Office Maintanece" ledger spelling; Cash closes at 11,400 exactly as the
key expects (petty cash merged).

### 2026-09-03 — Multi-part scoring job never advanced the learner (no Level 4 after an explain batch)

Praveen's Level 3 (explain kind: Day Book + Trial Balance + explanation) was
scored 98% by `wait-for-submission.ts`, but that job persisted the score and
returned. Only `run-scoring.ts` (two-file path) logged concept attempts,
recomputed mastery/module progress and generated the next exercise — so the
first learner through an explain batch got feedback and then nothing.

Fix: the post-scoring pipeline now lives in `lib/jobs/advance-learner.ts`
(`logAttemptsAndClassifyRectifications`, `recomputeMasteryAndModuleProgress`,
`generateNextExercise`, plus `deriveBaseDifficultyLevel` /
`describeRectification`) and both jobs call it inside their own steps.
`generateNextExercise` is idempotent on the scored submission's created_at:
if any exercise newer than that already exists for the learner it returns
'already-exists', so a rerun or manual re-trigger can never issue two
batches for one submission. The multi-part job also now feeds rectification
descriptions into coaching and records the Langfuse submission score, same
as the two-file job. Praveen's stranded Level 3 is advanced by a one-off run
of the same three helpers against his submission.

### 2026-09-03 — Praveen advanced to Level 4; "Bank Charges" counted as the bank

One-off run of the shared helpers for Praveen's Level 3 submission: attempts
logged (payment_voucher_basics STILL_FAILING → escalation), mastery
recomputed (sales_voucher_basics mastered; module 2), Level 4 generated —
a 4-payment July drill, which is the escalation path by design (single
concept, exact count), not a 10–12 batch. Verified: 39 openings all correct
(Cash 11,400, HDFC 8,08,176), balanced, cash never negative, no inline list.

Root cause of the "8,67,186" figure finally found: `BANK_ACCOUNT_PATTERN`
(/\bbank\b|hdfc/) matched the "Bank Charges" expense ledger, so the bank
position fed to the prompt and stamped in the prose was inflated by
1,070.34 (Yeshas 8,66,116 → 8,67,186; Praveen 8,09,246 for 8,08,176). The
model had copied our number faithfully — the session-9 note blaming a
mistyped digit was wrong. `isBankLedger` now excludes charge/commission/
interest/fee/penalty ledgers. Answer keys were never affected. Live fix for
Praveen's stamped line: `Downloads/patch-praveen-level4-prose.sql`.

### 2026-09-03 — Explain/review exercises now say they need a typed part

The exercise message never said an explain batch has a third, typed part;
the only hint was the composer placeholder. `formatExerciseContent` now
takes the exercise's requiredParts and appends a fixed "This level has THREE
parts…" note for explain_text / review_text exercises (code-written, not a
prompt instruction). Both message builders pass requiredParts. Tests: 236.

### 2026-09-03 — Settlements must reference bills that exist (open-bills guard)

Praveen's Level 4 Tx 1 said "full settlement of DT-2216 for 42,500" — no
such bill; Deccan Traders' real open bill is DT/334 for 69,620. Yeshas's
Level 2 Tx 7/8 settled BR/S/098 and CS/612, neither of which exists. Same
class as the KE/2026/018 defect: a learner cannot allocate against a bill
Tally has never seen.

Fix: `openBillsFromKeys` / `getOpenBills` (company.ts) derive bill-by-bill
state from the answer keys (raises less settlements per party+ref; only
positive balances are open). The adaptive prompt now carries an OPEN BILLS
block (the only bills a settlement may name, with balances, plus the
advance/New Ref rule), and `checkSettlementReferences` (generate-exercise.ts)
rejects — into the combined retry — any receipt/payment whose reference is
neither an open bill of that party nor a bill raised earlier in the batch,
an amount above the balance, or a "full settlement" that doesn't equal it.
Tests: 242. Live data: `Downloads/patch-settlement-refs.sql` (Praveen Tx 1
→ DT/334 69,620; Yeshas Tx 7 → INV-022 part payment accepting the printed
BR/S/098 too; Tx 8 reworded as an advance New Ref).

### 2026-09-03 — Company state in one read; bank statement built by code

`getCompanyState` (company.ts) now returns company name, ledger registry,
recent log, cash position, opening balances and open bills from ONE read of
the answer keys; the adaptive generator consumes that object for both the
prompt and every deterministic check, so a fact can no longer be handed to
the model and skipped by the checks (or vice versa).

The bank statement is no longer model-written. `lib/documents/build-bank-
statement.ts` builds it from the answer key: one line per bank-side leg in
date order, debit/credit from the leg's side, a running balance walked from
the company's real opening bank balance, and a bank-shaped reference
(NEFT/N<yymmdd><seq>/<PARTY>/<bill>, CASH DEPOSIT/CD…, CASH WITHDRAWAL/CW…)
generated once and written into both the statement line and the key's
narration (`applyBankReferences`). `prepareSourceDocuments` renders the
supplied content; the LLM statement path (`generateBankStatementDocument`)
is no longer called. Applies to adaptive/explain batches and the legacy
generated diagnostic. Verified: both PDF templates render the code-built
content. Tests: 246.

### 2026-09-03 — Day Book parser reads item-invoice (stock item) vouchers

Garima's Level 3 export used stock items on the four purchases. In that
mode Tally puts the Purchases leg inside each inventory line
(ALLINVENTORYENTRIES.LIST → ACCOUNTINGALLOCATIONS.LIST), not at voucher
level, so `parseDayBookXml` dropped it and every purchase scored a false
ACCOUNT_WRONG. Learners are told stock items are optional, so both modes
now parse: inventory-line accounting allocations are appended to the
voucher's ledger entries (INVENTORYENTRIES.LIST too). Unit test added.

### 2026-09-03 — Ledger names: same head, different wording

Praveen's Level 4 posted to his own ledgers ("Office Rent", "Electricity
Bill", "SALARY AC") where the key says "Rent", "Electricity Charges",
"Salaries"; whole-name matching scored three false ACCOUNT_WRONGs on
correct postings. `accountNamesMatch` now also accepts names whose
significant tokens are identical after dropping filler words (office,
bill, charges, a/c, account, expenses…) and plural endings — equality, not
overlap, so "Petty Cash" ≠ "Cash" and "Warehouse Rent" ≠ "Office Rent".
While there, a returns guard: a name with "return(s)" never matches one
without (the old containment rule let "Sales Returns" pass as "Sales" on
voucher legs). Previews: Praveen L4 83% → 100%; every other intern file
unchanged.

### 2026-09-03 — Review exercises disabled; admin script to regenerate a learner's next batch

Praveen's Level 4 scored 100% (partial on the April tie-out); mastery and
module progress updated through the shared pipeline; sales mastered. The
scheduler then produced his Level 5 as a `review` exercise (every 5th
batch) — the first one ever delivered — and it was not grounded: its "real
entries" came from company_transaction_log rows, which are whole-batch
summaries (one item listed ~60 ledgers), no anomalies existed because
anomaly_templates is unseeded, and the prose named "Deccan Traders &
Associates". `REVIEW_EXERCISES_ENABLED = false` in advance-learner.ts:
the review slot falls through to a normal adaptive batch until the packet
is rebuilt from real answer-key transactions with code-injected anomalies.

`scripts/advance-learner.ts` (npx tsx) regenerates a learner's next batch
via `generateNextExercise`; `--replace-latest` first deletes the newest
exercise only if it post-dates the last scored submission and has no
submissions (all dependents cascade). Used to replace Praveen's Level 5.

### 2026-09-03 — Party detection by voucher side; hard violations never fall back

Praveen's regenerated Level 5 settled DT-115 / SL-018 / HR-118 — April
bills already paid — with expense/asset ledgers as the "party". Cause: my
own `partyLegOf` took the first non-tax/non-bank leg, which on the pack's
expense-first purchases is the expense/asset, so the OPEN BILLS block told
the model "Office Equipment: DT-115 outstanding" and the settlement check
agreed. `partyLegOf(legs, voucherType)` now picks the party by side
(customer Dr on sales / Cr on receipts; supplier Cr on purchases / Dr on
payments), used by the open-bills derivation, the settlement check and the
statement builder. Praveen's real open bills are now 21 receivables/
payables with no expense heads. The generator's last-attempt fallback is
restricted to SOFT violations (composition, opening figure in prose); wrong
month, figures in doc-backed lines, single-leg entries, negative cash or an
invented settlement are never delivered — the step fails and retries.
Tests: 252. Praveen's Level 5 to be replaced again via the admin script.

### 2026-09-03 — Open bills: multi-bill settlements clear in order; party credits applied

Praveen flagged that his Level 5 Tx 1 (part payment against MS-B1) named a
bill already paid. The April key settles three bills with one payment
("MS-B1, MS-B2, MS-B3 (part)" for 4,50,000); `openBillsFromKeys` split that
evenly, leaving MS-B1 at 1,45,000 "open" when it was cleared. Settlements
naming several refs now clear them IN ORDER (remainder to the last), and a
party credit with no bill of its own (New Ref debit note, advance) is
applied to that party's open bills oldest-first — so listed balances add up
to the ledger balance the learner sees (Mumbai Suppliers: only MS-B3,
51,500). Live fix: `Downloads/patch-praveen-level5-tx1.sql` makes Tx 1 a
50,000 part payment against MS-B3.

### 2026-09-03 — Typo tolerance on long ledger names

Praveen's Level 3 coaching told him to "take another look at the ledger
account" for Office Maintenance; the only difference was the spelling
"Office Maintanece" (3 edits), which the 2-edit cap rejected. A senior
confirmed the entry was right. Names of 14+ characters now allow 3 edits;
different long party names stay apart (tests). The coaching prose over-read
a name mismatch as a classification error — a known limit of error-code-
only coaching; the fix removes the false flag at the source. Tests: 256.

### 2026-09-03 — Explanation typed with the files is now recorded; key refs filled from text

Garima sent her Level 3 explanation in the SAME message as the two XMLs.
`handleSend` only asked the text as a question when the exercise had no
typed part, and silently dropped it when it did — so the job waited the full
45-minute window and scored without it (98%, qualitative null). ChatShell
now calls `submitTextPart` right after a successful `submitFiles` on an
explain/review exercise (it joins the submission the upload opened), with a
tutor note if that fails. Her Level 4 generated correctly (July, 12 tx,
openings/statement/invoices verified).

Also: the model sometimes names a bill in the text but leaves
bill_reference null in the key (five purchases + a receipt in her Level 4).
`fillBillReferencesFromText` copies "bill X" / "against bill X" from the
description into the key before the checks run, so scoring, open-bills
tracking and the settlement check all see it. Live fix for her Level 4:
`Downloads/patch-garima-level4-refs.sql`. Tests: 259.

Praveen: Level 5 scored 100%; escalation cleared; five concepts mastered;
Level 6 (explain, L2, September) verified — openings, TDS purchase with
194J, code-built statement, MS/778 settlement against a real open bill.

### 2026-09-03 — TDS purchase invoices name the vendor; statement lines name the expense

Praveen's Level 6 legal-fee invoice (SL-551) was rendered with "TDS Payable
— u/s 194J" as the vendor and a total of 2,000: `deriveInvoiceFigures` took
the first credited non-GST leg as the party, and on a TDS purchase that is
the TDS leg. TDS legs are now excluded from party/base selection and the
printed total is the vendor's net plus the TDS withheld (the gross fee the
vendor actually bills). The code-built statement now names the expense
(BANK CHARGES, TDS PAYABLE…) instead of "PARTY" on payments with no
counterparty. Praveen's Level 6 to be regenerated via the admin script.

### 2026-09-03 — LLM client retries transient failures

Regenerating Praveen's Level 6 died on its only attempt with "OpenRouter
response contained no message content" (after the old exercise had been
deleted). `getStructuredCompletion` now retries an empty message, a 429/5xx
or a dropped connection up to 3 times with a short backoff; other 4xx and
invalid JSON still surface immediately.

### 2026-09-03 — Answer-key shape stated in the prompt; failed attempts dumpable

Regenerating Praveen's Level 6 failed three times with every transaction
single-legged. The prompt never actually said that answer_key.entries must
carry every voucher leg — multi-leg output had been habit, not instruction.
An ANSWER KEY SHAPE block now states it with examples (sale/purchase/TDS/
payment/receipt/contra), and `DEBUG_GENERATION=1` writes each rejected
attempt (output + violation) under the OS temp dir for inspection.

### 2026-09-03 — Bill reference read from any leg; Praveen Level 6 regenerated and verified

Praveen's regenerated Level 6 (explain, L2, September, 11 tx) verified:
openings, both TDS bills (gross fee, TDS, net vendor), invoices naming the
real vendors, code-built statement, part payments against real open bills.
The model placed each bill_reference on the party leg only; the scorer,
open-bills derivation, settlement check and statement builder all read
legs[0] and saw null. Every reader now takes the reference from whichever
leg carries it, `fillBillReferencesFromText` propagates it to all legs (and
also reads "bill ref X"), and `Downloads/patch-praveen-level6-refs.sql`
propagates it in his stored key. The earlier three single-leg attempts are
addressed by the ANSWER KEY SHAPE prompt block.

### 2026-09-03 — Validity gate rejects group-wise Trial Balances

Yeshas's May Trial Balance was a group-wise export (9 rows: Capital
Account, Current Liabilities, Sales Accounts…) and the gate accepted it —
the row floor was 3, so only an empty file failed. Every real ledger-wise
export of this company has 35+ rows; the floor is now 15, which rejects
every group-wise file seen with the existing "export ledger-level detail"
message. Gate test fixtures padded accordingly.

### 2026-09-03 — Party GST treatment is fixed by history; Yeshas Level 2/3 verified

Yeshas's Level 2 scored 95% (partial; narration and one GST slip) and his
Level 3 (explain, June, 12 tx) verified: openings, invoices, code-built
statement, settlements against real open bills (INV-016, INV-013, MS-B3).
One thing no guard covered: transaction 4 taxes Deccan Traders as
"Telangana" with IGST while three earlier batches taxed the same party
intra-state (CGST+SGST) — self-consistent within the batch, contradicting
the books. `partyTaxClassesFromKeys` now derives each known party's
treatment from the keys, the prompt carries a PARTY STATES block, and
`checkPartyTaxConsistency` rejects (hard) any sale/purchase that changes a
known party's treatment. His Level 3 is left as generated (invoice and key
agree; the learner posts what the invoice shows).

### 2026-09-03 — Night surface: landing frame, sign in / sign up, onboarding

The landing page and the whole auth shell moved to a scoped dark surface,
built from a Vesper.ai reference the user supplied as inspiration only:
structure and material language borrowed, every word, mark, claim and icon
rewritten as AIA Academy's. The product surfaces (dashboard, chat, progress)
are untouched and stay white — `.night` is a token block on a wrapper, not a
second global theme and not dark mode.

New: `Wordmark`/`SparkMark`, `Stats`, `landing-motion.ts` (one shared
entrance timeline), `MotionPreference`. Rewritten: `page.tsx` (three-row
single-viewport frame), `Navbar` (liquid-metal pills, phone menu),
`Hero` (bottom-anchored, masked two-line headline), `VideoBackdrop`,
`(auth)/layout.tsx`, `login/page.tsx`, `AuthForm` (both modes now carry
their own heading and copy), `onboarding/page.tsx`, `OnboardingForm`.

Three things the reference could not tell us, decided here:

- **The hero clip.** Superseded same day, see the entry below.
- **No invented numbers.** The reference closes on adoption stats
  ("4.2M+ workflows", "180+ teams"). There are none to quote, so the three
  stats state product mechanics from `project-overview.md` instead: voucher
  level scoring, the five-rung hint ladder, mastery at three clean runs
  above 90%.
- **Dead nav.** Benefits/Pricing/FAQ sections do not exist. The nav items and
  "See how it works" stay `<button>`s rather than `#anchors` that go nowhere.

Two real bugs found and fixed in the browser, not by reading:

- With the nav `display: none` on phones, grid auto-placement pulled the
  header CTA into the centre track and squeezed the wordmark until it
  wrapped to two lines. Every header child is now pinned with an explicit
  `col-start-*`.
- `backdrop-filter` authored in `globals.css` is silently dropped by the
  Tailwind v4 build (the rest of the same rule applies). All three frosted
  surfaces now use `backdrop-blur-*` utilities; noted in `code-standards.md`
  §28a and `ui-context.md` so it is not "fixed" back later.

Verified at 1512x860 (zero page scroll, glass blur 16px), at 375x812
(wordmark on one line, hero stacked, CTAs full-width, stats a column), the
phone menu (opens, blurs, closes on Escape with body scroll restored and
`aria-expanded` correct), and both auth modes. `tsc --noEmit` and `eslint`
clean; 265/266 tests pass, the one failure being the pre-existing
`tmp-verify/praveen.test.ts`, which reads an XML file from `Downloads` that
is not on this machine.

Left alone, flagged: `app/components/DashboardPreview.tsx` is now referenced
by nothing (it was already unmounted before this work) and
`app/components/ui/button.tsx` is no longer used by any night surface.

### 2026-09-03 — Gate date window follows the exercise month

The exercise timeline advances a month per batch and has outrun the wall
clock: Praveen's September Level 6 export (dated to 21-Sep-2026) was
rejected on 3-Sep-2026 as "dated in the future". The window now ends at the
later of today and the end of the latest month named in the exercise's
transactions; a voucher beyond that (wrong year) is still rejected.
Praveen's accidental text-only Level 6 submission (Enter pressed
mid-explanation) was deleted so he can resubmit cleanly.

### 2026-09-03 — Night surface uses the supplied CloudFront hero clip

Correction to the entry above. The night surface shipped with the old local
`/videos/hero-bg.*` clip (the pale "ledgers to AI city" illustration from the
white theme) because it was already in `public/`. The user's reference had
named a CloudFront URL for the hero video, and that is the clip the design
was actually drawn around: a near-black field with a soft grey particle
ribbon. `VideoBackdrop` now points at it directly (~9.5 MB, `Cache-Control:
immutable`, confirmed 200 from CloudFront). The local pair is left in
`public/videos` untouched, no longer referenced.

That changes the scrim decision. Against a dark clip the reference's "100%
opacity, no overlay" is correct, so the scrim is gone on landscape — verified
across the loop at 1512x860, the ribbon stays in the upper third and the
headline, lede and stats all sit on near-black.

It is **not** correct in portrait. `object-cover` on a 375x812 viewport zooms
the 16:9 clip far enough that the ribbon sweeps straight through the copy;
for part of the loop the lede and the italic "real client" were close to
invisible. `.night-scrim` now paints only below `lg`, bottom-weighted so the
top band of artwork still reads. Confirmed at 1512px its computed background
is `none`, and confirmed readable at 375x812 across several points in the
loop.

### 2026-09-03 — Matcher: a missing voucher no longer cascades

Garima's Level 4 export lacked transaction 7 (the Mumbai Suppliers payment).
`matchVouchersToTransactions` applied its positional fallback inside the
greedy pass, so the unmatched transaction 7 took voucher #7 positionally —
the true voucher of transaction 8 — and every later transaction misaligned
(preview 73% with five false voucher-type errors). The matcher is now two-
pass: evidence matches first for every transaction, positional fallback
only afterwards from the vouchers still unused. Her preview with the fix
shows just the missing voucher plus her genuine bill-reference slips. The
gate still rejects the 11-voucher file (12 expected) — she must post the
missing payment.

### 2026-09-04 — Scorer inherits account aliases across the learner's keys

Praveen's September (Level 6) result flagged ACCOUNT_WRONG on the
Legal & Professional Charges legs of MA/205 and SL/118. His ledgers are
"Legal Services AC" and "Professional Services" — the same names the April
pack accepted through its account_aliases. Generated keys carry no aliases,
so the same ledgers failed in September. New `lib/tutor/answer-key-aliases.ts`
(`inheritAccountAliases`) unions the aliases every key of the learner lists
per canonical account; `getExerciseAnswerKeyForScoring` applies it and both
scoring jobs (run-scoring, wait-for-submission) now load the key through it.
The TDS_MISSING flags on MA/205 and SL/118 stand (the question said 194J
applies; cumulative Sharma Legal fees for the year exceed the threshold).
April's SL-018 GST slip (Output heads on a purchase) WAS flagged in April,
grouped under "GST heads" in the coaching note.

### 2026-09-04 — Invoice line items follow the key legs (Garima Level 5)

Garima's Level 4 scored 97% (matches the pre-upload preview: two bill-ref
slips on the Karnataka Emporium pair, three thin narrations). Her generated
Level 5 (August, 12 tx) checks out on openings, open bills, party states,
cash feasibility and the bank statement, except the Mumbai Suppliers bill
MS-3102: the key expects Purchases 35,000 + Freight 2,000, the rendered
invoice prints 17,000 + 20,000 — same total, different split, so posting
from the document would score AMOUNT_WRONG twice. `deriveInvoiceFigures`
now exposes `baseLines` (one per debited expense leg); the prompt demands
one line per component; `alignLineItemsToLegs` rebuilds the lines from the
legs deterministically when the model's split differs; and
`checkVendorInvoiceContent` rejects a mismatched split. Live key patched to
the printed invoice via Downloads/patch-garima-level5-ms3102.sql (the PDF is
already rendered). Praveen's and Yeshas's newest invoices were checked the
same way: all consistent.

### 2026-09-04 — Concept rollup judges each concept on its own fields

Yeshas's June (Level 3) scored 98% with two engine flags (Deccan GST head,
one thin narration), yet the coaching note added "bill-by-bill referencing
still slipping" and "payment voucher basics uneven" — neither had an error.
Cause: `computeConceptResults` failed every concept tagged on a voucher when
ANY field of that voucher was wrong, so the narration slip on MS-B3 failed
payment_voucher_basics and bill_by_bill_referencing too, and the coach
narrated those concept failures. Now each concept is judged only on its own
fields (CONCEPT_FIELDS: narration → narration_discipline, bill_reference →
bill_by_bill_referencing, gst → gst_classification, tds →
tds_classification, account/dr_cr/amount/voucher_type → the voucher-basics
concepts). His generated Level 4 (July, 12 tx) passed every review check.

### 2026-09-04 — Service/expense invoices print a single line (Praveen MA/206)

Praveen's October pre-upload preview: 95%, gate valid. One flag traced to
the document: the Mehta & Associates invoice MA/206 printed two service
lines (consultation 10,000; audit review 5,000) against a key with one
15,000 Legal & Professional Charges leg, so posting line-by-line to two
ledgers scored AMOUNT_WRONG + ACCOUNT_WRONG. The 2026-09-04 multi-leg rule
already forces one line per leg when there are several legs; now a single
NON-goods expense leg also prints exactly one line (goods purchases keep
their stock lines). Prompt, `alignLineItemsToLegs` and
`checkVendorInvoiceContent` updated with tests. His other two flags are his
own: the same GST ledger picked twice (SGST twice on MA/206, CGST twice on
HR/101). No key patch: 95% passes and the split is arguable practice.

### 2026-09-04 — Leg pairing: account names claim entries before aliases

Yeshas's July (Level 4) recorded 96.4% with DR_CR_REVERSED + AMOUNT_WRONG on
SA-105 that the pre-upload preview (no alias inheritance) did not show. The
inherited pack alias "Advertising" for "Advertisement & Marketing" let the
expense leg claim the party entry "Signage Advertising" (containment match)
before the party leg was paired, so a correctly posted party scored as
reversed and wrong-amount, and the coaching note repeated both. Pairing in
`diffVoucherAgainstAnswerKey` is now two-pass: entries are claimed by
account name first, aliases only for legs still unmatched. His genuine
slips (Purchases instead of the expense ledger, Output instead of Input GST)
stand. Live row patched via Downloads/patch-yeshas-july-pairing.sql. His
generated Level 5 (August purchase drill, 3 tx) checks out.

### 2026-09-07 — Block re-submission of an already-scored exercise

- Yeshas uploaded his December explain drill twice eight minutes apart. The second upload landed after the first was scored but before the next batch was generated, so `getLatestExercise` still returned December, both were scored, two January batches were generated and the four concept attempts were written twice.
- `hasScoredSubmissionForExercise` (lib/db/queries/submissions.ts) + guard in both `submitFiles` and the text-part action (app/(chat)/chat/actions.ts): a scored exercise now refuses another submission with a message that the next batch is on its way. `invalid` (gate-rejected) submissions still allow re-upload.
- Data cleanup for Yeshas in Downloads/patch-yeshas-duplicate-jan.sql (orphan exercise 15c0b975 + duplicate attempts). Praveen Feb key patched separately (Suspense 12,000 → 5,000, Downloads/patch-praveen-feb-suspense.sql, applied).

### 2026-09-07 — Scorer: GST set-off journals and type-only bill references

- Praveen's February set-off (nine legs: Output CGST/SGST 6% and 9%, Output IGST, Input CGST/SGST/IGST, GST Payable) previewed DR_CR_REVERSED ×2 + GST_HEAD_WRONG although every leg was right. Two causes in `lib/tutor/score-submission.ts`:
  - Leg pairing let the lenient GST-head name match claim the wrong rate ledger first. Added pass 0: an entry whose normalised name equals the key account is paired before any lenient/alias matching.
  - `diffGst` enforced a single regime (CGST+SGST without IGST, or IGST alone). When the key's own legs span both regimes (a set-off), correct now means every head the key names is present.
- `diffBillReference`: a key reference that names only a type ("New Ref (advance)", no bill number) now accepts any allocation the learner created; a missing allocation is still BILL_REFERENCE_MISSING. Praveen's February #12 (suspense reclassified as a customer advance) used Tally's running number and was flagged.
- Regression tests appended to score-submission.test.ts. Praveen's February preview now 100%.

### 2026-09-07 — Timeline shift tooling (AI Accountant cannot take future-dated vouchers)

- Decision: move every learner's simulated timeline back two years (April 2026 → April 2024) so AI Accountant can sync their Tally companies. Platform side still to do: `BOOKS_BEGIN_YEAR` in generate-exercise.ts → 2024, learner_profiles.books_begin_date → 2024-04-01, SQL shift of dates in exercise briefs + source-document data, regenerate PDFs for the three open batches.
- `scripts/migrate-tally-books.ts`: takes a Tally "Export Masters" + "All Vouchers" (Data Interchange) pair, shifts every date tag by N years, strips GUID/REMOTEID/ALTERID so a fresh company mints its own, applies a per-learner config (ledger renames/merges, per-voucher relabel, group override, drop vouchers, replacement opening balances with opening bills), and writes import-ready masters + vouchers plus a check sheet (voucher count, per-ledger closing, Dr/Cr totals). Configs live in scripts/migration-configs/.
- Garima run (garima-2024.json): 181 → 179 vouchers (dropped her fake 1-Apr "OPENING BALANCE B/F" contra and a duplicate suspense journal), 100 → 60 ledgers (46 narration-named/duplicate ledgers merged), openings replaced with the pack's official 1-Apr trial balance incl. opening bills. Result balances: Dr = Cr 51,71,510. Her old books had a 17.63L opening difference and a credit cash balance; both gone.

### 2026-09-09 — Timeline moved to April 2024 (platform side)

- `lib/tutor/timeline.ts` now owns the anchor (`BOOKS_BEGIN_YEAR` 2024, month index, `BOOKS_BEGIN_DATE`, `BOOKS_BEGIN_LABEL`). generate-exercise.ts, the adaptive prompt (books-begin sentence and example dates), OnboardingForm's default date and the walkthrough step all read from it. Tests for exerciseMonthForModule/checkBatchMonth updated to 2024/2025.
- Data: Downloads/patch-timeline-shift-2024.sql sets the three interns' books_begin_date to 2024-04-01 and shifts every "DD-Mon-YYYY" date and "Month YYYY" phrase in exercises.scenario, exercises.answer_key and exercise_source_documents.structured_data back two years. Bill/invoice numbers that embed a year (DT/2027-01, KM/2026/045) are left alone on purpose — they are what the interns posted in Tally.
- `scripts/regenerate-source-document-pdfs.ts --learners <ids>` re-renders the PDFs of open exercises from the shifted structured_data and overwrites them in the exercise-documents bucket (deterministic render, no LLM). Run after the SQL, before the interns re-download.
- Tally side done with scripts/migrate-tally-books.ts (Garima with merges, Praveen plain; Yeshas re-dated by the user).

### 2026-09-09 — Bank statement PDFs carry account details and balances

- `lib/documents/bank-account-details.ts`: the company's bank account (from the pack's Company Master sheet) and `summarizeStatement` (opening balance derived from the first line's running balance, totals, closing). Both statement templates now print Account No, IFSC, branch, account type, an Opening Balance row and a summary block, with Indian number formatting throughout. AI Accountant could not read the old statement (no account number / opening balance — Praveen, 2026-09-09).
- Structured data and the scorer are untouched; only newly rendered PDFs change. Existing PDFs stay as they are unless re-rendered with scripts/regenerate-source-document-pdfs.ts.

### 2026-09-09 — Documents mode ("AIA mode")

- Unlock: `isDocumentsModeUnlocked` (lib/tutor/documents-mode.ts) once a learner has ≥ `DOCUMENTS_MODE_MASTERY_THRESHOLD` (3) mastered concepts; decided in advance-learner.ts at generation time, so it applies from the next batch generated after deploy. All three interns already qualify.
- In documents mode every transaction is delivered as paperwork. `applyDocumentsMode` runs after all validations/stamps and before the statement build: Purchase → vendor_invoice (existing LLM invoice pipeline), Sales → sales_invoice (code-built from the key; a Cash buyer makes it a cash memo), Contra/Receipt/Payment → bank_statement (existing code-built statement), everything else (journals, debit/credit notes) → one month_end_note sheet carrying the batch's own wording with figures. Brief lines are rewritten by code as dated pointers with no figures; a cover note is appended to the scenario. `checkMonthEndNoteDetails` in the retry loop rejects a journal line the model wrote without figures.
- New doc types `sales_invoice` and `month_end_note` (schemas, templates sales-invoice.tsx and month-end-notes.tsx, render dispatch, format counts, document names). Migration supabase/migrations/20260909120000_documents_mode_doc_types.sql widens the doc_type check — MUST be applied before deploying this code (also in Downloads as migration-documents-mode-doc-types.sql).
- Scoring, gate, mastery, submissions untouched. Prompt gets a documents-mode block that steers the text (pointers for sales/purchase/bank, full details for journals); code overrides the model's per-transaction document choices regardless.
- Known follow-ups: AI Accountant will name ledgers its own way — widen aliases after the first documents-mode uploads; sales invoice line items are one line per key leg ("Trading goods as per order"), not model-written item names.

### 2026-09-09 — AI Accountant setup popup (documents-mode onboarding)

- One-time modal in the chat (app/(chat)/chat/AiaOnboarding.tsx, steps in aia-onboarding-config.ts): intro, the setup video (https://youtu.be/myh5RShH6fM, embedded + YouTube link), "installed the connector?", "connected your company?", how each month works, scoring unchanged. Last step calls `confirmAiaOnboarding` (actions.ts) which stamps `learner_profile.aia_onboarding_completed_at` (migration 20260909130000_aia_onboarding.sql, also in Downloads as migration-aia-onboarding.sql).
- Shown when `isAiaOnboardingDue` (lib/tutor/documents-mode.ts): first-day walkthrough done, ≥3 mastered concepts, stamp null. Evaluated server-side in page.tsx on every load, so the three current interns get it on their next visit. Composer is disabled while it is open; no close button by design.
- Migration must be applied before deploy: the profile select now reads the new column.

### 2026-09-09 — Yeshas April (first documents-mode batch) figure patch

- Pre-check of the generated April batch found two figures that disagreed with the platform's own ledger: the Prepaid Software charge-off (8,000 vs a 3,000 balance) and the GST set-off (net 12,600 vs April's real 3,600). Data-only fix via `Downloads/patch-yeshas-april-figures.sql` (answer_key legs + month-end note text), PDF re-rendered with `scripts/regenerate-source-document-pdfs.ts`. No code change. Root cause is the generator computing set-offs without the ledger, which the deferred rebuild addresses.

### 2026-09-09 — Day Book parser: side from AMOUNT sign, not ISDEEMEDPOSITIVE

- Garima's March 2025 export keyed two TDS legs on the Dr side with a negative figure (Tally "negative debit"): `ISDEEMEDPOSITIVE=Yes`, `AMOUNT=+5000`. Tally posts that as a credit (the vouchers only balance that way), but `normalizeLedgerEntry` read the flag alone and scored the leg DR_CR_REVERSED. Now the sign decides whenever the amount is non-zero (negative = Dr, positive = Cr); the flag is only the fallback for a zero leg (lib/parsing/daybook.ts, regression test in daybook.test.ts). Re-ran the three interns' March files: Garima 94.7% → 95.2% with the false flag gone, Praveen 100% and Yeshas 98.8% unchanged.

### 2026-09-09 — Sales register CSV for AI Accountant (documents mode)

- AIA's sales screen accepts CSV/XLS only, so every documents-mode batch with a sale now also ships one `sales_register` document: a CSV of the month's sales invoices and cash memos (Invoice No, Invoice Date DD-MM-YYYY, Customer Name, Place of Supply, Invoice Type, Taxable Value, CGST, SGST, IGST, Total), UTF-8 with BOM, CRLF, all cells quoted. Built by code in `lib/documents/build-sales-register.ts` from the batch's SalesInvoiceContent inside `applyDocumentsMode` (`plan.salesRegister`), so it can never disagree with the invoice PDFs or the key. Column layout lives in one constant to match AIA's template once we have it.
- First non-PDF document: `SOURCE_DOCUMENT_FILE_FORMAT` + `renderSourceDocument()` (format-aware; `renderSourceDocumentPdf` throws for the register) drive the storage extension and content type in `prepareSourceDocuments`, the regen script and the convert script. Card name "Sales Register — April 2025.csv". Cover note and the AIA popup's monthly step mention it.
- Migration `20260909150000_sales_register_doc_type.sql` (Downloads: migration-sales-register-doc-type.sql) widens the doc_type check — apply before deploy. Applies from the next generated batch; open batches (Yeshas April) are unchanged by decision. Known gap: inter-state sales carry "Inter-state (IGST)" as place of supply, not a state name, because the brief names no state for those buyers.

### 2026-09-09 — Party directory: fixed vendor/customer addresses and GSTINs

- `lib/documents/party-directory.ts`: every party name maps to a fixed city/state (the pack's ~37 parties listed; unknown names read the city out of the name, else fall back by regime), a deterministic address and a GSTIN whose state code matches the state. `partyDetailsFor(name, interState)` never returns an address that contradicts the GST charged: a Karnataka party on an IGST invoice is moved out of state, and vice versa; a no-GST bill keeps the directory state.
- Vendor invoices: after the model's output passes the figure check, `stampVendorIdentity` overwrites `vendorGSTIN` with the directory value and adds `vendorAddress` (until now the model invented a different GSTIN per invoice and printed no address). All six vendor layouts print the address under the vendor name. Sales invoices carry `buyerAddress`/`buyerGSTIN` and a real state as place of supply (was "Inter-state (IGST)"); cash memos carry neither. The sales register gains a Customer GSTIN column.
- Schema fields are optional so documents stored before this still parse and re-render (without an address). Applies from the next generated batch. AI Accountant will see a new, stable GSTIN for vendors it already knows from earlier PDFs; expect one-time party matching there.

### 2026-09-09 — Opening-position line marked "for reference only"

- Garima read "Opening position for this batch (system-computed from your books)" as an instruction and posted adjustment entries every month to force her Tally Cash/Bank onto the platform's figures, drifting her books (Cash-in-Hand 7.78 lakh vs platform 6,140 by March 2025). The line (stampOpeningPosition, generate-exercise.ts) now says it is the platform's running balance from the correct postings, for reference only, and that nothing is to be posted to match it. Scoring never used these balances; an extra adjustment voucher in the month would fail the exact voucher-count gate for adaptive batches.

### 2026-09-09 — Trial Balance tie-out by movement, with backfill

- `evaluateTrialBalanceTieOut(trialBalance, answerKey, previousExport)` (score-submission.ts) replaces the closing-balance check. With the learner's previous scored Trial Balance as baseline, each expected account's MOVEMENT (this closing minus previous closing, exact rows plus unclaimed rows that embed the name, e.g. "Deccan Traders Debtor") is compared to the batch key's legs netted per account, whole-rupee tolerance; past drift cancels out. No baseline, or a collapsed group-level baseline (< 12 rows), falls back to the closing comparison (pack openings + legs). GST/TDS ledgers stay exempt. Result carries `tb_tie_out_mismatches` (account, off/missing, gap) — the coaching prompt names the ledger and the gap, never the expected figure.
- The `trial_balance_tie_out` concept now logs on every scored posting and passes only when the export ties out (and any tagged transactions were clean), so it can finally be mastered.
- Both scoring jobs load the previous scored Trial Balance (`loadPreviousTrialBalance` in advance-learner.ts, path via `getPreviousScoredTrialBalancePath`).
- `scripts/backfill-tie-out.ts --learners … [--apply]` re-evaluates every scored submission in order and rewrites only tb_tie_out, overall_result (re-combined with the stored explanation score) and the tie-out concept attempt (updated in place, or inserted dated at the original scoring time), then recomputes mastery. Per-voucher scores and feedback text untouched. Dry run 2026-09-09: Praveen 5 months → pass, Yeshas 5 → pass (one stays partial on the explanation), Garima 0 → her exports are group-level (no party ledgers), so every party reads as missing until she exports a ledger-wise Trial Balance.

### 2026-09-10 — Meeting follow-ups: narration retired, documents-only batches, GST amounts, vendor restamp

- **Narration is not scored.** `diffNarration` and its helpers are gone; no NARRATION_MISSING/WEAK is ever raised (the codes stay in the enum for stored results). `narration_discipline` is a retired concept (`RETIRED_CONCEPT_TAGS` / `ACTIVE_CONCEPT_TAGS` / `isRetiredConcept` in lib/schemas/exercise.ts): never logged as an attempt, never targeted, excluded from batch strengths, from `getModuleNumber`, from the documents-mode unlock count and from the progress page; `deriveNextModuleProgress` passes straight through its module. Existing `concept_mastery`/`concept_attempts` rows are left in place and filtered in code.
- **Documents only from 2 mastered concepts** (`DOCUMENTS_MODE_MASTERY_THRESHOLD` 3 → 2, same switch for the AIA popup). `applyDocumentsMode` now sets the scenario to one cover line ("April 2025: 9 documents attached, … Post every entry they contain…") and `documents_only: true`; the pointer transactions stay stored for scoring, coaching labels and the voucher count but `build-timeline.ts` and `ChatShell.tsx` render no transaction lines when `documentsOnly` is set (`ExerciseForLearner.documentsOnly`, from `scenario.documents_only`). The opening-position line is gone with the story.
- **GST amounts are checked**: on sales/purchase-side vouchers the posted total per head must equal the key's GST legs per head (whole rupee); a wrong figure with the right heads is `GST_RATE_WRONG` (was never raised). Journals are still judged on heads only. Input-vs-Output was already enforced since 2026-09-04 (`expectedGstSide`); Praveen's stored April file used Input ledgers, so nothing to fix there.
- **Vendor identities restamped** on the three open batches (`scripts/restamp-open-vendor-identities.ts --apply`, 9 invoices): GSTIN/address now come from the party directory and the PDFs were re-rendered. Historic batches keep their model-invented GSTINs (the audit found the same vendor with up to 8 different GSTINs and changing state codes).
- Weighted score denominator is now 9 (narration weight dropped from the total).

### 2026-09-10 — Checker: composite postings, extra vouchers, ledger set-up findings, judge limits, bank reference

- **Composite postings are accepted** (`resolveComposites` in score-submission.ts). After the one-to-one match and its diffs, every transaction still carrying an error is retried as a SPLIT (its voucher plus one unused voucher, or two unused vouchers) and as a COMBINED posting (paired with another erroneous transaction against one voucher). A candidate is accepted only when the net ledger effect equals the key account by account (exact names first, then the lenient match; GST/TDS leftovers tolerated because the pack key carries tax as metadata) and the rescored diffs carry fewer errors. Recorded in `composite_matches`. Yeshas's April TDS journals and Praveen's software JV now score as correct.
- **Extra vouchers are reported** (`unmatched_vouchers`: position, date, type, ledgers, amount, kind = blank / duplicate / reversal / extra). Blank and duplicate ones cost one standard weight each; extra and reversal ones are listed only. The gate now bounces blank vouchers (`blank_vouchers`), naming them.
- **Ledger set-up findings** (`lib/tutor/ledger-findings.ts`, `ledger_findings`, one standard weight each, once per submission): GST ledger with no Input/Output side (`GST_LEDGER_NO_SIDE`), more bank ledgers than the key's one bank (`SECOND_BANK_LEDGER`; any single bank ledger name is fine), two ledgers for one key party by lenient name or abbreviation skeleton (`DUPLICATE_PARTY_LEDGER`). Ledger-name matching moved to `lib/tutor/account-names.ts` (shared, no import cycle).
- **AI judge limited to naming and reference findings** (`isDismissable`): amount, GST, TDS, voucher-type, Dr/Cr and missing-voucher findings are never sent to it and a dismiss verdict on them is ignored.
- **Bank reference in narration**: when a key narration carries a statement-shaped reference (`Ref NEFT/N24042601/…`, `CASH DEPOSIT/CD…`), the voucher narration must contain the reference or its stamp; `NARRATION_MISSING` at one standard weight. Nothing else about narration is scored; `narration_discipline` stays retired.
- **Accruals ledger family**: Outstanding Expenses ≡ Accrued Expenses ≡ Accounts Payable ≡ Expenses Payable for name matching (Yeshas). Petty Cash stays distinct from Cash.
- Coaching signal carries `unmatchedVoucherDescriptions`, `ledgerFindingDescriptions`, `compositeDescriptions`; needs_work may now hold 6 areas. `rebuildScoringResult(diffs, tieOut, key, carried)` carries the submission-level facts through adjudication.
- Real-data check (interns' stored months): scores move by a few points either way (judge no longer excusing substance, ledger findings costing a point), two Yeshas splits and one Praveen combined posting recognised, no false duplicate-party flags after excluding generic/tax/bank accounts from party detection.

### 2026-09-10 — Books reconciliation in feedback

- `lib/tutor/books-reconciliation.ts`: after every scored posting, each ledger's closing balance in the export is compared with the correct books at that point (`expectedClosingBalances(keys, ordinal)`: balance-sheet ledgers cumulative via `netAnswerKeys`, profit-and-loss ledgers year to date since Tally restarts them each financial year, batches 0..11 / 12..23; parties are the accounts carrying bill references; GST/TDS and unclassifiable names skipped). Differences (`books_reconciliation`, same shape as tie-out mismatches, largest gap first) are feedback only: the coaching names the ledger and the gap, never the expected figure, or states in one line that every ledger agrees. Loaded per scoring job by `loadExpectedClosingBalances` (advance-learner.ts) and carried through adjudication.

### 2026-09-10 — Generator: rulebook-section concepts, ledger-computed month-end GST, hygiene checks, escalation floor

- **Nine rulebook-section concepts** added to `CONCEPT_TAGS` (customer_advance, supplier_advance, on_account_reference, multi_bill_settlement, tds_on_receipt, gst_set_off, gst_payment, rcm_and_late_fee, fixed_assets_depreciation). They are not_started for every learner, so `selectWeakConcept` targets them next in declaration order (the mandatory advances first). `masteryStreakTargetFor(tag)` keeps three consecutive clean passes for every concept and one for the once-only tier (`ONCE_ONLY_CONCEPT_TAGS`: RCM/late fee, fixed assets). `CONCEPT_FIELDS` (scorer) and `CONCEPT_TO_MODULE_DOC` (hint grounding) cover the new tags; modules 12–20 appear on /progress automatically.
- **Prompt**: `CONCEPT_BRIEFS` (house practice per concept, from the rulebook) pasted for the batch's target/strength/weakness concepts; answer-key shape examples for advances, receipts net of TDS, multi-bill and On Account; a hard rule never to write the GST set-off or GST payment. Escalation batches keep 8–10 transactions, half on the target (`MIN_ESCALATION_TRANSACTIONS` 8 in `checkBatchComposition`): the 3–4 entry batches came from the old 2–4 rule.
- **Month-end GST from the ledger** (`lib/tutor/month-end-journals.ts`): `gstPositionFromKeys` derives Output/Input per head and GST Payable from every key (pack metadata + generated legs, the true-up's derivation); `buildGstSetOff` utilises credit in the statutory order (IGST, then CGST/SGST against own head then IGST) and transfers the residual to GST Payable; `appendMonthEndJournals` drops any model-written set-off/payment, appends the set-off journal on the month's last day (text tells the learner to take the figures from their own GST ledgers) and, when `gst_payment` is in play and a payable exists, the payment of last month's liability (20th, or the 2nd for educational mode, amount stated). Applied in `generateAdaptiveExercise` after validation, before the opening stamp and documents mode.
- **Hygiene validators** (`lib/tutor/generation-checks.ts`, hard errors in the retry loop): bill numbers unique across every key (`checkBillNumberUniqueness` / `priorBillReferences`); GST legs equal base × rate, half per head intra-state, multi-rate invoices skipped (`checkGstArithmetic`); TDS thresholds on this year's running total per payee with the section inferred from the expense ledger (`checkTdsThresholds` / `tdsHistoryFromKeys`, rulebook 12.4: 194J 50,000, 194C 30,000 single or 1,00,000, 194I 2,40,000, 194H 15,000).
- Not built (parked per the meeting): reconciliation exercises, TDS filing/26AS and GSTR-3B figure exercises (need a compute exercise type).

### 2026-09-11 — Year-end true-up applied; March 2025 baselines replaced

- All three interns' books now equal the correct books at 31 March 2025 (true-up journals dated 31-03-2025, verified from their whole-year Day Books rebuilt ledger by ledger: Garima 0 differences, Yeshas 0 differences apart from c/f placement, Praveen 0 differences apart from the agreed Sales @12% / @18% split; Praveen's GST/TDS ledgers were left as they were because the tax position derived from his generated keys was inconsistent with their own non-tax ledgers).
- The Trial Balance object of each learner's March 2025 (ordinal 12) scored submission in the `submissions` bucket was replaced with the verified 31 March position (Yeshas: his ledger-wise export; Garima and Praveen: per-ledger Tally-shaped XML synthesised from the verified balances, parsed and checked with `parseTrialBalanceXml`), so the April movement tie-out (`getPreviousScoredTrialBalancePath` in `advance-learner.ts`) measures from the corrected books. Originals are backed up locally (Temp `baseline_backup_<learner>_<timestamp>.xml`). The storage CDN kept serving the old bytes for a few seconds after the upsert; the plain object URL was re-checked afterwards and returns the new file.
- Next: deploy c30a83e, 18492d1 and c8d2071 (no migration), then the interns upload April 2025. Garima must export the Trial Balance ledger-wise (F12 "Expand all levels in Detailed format" = Yes, then Alt+F5); her March file was group-level.

### 2026-09-11 — Pre-May audit: rulebook coverage and next-batch generation fixes

- Rulebook v0.2 and the nine module documents are embedded verbatim (`rulebook.ts`, `module-docs.ts`; verified line by line against the .docx sources). Coverage map reviewed (rulebook topic → generated / scored / grounding only). Grounding only today: rulebook 8 mismatch handling beyond advances, TDS and duplicates; 11 direct-expense-vs-creditor and the 5,000 materiality rule; 12.2/12.5 deposit and filing cadence; 13 GSTR-2B, §16(4), blocked credits; 14 reconciliations; 2 parent groups (not in the Day Book export); 3 narration (retired except the bank reference); 16 quality bar (code passes at 0.9, the rulebook says 95%).
- Generator fixes for the first batches with the new concepts: (1) `checkSettlementReferences` no longer rejects an Advance / New Ref / On Account allocation as "a bill that does not exist" — it rejected every customer_advance, supplier_advance and on_account_reference candidate, exhausting the retries and failing the generate-next-exercise step with no fallback. (2) `checkGstArithmetic` reads gst_rate the way live keys store it (per-head 9 on a CGST leg; the combined 18 is accepted too, `perHeadFraction`) — it assumed the combined rate and would have rejected every correct intra-state voucher; the prompt now states the convention. (3) The customer_advance brief credited the regular Output GST ledgers in the step-3 reversal journal; it now follows rulebook 9B (Dr Output GST on Advance / Cr customer Against Ref the invoice). (4) `isModelGstJournal` keeps reverse-charge journals (they touch both GST sides but are not the set-off). (5) `documents_only` is persisted by `insertExercise` (it was dropped, so documents-mode batches still rendered every entry line). (6) `checkVendorInvoiceContent` requires the printed invoice number to equal the key's bill reference. (7) `checkGstHeadMetadata`: gst_head must match the ledger the leg names (the invoice address and GSTIN derive from it). (8) `checkTdsArithmetic`: the TDS leg equals tds_base × tds_rate. (9) `checkSalesInvoicesBuildable` runs inside the retry loop (the sales-invoice builder used to throw after validation and kill the job). (10) `checkBatchMonth` rejects an undated line. (11) GSTINs carry the real Luhn mod-36 check digit (`gstinCheckDigit`; Tally's party master validates it). (12) Bank-statement narrations and pointer lines carry every bill of a multi-bill settlement. (13) The set-off wording no longer says "the month's" output GST.
- Scorer: `accountNamesMatch` treats TDS ledgers naming different known sections as different accounts (E06 was dead: "…194J" vs "…194C" sat inside the typo tolerance); GST on a receipt is judged output-side with figures (service advances, rulebook 9B step 1).
- Still open for later batches: RCM vendor invoices print a GSTIN for an unregistered supplier; gst_payment with nothing payable drops the model's payment and logs no attempt; On Account and multi-bill allocations are scored leniently (any one matching reference passes); 194J(a) 2% is not modelled; rulebook 11 materiality is neither generated nor scored.
- **Financial-year change in the tie-out** (same day, later): Tally restarts profit-and-loss ledgers on 1 April, so the first batch of a year (ordinal 12, 24, …) exported for the current year shows Sales, Purchases and expenses with the month's figures while the 31 March baseline carries the whole previous year (Garima's April: "Sales off by Rs 32,11,000", her 2024-25 total). `evaluateTrialBalanceTieOut` now takes `firstMonthOfFinancialYear` (both scoring jobs pass it from `loadExerciseOrdinal` / `isFirstMonthOfFinancialYear`): a profit-and-loss ledger's movement is accepted either from zero (current-year export) or against the baseline (whole-period export); balance-sheet ledgers carry on. `classifyLedger` moved to account-names.ts (shared with books-reconciliation.ts). Instruction to learners: export the Trial Balance for the current financial year to the month end (1-4-2025 to 30-4-2025 for April), ledger-wise.
- **Party detection corrected** (same day, later still): generated keys stamp the bill reference on every leg of a voucher, so "any leg with a reference is a party" made Sales, Purchases, Rent and the expense ledgers balance-sheet ledgers in both the tie-out and the books reconciliation (never restarted at the year change; every intern's April feedback carried "Sales off by the whole of 2024-25"). `partyAccountsOf` (account-names.ts) now takes the reference on the party side only (customer Dr on sales/debit note, Cr on receipt/credit note; supplier Cr on purchase, Dr on payment) and never a core profit-and-loss name. "Advertising" and "Advertisement" share a stem in the name matcher (Praveen's ledger).
- **Books reconciliation accepts either reading after the first year**: profit-and-loss ledgers carry an `alternative` (the figure since books began) from ordinal 12 on, and the smaller gap counts, so a learner whose export runs from the first day of the books (Praveen) is not told "Sales off by 38 lakh" every month.
- **Classifier and alias guards** (Garima's corrected April, pre-checked locally): "Bank Charges" / "Cash Discount" are profit-and-loss ledgers despite the bank/cash word (they restart at the year change); a returns ledger never takes its base ledger's name as an alias (an old key aliased Sales Returns as "Sales", which added the whole Sales figure to Sales Returns in the balance feedback). Her remaining tie-out gaps are her own: one purchase posted to item ledgers instead of Purchase, and Outstanding Expenses (and Prepaid Software) grouped under an expense group, so Tally reset them to zero on 1 April.

### 2026-09-11 — Self-contained Trial Balance tie-out (no stored baselines)

- The parser reads Tally's opening column (`DSPOPAMT/DSPOPAMTA` signed, or `DSPOPDRAMT/DSPOPCRAMT`) into optional `openingDebit`/`openingCredit` on each ledger row; a present-but-blank tag is zero, an absent tag leaves the fields undefined.
- `evaluateTrialBalanceTieOut` measures the month as closing minus opening from the same file whenever the export carries the opening column (`hasOpeningColumn`), ignoring any previous export and the financial-year flag; a ledger absent from the export is a nil movement. The previous-export comparison and the year-change logic remain for files without the column. Principle (owner, 2026-09-11): a learner who corrects an earlier month after feedback is measured on the current month alone, and the platform never hand-edits stored copies of their books again (the March true-up swap was the one-off exception; the planned April swap for Praveen was not applied).
- Tally's standard group rows (`TALLY_GROUP_NAMES`, e.g. "Sales Accounts" next to "SALES") are ignored by `rowsForAccount`, so a partially expanded export no longer double-counts a ledger.
- Learner instruction from May 2025: both exports for the month only (Day Book and Trial Balance 1-5-2025 to 31-5-2025), Trial Balance in Ledger-wise view (F5) with F12 "Show Opening Balance" = Yes. Praveen's April export had no opening column; Garima's and Yeshas's did. Real-data check: Garima's corrected April now fails only on her purchase posted to item ledgers; her Outstanding Expenses grouping (under an expense group) no longer breaks the tie-out but remains a rulebook parent-group error to fix.
- "Suspense A/c" removed from `TALLY_GROUP_NAMES`: learners name their suspense ledger like the group (Garima's "SUSPENSE AC"), and the correct books carry a balance on it; the filter had reported it as missing in her April feedback (feedback only, score unaffected).
- **One new rulebook topic every month** (owner, 2026-09-11): `selectBatchConcepts` adds the first never-attempted concept from `RULEBOOK_SECTION_CONCEPT_TAGS` (advances first) as a weakness once the learner has two mastered concepts, even while an escalation or reinforcement holds the primary target; it takes the last weakness slot. Before this, all three interns' May batches carried no advance because their Trial Balance / TDS escalations kept the target.
- **Month-only exports in the balance feedback** (Praveen's May): a Trial Balance exported for the month alone shows profit-and-loss ledgers with a blank opening and the month's figure as closing, and omits the ones that did not move. `ExpectedClosing.monthMovement` (the batch's own net per ledger) is a third accepted reading next to year-to-date and whole-period, and an absent profit-and-loss ledger with a nil month movement is not "missing".
- **Party rows are claimed first in the balance feedback**: rows matched by balance-sheet ledgers (the parties) are never lent to a profit-and-loss ledger, so an old key's alias "Advertising" for Advertisement & Marketing no longer reads Signage Advertising's balance as the expense ledger's (Praveen's May feedback).

### 2026-09-15 — Document numbers never taken from an advance reference

- **Defect**: a voucher that raises its own document while adjusting an advance carries both references ("ADV-C01 (Advance), INV-3001", "ADV-S01 (Advance), MS/990"), and every consumer took the first one. Praveen's live June 2025 batch printed ADV-C01 / ADV-C02 as sales invoice numbers and ADV-S01 as the Mumbai Suppliers bill number; open bills also kept the advances "open" and applied the advance money to the party's oldest bills instead of the invoice that adjusts it.
- **Fix** (one shared parser, lib/db/queries/company.ts): `parseBillReferences` classifies each reference as bill / against / advance / on_account (commas inside an annotation do not split; "Against Ref", "New Ref", "Agst Ref", "Advance" prefixes stripped) and `documentNumberOf` returns the document's own number. `splitBillReferences` and `normalizeBillReference` sit on top of it. Consumers switched: sales invoice / cash memo number, sales register, pointer lines (advance movements read "(Ref ADV-C01)", only settlements read "against bill"), vendor invoice prompt and content check, bill-number uniqueness (only a document's own numbers count; a Sales/Purchase naming references but no own number is a hard generation violation). `openBillsFromKeys` keeps advances per party and reference until the document that names them consumes them, and applies journals allocated against an open bill (9B advance-GST reversal, write-offs). A sale adjusting a GST-bearing (service) advance, in this or an earlier month (`applyDocumentsMode` now receives `priorKeys`), is described "Services as per agreement" instead of "Trading goods as per order". Generator prompt states the "advance first, own number after it" shape.
- **Verification**: regression test lib/tutor/advance-references.test.ts (red first: 10 of 11 failing); full suite 419/419, tsc, eslint clean. Replay of Praveen's real June key: INV-3001 / INV-3002 / MS/990 printed, the stored ADV-S01 bill is now rejected by the content check, open bills correct. Old-vs-new over all three interns' full histories: Garima and Yeshas zero differences; Praveen only the three bug cases and eight open-bill corrections (advance money moved off older bills back onto the invoices that adjust it); the new numbering rule would not have rejected any past batch.
- **Not changed**: Praveen's already-rendered June PDFs keep the wrong numbers until regenerated (production write, owner's call); interns were told the correct numbers.
- **Review hardening** (ecc code-reviewer: approve, no critical/high): a bare `ADV-` reference is an advance even without the "(Advance)" tag, so "ADV-C01, INV-3001 (New Ref)" is still numbered INV-3001; a Sales/Purchase naming two numbers of its own is a hard generation violation; journals allocated against open bills take the leg that owns the bills as the party (a write-off's expense leg came first and was mistaken for the party) and clear several bills in order. Re-verified over the three interns' histories: the new rules reject no past batch; beyond the advance cases, three open bills change and each was checked against its vouchers and is now right (Praveen INV-2231 20,000 bad-debt write-off; Garima KE-305 cleared by the 39,900 Suspense journal; Yeshas INV-051 5,000 Suspense journal). Suite 422/422, tsc, eslint clean.

### 2026-09-17 — Generator audit: dated tax rules, text vs key, least-cash GST set-off, dated cash walk

- **Tax rules table** (`lib/tutor/tax-rules.ts`, new, pure): TDS 194C/194J/194I/194H/206AA rates and thresholds per voucher date for FY 2024-25 and FY 2025-26 (Finance (No. 2) Act 2024: 194H 2% from 01-Oct-2024; Finance Act 2025 from 01-Apr-2025: 194J 50,000 a year, 194I 50,000 a month, 194H 20,000), thresholds strictly "exceeds"; GST slabs (40% from 22-Sep-2025), CGST = SGST = half, reverse-charge categories (advocate legal services, GTA optional, import of services). Citations in the file. The rulebook's 12.4 table quotes the FY 2025-26 194J figure; the checks follow the statute per year.
- **Generation checks** (`generation-checks.ts`): TDS rate must be the section rate for the payee and service, tds_base the expense excluding GST, the deduction rounded to the rupee; thresholds read the voucher's FY (the pack's April Hero Rentals 40,000/month rent now passes; 194I FY 2024-25 assumes a monthly lease, see ASSUMPTION in tax-rules.ts); Payment and Journal vouchers with TDS legs are checked. GST: unknown rate, CGST != SGST, IGST with CGST, multi-rate and any voucher carrying GST legs are checked. New hard checks: place of supply for every party from `partyIdentityFor`, reverse charge on legal services, every bill number and rupee figure in a line matches the key, own number on every credit sale/purchase/note, uniqueness across advances and notes with leading zeros ignored, date-shaped document numbers rejected, concept tags must match content. Settlement checks each reference, include notes and journals, and track batch balances.
- **Month-end journals**: RCM output never utilised (paid in cash via the payable), RCM input usable from the next set-off; least-cash Rule 88A utilisation (output CGST 100 + SGST 100 against IGST 100 + CGST 100 now pays 0); per-head payable ledgers when the company has them; a payment the bank cannot fund is appended and reported as `paymentShortfall`.
- **Pipeline** (`generate-exercise.ts`): shared `runGenerationChecks`; month-end journals and educational redating now run inside the retry loop (`finalizeBatch`), followed by a cash/bank walk in (date, sequence) order; the bank statement throws instead of printing a negative balance. The diagnostic fallback runs the same hard checks with retry (injected `complete`/`persist` deps).
- **Educational dates**: identifiers ("MS/12/06/2024", "Invoice No. 17 Jun 2024") are never redated; ordinal, month-first, ISO, dotted and 2-digit-year dates are recognised; the assertion covers scenario and narrations; generation requires DD-Mon-YYYY (`checkCanonicalDateFormat`). Prompt states the date format, the numbers already used and the FY's tax rules.
- **Backfill** `scripts/redate-educational-exercises.ts` written, not run (dry run by default, `--confirm` writes, scored exercises untouched; PDFs re-rendered afterwards with `regenerate-source-document-pdfs.ts`).
- **Pack flags** (not changed): #44 Sharma Legal charges GST forward (reverse charge); #71 Delivery Direct 40,000 freight without 194C TDS; #43 credit note has no number of its own; #99 set-off legs have gst_head null; #2 tagged journal_voucher_basics on a Purchase; #44/#58 tagged tds_classification with no TDS leg.
