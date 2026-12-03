import { inngest } from '@/lib/jobs/client';
import { createServiceRoleClient } from '@/lib/supabase/service-role';
import { getLearnerProfile } from '@/lib/db/queries/learner-profile';
import { getExerciseById, getExerciseAnswerKeyForScoring } from '@/lib/db/queries/exercises';
import { getSubmission, markSubmissionFailedIfOpen, updateSubmissionStatus } from '@/lib/db/queries/submissions';
import {
  logAttemptsAndClassifyRectifications,
  recomputeMasteryAndModuleProgress,
  openCorrectionRoundOrAdvance,
  recordNextMonthFailure,
  submissionIdFromFailureEvent,
  describeRectifications,
  loadPreviousTrialBalance,
  loadExpectedClosingBalances,
  loadOpenAdvanceReferences,
  loadExerciseOrdinal,
  isFirstMonthOfFinancialYear,
} from '@/lib/jobs/advance-learner';
import { evaluateBooksReconciliation } from '@/lib/tutor/books-reconciliation';
import { parseDayBookXml, DayBookParseError } from '@/lib/parsing/daybook';
import { parseTrialBalanceXml, TrialBalanceParseError } from '@/lib/parsing/trialbalance';
import { runValidityGate, type ValidityError } from '@/lib/tutor/submission-gate';
import { scoreSubmission, collectErrorCodes } from '@/lib/tutor/score-submission';
import { adjudicateScoringResult } from '@/lib/tutor/adjudicate-findings';
import { generateCoaching } from '@/lib/tutor/generate-coaching';
import { decideCorrection } from '@/lib/tutor/correction-round';
import { insertScoringResult } from '@/lib/db/queries/scoring-results';
import { recordSubmissionScore } from '@/lib/llm/tracing';

// Triggered by the submitFiles Server Action (lib/db/queries/submissions.ts's
// insertSubmission having already created the row with status: 'validating').
// Each step is independently retried by Inngest on failure without re-running
// completed steps — see architecture.md Section 5. No business logic is
// reimplemented here: parsing, the gate, scoring, and coaching are all
// imported from Units 05/06 as-is.
// singleton on submissionId (2026-09-16, review finding): submitFiles can
// join an already-open submission (getOpenSubmissionForExercise matches
// 'validating' and 'scoring') and re-send submission/uploaded with the SAME
// id, which would put two runs of this function on the same submission at
// once. Two concurrent runs both read "no exercise newer than this one"
// before either writes, and both generate a batch: the 2026-09-07 two-batch
// incident again, by a different route. They would also both push a
// correction hint, and determineNextRung counts hint rows, so the second
// would come out a step deeper than the round it belongs to.
//
// wait-for-submission has carried this guard since Unit 11 for the same
// reason; this function was simply never given one, because until correction
// rounds a second upload for a scored exercise was refused outright. 'skip'
// rather than 'cancel': the run already in flight is the one holding the
// scoring work, and a duplicate event carries nothing new.
export const runScoring = inngest.createFunction(
  {
    id: 'run-scoring',
    triggers: [{ event: 'submission/uploaded' }],
    singleton: { key: 'event.data.submissionId', mode: 'skip' },
    // Once retries are exhausted, release the submission (2026-09-16).
    // Without this, a crash after mark-scoring left it 'scoring' forever and
    // every re-send was refused. The update is guarded on status, so a failure
    // that happens after the score was already saved cannot undo it.
    onFailure: async ({ event }) => {
      const submissionId = submissionIdFromFailureEvent(event);
      if (submissionId) {
        const supabase = createServiceRoleClient();
        const moved = await markSubmissionFailedIfOpen(supabase, submissionId);
        // Not moved: the score was already saved, so the failure was in
        // the work after it (the next month). Say so (2026-09-30).
        if (!moved) await recordNextMonthFailure(supabase, submissionId);
      }
    },
  },
  async ({ event, step }) => {
    const submissionId: string = event.data.submissionId;

    const supabase = createServiceRoleClient();

    const { submission, exercise, profile } = await step.run('fetch-submission-and-exercise', async () => {
      const submission = await getSubmission(supabase, submissionId);
      if (!submission) {
        throw new Error(`Submission ${submissionId} not found.`);
      }

      const exercise = await getExerciseById(supabase, submission.exercise_id);
      if (!exercise) {
        throw new Error(`Exercise ${submission.exercise_id} not found.`);
      }

      const profile = await getLearnerProfile(supabase, submission.learner_id);
      if (!profile) {
        throw new Error(`Learner profile ${submission.learner_id} not found.`);
      }

      return { submission, exercise, profile };
    });

    const parsed = await step.run('parse-xml-files', async () => {
      // This job only ever runs for the original two-file exercise path
      // (submitFiles always populates both paths before sending
      // submission/uploaded — see that file's routing comment), so a null
      // here means the submission row is malformed, not a normal case to
      // handle gracefully.
      if (!submission.daybook_path || !submission.trialbalance_path) {
        throw new Error(`Submission ${submissionId} is missing a file path.`);
      }

      const [daybookDownload, trialbalanceDownload] = await Promise.all([
        supabase.storage.from('submissions').download(submission.daybook_path),
        supabase.storage.from('submissions').download(submission.trialbalance_path),
      ]);

      if (daybookDownload.error || !daybookDownload.data) {
        return { status: 'invalid' as const, errors: [{ code: 'parse_failed', message: 'The Day Book file could not be read.' }] };
      }
      if (trialbalanceDownload.error || !trialbalanceDownload.data) {
        return { status: 'invalid' as const, errors: [{ code: 'parse_failed', message: 'The Trial Balance file could not be read.' }] };
      }

      const daybookBuffer = Buffer.from(await daybookDownload.data.arrayBuffer());
      const trialbalanceBuffer = Buffer.from(await trialbalanceDownload.data.arrayBuffer());

      try {
        const dayBook = parseDayBookXml(daybookBuffer);
        const trialBalance = parseTrialBalanceXml(trialbalanceBuffer);
        return { status: 'parsed' as const, dayBook, trialBalance };
      } catch (error) {
        const message =
          error instanceof DayBookParseError || error instanceof TrialBalanceParseError
            ? error.message
            : 'One of the files could not be read.';
        return { status: 'invalid' as const, errors: [{ code: 'parse_failed', message }] };
      }
    });

    if (parsed.status === 'invalid') {
      await step.run('mark-invalid-parse-failure', async () => {
        await updateSubmissionStatus(supabase, submissionId, 'invalid', parsed.errors as ValidityError[]);
      });
      return { status: 'invalid', submissionId };
    }

    const gateResult = await step.run('run-validity-gate', async () => {
      return runValidityGate(parsed.dayBook, parsed.trialBalance, exercise, profile.books_begin_date);
    });

    if (gateResult.status === 'invalid') {
      await step.run('mark-invalid-gate-failure', async () => {
        await updateSubmissionStatus(supabase, submissionId, 'invalid', gateResult.errors);
      });
      return { status: 'invalid', submissionId };
    }

    await step.run('mark-scoring', async () => {
      await updateSubmissionStatus(supabase, submissionId, 'scoring', null);
    });

    const engineResult = await step.run('score-submission', async () => {
      const answerKey = await getExerciseAnswerKeyForScoring(supabase, exercise.id, submission.learner_id);
      if (!answerKey) {
        throw new Error(`Answer key for exercise ${exercise.id} not found.`);
      }
      // Movement-based tie-out (2026-09-09): measured against the learner's
      // previous scored Trial Balance.
      const previousTrialBalance = await loadPreviousTrialBalance(
        supabase,
        submission.learner_id,
        submission.created_at,
        exercise.id,
      );
      // April of a new financial year (2026-09-11): Tally restarts the
      // profit-and-loss ledgers, so their movement is measured from zero.
      const ordinal = await loadExerciseOrdinal(supabase, submission.learner_id, exercise.id);
      const result = scoreSubmission(parsed.dayBook, parsed.trialBalance, answerKey, {
        previousTrialBalance,
        firstMonthOfFinancialYear: isFirstMonthOfFinancialYear(ordinal),
        openAdvanceReferences: await loadOpenAdvanceReferences(supabase, submission.learner_id, exercise.id),
      });
      // Books reconciliation (2026-09-10): closing balances against the
      // correct books, feedback only.
      const expected = await loadExpectedClosingBalances(supabase, submission.learner_id, exercise.id);
      return { ...result, books_reconciliation: evaluateBooksReconciliation(parsed.trialBalance, expected).differences };
    });

    // Hybrid scoring (2026-08-20): the engine's findings are adjudicated by
    // the LLM judge — dismissed findings (acceptable practice variations)
    // flip to correct and the result is rebuilt. Fail-safe: on any
    // adjudication failure the engine's verdicts stand unchanged, so this
    // step can only relax, never invent findings.
    const scoringResult = await step.run('adjudicate-findings', async () => {
      const answerKey = await getExerciseAnswerKeyForScoring(supabase, exercise.id, submission.learner_id);
      if (!answerKey) {
        return engineResult;
      }
      return adjudicateScoringResult(submission.learner_id, parsed.dayBook, answerKey, engineResult);
    });

    // Concept attempts are logged (append-only, Unit 09) before coaching runs
    // so rectification.ts (Unit 12) can classify this exercise's just-logged
    // attempts against their immediately-prior history — coaching needs that
    // classification as input, so this step must precede generate-coaching,
    // ahead of where Unit 09 originally placed the equivalent logging.
    const rectifications = await step.run('log-attempts-and-classify-rectification', async () => {
      return logAttemptsAndClassifyRectifications(supabase, submission.learner_id, exercise.id, submissionId, scoringResult);
    });

    // What happens after this feedback (2026-09-16), decided BEFORE coaching
    // so the closing line is written from the real outcome. The same pure
    // rule, on the same inputs, that openCorrectionRoundOrAdvance applies
    // below. Pure and computed from memoized step results, so it is
    // deterministic across Inngest replays without a step of its own.
    const nextStep = decideCorrection({
      requiredParts: exercise.requiredParts,
      conceptResults: scoringResult.concept_results,
      currentRound: submission.correction_round,
    });

    const feedback = await step.run('generate-coaching', async () => {
      const answerKey = await getExerciseAnswerKeyForScoring(supabase, exercise.id, submission.learner_id);
      const batchOrdinal = await loadExerciseOrdinal(supabase, submission.learner_id, exercise.id);
      return generateCoaching(submission.learner_id, {
        overallResult: scoringResult.overall_result,
        scoringResult,
        qualitative: null,
        answerKey,
        rectifications: describeRectifications(rectifications),
        batchOrdinal,
        nextStep,
      });
    });

    await step.run('persist-scoring-result', async () => {
      const errorCodes = collectErrorCodes(scoringResult);
      await insertScoringResult(supabase, {
        submissionId,
        exerciseId: exercise.id,
        learnerId: submission.learner_id,
        scoringResult,
        errorCodes,
        qualitativeScore: null,
        overallResult: scoringResult.overall_result,
        feedback,
      });
      // 'scored' flips HERE, as soon as the feedback exists — the client
      // shows it immediately and then POLLS for the next exercise
      // (PendingSubmission.tsx), which is still generating below (batch +
      // source-document PDFs add 60s+; holding the feedback hostage to them
      // was the 3-minute wait observed live 2026-08-21).
      await updateSubmissionStatus(supabase, submissionId, 'scored', null);

      // Langfuse evals (2026-09-01): each scored submission becomes a set of
      // scores on a per-submission trace, so cost/model changes can be
      // correlated with learner outcomes. Fire-and-forget.
      recordSubmissionScore({
        learnerId: submission.learner_id,
        submissionId,
        weightedScore: scoringResult.weighted_score,
        overallResult: scoringResult.overall_result,
        tbTieOut: scoringResult.tb_tie_out,
      });
    });

    // Mastery + module-progress recompute (Unit 09 mastery, Unit 12 module
    // advancement): re-derives concept_mastery from the full concept_attempts
    // history (already logged above) via mastery.ts, then evaluates module
    // advancement on top of the freshly-applied mastery state via
    // module-progress.ts — both are the one sanctioned write path for their
    // respective tables, never written any other way (architecture.md
    // invariant 5).
    await step.run('recompute-mastery-and-module-progress', async () => {
      await recomputeMasteryAndModuleProgress(supabase, submission.learner_id);
    });

    // Correction round, or the next batch (2026-09-16). A batch with a
    // failing concept does not hand out a new exercise: it pushes the next
    // help step and waits for corrected exports. Only when nothing failed,
    // or the three rounds are used up, does the next batch generate — the
    // same auto-delivery as before, targeting whatever the learner is now
    // weakest at given the recompute step above.
    const correction = await step.run('open-correction-or-advance', async () => {
      return openCorrectionRoundOrAdvance(supabase, {
        learnerId: submission.learner_id,
        exercise,
        submissionCorrectionRound: submission.correction_round,
        submissionScoredAfter: submission.created_at,
        conceptResults: scoringResult.concept_results,
        licenseMode: profile.license_mode,
        tieOutMismatches: scoringResult.tb_tie_out_mismatches,
      });
    });

    return { status: 'scored', submissionId, correction };
  },
);


