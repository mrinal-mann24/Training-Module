import { z } from 'zod';
import { SOURCE_DOCUMENT_TYPES } from '@/lib/schemas/source-document';

export const EXERCISE_VARIANTS = ['A', 'B'] as const;
export type ExerciseVariant = (typeof EXERCISE_VARIANTS)[number];

// Unit 11: 'explain' is a direct-entry exercise (same Tally posting +
// answer_key as diagnostic/adaptive) plus a free-text explanation part.
// 'review' has no Tally posting at all — its answer-key equivalent is
// ledger_review_items, not answer_key (see GeneratedReviewExerciseSchema
// below), so a 'review' exercise's answer_key.entries is always empty.
export const EXERCISE_KINDS = ['diagnostic', 'adaptive', 'explain', 'review'] as const;
export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

export const SUBMISSION_PART_TYPES = ['daybook_xml', 'trialbalance_xml', 'explain_text', 'review_text'] as const;
export type SubmissionPartType = (typeof SUBMISSION_PART_TYPES)[number];
// The two parts a learner types rather than uploads.
export type TextPartType = Extract<SubmissionPartType, 'explain_text' | 'review_text'>;

// Which submission_parts a submission for each exercise kind must have
// before it's "complete" (submission-parts.ts). Set on exercises.required_parts
// at generation time. Direct-entry exercises (diagnostic/adaptive) keep the
// original two-file requirement, unchanged from Units 05-07 — they're never
// routed through the wait-for-submission job (lib/jobs/wait-for-submission.ts
// only triggers for exercises with more than one required part).
export const REQUIRED_PARTS_BY_KIND: Record<ExerciseKind, readonly SubmissionPartType[]> = {
  diagnostic: ['daybook_xml', 'trialbalance_xml'],
  adaptive: ['daybook_xml', 'trialbalance_xml'],
  explain: ['daybook_xml', 'trialbalance_xml', 'explain_text'],
  review: ['review_text'],
};

export const EXERCISE_DIFFICULTY_LEVELS = ['L0', 'L1', 'L2', 'L3', 'L4'] as const;
export type ExerciseDifficultyLevel = (typeof EXERCISE_DIFFICULTY_LEVELS)[number];

// Fixed vocabulary of accounting concepts this product teaches, per
// project-overview.md's Tally-only module sequence (0-12). Unit 09 needs a
// real "concept," not the generic scored field names in scoring.ts (account,
// gst, tds, etc.) — the LLM tags each answer-key entry with the concept it's
// actually drilling, and score-submission.ts rolls per-entry correctness up
// to a per-concept result for concept_attempts. Extend this list only when a
// later unit's spec introduces a new concept area — do not build ahead.
export const CONCEPT_TAGS = [
  'sales_voucher_basics',
  'purchase_voucher_basics',
  'payment_voucher_basics',
  'receipt_voucher_basics',
  'contra_voucher_basics',
  'journal_voucher_basics',
  'gst_classification',
  'tds_classification',
  'bill_by_bill_referencing',
  'narration_discipline',
  'trial_balance_tie_out',
  // Rulebook-section concepts (2026-09-10 meeting): the topics the interns
  // named as never tested, each its own concept so it cannot pass inside a
  // broad tag. Three clean instances for a pass, like every concept.
  'customer_advance',
  'supplier_advance',
  'on_account_reference',
  'multi_bill_settlement',
  'tds_on_receipt',
  'gst_set_off',
  'gst_payment',
  // Once-only tier: one clean instance is enough.
  'rcm_and_late_fee',
  'fixed_assets_depreciation',
] as const;
export type ConceptTag = (typeof CONCEPT_TAGS)[number];

// Mastery streak per concept (2026-09-10): three consecutive clean passes
// for every concept, except the once-only tier the meeting settled on.
export const DEFAULT_MASTERY_STREAK_TARGET = 3;
export const ONCE_ONLY_CONCEPT_TAGS = ['rcm_and_late_fee', 'fixed_assets_depreciation'] as const satisfies readonly ConceptTag[];
export function masteryStreakTargetFor(tag: string): number {
  return (ONCE_ONLY_CONCEPT_TAGS as readonly string[]).includes(tag) ? 1 : DEFAULT_MASTERY_STREAK_TARGET;
}

// Retired concepts (2026-09-10): narration is no longer scored, so
// narration_discipline is never assessed, targeted, counted towards module
// numbers or documents-mode unlock, or shown on the progress page. The tag
// stays in CONCEPT_TAGS because stored answer keys and concept_attempts
// rows still carry it; every live path filters through ACTIVE_CONCEPT_TAGS.
export const RETIRED_CONCEPT_TAGS = ['narration_discipline'] as const satisfies readonly ConceptTag[];
export const ACTIVE_CONCEPT_TAGS = CONCEPT_TAGS.filter(
  (tag): tag is Exclude<ConceptTag, (typeof RETIRED_CONCEPT_TAGS)[number]> => !(RETIRED_CONCEPT_TAGS as readonly string[]).includes(tag),
);
// The rulebook-section concepts (2026-09-10), in the order they are
// introduced. One of them rides along in every batch of a learner who has
// the basics (select-batch-concepts.ts), so they arrive month by month even
// while an escalation or reinforcement holds the primary target.
export const RULEBOOK_SECTION_CONCEPT_TAGS = [
  'customer_advance',
  'supplier_advance',
  'on_account_reference',
  'multi_bill_settlement',
  'tds_on_receipt',
  'gst_set_off',
  'gst_payment',
  'rcm_and_late_fee',
  'fixed_assets_depreciation',
] as const satisfies readonly ConceptTag[];

// Concepts whose entries the system writes itself at month end
// (lib/tutor/month-end-journals.ts), with figures from the ledger. The model
// is told to plan no event for them, so no rule may ask it for a number of
// them (2026-12-08: a month whose only weaknesses were these two could never
// be generated).
export const SYSTEM_BUILT_CONCEPT_TAGS = ['gst_set_off', 'gst_payment'] as const satisfies readonly ConceptTag[];
export function plannableConcepts(tags: readonly ConceptTag[]): ConceptTag[] {
  return tags.filter((tag) => !(SYSTEM_BUILT_CONCEPT_TAGS as readonly string[]).includes(tag));
}

export function isRetiredConcept(tag: string): boolean {
  return (RETIRED_CONCEPT_TAGS as readonly string[]).includes(tag);
}

// Unit 12: concept-to-module lookup for module_progress advancement and the
// /progress page's grouped-by-module display. No prior unit defined a
// module-numbering/grouping scheme beyond Unit 09's *derived* progress-label
// number (mastered-concept count + 1) — this is a distinct, stored concept
// (module_progress.current_module), so it needs its own explicit mapping.
// One concept per module, in CONCEPT_TAGS declaration order — confirmed with
// the user rather than inventing a thematic grouping the spec doesn't define.
export const CONCEPT_TO_MODULE: Record<ConceptTag, number> = Object.fromEntries(
  CONCEPT_TAGS.map((tag, index) => [tag, index + 1]),
) as Record<ConceptTag, number>;

// Learner-facing modules (2026-09-16). CONCEPT_TO_MODULE above is unchanged
// and stays the stored backend structure: one concept per module, which
// module_progress advancement gates on. Regrouping THAT would quietly make
// progression far harder, since leaving a five-concept module would require
// mastering all five rather than one. This is a display grouping layered on
// top, so a learner sees five recognizable areas instead of twenty numbers.
//
// The grouping is not invented for the UI: it follows CONCEPT_TO_MODULE_DOC
// in lib/llm/grounding/module-docs.ts, the content team's own mapping of
// concepts to the nine training documents, collapsed to five headline areas.
// Advanced material (RCM, GST set-off, multi-bill settlement) therefore sits
// inside a major module rather than appearing as a module of its own.
//
// Retired concepts are deliberately absent: narration_discipline is never
// assessed or displayed, so it belongs to no module.
export const MAJOR_MODULES = [
  {
    id: 'sales_receivables',
    title: 'Sales and Receivables',
    blurb: 'Raising sales, and what happens to the money owed to you.',
    concepts: ['sales_voucher_basics', 'customer_advance'],
  },
  {
    id: 'purchases_payables',
    title: 'Purchases and Payables',
    blurb: 'Recording what you buy, and tracking each bill until it is settled.',
    concepts: [
      'purchase_voucher_basics',
      'bill_by_bill_referencing',
      'supplier_advance',
      'on_account_reference',
      'multi_bill_settlement',
    ],
  },
  {
    id: 'banking',
    title: 'Banking',
    blurb: 'Payments, receipts and transfers between your own accounts.',
    concepts: ['payment_voucher_basics', 'receipt_voucher_basics', 'contra_voucher_basics'],
  },
  {
    id: 'tax',
    title: 'GST and TDS',
    blurb: 'Getting the tax head, the rate and the threshold right, then settling them.',
    concepts: [
      'gst_classification',
      'gst_set_off',
      'gst_payment',
      'rcm_and_late_fee',
      'tds_classification',
      'tds_on_receipt',
    ],
  },
  {
    id: 'month_end',
    title: 'Month End and Assets',
    blurb: 'Journals, depreciation, and proving the books tie out.',
    concepts: ['journal_voucher_basics', 'trial_balance_tie_out', 'fixed_assets_depreciation'],
  },
] as const satisfies readonly { id: string; title: string; blurb: string; concepts: readonly ConceptTag[] }[];

export type MajorModule = (typeof MAJOR_MODULES)[number];
export type MajorModuleId = MajorModule['id'];

// Reverse lookup, built once. A concept with no major module would be a
// concept the learner can be tested on but never see progress for, so
// major-modules.test.ts asserts every active tag is placed exactly once.
export const MAJOR_MODULE_BY_CONCEPT: Record<string, MajorModuleId> = Object.fromEntries(
  MAJOR_MODULES.flatMap((module) => module.concepts.map((tag) => [tag, module.id])),
);

// Learner-facing: a single posted transaction, prose only, no correct-answer hints.
const TransactionSchema = z.object({
  sequence: z.number().int().positive(),
  description: z.string(),
});
export type Transaction = z.infer<typeof TransactionSchema>;

// Learner-facing scenario shown in chat.
export const ExerciseScenarioSchema = z.object({
  scenario: z.string(),
  transactions: z.array(TransactionSchema),
  difficulty_level: z.enum(EXERCISE_DIFFICULTY_LEVELS),
  variant: z.enum(EXERCISE_VARIANTS),
  // Documents only (2026-09-10): the chat shows this batch's scenario line
  // and its document cards, never the numbered transactions. The
  // transactions stay stored for scoring, coaching labels and the voucher
  // count; they are simply not rendered. Absent on older batches.
  documents_only: z.boolean().optional(),
});
export type ExerciseScenario = z.infer<typeof ExerciseScenarioSchema>;

export const GST_HEADS = ['CGST', 'SGST', 'IGST'] as const;
export type GstHead = (typeof GST_HEADS)[number];

// Server-only: the answer key. Never included in any client-facing type or response.
// GST/TDS/voucher_type/bill_reference/narration are nullable, not optional: the LLM
// must state explicitly that a transaction has no GST/TDS/bill reference rather than
// omitting the field, since score-submission.ts treats a present-but-null field as
// "this transaction has none" and an entry missing the field entirely as a schema error.
const AnswerKeyEntrySchema = z.object({
  sequence: z.number().int().positive(),
  correct_account: z.string(),
  // Alternate acceptable ledger names for this leg. Learners legitimately
  // name the same ledger differently ("Purchases" vs "Trading goods" copied
  // from a register's nature column, "Sales" vs "Credit Sales A/c") and the
  // pilot reviewer accepted those — exact-name scoring flagged 169 false
  // ACCOUNT_WRONGs on a real submission. Optional; empty for generated
  // exercises whose scenario prose dictates the ledger name.
  account_aliases: z.array(z.string()).optional(),
  dr_cr: z.enum(['Dr', 'Cr']),
  amount: z.number(),
  voucher_type: z.string(),
  gst_head: z.enum(GST_HEADS).nullable(),
  gst_rate: z.number().nullable(),
  tds_section: z.string().nullable(),
  tds_rate: z.number().nullable(),
  tds_base: z.number().nullable(),
  bill_reference: z.string().nullable(),
  narration: z.string().nullable(),
  // The concept(s) this transaction is drilling, from the fixed CONCEPT_TAGS
  // vocabulary. Non-empty: every transaction must be attributable to at
  // least one concept for concept_attempts logging (mastery.ts). Most
  // transactions carry one tag; a trap/multi-concept transaction (later
  // modules) can carry more than one.
  concept_tags: z.array(z.enum(CONCEPT_TAGS)).min(1),
  // Unit 10: whether this transaction should be delivered to the learner
  // backed by a generated source document (PDF invoice/bill or bank
  // statement) instead of a plain-text description alone. The LLM decides
  // per transaction, matching the product's rising-realism progression —
  // there's no separate module/difficulty config table driving this.
  // requires_source_document is the gate; source_document_type is null
  // whenever it's false, and one of SOURCE_DOCUMENT_TYPES whenever it's true
  // (the LLM must choose the type that actually fits the transaction, e.g. a
  // vendor purchase gets a vendor_invoice, a bank-recorded receipt/payment
  // gets a bank_statement).
  requires_source_document: z.boolean(),
  source_document_type: z.enum(SOURCE_DOCUMENT_TYPES).nullable(),
});
export type AnswerKeyEntry = z.infer<typeof AnswerKeyEntrySchema>;

const AnswerKeySchema = z.object({
  entries: z.array(AnswerKeyEntrySchema),
  // Unit 14R: authored pack companies start with opening balances (the pack's
  // Opening TB). Trial Balance tie-out must include them — closing = opening
  // + movements — or every pack submission fails tie-out regardless of
  // correctness. Absent/empty for generated exercises (fresh companies).
  opening_balances: z
    .array(
      z.object({
        account: z.string(),
        dr_cr: z.enum(['Dr', 'Cr']),
        amount: z.number(),
      }),
    )
    .optional(),
  // Server-only bookkeeping (2026-09-22). The carried_rectifications rows
  // whose journals this key contains: written in the SAME row as the key, so
  // "was it carried?" has one atomic answer even when the separate stamp on
  // carried_rectifications fails and the job step retries. And which engine
  // built the key, so a fallback to the legacy generator is visible.
  carried_rectification_ids: z.array(z.string()).optional(),
  engine: z.enum(['planned', 'legacy']).optional(),
});
export type AnswerKey = z.infer<typeof AnswerKeySchema>;

// Full shape validated against the raw LLM response. answer_key must never be
// spread into a client-facing shape — callers should destructure ExerciseScenarioSchema
// fields explicitly rather than passing this type through to the client.
export const GeneratedExerciseSchema = ExerciseScenarioSchema.extend({
  answer_key: AnswerKeySchema,
});
export type GeneratedExercise = z.infer<typeof GeneratedExerciseSchema>;

// Unit 11: a 'review' exercise's learner-facing packet — a numbered list of
// line items to review (mix of real entries and seeded distractors, per
// generate-review-exercise.ts), presented as plain text in chat. No Tally
// posting, no answer_key.entries — this schema's item order is what
// ledger_review_items.presented_text/is_anomaly (the server-only answer key)
// is keyed against by sequence.
const ReviewPacketItemSchema = z.object({
  sequence: z.number().int().positive(),
  presented_text: z.string(),
});
export type ReviewPacketItem = z.infer<typeof ReviewPacketItemSchema>;

export const ReviewExerciseScenarioSchema = z.object({
  scenario: z.string(),
  packet_items: z.array(ReviewPacketItemSchema),
  difficulty_level: z.enum(EXERCISE_DIFFICULTY_LEVELS),
  variant: z.enum(EXERCISE_VARIANTS),
});
export type ReviewExerciseScenario = z.infer<typeof ReviewExerciseScenarioSchema>;
