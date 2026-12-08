import { describe, expect, it } from 'vitest';
import { checkBatchComposition } from './generate-exercise';
import type { ConceptTag, GeneratedExercise } from '@/lib/schemas/exercise';

function entry(sequence: number, conceptTags: ConceptTag[], voucherType = 'Contra') {
  return {
    sequence,
    correct_account: 'Some Account',
    dr_cr: 'Dr' as const,
    amount: 1000,
    voucher_type: voucherType,
    gst_head: null,
    gst_rate: null,
    tds_section: null,
    tds_rate: null,
    tds_base: null,
    bill_reference: null,
    narration: null,
    concept_tags: conceptTags,
    requires_source_document: false,
    source_document_type: null,
  };
}

// voucherTypes aligns by index with tagsPerTransaction; unspecified
// transactions default to Contra (the pure-bank shape the trading-mix rule
// exists to reject).
function batch(tagsPerTransaction: ConceptTag[][], voucherTypes: string[] = []): GeneratedExercise {
  return {
    scenario: 'Batch: same company, continuing.',
    transactions: tagsPerTransaction.map((_, index) => ({
      sequence: index + 1,
      description: `Transaction ${index + 1}`,
    })),
    difficulty_level: 'L1',
    variant: 'A',
    answer_key: {
      entries: tagsPerTransaction.map((tags, index) => entry(index + 1, tags, voucherTypes[index] ?? 'Contra')),
    },
  };
}

// A voucher-type spread satisfying the trading-mix floor (2 Sales + 2
// Purchases) for 10-transaction batches whose tests target the CONCEPT rules.
const TRADING_MIX_TYPES = ['Sales', 'Sales', 'Purchase', 'Purchase', 'Contra', 'Contra', 'Receipt', 'Payment', 'Contra', 'Contra'];

const plan = {
  strengths: ['sales_voucher_basics', 'tds_classification'] as ConceptTag[],
  weaknesses: ['contra_voucher_basics'] as ConceptTag[],
};

describe('checkBatchComposition (Phase 2 live-fix)', () => {
  it('rejects the observed live failure: 10 transactions all on one concept', () => {
    const allContra = batch(Array.from({ length: 10 }, () => ['contra_voucher_basics' as ConceptTag]));
    const error = checkBatchComposition(allContra, plan, false);
    expect(error).toContain('Batch composition violated');
    expect(error).toContain('0 transactions carry a strength concept');
  });

  it('accepts a genuinely split batch with trading activity', () => {
    const split = batch([
      ['sales_voucher_basics'], ['sales_voucher_basics'], ['tds_classification'], ['tds_classification'],
      ['contra_voucher_basics'], ['contra_voucher_basics'], ['contra_voucher_basics'], ['contra_voucher_basics'],
      ['sales_voucher_basics'], ['contra_voucher_basics'],
    ] as ConceptTag[][], TRADING_MIX_TYPES);
    expect(checkBatchComposition(split, plan, false)).toBe(null);
  });

  it('rejects a pure bank-movement batch even when the concept split is satisfied (trading mix, 2026-09-01)', () => {
    // The observed live Module-2 batch: concept counts fine, but every
    // transaction was a contra/receipt/payment — zero trading activity.
    const bankOnly = batch([
      ['sales_voucher_basics'], ['sales_voucher_basics'], ['tds_classification'], ['tds_classification'],
      ['contra_voucher_basics'], ['contra_voucher_basics'], ['contra_voucher_basics'], ['contra_voucher_basics'],
      ['sales_voucher_basics'], ['contra_voucher_basics'],
    ] as ConceptTag[][], ['Contra', 'Receipt', 'Payment', 'Contra', 'Contra', 'Receipt', 'Payment', 'Contra', 'Receipt', 'Payment']);
    const error = checkBatchComposition(bankOnly, plan, false);
    expect(error).toContain('Trading-mix violated');
    expect(error).toContain('0 Sales and 0 Purchase');
  });

  it('rejects a batch with sales but too few purchases', () => {
    const oneSided = batch(
      Array.from({ length: 10 }, () => ['sales_voucher_basics'] as ConceptTag[]).map((tags, i) =>
        i < 4 ? tags : (['contra_voucher_basics'] as ConceptTag[]),
      ),
      ['Sales', 'Sales', 'Sales', 'Purchase', 'Contra', 'Contra', 'Contra', 'Contra', 'Contra', 'Contra'],
    );
    expect(checkBatchComposition(oneSided, plan, false)).toContain('3 Sales and 1 Purchase');
  });

  it('reports the trading-mix and concept violations together in one message', () => {
    // Both broken at once must surface in one retry message, not burn the
    // bounded retry budget one rule at a time.
    const allContra = batch(Array.from({ length: 10 }, () => ['contra_voucher_basics' as ConceptTag]));
    const error = checkBatchComposition(allContra, plan, false);
    expect(error).toContain('Trading-mix violated');
    expect(error).toContain('Batch composition violated');
  });

  it('rejects a batch below 10 transactions', () => {
    const short = batch(Array.from({ length: 6 }, () => ['contra_voucher_basics' as ConceptTag]));
    expect(checkBatchComposition(short, plan, false)).toContain('6 transactions');
  });

  it('under escalation only the size floor applies: 8 to 12 transactions, no split or trading mix (2026-09-10)', () => {
    const narrow = batch(Array.from({ length: 8 }, () => ['contra_voucher_basics' as ConceptTag]));
    expect(checkBatchComposition(narrow, plan, true)).toBeNull();
    const tiny = batch(Array.from({ length: 3 }, () => ['contra_voucher_basics' as ConceptTag]));
    expect(checkBatchComposition(tiny, plan, true)).toContain('needs 8 to 12');
  });
  it('allows a one-sided batch when the learner has no strengths yet, but still enforces count and trading mix', () => {
    const noStrengths = { strengths: [] as ConceptTag[], weaknesses: ['contra_voucher_basics'] as ConceptTag[] };
    const tenOneSided = batch(
      Array.from({ length: 10 }, () => ['contra_voucher_basics' as ConceptTag]),
      TRADING_MIX_TYPES,
    );
    expect(checkBatchComposition(tenOneSided, noStrengths, false)).toBe(null);
    const fiveOneSided = batch(Array.from({ length: 5 }, () => ['contra_voucher_basics' as ConceptTag]));
    expect(checkBatchComposition(fiveOneSided, noStrengths, false)).toContain('5 transactions');
    // Trading mix applies even before any strengths exist — a trading month
    // needs trading activity regardless of the concept plan.
    const tenAllContra = batch(Array.from({ length: 10 }, () => ['contra_voucher_basics' as ConceptTag]));
    expect(checkBatchComposition(tenAllContra, noStrengths, false)).toContain('Trading-mix violated');
  });

  // Prajwal's November (2026-12-08): the plan's weaknesses were gst_payment
  // and gst_set_off, the two entries the system appends itself after this
  // check. The model is told to plan no event for them, so the count was
  // always 0 and every attempt of every retry was rejected.
  it('asks for no weakness events when every weakness is an entry the system writes itself', () => {
    const systemOnly = { strengths: ['sales_voucher_basics', 'tds_classification'] as ConceptTag[], weaknesses: ['gst_payment', 'gst_set_off'] as ConceptTag[] };
    const tradingMonth = batch(
      Array.from({ length: 10 }, (_, index) => [index < 7 ? 'sales_voucher_basics' : 'receipt_voucher_basics'] as ConceptTag[]),
      TRADING_MIX_TYPES,
    );
    expect(checkBatchComposition(tradingMonth, systemOnly, false)).toBe(null);
  });

  it('still wants the strength side, the size and the trading mix in such a month', () => {
    const systemOnly = { strengths: ['sales_voucher_basics', 'tds_classification'] as ConceptTag[], weaknesses: ['gst_payment', 'gst_set_off'] as ConceptTag[] };
    const noStrengthEvents = batch(Array.from({ length: 10 }, () => ['receipt_voucher_basics'] as ConceptTag[]), TRADING_MIX_TYPES);
    expect(checkBatchComposition(noStrengthEvents, systemOnly, false)).toContain('0 transactions carry a strength concept');
    const bankOnly = batch(Array.from({ length: 10 }, () => ['sales_voucher_basics'] as ConceptTag[]));
    expect(checkBatchComposition(bankOnly, systemOnly, false)).toContain('Trading-mix violated');
    const short = batch(Array.from({ length: 6 }, () => ['sales_voucher_basics'] as ConceptTag[]), TRADING_MIX_TYPES);
    expect(checkBatchComposition(short, systemOnly, false)).toContain('6 transactions');
  });

  it('counts only the weaknesses the model can plan when one of them is system-written', () => {
    const mixed = { strengths: ['sales_voucher_basics'] as ConceptTag[], weaknesses: ['gst_set_off', 'contra_voucher_basics'] as ConceptTag[] };
    const noContra = batch(Array.from({ length: 10 }, () => ['sales_voucher_basics'] as ConceptTag[]), TRADING_MIX_TYPES);
    const error = checkBatchComposition(noContra, mixed, false);
    expect(error).toContain('0 carry a weakness concept (contra_voucher_basics)');
    const fourContra = batch(
      Array.from({ length: 10 }, (_, index) => [index < 6 ? 'sales_voucher_basics' : 'contra_voucher_basics'] as ConceptTag[]),
      TRADING_MIX_TYPES,
    );
    expect(checkBatchComposition(fourContra, mixed, false)).toBe(null);
  });

  it('a multi-concept transaction counts toward both sides', () => {
    const overlapping = batch([
      ['sales_voucher_basics', 'contra_voucher_basics'], ['sales_voucher_basics', 'contra_voucher_basics'],
      ['sales_voucher_basics', 'contra_voucher_basics'], ['sales_voucher_basics', 'contra_voucher_basics'],
      ['contra_voucher_basics'], ['contra_voucher_basics'], ['contra_voucher_basics'],
      ['contra_voucher_basics'], ['contra_voucher_basics'], ['contra_voucher_basics'],
    ] as ConceptTag[][], TRADING_MIX_TYPES);
    expect(checkBatchComposition(overlapping, plan, false)).toBe(null);
  });
});

// --- planSourceDocuments (one combined bank statement, 2026-09-01) ---

import { planSourceDocuments } from './generate-exercise';
import type { SourceDocumentType } from '@/lib/schemas/source-document';

function docEntry(
  sequence: number,
  account: string,
  voucherType: string,
  docType: SourceDocumentType | null,
): GeneratedExercise['answer_key']['entries'][number] {
  return {
    ...entry(sequence, ['contra_voucher_basics'] as ConceptTag[]),
    correct_account: account,
    voucher_type: voucherType,
    requires_source_document: docType !== null,
    source_document_type: docType,
  };
}

function exerciseWith(entries: GeneratedExercise['answer_key']['entries']): GeneratedExercise {
  const sequences = [...new Set(entries.map((e) => e.sequence))];
  return {
    scenario: 'Batch: same company, continuing.',
    transactions: sequences.map((sequence) => ({
      sequence,
      description: `On 01-May-2024, transaction ${sequence}.`,
    })),
    difficulty_level: 'L1',
    variant: 'A',
    answer_key: { entries },
  };
}

describe('planSourceDocuments', () => {
  it('groups every bank-side transaction into ONE combined statement, invoices stay per bill', () => {
    // The live 2026-09-01 failure: 3 bank_statement transactions produced 3
    // separate "Bank Statement" PDFs. They must become 3 lines of one plan.
    const generated = exerciseWith([
      docEntry(1, 'HDFC Bank', 'Contra', 'bank_statement'),
      docEntry(2, 'Karnataka Emporium', 'Receipt', 'bank_statement'),
      docEntry(3, 'Sharma Legal', 'Payment', 'bank_statement'),
      docEntry(4, 'Signage Advertising', 'Purchase', 'vendor_invoice'),
      docEntry(5, 'Deccan Traders', 'Purchase', 'vendor_invoice'),
    ]);

    const plan = planSourceDocuments(generated);

    expect(plan.bankLines).toHaveLength(3);
    expect(plan.invoices).toHaveLength(2);
    expect(plan.bankLines.map((line) => line.entry.sequence)).toEqual([1, 2, 3]);
  });

  it('forces a bank-side voucher wrongly marked vendor_invoice into the statement', () => {
    // The live "Invoice — HDFC Bank.pdf" / "Invoice — TDS Payable.pdf" cards:
    // a Contra/Payment can never arrive as an invoice.
    const generated = exerciseWith([
      docEntry(1, 'HDFC Bank', 'Contra', 'vendor_invoice'),
      docEntry(2, 'TDS Payable', 'Payment', 'vendor_invoice'),
    ]);

    const plan = planSourceDocuments(generated);

    expect(plan.invoices).toHaveLength(0);
    expect(plan.bankLines).toHaveLength(2);
  });

  it('dedupes multi-leg transactions to one document carrying the FULL leg set', () => {
    const generated = exerciseWith([
      docEntry(1, 'Deccan Traders', 'Purchase', 'vendor_invoice'),
      docEntry(1, 'Purchases', 'Purchase', 'vendor_invoice'),
    ]);

    const plan = planSourceDocuments(generated);

    expect(plan.invoices).toHaveLength(1);
    // The invoice generator needs every leg (base + tax + party) so the
    // PDF's figures can be pinned to the answer key exactly.
    expect(plan.invoices[0].legs.map((leg) => leg.correct_account)).toEqual([
      'Deccan Traders',
      'Purchases',
    ]);
    expect(plan.invoices[0].transactionDescription).toContain('transaction 1');
  });

  it('carries the transaction description into the statement line for date grounding', () => {
    const generated = exerciseWith([docEntry(7, 'HDFC Bank', 'Receipt', 'bank_statement')]);

    const plan = planSourceDocuments(generated);

    expect(plan.bankLines[0].transactionDescription).toContain('transaction 7');
  });

  it('ignores unflagged transactions entirely', () => {
    const generated = exerciseWith([
      docEntry(1, 'HDFC Bank', 'Contra', null),
      docEntry(2, 'Cash', 'Receipt', null),
    ]);

    const plan = planSourceDocuments(generated);

    expect(plan.invoices).toHaveLength(0);
    expect(plan.bankLines).toHaveLength(0);
  });
});

// --- month-per-batch progression (2026-09-01) ---

import { checkBatchMonth, exerciseMonthForModule } from './generate-exercise';

function datedBatch(descriptions: string[]): GeneratedExercise {
  return {
    scenario: 'Batch: same company, continuing.',
    transactions: descriptions.map((description, index) => ({ sequence: index + 1, description })),
    difficulty_level: 'L1',
    variant: 'A',
    answer_key: { entries: descriptions.map((_, index) => entry(index + 1, ['contra_voucher_basics'] as ConceptTag[])) },
  };
}

describe('exerciseMonthForModule', () => {
  it('anchors ordinal 1 on the diagnostic pack month, April 2024', () => {
    expect(exerciseMonthForModule(1)).toEqual({ label: 'April 2024', monthIndex: 3, year: 2024 });
  });

  it('advances one calendar month per exercise', () => {
    expect(exerciseMonthForModule(2).label).toBe('May 2024');
    expect(exerciseMonthForModule(3).label).toBe('June 2024');
    expect(exerciseMonthForModule(5).label).toBe('August 2024');
  });

  it('rolls over the year boundary', () => {
    expect(exerciseMonthForModule(10).label).toBe('January 2025');
    expect(exerciseMonthForModule(13).label).toBe('April 2025');
  });
});

describe('checkBatchMonth', () => {
  const may = exerciseMonthForModule(2);

  it('accepts a batch dated entirely inside the assigned month', () => {
    const batch = datedBatch([
      'On 01-May-2024, transferred Rs. 15,000 from Cash to HDFC Bank.',
      'On 15/05/2024, sold goods to Karnataka Emporium for Rs. 30,000 plus GST.',
    ]);
    expect(checkBatchMonth(batch, may)).toBe(null);
  });

  it('rejects a transaction with no date at all (it could not be placed on the statement or an invoice)', () => {
    const batch = datedBatch([
      'On 01-May-2024, transferred Rs. 15,000 from Cash to HDFC Bank.',
      'Sold goods to Karnataka Emporium for Rs. 30,000 plus GST.',
    ]);
    expect(checkBatchMonth(batch, may)).toContain('transaction 2 carries no date');
  });

  it('rejects the observed live failure: May and June mixed in one batch', () => {
    const batch = datedBatch([
      'On 01-May-2024, transferred Rs. 15,000 from Cash to HDFC Bank.',
      'On 01-Jun-2024, settled Rs. 6,000 to Sharma Legal.',
    ]);
    const error = checkBatchMonth(batch, may);
    expect(error).toContain('Month violated');
    expect(error).toContain('01-Jun-2024');
  });

  it('rejects a wrong-year date', () => {
    const batch = datedBatch(['On 01-May-2025, received Rs. 10,000 from Delhi Bazaar.']);
    expect(checkBatchMonth(batch, may)).toContain('01-May-2025');
  });

  it('does not treat a bare month mention as a transaction date', () => {
    const batch = datedBatch([
      'On 02-May-2024, received Rs. 75,000 from Karnataka Emporium settling the March invoice.',
    ]);
    expect(checkBatchMonth(batch, may)).toBe(null);
  });

  it('no longer leaves an undated description to the prompt: the statement and the invoices need the date (2026-09-11)', () => {
    const batch = datedBatch(['Early in the month, paid Rs. 350 in bank charges.']);
    expect(checkBatchMonth(batch, may)).toContain('transaction 1 carries no date');
  });
});

// --- document-backed transactions are pointers, not spelled-out entries (2026-09-01) ---

import { checkDocumentBackedDescriptions } from './generate-exercise';

function docBackedBatch(
  items: { description: string; docType: SourceDocumentType | null }[],
): GeneratedExercise {
  return {
    scenario: 'Batch: same company, continuing.',
    transactions: items.map((item, index) => ({ sequence: index + 1, description: item.description })),
    difficulty_level: 'L1',
    variant: 'A',
    answer_key: {
      entries: items.map((item, index) => ({
        ...entry(index + 1, ['purchase_voucher_basics'] as ConceptTag[], 'Purchase'),
        requires_source_document: item.docType !== null,
        source_document_type: item.docType,
      })),
    },
  };
}

describe('checkDocumentBackedDescriptions', () => {
  it('rejects a doc-backed transaction whose text states the amount (the live failure)', () => {
    const generated = docBackedBatch([
      { description: 'On 05-May-2026, purchase office supplies from Deccan Traders for ₹12,000.00 + GST (6%). Invoice #DT2026.', docType: 'vendor_invoice' },
    ]);
    const error = checkDocumentBackedDescriptions(generated);
    expect(error).toContain('Document-backed text violated');
    expect(error).toContain('1');
  });

  it('rejects a doc-backed transaction stating an Rs. amount', () => {
    const generated = docBackedBatch([
      { description: 'On 06-May-2026, paid Rs. 8,000 to Signage Advertising from HDFC Bank.', docType: 'bank_statement' },
    ]);
    expect(checkDocumentBackedDescriptions(generated)).toContain('Document-backed text violated');
  });

  it('accepts a proper pointer line with date and party but no figures', () => {
    const generated = docBackedBatch([
      { description: 'On 05-May-2026, an invoice arrived from Deccan Traders for office supplies: post it from the attached invoice.', docType: 'vendor_invoice' },
    ]);
    expect(checkDocumentBackedDescriptions(generated)).toBe(null);
  });

  it('leaves undocumented transactions free to state full figures', () => {
    const generated = docBackedBatch([
      { description: 'On 07-May-2026, sold goods to Karnataka Emporium for Rs. 30,000 plus CGST and SGST at 9% each.', docType: null },
    ]);
    expect(checkDocumentBackedDescriptions(generated)).toBe(null);
  });

  it('does not treat dates or account/invoice identifiers as figure leaks', () => {
    const generated = docBackedBatch([
      { description: 'On 12-May-2026, a receipt from Delhi Bazaar landed in HDFC Bank — 1234: post it from the bank statement, invoice DB2026.', docType: 'bank_statement' },
    ]);
    expect(checkDocumentBackedDescriptions(generated)).toBe(null);
  });
});

// --- cash/bank feasibility (2026-09-02, Garima's live report) ---

import { checkCashFeasibility } from './generate-exercise';

function cashBatch(
  items: { sequence: number; account: string; drCr: 'Dr' | 'Cr'; amount: number }[],
): GeneratedExercise {
  const sequences = [...new Set(items.map((i) => i.sequence))];
  return {
    scenario: 'Batch: same company, continuing.',
    transactions: sequences.map((sequence) => ({ sequence, description: `Transaction ${sequence}` })),
    difficulty_level: 'L1',
    variant: 'A',
    answer_key: {
      entries: items.map((i) => ({
        ...entry(i.sequence, ['contra_voucher_basics'] as ConceptTag[], 'Contra'),
        correct_account: i.account,
        dr_cr: i.drCr,
        amount: i.amount,
      })),
    },
  };
}

describe('checkCashFeasibility', () => {
  it('rejects the live failure: depositing more cash than the company holds', () => {
    // Garima's real position after the April pack was Cash 19,900; her
    // delivered batch opened with a 45,000 cash deposit, driving Cash to
    // -25,100 (her exact report: "i don't have sufficient cash to transfer
    // it to bank").
    const batch = cashBatch([
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 45000 },
      { sequence: 1, account: 'Cash', drCr: 'Cr', amount: 45000 },
    ]);
    const error = checkCashFeasibility(batch, { cash: 19900, bank: 867186 });
    expect(error).toContain('Cash feasibility violated');
    expect(error).toContain('transaction 1');
  });

  it('accepts a deposit within the cash on hand', () => {
    const batch = cashBatch([
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 15000 },
      { sequence: 1, account: 'Cash', drCr: 'Cr', amount: 15000 },
    ]);
    expect(checkCashFeasibility(batch, { cash: 19900, bank: 867186 })).toBeNull();
  });

  it('counts cash the batch itself brings in before a later deposit', () => {
    // Withdraw 40,000 from the bank first, then depositing 45,000 is fine.
    const batch = cashBatch([
      { sequence: 1, account: 'Cash', drCr: 'Dr', amount: 40000 },
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Cr', amount: 40000 },
      { sequence: 2, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 45000 },
      { sequence: 2, account: 'Cash', drCr: 'Cr', amount: 45000 },
    ]);
    expect(checkCashFeasibility(batch, { cash: 19900, bank: 867186 })).toBeNull();
  });

  it('rejects an order that overdraws cash even though the batch nets out', () => {
    // Same two transactions as above, but the deposit comes FIRST.
    const batch = cashBatch([
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 45000 },
      { sequence: 1, account: 'Cash', drCr: 'Cr', amount: 45000 },
      { sequence: 2, account: 'Cash', drCr: 'Dr', amount: 40000 },
      { sequence: 2, account: 'HDFC Bank — 1234', drCr: 'Cr', amount: 40000 },
    ]);
    expect(checkCashFeasibility(batch, { cash: 19900, bank: 867186 })).toContain('transaction 1');
  });

  it('rejects a bank overdraft', () => {
    const batch = cashBatch([
      { sequence: 1, account: 'Cash', drCr: 'Dr', amount: 90000 },
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Cr', amount: 90000 },
    ]);
    const error = checkCashFeasibility(batch, { cash: 5000, bank: 50000 });
    expect(error).toContain('Bank feasibility violated');
  });

  it('ignores non-cash ledgers entirely', () => {
    const batch = cashBatch([
      { sequence: 1, account: 'Kochi Modern', drCr: 'Dr', amount: 500000 },
      { sequence: 1, account: 'Sales', drCr: 'Cr', amount: 500000 },
    ]);
    expect(checkCashFeasibility(batch, { cash: 100, bank: 100 })).toBeNull();
  });

  it('does not mistake a Bank Charges/Interest P&L ledger for the bank account itself', () => {
    // Regression (2026-09-15): a local, unguarded BANK_LEDGER_PATTERN
    // (/\bbank\b|hdfc/i) matched "Bank Charges" as if it WERE the bank
    // account, netting its Dr leg against the real Cr HDFC Bank leg of the
    // same transaction and hiding the overdraft entirely. This is the exact
    // bug isBankLedger (lib/db/queries/company.ts) was already patched to
    // avoid elsewhere in this file, after the same failure mode was caught
    // live ("Garima's April: Bank Charges was read as a bank ledger").
    const batch = cashBatch([
      { sequence: 1, account: 'Bank Charges', drCr: 'Dr', amount: 90000 },
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Cr', amount: 90000 },
    ]);
    const error = checkCashFeasibility(batch, { cash: 100000, bank: 10000 });
    expect(error).toContain('Bank feasibility violated');
  });
});

// --- double-entry integrity (2026-09-02, Praveen's single-leg batch) ---

import { checkDoubleEntry } from './generate-exercise';

function legs(
  items: { seq: number; account: string; drCr: 'Dr' | 'Cr'; amount: number; gst?: 'CGST' | 'SGST' | 'IGST' | null; tds?: string | null }[],
): GeneratedExercise {
  const sequences = [...new Set(items.map((i) => i.seq))];
  return {
    scenario: 'Batch: same company, continuing.',
    transactions: sequences.map((sequence) => ({ sequence, description: `Transaction ${sequence}` })),
    difficulty_level: 'L1',
    variant: 'A',
    answer_key: {
      entries: items.map((i) => ({
        ...entry(i.seq, ['contra_voucher_basics'] as ConceptTag[], 'Contra'),
        correct_account: i.account,
        dr_cr: i.drCr,
        amount: i.amount,
        gst_head: i.gst ?? null,
        tds_section: i.tds ?? null,
      })),
    },
  };
}

describe('checkDoubleEntry', () => {
  it('rejects the live failure: single-leg transactions with no credit side', () => {
    // Praveen's delivered batch: 12/12 transactions carried only "Dr HDFC
    // Bank 90,000" with no matching credit, so the missing side was never
    // scored and the cash walk was blind to it.
    const batch = legs([
      { seq: 1, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 90000 },
      { seq: 2, account: 'Cash', drCr: 'Dr', amount: 25000 },
    ]);
    const error = checkDoubleEntry(batch);
    expect(error).toContain('Double-entry violated');
    expect(error).toContain('transaction(s) 1, 2 have only one side');
  });

  it('accepts a proper two-sided contra', () => {
    const batch = legs([
      { seq: 1, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 15000 },
      { seq: 1, account: 'Cash', drCr: 'Cr', amount: 15000 },
    ]);
    expect(checkDoubleEntry(batch)).toBeNull();
  });

  it('rejects a two-sided transaction whose totals do not balance', () => {
    const batch = legs([
      { seq: 1, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 15000 },
      { seq: 1, account: 'Cash', drCr: 'Cr', amount: 12000 },
    ]);
    expect(checkDoubleEntry(batch)).toContain('Dr 15000 vs Cr 12000');
  });

  it('tolerates the documented GST-as-metadata imbalance', () => {
    // A taxed sale legitimately shows Dr 118,000 against Cr 100,000 because
    // the 18,000 GST rides as gst_head metadata, not as a ledger leg — the
    // same design score-submission.ts exempts from tie-out.
    const batch = legs([
      { seq: 1, account: 'Kochi Modern', drCr: 'Dr', amount: 118000, gst: 'IGST' },
      { seq: 1, account: 'Sales', drCr: 'Cr', amount: 100000, gst: 'IGST' },
    ]);
    expect(checkDoubleEntry(batch)).toBeNull();
  });

  it('still balances a transaction that carries EXPLICIT tax legs', () => {
    // When GST is posted as real legs, the transaction must balance exactly.
    const batch = legs([
      { seq: 1, account: 'Kochi Modern', drCr: 'Dr', amount: 118000, gst: 'IGST' },
      { seq: 1, account: 'Sales', drCr: 'Cr', amount: 100000, gst: 'IGST' },
      { seq: 1, account: 'Output IGST', drCr: 'Cr', amount: 18000, gst: 'IGST' },
    ]);
    expect(checkDoubleEntry(batch)).toBeNull();

    const broken = legs([
      { seq: 1, account: 'Kochi Modern', drCr: 'Dr', amount: 118000, gst: 'IGST' },
      { seq: 1, account: 'Sales', drCr: 'Cr', amount: 100000, gst: 'IGST' },
      { seq: 1, account: 'Output IGST', drCr: 'Cr', amount: 9000, gst: 'IGST' },
    ]);
    expect(checkDoubleEntry(broken)).toContain('do not balance');
  });
});

describe('checkCashFeasibility with an overdrawn till (2026-09-02, live learners)', () => {
  // Both live learners posted an impossible deposit from an earlier batch, so
  // their next batch opens with negative cash and MUST replenish first.
  const overdrawn = { cash: -70100, bank: 900000 };

  it('rejects a batch that does not replenish the till first', () => {
    const batch = cashBatch([
      { sequence: 1, account: 'Kochi Modern', drCr: 'Dr', amount: 100000 },
      { sequence: 1, account: 'Sales', drCr: 'Cr', amount: 100000 },
    ]);
    const error = checkCashFeasibility(batch, overdrawn);
    expect(error).toContain('opens this batch overdrawn');
    expect(error).toContain('at least 70100');
  });

  it('accepts a batch whose first transaction clears the shortfall', () => {
    const batch = cashBatch([
      { sequence: 1, account: 'Cash', drCr: 'Dr', amount: 80000 },
      { sequence: 1, account: 'HDFC Bank — 1234', drCr: 'Cr', amount: 80000 },
      { sequence: 2, account: 'HDFC Bank — 1234', drCr: 'Dr', amount: 5000 },
      { sequence: 2, account: 'Cash', drCr: 'Cr', amount: 5000 },
    ]);
    expect(checkCashFeasibility(batch, overdrawn)).toBeNull();
  });
});

import { stripDuplicateTransactionList } from './generate-exercise';

describe('stripDuplicateTransactionList (Praveen Level 3 saw the 12 items twice, 2026-09-02)', () => {
  const transactions = [
    { sequence: 1, description: 'On 01-Jun-2026, withdraw Rs 50,000 from HDFC Bank — 1234 to Cash-in-Hand, to clear the overdrawn till and set a working float for the month.' },
    { sequence: 2, description: 'On 02-Jun-2026, sell furnishings to Kolkata Emporium (West Bengal) on credit under Invoice INV-2201: base value Rs 78,000 plus IGST @18% Rs 14,040, total Rs 92,040.' },
  ];
  const base = {
    scenario: '',
    transactions,
    answer_key: { entries: [] },
    difficulty_level: 'L1',
    variant: 'A',
  } as unknown as GeneratedExercise;

  it('removes numbered lines that restate the structured transactions, keeping the prose', () => {
    const scenario = [
      'Batch: same company, continuing. The till needs fixing first.',
      '',
      '1. On 01-Jun-2026, withdraw Rs 50,000 from HDFC Bank — 1234 to Cash-in-Hand, to clear the overdrawn till and set a working float for the month.',
      '2. On 02-Jun-2026, sell furnishings to Kolkata Emporium (West Bengal) on credit under Invoice INV-2201: base value Rs 78,000 plus IGST @18% Rs 14,040, total Rs 92,040.',
      '',
      'Post all twelve into Blossom Retail Pvt Ltd, then export ONE Tally Day Book plus the Trial Balance.',
    ].join('\n');
    const result = stripDuplicateTransactionList({ ...base, scenario });
    expect(result.scenario).toBe(
      'Batch: same company, continuing. The till needs fixing first.\n\nPost all twelve into Blossom Retail Pvt Ltd, then export ONE Tally Day Book plus the Trial Balance.',
    );
    expect(result.transactions).toBe(transactions);
  });

  it('leaves a scenario without an inline list untouched (Garima Level 3)', () => {
    const scenario = 'Batch: same company, continuing. Your sales vouchers have been strong. Deliverables: post everything below.';
    const input = { ...base, scenario };
    expect(stripDuplicateTransactionList(input)).toBe(input);
  });

  it('keeps numbered lines that are not transactions', () => {
    const scenario = 'Two reminders:\n1. Export the Day Book in XML.\n2. Narrations carry the bank reference verbatim.';
    expect(stripDuplicateTransactionList({ ...base, scenario }).scenario).toBe(scenario);
  });
});

import { checkOpeningFigures, scrubOpeningFigureSentences, stampOpeningPosition } from './generate-exercise';

describe('opening figures in the scenario prose (Yeshas Level 2 said 8,67,186 for an 8,66,116 bank balance, 2026-09-02)', () => {
  const position = { cash: 19900, bank: 866116 };
  const base = {
    scenario: '',
    transactions: [],
    answer_key: { entries: [] },
    difficulty_level: 'L1',
    variant: 'A',
  } as unknown as GeneratedExercise;

  it('flags a mistyped opening figure for retry', () => {
    const error = checkOpeningFigures(
      { ...base, scenario: 'Batch: same company. Opening this batch you are holding Rs 19,900 in Cash-in-Hand and Rs 8,67,186 in HDFC Bank - 1234.' },
      position,
    );
    expect(error).toContain('Rs 8,67,186');
    expect(error).toContain('Rs 8,66,116');
  });

  it('accepts the true figures and prose with no figures at all', () => {
    expect(checkOpeningFigures({ ...base, scenario: 'You hold Rs 19,900 in Cash-in-Hand and Rs 8,66,116 in the bank.' }, position)).toBeNull();
    expect(checkOpeningFigures({ ...base, scenario: 'Batch: same company, continuing. The till is overdrawn, so fix it first.' }, position)).toBeNull();
  });

  it('accepts the overdrawn amount as a figure when cash is negative', () => {
    expect(checkOpeningFigures({ ...base, scenario: 'The till is sitting at minus Rs 55,100, so fix it first.' }, { cash: -55100, bank: 951116 })).toBeNull();
  });

  it('scrubs a surviving wrong-figure sentence and stamps the true position', () => {
    const scrubbed = scrubOpeningFigureSentences(
      { ...base, scenario: 'Batch: same company, continuing. Opening this batch you hold Rs 8,67,186 in HDFC Bank - 1234. Work in date order.' },
      position,
    );
    expect(scrubbed.scenario).toBe('Batch: same company, continuing. Work in date order.');
    const stamped = stampOpeningPosition(scrubbed, position, [{ account: 'HDFC Bank — 1234' }, { account: 'Cash' }]);
    expect(stamped.scenario).toBe(
      'Batch: same company, continuing. Work in date order.\n\nOpening position for this batch (the platform\'s running balance from the correct postings so far, for reference only; do not post anything to match these figures): Cash-in-Hand Rs 19,900; HDFC Bank — 1234 Rs 8,66,116.',
    );
  });

  it('marks an overdrawn till in the stamped line', () => {
    const stamped = stampOpeningPosition(base, { cash: -20100, bank: 926116 }, [{ account: 'HDFC Bank — 1234' }]);
    expect(stamped.scenario).toContain('Cash-in-Hand Rs 20,100 (overdrawn)');
  });
});

import { checkSettlementReferences } from './generate-exercise';

describe('checkSettlementReferences (invented bill numbers: DT-2216, BR/S/098, CS/612 — 2026-09-03)', () => {
  const openBills = [
    { party: 'Deccan Traders', ref: 'DT/334', open: 69620, side: 'payable' as const },
    { party: 'Delhi Bazaar', ref: 'INV-003', open: 22000, side: 'receivable' as const },
  ];
  const settlement = (party: string, amount: number, ref: string, description: string, extra: GeneratedExercise['answer_key']['entries'] = []) =>
    ({
      scenario: '',
      transactions: [{ sequence: 1, description }],
      difficulty_level: 'L1',
      variant: 'A',
      answer_key: {
        entries: [
          { ...entry(1, ['payment_voucher_basics'], 'Payment'), correct_account: party, dr_cr: 'Dr', amount, bill_reference: ref },
          { ...entry(1, ['payment_voucher_basics'], 'Payment'), correct_account: 'HDFC Bank — 1234', dr_cr: 'Cr', amount, bill_reference: ref },
          ...extra,
        ],
      },
    }) as unknown as GeneratedExercise;

  it('rejects a settlement against a bill that does not exist and lists the real ones', () => {
    const error = checkSettlementReferences(settlement('Deccan Traders', 42500, 'DT-2216', 'pays Deccan Traders Rs 42,500 in full settlement of DT-2216'), openBills);
    expect(error).toContain('DT-2216');
    expect(error).toContain('DT/334');
  });

  it('rejects a "full settlement" that does not match the outstanding balance', () => {
    const error = checkSettlementReferences(settlement('Deccan Traders', 42500, 'DT/334', 'pays Deccan Traders Rs 42,500 in full settlement of DT/334'), openBills);
    expect(error).toContain('full settlement');
  });

  it('accepts a part payment within the balance and an exact full settlement', () => {
    expect(checkSettlementReferences(settlement('Deccan Traders', 42500, 'DT/334', 'part payment against DT/334'), openBills)).toBeNull();
    expect(checkSettlementReferences(settlement('Deccan Traders', 69620, 'Against DT/334 (full)', 'full settlement of DT/334'), openBills)).toBeNull();
  });

  it('accepts an advance, a New Ref and an On Account allocation: they open a reference instead of settling a bill (rulebook 4, 9, 10)', () => {
    expect(checkSettlementReferences(settlement('Vizag Vendors', 50000, 'ADV-S01 (Advance)', 'pays Vizag Vendors Rs 50,000 as an advance against a future order'), openBills)).toBeNull();
    expect(checkSettlementReferences(settlement('Deccan Traders', 42500, 'On Account', 'pays Deccan Traders Rs 42,500 on account; no bill can be identified'), openBills)).toBeNull();
    expect(checkSettlementReferences(settlement('Vizag Vendors', 12000, 'VV-9001 (New Ref)', 'pays Vizag Vendors Rs 12,000 against a new reference'), openBills)).toBeNull();
  });

  it('accepts settling a bill raised earlier in the same batch', () => {
    const raised = [
      { ...entry(2, ['purchase_voucher_basics'], 'Purchase'), correct_account: 'Vizag Vendors', dr_cr: 'Cr', amount: 17700, bill_reference: 'VV-556' },
      { ...entry(2, ['purchase_voucher_basics'], 'Purchase'), correct_account: 'Purchases', dr_cr: 'Dr', amount: 17700, bill_reference: 'VV-556' },
    ] as GeneratedExercise['answer_key']['entries'];
    expect(checkSettlementReferences(settlement('Vizag Vendors', 17700, 'VV-556', 'full settlement of VV-556', raised), openBills)).toBeNull();
  });

  it('ignores receipts/payments with no bill reference (advances, expenses)', () => {
    expect(checkSettlementReferences(settlement('Rent', 28000, null as unknown as string, 'pays office rent'), openBills)).toBeNull();
  });
});

describe('checkSettlementReferences: an expense debited against a settled bill is rejected', () => {
  it('flags "pays Rent against HR-118" when HR-118 is not an open bill of Rent', () => {
    const generated = {
      scenario: '',
      transactions: [{ sequence: 1, description: 'pays Rent Rs 40,000 in full settlement of bill HR-118' }],
      difficulty_level: 'L1',
      variant: 'A',
      answer_key: { entries: [
        { ...entry(1, ['payment_voucher_basics'], 'Payment'), correct_account: 'Rent', dr_cr: 'Dr', amount: 40000, bill_reference: 'HR-118 (full settlement)' },
        { ...entry(1, ['payment_voucher_basics'], 'Payment'), correct_account: 'HDFC Bank — 1234', dr_cr: 'Cr', amount: 40000, bill_reference: 'HR-118 (full settlement)' },
      ] },
    } as unknown as GeneratedExercise;
    const error = checkSettlementReferences(generated, [{ party: 'Delhi Bazaar', ref: 'INV-022', open: 112100, side: 'receivable' }]);
    expect(error).toContain('HR-118');
    expect(error).toContain('Rent');
  });
});

import { fillBillReferencesFromText } from './generate-exercise';

describe('fillBillReferencesFromText (Garima Level 4: bills named in text, null in key — 2026-09-03)', () => {
  const base = (description: string, voucherType: string, ref: string | null) => ({
    scenario: '', difficulty_level: 'L1', variant: 'A',
    transactions: [{ sequence: 1, description }],
    answer_key: { entries: [
      { ...entry(1, ['purchase_voucher_basics'], voucherType), bill_reference: ref },
      { ...entry(1, ['purchase_voucher_basics'], voucherType), correct_account: 'HDFC Bank — 1234', bill_reference: ref },
    ] },
  }) as unknown as GeneratedExercise;

  it('copies "bill DT-2301" from a purchase pointer into every leg of that sequence', () => {
    const filled = fillBillReferencesFromText(base('On 02-Jul-2026, an invoice arrived from Deccan Traders, bill DT-2301: post it from the attached invoice.', 'Purchase', null));
    expect(filled.answer_key.entries.map((e) => e.bill_reference)).toEqual(['DT-2301', 'DT-2301']);
  });

  it('copies "against bill INV-016" from a receipt pointer', () => {
    const filled = fillBillReferencesFromText(base('On 14-Jul-2026, a receipt from Karnataka Emporium against bill INV-016 lands in the bank.', 'Receipt', null));
    expect(filled.answer_key.entries[0].bill_reference).toBe('INV-016');
  });

  it('leaves an existing reference and non-bill vouchers alone', () => {
    const kept = fillBillReferencesFromText(base('bill DT-2301', 'Purchase', 'DT-2301 (New Ref)'));
    expect(kept.answer_key.entries[0].bill_reference).toBe('DT-2301 (New Ref)');
    const contra = fillBillReferencesFromText(base('cash deposit, slip CD-2026/07', 'Contra', null));
    expect(contra.answer_key.entries[0].bill_reference).toBeNull();
  });
});

describe('fillBillReferencesFromText: propagates a party-leg reference to every leg; reads "bill ref X"', () => {
  it('copies MS/812 from the party leg onto the Purchases leg', () => {
    const generated = {
      scenario: '', difficulty_level: 'L1', variant: 'A',
      transactions: [{ sequence: 1, description: 'an invoice arrived from Mumbai Suppliers, bill ref MS/812: post it' }],
      answer_key: { entries: [
        { ...entry(1, ['purchase_voucher_basics'], 'Purchase'), correct_account: 'Purchases', dr_cr: 'Dr', bill_reference: null },
        { ...entry(1, ['purchase_voucher_basics'], 'Purchase'), correct_account: 'Mumbai Suppliers', dr_cr: 'Cr', bill_reference: 'MS/812' },
      ] },
    } as unknown as GeneratedExercise;
    expect(fillBillReferencesFromText(generated).answer_key.entries.map((e) => e.bill_reference)).toEqual(['MS/812', 'MS/812']);
  });
  it('reads "bill ref MA/205" when no leg has a reference', () => {
    const generated = {
      scenario: '', difficulty_level: 'L1', variant: 'A',
      transactions: [{ sequence: 1, description: 'an invoice arrived from Mehta & Associates, bill ref MA/205: post it' }],
      answer_key: { entries: [{ ...entry(1, ['purchase_voucher_basics'], 'Purchase'), correct_account: 'Mehta & Associates', dr_cr: 'Cr', bill_reference: null }] },
    } as unknown as GeneratedExercise;
    expect(fillBillReferencesFromText(generated).answer_key.entries[0].bill_reference).toBe('MA/205');
  });
});

import { checkPartyTaxConsistency } from './generate-exercise';

describe('checkPartyTaxConsistency (Deccan Traders relocated to "Telangana", Yeshas Level 3 — 2026-09-03)', () => {
  const purchase = (party: string, heads: ('IGST' | 'CGST' | 'SGST')[]) =>
    ({
      scenario: '', difficulty_level: 'L1', variant: 'A',
      transactions: [{ sequence: 1, description: 'invoice from ' + party }],
      answer_key: { entries: [
        { ...entry(1, ['purchase_voucher_basics'], 'Purchase'), correct_account: 'Purchases', dr_cr: 'Dr', amount: 30000 },
        ...heads.map((head) => ({ ...entry(1, ['gst_classification'], 'Purchase'), correct_account: `Input ${head}`, dr_cr: 'Dr', amount: 2700, gst_head: head })),
        { ...entry(1, ['purchase_voucher_basics'], 'Purchase'), correct_account: party, dr_cr: 'Cr', amount: 35400 },
      ] },
    }) as unknown as GeneratedExercise;
  const known = new Map<string, 'intra' | 'inter'>([['Deccan Traders', 'intra'], ['Mumbai Suppliers', 'inter']]);

  it('rejects IGST on a party the books tax intra-state', () => {
    const error = checkPartyTaxConsistency(purchase('Deccan Traders', ['IGST']), known);
    expect(error).toContain('Deccan Traders');
    expect(error).toContain('inter-state');
  });

  it('accepts the treatment the books already use, and any treatment for a new party', () => {
    expect(checkPartyTaxConsistency(purchase('Deccan Traders', ['CGST', 'SGST']), known)).toBeNull();
    expect(checkPartyTaxConsistency(purchase('Mumbai Suppliers', ['IGST']), known)).toBeNull();
    expect(checkPartyTaxConsistency(purchase('Brand New Vendor', ['IGST']), known)).toBeNull();
  });
});

// ---------------------------------------------------------------- 2026-09-17 audit

import { vi } from 'vitest';
import { finalizeBatch, generateDiagnosticExercise, runGenerationChecks } from './generate-exercise';

type AuditEntry = GeneratedExercise['answer_key']['entries'][number];
const auditLeg = (sequence: number, voucherType: string, account: string, drCr: 'Dr' | 'Cr', amount: number, extra: Partial<AuditEntry> = {}): AuditEntry => ({
  ...entry(sequence, [voucherType === 'Contra' ? 'contra_voucher_basics' : voucherType === 'Receipt' ? 'receipt_voucher_basics' : voucherType === 'Payment' ? 'payment_voucher_basics' : voucherType === 'Sales' ? 'sales_voucher_basics' : 'purchase_voucher_basics'] as ConceptTag[], voucherType),
  correct_account: account,
  dr_cr: drCr,
  amount,
  ...extra,
});
const auditBatch = (descriptions: string[], entries: AuditEntry[]): GeneratedExercise => ({
  scenario: 'Batch: same company, continuing.',
  transactions: descriptions.map((description, index) => ({ sequence: index + 1, description })),
  difficulty_level: 'L1',
  variant: 'A',
  answer_key: { entries },
});

describe('cash feasibility walks dates, then sequence (2026-09-17 audit)', () => {
  it('rejects a payment on the 2nd funded only by a receipt on the 31st (July, opening 1,000)', () => {
    const july = auditBatch(
      ['On 31-Jul-2024, Delhi Bazaar pays Rs 50,000.', 'On 02-Jul-2024, pay Mumbai Suppliers Rs 40,000.'],
      [
        auditLeg(1, 'Receipt', 'HDFC Bank — 1234', 'Dr', 50000),
        auditLeg(1, 'Receipt', 'Delhi Bazaar', 'Cr', 50000),
        auditLeg(2, 'Payment', 'Mumbai Suppliers', 'Dr', 40000),
        auditLeg(2, 'Payment', 'HDFC Bank — 1234', 'Cr', 40000),
      ],
    );
    const error = checkCashFeasibility(july, { cash: 0, bank: 1000 });
    expect(error).toContain('transaction 2 (dated 02-Jul-2024)');
    expect(checkCashFeasibility(july, { cash: 0, bank: 1000 }, { overdraftAllowed: true })).toBeNull();
  });

  it('rejects sequence 1 receipt on 25-May and sequence 2 payment on 10-May with opening 10,000', () => {
    const may = auditBatch(
      ['On 25-May-2024, receipt from Delhi Bazaar Rs 30,000.', 'On 10-May-2024, payment to Mumbai Suppliers Rs 25,000.'],
      [
        auditLeg(1, 'Receipt', 'HDFC Bank — 1234', 'Dr', 30000),
        auditLeg(1, 'Receipt', 'Delhi Bazaar', 'Cr', 30000),
        auditLeg(2, 'Payment', 'Mumbai Suppliers', 'Dr', 25000),
        auditLeg(2, 'Payment', 'HDFC Bank — 1234', 'Cr', 25000),
      ],
    );
    expect(checkCashFeasibility(may, { cash: 0, bank: 10000 })).toContain('Bank feasibility violated: transaction 2');
  });

  it('finalizeBatch checks the appended GST payment against the bank on its own date', () => {
    const july = auditBatch(
      ['On 25-Jul-2024, Delhi Bazaar pays Rs 50,000.'],
      [auditLeg(1, 'Receipt', 'HDFC Bank — 1234', 'Dr', 50000), auditLeg(1, 'Receipt', 'Delhi Bazaar', 'Cr', 50000)],
    );
    const outcome = finalizeBatch(july, {
      licenseMode: 'licensed',
      month: { monthIndex: 6, year: 2024 },
      cashPosition: { cash: 0, bank: 1000 },
      monthEnd: {
        priorKeys: [{ opening_balances: [{ account: 'GST Payable', dr_cr: 'Cr', amount: 40000 }], entries: [] }],
        concepts: ['gst_payment'],
        month: { monthIndex: 6, year: 2024 },
        licenseMode: 'licensed',
        bankAccount: 'HDFC Bank — 1234',
        bankAfterBatch: 51000,
      },
    });
    // The payment is on the 20th; the receipt that would fund it lands on the 25th.
    expect(outcome.errors.join(' ')).toContain('transaction 2 (dated 20-Jul-2024)');
  });

  it('finalizeBatch reports a payment the whole batch cannot fund', () => {
    const july = auditBatch(['On 05-Jul-2024, a cash sale.'], [auditLeg(1, 'Sales', 'Cash', 'Dr', 1000), auditLeg(1, 'Sales', 'Sales', 'Cr', 1000)]);
    const outcome = finalizeBatch(july, {
      licenseMode: 'educational',
      month: { monthIndex: 6, year: 2024 },
      cashPosition: { cash: 0, bank: 1000 },
      monthEnd: {
        priorKeys: [{ opening_balances: [{ account: 'GST Payable', dr_cr: 'Cr', amount: 40000 }], entries: [] }],
        concepts: ['gst_payment'],
        month: { monthIndex: 6, year: 2024 },
        licenseMode: 'educational',
        bankAccount: 'HDFC Bank — 1234',
        bankAfterBatch: 1000,
      },
    });
    expect(outcome.errors.join(' ')).toContain('GST payment infeasible');
    expect(outcome.generated.transactions[0].description).toContain('02-Jul-2024');
  });
});

describe('checkSettlementReferences per reference (2026-09-17 audit)', () => {
  const openBills = [{ party: 'Deccan Traders', ref: 'DT/334', open: 69620, side: 'payable' as const }];

  it('checks the bill next to an advance instead of skipping the whole reference', () => {
    const batch = auditBatch(
      ['On 05-Jun-2024, pay Deccan Traders.'],
      [
        auditLeg(1, 'Payment', 'Deccan Traders', 'Dr', 50000, { bill_reference: 'ADV-S03 (Advance), Against DT-9999' }),
        auditLeg(1, 'Payment', 'HDFC Bank — 1234', 'Cr', 50000),
      ],
    );
    expect(checkSettlementReferences(batch, openBills)).toContain('settles "DT-9999"');
  });

  it('gives a bill raised in the batch its real balance, less what the batch already paid', () => {
    const batch = auditBatch(
      ['On 03-Jun-2024, bill VV-556.', 'On 10-Jun-2024, part payment.', 'On 20-Jun-2024, another payment.'],
      [
        auditLeg(1, 'Purchase', 'Purchases', 'Dr', 17700),
        auditLeg(1, 'Purchase', 'Vizag Vendors', 'Cr', 17700, { bill_reference: 'VV-556' }),
        auditLeg(2, 'Payment', 'Vizag Vendors', 'Dr', 10000, { bill_reference: 'Against VV-556' }),
        auditLeg(2, 'Payment', 'HDFC Bank — 1234', 'Cr', 10000),
        auditLeg(3, 'Payment', 'Vizag Vendors', 'Dr', 10000, { bill_reference: 'Against VV-556' }),
        auditLeg(3, 'Payment', 'HDFC Bank — 1234', 'Cr', 10000),
      ],
    );
    expect(checkSettlementReferences(batch, [])).toContain('transaction 3 pays/receives 10000 against VV-556 for Vizag Vendors, but only 7700');
  });

  it('checks credit notes, debit notes and journals that settle bills', () => {
    const batch = auditBatch(
      ['On 05-Jun-2024, debit note.', 'On 06-Jun-2024, write off.'],
      [
        auditLeg(1, 'Debit Note', 'Deccan Traders', 'Dr', 80000, { bill_reference: 'DN-12, Against DT/334' }),
        auditLeg(1, 'Debit Note', 'Purchase Returns', 'Cr', 80000),
        auditLeg(2, 'Journal', 'Bad Debts Written Off', 'Dr', 5000),
        auditLeg(2, 'Journal', 'Delhi Bazaar', 'Cr', 5000, { bill_reference: 'Against INV-404' }),
      ],
    );
    const message = checkSettlementReferences(batch, openBills);
    expect(message).toContain('transaction 1 pays/receives 80000 against DT/334');
    expect(message).toContain('transaction 2 allocates a journal against "INV-404"');
  });
});

describe('fillBillReferencesFromText word capture (2026-09-17 audit)', () => {
  const purchase = (description: string) =>
    auditBatch([description], [auditLeg(1, 'Purchase', 'Advertisement & Marketing', 'Dr', 10000), auditLeg(1, 'Purchase', 'Signage Advertising', 'Cr', 10000)]);

  it('never reads "billboard-advertising" or "inventory-related" as bill numbers', () => {
    expect(fillBillReferencesFromText(purchase('On 05-Jun-2024, billboard-advertising for inventory-related promotion.')).answer_key.entries[0].bill_reference).toBeNull();
  });

  it('keeps every bill a line names', () => {
    const filled = fillBillReferencesFromText(purchase('On 05-Jun-2024, bills SA-101 and SA-102 arrived.'));
    expect(filled.answer_key.entries[0].bill_reference).toBe('SA-101, SA-102');
  });
});

describe('runGenerationChecks shares the hard checks (2026-09-17 audit)', () => {
  const context = {
    month: { label: 'June 2024', monthIndex: 5, year: 2024 },
    cashPosition: { cash: 10000, bank: 100000 },
    openBills: [],
    partyTaxClasses: new Map(),
    priorRefs: new Set<string>(),
    tdsHistory: new Map(),
    documentsMode: false,
    companyName: 'Blossom Retail Pvt Ltd',
    stateCodeOf: () => '29',
    payeeTypeOf: () => 'other' as const,
  };

  it('passes a clean batch and rejects a non-canonical date and a text/key mismatch', () => {
    const clean = auditBatch(
      ['On 05-Jun-2024, sell goods to Karnataka Emporium, invoice INV-5001, Rs 10,000 plus CGST Rs 900 and SGST Rs 900, total Rs 11,800.'],
      [
        auditLeg(1, 'Sales', 'Karnataka Emporium', 'Dr', 11800, { bill_reference: 'INV-5001' }),
        auditLeg(1, 'Sales', 'Sales', 'Cr', 10000),
        auditLeg(1, 'Sales', 'Output CGST', 'Cr', 900, { gst_head: 'CGST', gst_rate: 9 }),
        auditLeg(1, 'Sales', 'Output SGST', 'Cr', 900, { gst_head: 'SGST', gst_rate: 9 }),
      ],
    );
    expect(runGenerationChecks(clean, context).hard).toEqual([]);
    const messy = { ...clean, transactions: [{ sequence: 1, description: 'On June 5, 2024, sell goods to Karnataka Emporium, invoice INV-5002, Rs 10,000.' }] };
    const hard = runGenerationChecks(messy, context).hard.join(' ');
    expect(hard).toContain('Date format violated');
    expect(hard).toContain('names INV-5002');
  });
});

describe('generateDiagnosticExercise runs the hard checks with retry (2026-09-17 audit)', () => {
  const good = auditBatch(
    ['On 03-Apr-2024, receive Rs 5,000 from Delhi Bazaar into the bank.'],
    [auditLeg(1, 'Receipt', 'HDFC Bank — 1234', 'Dr', 5000), auditLeg(1, 'Receipt', 'Delhi Bazaar', 'Cr', 5000)],
  );
  const undated = { ...good, transactions: [{ sequence: 1, description: 'Receive Rs 5,000 from Delhi Bazaar into the bank.' }] };

  it('retries a batch that fails a hard check and persists the one that passes', async () => {
    const complete = vi.fn().mockResolvedValueOnce(undated).mockResolvedValueOnce(good);
    const persist = vi.fn().mockResolvedValue({ id: 'exercise-1' });
    const result = await generateDiagnosticExercise({} as never, 'learner-1', 'licensed', { complete, persist });
    expect(result).toEqual({ id: 'exercise-1' });
    expect(complete).toHaveBeenCalledTimes(2);
    const retryMessages = complete.mock.calls[1][0].messages as { content: string }[];
    expect(retryMessages.some((message) => message.content.includes('carries no date'))).toBe(true);
    expect(persist).toHaveBeenCalledWith({}, 'learner-1', good);
  });

  it('never persists a batch that keeps failing', async () => {
    const complete = vi.fn().mockResolvedValue(undated);
    const persist = vi.fn();
    await expect(generateDiagnosticExercise({} as never, 'learner-1', 'licensed', { complete, persist })).rejects.toThrow('failed validation after 3 attempts');
    expect(persist).not.toHaveBeenCalled();
  });
});

describe('checkSettlementReferences on a journal that reopens a bill (carried rectifications, 2026-09-22)', () => {
  it('needs no open bill for an explicit New Ref, and still rejects a plain allocation', () => {
    const reopen = auditBatch(
      ['On 03-Jun-2025, post a rectification journal reopening KE-305 for Rs 34,900.'],
      [
        auditLeg(1, 'Journal', 'Kolkata Emporium', 'Dr', 34900, { bill_reference: 'KE-305 (New Ref)' }),
        auditLeg(1, 'Journal', 'Suspense', 'Cr', 34900),
      ],
    );
    expect(checkSettlementReferences(reopen, [])).toBeNull();

    const plain = auditBatch(
      ['On 03-Jun-2025, post a journal against KE-305 for Rs 34,900.'],
      [
        auditLeg(1, 'Journal', 'Kolkata Emporium', 'Dr', 34900, { bill_reference: 'KE-305' }),
        auditLeg(1, 'Journal', 'Suspense', 'Cr', 34900),
      ],
    );
    expect(checkSettlementReferences(plain, [])).toContain('transaction 1 allocates a journal against "KE-305"');
  });
});
