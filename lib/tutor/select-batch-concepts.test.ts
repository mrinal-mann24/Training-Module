import { describe, expect, it } from 'vitest';
import { selectBatchConcepts } from './select-batch-concepts';
import type { ConceptAttempt, ConceptMastery } from '@/lib/db/queries/mastery';
import type { ConceptTag } from '@/lib/schemas/exercise';
import type { WeakConceptTarget } from '@/lib/tutor/mastery';

function target(conceptTag: ConceptTag, escalationActive = false): WeakConceptTarget {
  return { conceptTag, reason: 'not_started_or_developing', reinforcementActive: false, escalationActive };
}

function attempt(conceptTag: ConceptTag, result: 'pass' | 'fail', createdAt: string): ConceptAttempt {
  return {
    id: `${conceptTag}-${createdAt}`,
    learner_id: 'learner-1',
    exercise_id: 'ex-1',
    submission_id: `sub-${createdAt}`,
    concept_tag: conceptTag,
    result,
    hint_rungs_used: 0,
    created_at: createdAt,
  };
}

function mastery(
  conceptTag: ConceptTag,
  overrides: Partial<ConceptMastery> = {},
): [ConceptTag, ConceptMastery] {
  return [
    conceptTag,
    {
      learner_id: 'learner-1',
      concept_tag: conceptTag,
      status: 'developing',
      consecutive_clean_count: 0,
      last_attempt_result: null,
      escalation_active: false,
      updated_at: '2026-08-25T00:00:00Z',
      ...overrides,
    },
  ];
}

describe('selectBatchConcepts', () => {
  it('a fresh learner gets only the primary target as weakness, no strengths', () => {
    const plan = selectBatchConcepts(target('gst_classification'), [], new Map());
    expect(plan).toEqual({ strengths: [], weaknesses: ['gst_classification'] });
  });

  it('splits latest-fail concepts into weaknesses and clean/mastered into strengths', () => {
    const attempts = [
      attempt('tds_classification', 'fail', '2026-08-01'),
      attempt('bill_by_bill_referencing', 'pass', '2026-08-01'),
      attempt('narration_discipline', 'fail', '2026-08-02'),
    ];
    const masteryMap = new Map([
      mastery('bill_by_bill_referencing', { status: 'mastered' }),
      mastery('sales_voucher_basics', { consecutive_clean_count: 2 }),
    ]);
    const plan = selectBatchConcepts(target('gst_classification'), attempts, masteryMap);
    // narration_discipline is retired (2026-09-10): its old fail row is
    // ignored, so it never lands on the weakness side.
    expect(plan.weaknesses).toEqual(['gst_classification', 'tds_classification']);
    expect(plan.strengths).toEqual(['bill_by_bill_referencing', 'sales_voucher_basics']);
  });

  it('a later pass clears an earlier fail from the weakness side', () => {
    const attempts = [
      attempt('tds_classification', 'fail', '2026-08-01'),
      attempt('tds_classification', 'pass', '2026-08-02'),
    ];
    const plan = selectBatchConcepts(target('gst_classification'), attempts, new Map());
    expect(plan.weaknesses).toEqual(['gst_classification']);
  });

  it('caps both sides at 3 and never repeats a concept across sides', () => {
    const attempts = [
      attempt('tds_classification', 'fail', '2026-08-01'),
      attempt('narration_discipline', 'fail', '2026-08-01'),
      attempt('payment_voucher_basics', 'fail', '2026-08-01'),
      attempt('receipt_voucher_basics', 'fail', '2026-08-01'),
    ];
    const masteryMap = new Map([
      mastery('sales_voucher_basics', { status: 'mastered' }),
      mastery('purchase_voucher_basics', { status: 'mastered' }),
      mastery('journal_voucher_basics', { status: 'mastered' }),
      mastery('contra_voucher_basics', { status: 'mastered' }),
      // Also mastered-looking but already a weakness by latest fail: must not
      // appear as a strength.
      mastery('tds_classification', { consecutive_clean_count: 2 }),
    ]);
    const plan = selectBatchConcepts(target('gst_classification'), attempts, masteryMap);
    expect(plan.weaknesses).toHaveLength(3);
    expect(plan.strengths).toHaveLength(3);
    expect(plan.strengths).not.toContain('tds_classification');
    const overlap = plan.strengths.filter((tag) => plan.weaknesses.includes(tag));
    expect(overlap).toEqual([]);
  });

  it('excludes escalation-active concepts from strengths', () => {
    const masteryMap = new Map([
      mastery('sales_voucher_basics', { status: 'mastered', escalation_active: true }),
    ]);
    const plan = selectBatchConcepts(target('gst_classification'), [], masteryMap);
    expect(plan.strengths).toEqual([]);
  });
});

describe('one new rulebook topic every month (2026-09-11)', () => {
  const basics = new Map([
    mastery('sales_voucher_basics', { status: 'mastered' }),
    mastery('purchase_voucher_basics', { status: 'mastered' }),
    mastery('trial_balance_tie_out', { escalation_active: true }),
  ]);

  it('adds the first never-attempted rulebook concept even while an escalation holds the target', () => {
    const plan = selectBatchConcepts(target('trial_balance_tie_out', true), [attempt('trial_balance_tie_out', 'fail', '2026-09-01')], basics);
    expect(plan.weaknesses).toEqual(['trial_balance_tie_out', 'customer_advance']);
  });

  it('moves to the next rulebook concept once the first has been attempted, and takes the last weakness slot when full', () => {
    const attempts = [
      attempt('trial_balance_tie_out', 'fail', '2026-09-01'),
      attempt('journal_voucher_basics', 'fail', '2026-09-01'),
      attempt('bill_by_bill_referencing', 'fail', '2026-09-01'),
      attempt('customer_advance', 'pass', '2026-09-02'),
    ];
    const masteryMap = new Map([...basics, mastery('customer_advance', { consecutive_clean_count: 1 })]);
    const plan = selectBatchConcepts(target('trial_balance_tie_out', true), attempts, masteryMap);
    expect(plan.weaknesses).toEqual(['trial_balance_tie_out', 'bill_by_bill_referencing', 'supplier_advance']);
  });

  it('waits until the learner has two mastered concepts', () => {
    const plan = selectBatchConcepts(target('gst_classification'), [], new Map([mastery('sales_voucher_basics', { status: 'mastered' })]));
    expect(plan.weaknesses).toEqual(['gst_classification']);
  });
});

// Regression (2026-12-10, Prajwal). After 16 months he had 10 of 19 topics
// mastered. The two advances, on account, TDS on receipt, the GST set-off and
// the GST payment had each been given once or twice in his first week and
// never again: the target moves one topic at a time, and the new-topic slot
// only carries topics never attempted. He asked "how many more levels left?".
describe('unfinished topics come back every month (2026-12-10)', () => {
  const attemptIn = (exerciseId: string, conceptTag: ConceptTag, result: 'pass' | 'fail', createdAt: string): ConceptAttempt => ({
    ...attempt(conceptTag, result, createdAt),
    id: `${exerciseId}-${conceptTag}`,
    exercise_id: exerciseId,
  });
  // June gave the advances, July on account, August TDS on receipt; the
  // latest month (September) had only ordinary trading.
  const history = [
    attemptIn('june', 'customer_advance', 'pass', '2026-06-30'),
    attemptIn('june', 'supplier_advance', 'pass', '2026-06-30'),
    attemptIn('june', 'purchase_voucher_basics', 'pass', '2026-06-30'),
    attemptIn('july', 'on_account_reference', 'pass', '2026-07-31'),
    attemptIn('july', 'purchase_voucher_basics', 'pass', '2026-07-31'),
    attemptIn('august', 'tds_on_receipt', 'pass', '2026-08-31'),
    attemptIn('august', 'purchase_voucher_basics', 'pass', '2026-08-31'),
    attemptIn('september', 'purchase_voucher_basics', 'pass', '2026-09-30'),
    attemptIn('september', 'sales_voucher_basics', 'pass', '2026-09-30'),
  ];
  const state = new Map([
    mastery('sales_voucher_basics', { status: 'mastered' }),
    mastery('receipt_voucher_basics', { status: 'mastered' }),
    mastery('purchase_voucher_basics', { consecutive_clean_count: 1 }),
    mastery('customer_advance', { consecutive_clean_count: 1 }),
    mastery('supplier_advance', { consecutive_clean_count: 1 }),
    mastery('on_account_reference', { consecutive_clean_count: 1 }),
    mastery('tds_on_receipt', { consecutive_clean_count: 1 }),
    // Every rulebook topic has been met, so no new topic is waiting.
    mastery('multi_bill_settlement', { status: 'mastered' }),
    mastery('gst_set_off', { status: 'mastered' }),
    mastery('gst_payment', { status: 'mastered' }),
    mastery('rcm_and_late_fee', { status: 'mastered' }),
    mastery('fixed_assets_depreciation', { status: 'mastered' }),
  ]);

  it('fills the free weakness slots with the topics unseen the longest', () => {
    const plan = selectBatchConcepts(target('purchase_voucher_basics'), history, state);
    expect(plan.weaknesses).toEqual(['purchase_voucher_basics', 'customer_advance', 'supplier_advance']);
  });

  it('moves on to the next ones once those were in the latest month', () => {
    const next = [
      ...history,
      attemptIn('october', 'purchase_voucher_basics', 'pass', '2026-10-31'),
      attemptIn('october', 'customer_advance', 'pass', '2026-10-31'),
      attemptIn('october', 'supplier_advance', 'pass', '2026-10-31'),
    ];
    const plan = selectBatchConcepts(target('purchase_voucher_basics'), next, state);
    expect(plan.weaknesses).toEqual(['purchase_voucher_basics', 'on_account_reference', 'tds_on_receipt']);
  });

  it('never adds a mastered topic, and a topic failed last month keeps its place ahead of a returning one', () => {
    const withFail = [...history, attemptIn('september', 'bill_by_bill_referencing', 'fail', '2026-09-30')];
    const mastered = new Map([...state, mastery('customer_advance', { status: 'mastered' })]);
    const plan = selectBatchConcepts(target('purchase_voucher_basics'), withFail, mastered);
    expect(plan.weaknesses).toEqual(['purchase_voucher_basics', 'bill_by_bill_referencing', 'supplier_advance']);
  });

  it('brings the GST set-off and payment back on top of the three: the system writes them, they take no slot', () => {
    const withGst = [
      attemptIn('may', 'gst_set_off', 'pass', '2026-05-31'),
      attemptIn('may', 'gst_payment', 'pass', '2026-05-31'),
      ...history,
    ];
    const unfinishedGst = new Map([
      ...state,
      mastery('gst_set_off', { consecutive_clean_count: 1 }),
      mastery('gst_payment', { consecutive_clean_count: 1 }),
    ]);
    const plan = selectBatchConcepts(target('purchase_voucher_basics'), withGst, unfinishedGst);
    expect(plan.weaknesses).toEqual(['purchase_voucher_basics', 'gst_set_off', 'gst_payment', 'customer_advance', 'supplier_advance']);
  });

  it('gives the set-off with an unfinished payment even when the set-off is mastered: no set-off, nothing to pay', () => {
    const withGst = [attemptIn('may', 'gst_set_off', 'pass', '2026-05-31'), attemptIn('may', 'gst_payment', 'pass', '2026-05-31'), ...history];
    const paymentOnly = new Map([...state, mastery('gst_payment', { consecutive_clean_count: 1 })]);
    const plan = selectBatchConcepts(target('purchase_voucher_basics'), withGst, paymentOnly);
    expect(plan.weaknesses).toContain('gst_payment');
    expect(plan.weaknesses).toContain('gst_set_off');
    expect(plan.strengths).not.toContain('gst_set_off');
  });

  it('changes nothing for a learner with nothing unfinished outside the latest month', () => {
    const latestOnly = history.filter((item) => item.exercise_id === 'september');
    const plan = selectBatchConcepts(target('purchase_voucher_basics'), latestOnly, state);
    expect(plan.weaknesses).toEqual(['purchase_voucher_basics']);
  });
});
