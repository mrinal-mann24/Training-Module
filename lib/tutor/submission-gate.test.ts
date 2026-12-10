import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDayBookXml } from '@/lib/parsing/daybook';
import { parseTrialBalanceXml } from '@/lib/parsing/trialbalance';
import { runValidityGate } from './submission-gate';
import type { ExerciseForLearner } from '@/lib/db/queries/exercises';

const sampleDayBookPath = path.resolve(__dirname, '../../xmls/DayBook.xml');
const sampleTrialBalPath = path.resolve(__dirname, '../../xmls/TrialBal.xml');

function makeExercise(transactionCount: number): ExerciseForLearner {
  return {
    id: 'exercise-1',
    kind: 'diagnostic',
    scenario: 'A scenario.',
    transactions: Array.from({ length: transactionCount }, (_, index) => ({
      sequence: index + 1,
      description: `Transaction ${index + 1}`,
    })),
    reviewPacketItems: [],
    documentsOnly: false,
    difficulty_level: 'L0',
    variant: 'A',
    requiredParts: ['daybook_xml', 'trialbalance_xml'],
    packFiles: [],
    expectedVoucherCount: null,
    created_at: new Date().toISOString(),
  };
}

describe('runValidityGate', () => {
  it('rejects the real sparse Trial Balance sample as too group-level', () => {
    const dayBook = parseDayBookXml(readFileSync(sampleDayBookPath));
    const trialBalance = parseTrialBalanceXml(readFileSync(sampleTrialBalPath));
    const exercise = makeExercise(1);

    const result = runValidityGate(dayBook, trialBalance, exercise, '2026-04-01');

    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.map((error) => error.code)).toContain('trial_balance_too_sparse');
    }
  });

  it('accepts a Day Book whose voucher count matches the exercise and dates are in period', () => {
    const dayBook = parseDayBookXml(readFileSync(sampleDayBookPath));
    const richTrialBalance = {
      ledgers: [
        // A real ledger-wise export has 35+ rows; the gate floor is 15.
        ...Array.from({ length: 12 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })),
        { ledgerName: 'Material purchase', closingDebit: 423000, closingCredit: 0 },
        { ledgerName: 'IGST Payable', closingDebit: 0, closingCredit: 21150 },
        { ledgerName: 'Parekh Integrated Services Pvt Ltd', closingDebit: 0, closingCredit: 444150 },
      ],
    };
    const exercise = makeExercise(1);

    const result = runValidityGate(dayBook, richTrialBalance, exercise, '2026-04-01');

    expect(result.status).toBe('valid');
  });

  it('uses expectedVoucherCount over transactions.length for pack exercises', () => {
    const dayBook = parseDayBookXml(readFileSync(sampleDayBookPath)); // 1 voucher
    const richTrialBalance = {
      ledgers: [
        // A real ledger-wise export has 35+ rows; the gate floor is 15.
        ...Array.from({ length: 12 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })),
        { ledgerName: 'Material purchase', closingDebit: 423000, closingCredit: 0 },
        { ledgerName: 'IGST Payable', closingDebit: 0, closingCredit: 21150 },
        { ledgerName: 'Parekh Integrated Services Pvt Ltd', closingDebit: 0, closingCredit: 444150 },
      ],
    };
    // Pack exercise: transactions is empty (they live in the pack files) —
    // without expectedVoucherCount the gate would demand 0 vouchers.
    const packExercise = { ...makeExercise(0), expectedVoucherCount: 1 };
    expect(runValidityGate(dayBook, richTrialBalance, packExercise, '2026-04-01').status).toBe('valid');

    const mismatchedPack = { ...makeExercise(0), expectedVoucherCount: 98 };
    const result = runValidityGate(dayBook, richTrialBalance, mismatchedPack, '2026-04-01');
    expect(result.status).toBe('invalid');
  });

  it('tolerates a small voucher-count deviation for pack exercises', () => {
    // The pilot precedent: a 99-voucher daybook against a 98-voucher key was
    // scored, not bounced. The engine's similarity matcher + VOUCHER_MISSING
    // handle the difference; only an obviously-incomplete export is rejected.
    const twoVoucherDayBook = {
      vouchers: [
        {
          voucherType: 'Purchase',
          date: '20260405',
          narration: 'x',
          ledgerEntries: [
            { ledgerName: 'A', amount: 1, drOrCr: 'Dr' as const, billAllocations: [] },
          ],
        },
        {
          voucherType: 'Payment',
          date: '20260406',
          narration: 'x',
          ledgerEntries: [
            { ledgerName: 'B', amount: 1, drOrCr: 'Cr' as const, billAllocations: [] },
          ],
        },
      ],
    };
    const richTrialBalance = {
      ledgers: [
        // A real ledger-wise export has 35+ rows; the gate floor is 15.
        ...Array.from({ length: 12 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })),
        { ledgerName: 'A', closingDebit: 1, closingCredit: 0 },
        { ledgerName: 'B', closingDebit: 0, closingCredit: 1 },
        { ledgerName: 'C', closingDebit: 0, closingCredit: 0 },
      ],
    };
    // Expected 2, submitted 2±(10% rounded up = 1): 2 is fine, 1 is fine, and
    // a 4-voucher submission against an expected 2 is out of band.
    expect(
      runValidityGate(twoVoucherDayBook, richTrialBalance, { ...makeExercise(0), expectedVoucherCount: 2 }, '2026-04-01')
        .status,
    ).toBe('valid');
    expect(
      runValidityGate(twoVoucherDayBook, richTrialBalance, { ...makeExercise(0), expectedVoucherCount: 3 }, '2026-04-01')
        .status,
    ).toBe('valid');
  });

  it('rejects a voucher count mismatch against the exercise scenario', () => {
    const dayBook = parseDayBookXml(readFileSync(sampleDayBookPath));
    const richTrialBalance = {
      ledgers: [
        // A real ledger-wise export has 35+ rows; the gate floor is 15.
        ...Array.from({ length: 12 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })),
        { ledgerName: 'Material purchase', closingDebit: 423000, closingCredit: 0 },
        { ledgerName: 'IGST Payable', closingDebit: 0, closingCredit: 21150 },
        { ledgerName: 'Parekh Integrated Services Pvt Ltd', closingDebit: 0, closingCredit: 444150 },
      ],
    };
    const exercise = makeExercise(3);

    const result = runValidityGate(dayBook, richTrialBalance, exercise, '2026-04-01');

    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.map((error) => error.code)).toContain('voucher_count_mismatch');
    }
  });

  it('rejects voucher dates before the Books Begin Date', () => {
    const dayBook = parseDayBookXml(readFileSync(sampleDayBookPath));
    const richTrialBalance = {
      ledgers: [
        // A real ledger-wise export has 35+ rows; the gate floor is 15.
        ...Array.from({ length: 12 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })),
        { ledgerName: 'Material purchase', closingDebit: 423000, closingCredit: 0 },
        { ledgerName: 'IGST Payable', closingDebit: 0, closingCredit: 21150 },
        { ledgerName: 'Parekh Integrated Services Pvt Ltd', closingDebit: 0, closingCredit: 444150 },
      ],
    };
    const exercise = makeExercise(1);

    const result = runValidityGate(dayBook, richTrialBalance, exercise, '2026-09-01');

    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.map((error) => error.code)).toContain('voucher_dates_out_of_period');
    }
  });
});

describe('no month-day rule (Phase 3, spec 15)', () => {
  it('accepts mid-month voucher dates: Educational Mode dating is enforced at generation, never by the gate', () => {
    const dayBook = {
      vouchers: [
        {
          voucherType: 'Payment',
          date: '20260415',
          narration: 'x',
          ledgerEntries: [
            { ledgerName: 'Some Vendor', amount: 100, drOrCr: 'Dr' as const, billAllocations: [] },
            { ledgerName: 'HDFC Bank', amount: 100, drOrCr: 'Cr' as const, billAllocations: [] },
          ],
        },
      ],
    };
    const richTrialBalance = {
      ledgers: [
        // A real ledger-wise export has 35+ rows; the gate floor is 15.
        ...Array.from({ length: 12 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })),
        { ledgerName: 'Some Vendor', closingDebit: 100, closingCredit: 0 },
        { ledgerName: 'HDFC Bank', closingDebit: 0, closingCredit: 100 },
        { ledgerName: 'Cash', closingDebit: 500, closingCredit: 0 },
      ],
    };

    const result = runValidityGate(dayBook, richTrialBalance, makeExercise(1), '2026-04-01');

    expect(result.status).toBe('valid');
  });
});

describe('voucher dates may run ahead of the wall clock when the exercise month does (2026-09-03)', () => {
  const futureExercise = { ...makeExercise(1), transactions: [{ sequence: 1, description: 'On 15-Dec-2030, pay office rent by bank transfer.' }] };
  const trialBalance = { ledgers: Array.from({ length: 16 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })) };
  const dayBookOn = (date: string) => ({
    vouchers: [{
      voucherType: 'Payment', date, narration: 'rent',
      ledgerEntries: [
        { ledgerName: 'Rent', amount: 25000, drOrCr: 'Dr' as const, billAllocations: [] },
        { ledgerName: 'HDFC Bank', amount: 25000, drOrCr: 'Cr' as const, billAllocations: [] },
      ],
    }],
  });

  it('accepts a voucher inside the exercise month even though it is in the future', () => {
    expect(runValidityGate(dayBookOn('20301221'), trialBalance, futureExercise, '2026-04-01').status).toBe('valid');
  });

  it('still rejects a voucher beyond the exercise month', () => {
    const result = runValidityGate(dayBookOn('20310105'), trialBalance, futureExercise, '2026-04-01');
    expect(result.status).toBe('invalid');
  });
});

describe('a split or combined posting passes the gate on a generated month (2026-09-30)', () => {
  const trialBalance = { ledgers: Array.from({ length: 16 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })) };
  const dayBookWith = (count: number) => ({
    vouchers: Array.from({ length: count }, (_, i) => ({
      voucherType: 'Payment',
      date: '20260405',
      narration: `entry ${i + 1}`,
      ledgerEntries: [
        { ledgerName: 'Rent', amount: 100, drOrCr: 'Dr' as const, billAllocations: [] },
        { ledgerName: 'HDFC Bank', amount: 100, drOrCr: 'Cr' as const, billAllocations: [] },
      ],
    })),
  });
  const fiveEntries = makeExercise(5);

  it('accepts one voucher more or one fewer than the month has entries', () => {
    expect(runValidityGate(dayBookWith(6), trialBalance, fiveEntries, '2026-04-01').status).toBe('valid');
    expect(runValidityGate(dayBookWith(4), trialBalance, fiveEntries, '2026-04-01').status).toBe('valid');
  });

  it('never accepts an empty Day Book, even when the band would allow it', () => {
    expect(runValidityGate(dayBookWith(0), trialBalance, makeExercise(1), '2026-04-01').status).toBe('invalid');
  });

  it('still rejects a count that is clearly a missing chunk or a wrong period', () => {
    for (const count of [3, 7]) {
      const result = runValidityGate(dayBookWith(count), trialBalance, fiveEntries, '2026-04-01');
      expect(result.status).toBe('invalid');
      if (result.status === 'invalid') expect(result.errors.map((error) => error.code)).toEqual(['voucher_count_mismatch']);
    }
  });
});

// Regression (2026-12-10). G Nethraan's December was scored at 10:57, January
// was issued at 10:58, and at 11:05 he sent the December files again. Twelve
// December vouchers, the same count January has, passed the gate and were
// scored against January: 43.8%, every January concept failed, his nine
// mastered concepts fell to one and February left documents mode. Prajwal's
// July file was scored against August the same way on 7 December (36.1%).
describe('a Day Book for another month is not scored (2026-12-10)', () => {
  const trialBalance = { ledgers: Array.from({ length: 16 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })) };
  const january = {
    ...makeExercise(2),
    transactions: [
      { sequence: 1, description: 'On 02-Jan-2025, withdraw Rs 10,000 from the bank for office cash.' },
      { sequence: 2, description: 'On 15-Jan-2025, pay office rent by bank transfer.' },
    ],
  };
  const dayBookOn = (...dates: string[]) => ({
    vouchers: dates.map((date, i) => ({
      voucherType: 'Payment',
      date,
      narration: `entry ${i + 1}`,
      ledgerEntries: [
        { ledgerName: 'Rent', amount: 100, drOrCr: 'Dr' as const, billAllocations: [] },
        { ledgerName: 'HDFC Bank', amount: 100, drOrCr: 'Cr' as const, billAllocations: [] },
      ],
    })),
  });

  it('rejects last month\'s export, naming the month asked for and the month sent', () => {
    const result = runValidityGate(dayBookOn('20241202', '20241215'), trialBalance, january, '2024-04-01');
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.map((error) => error.code)).toEqual(['day_book_wrong_month']);
      expect(result.errors[0].message).toContain('January 2025');
      expect(result.errors[0].message).toContain('December 2024');
    }
  });

  it('accepts the month itself, and an export that also holds an earlier month\'s corrected voucher', () => {
    expect(runValidityGate(dayBookOn('20250102', '20250115'), trialBalance, january, '2024-04-01').status).toBe('valid');
    expect(runValidityGate(dayBookOn('20241215', '20250115'), trialBalance, january, '2024-04-01').status).toBe('valid');
  });

  it('does not apply when the exercise names no dates (the pack, older drills)', () => {
    expect(runValidityGate(dayBookOn('20241202', '20241215'), trialBalance, makeExercise(2), '2024-04-01').status).toBe('valid');
  });
});

describe('a Day Book exported without its detail (2026-09-29)', () => {
  const trialBalance = { ledgers: Array.from({ length: 16 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })) };
  const exercise = { ...makeExercise(2), transactions: [
    { sequence: 1, description: 'On 05-Apr-2026, pay office rent by bank transfer.' },
    { sequence: 2, description: 'On 06-Apr-2026, pay office rent by bank transfer.' },
  ] };

  it('is named as a format problem, never as blank vouchers to delete', () => {
    const dayBook = { vouchers: [
      { voucherType: 'Payment', date: '20260405', narration: 'rent', ledgerEntries: [] },
      { voucherType: 'Purchase', date: '20260406', narration: '', ledgerEntries: [] },
    ] };
    const result = runValidityGate(dayBook, trialBalance, exercise, '2026-04-01');
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.map((error) => error.code)).toEqual(['day_book_not_detailed']);
      expect(result.errors[0].message).not.toMatch(/delete/i);
    }
  });
});

describe('blank vouchers are bounced at the gate (2026-09-10)', () => {
  const trialBalance = { ledgers: Array.from({ length: 16 }, (_, i) => ({ ledgerName: `Ledger ${i + 1}`, closingDebit: 1, closingCredit: 0 })) };
  const exercise = { ...makeExercise(2), transactions: [
    { sequence: 1, description: 'On 05-Apr-2026, pay office rent by bank transfer.' },
    { sequence: 2, description: 'On 06-Apr-2026, pay office rent by bank transfer.' },
  ] };

  it('names the blank voucher and rejects the upload', () => {
    const dayBook = { vouchers: [
      { voucherType: 'Payment', date: '20260405', narration: 'rent', ledgerEntries: [
        { ledgerName: 'Rent', amount: 25000, drOrCr: 'Dr' as const, billAllocations: [] },
        { ledgerName: 'HDFC Bank', amount: 25000, drOrCr: 'Cr' as const, billAllocations: [] },
      ] },
      { voucherType: 'Purchase', date: '20260406', narration: '', ledgerEntries: [] },
    ] };
    const result = runValidityGate(dayBook, trialBalance, exercise, '2026-04-01');
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      const blank = result.errors.find((error) => error.code === 'blank_vouchers');
      expect(blank?.message).toContain('Purchase voucher no. 2 dated 06-Apr-2026');
    }
  });
});
