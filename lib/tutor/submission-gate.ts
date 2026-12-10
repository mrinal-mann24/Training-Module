import type { ParsedDayBook, ParsedTrialBalance } from '@/lib/schemas/voucher';
import type { ExerciseForLearner } from '@/lib/db/queries/exercises';
import { extractTransactionDate } from '@/lib/documents/invoice-figures';

export type ValidityError = {
  code: string;
  message: string;
};

export type ValidityGateResult =
  | { status: 'valid' }
  | { status: 'invalid'; errors: ValidityError[] };

// ASSUMPTION: a Trial Balance export with only a handful of rows is, by
// definition, group-level-only rather than ledger-level — a real chart of
// accounts used across an exercise's transactions has far more distinct
// ledgers than this. The spec's own sample (2 rows: "Current Liabilities",
// "Purchase Accounts" — Tally group names, not specific ledgers) is the
// sparse case being rejected here. The export format has no tag that
// distinguishes "group" from "ledger" rows structurally, so a minimum count
// is the only available structural signal. Revisit this threshold once a
// real ledger-level sample is available to calibrate against.
// A group-wise Trial Balance export (Capital Account, Current Liabilities,
// Sales Accounts…) has 9-10 rows; even the smallest ledger-wise export of
// this company has 35+. The old floor of 3 let group-wise files through
// (Yeshas's May, 2026-09-03) and the tie-out then matched nothing. 15 keeps
// every real ledger-wise export and rejects every group-wise one seen.
const MIN_TRIAL_BALANCE_LEDGER_ROWS = 15;

// Runs after both files have parsed successfully. Checks are structural only —
// nothing here reads exercise.answer_key, since scoring doesn't exist until Unit 06.
export function runValidityGate(
  dayBook: ParsedDayBook,
  trialBalance: ParsedTrialBalance,
  exercise: ExerciseForLearner,
  booksBeginDate: string,
): ValidityGateResult {
  const errors: ValidityError[] = [];

  if (trialBalance.ledgers.length < MIN_TRIAL_BALANCE_LEDGER_ROWS) {
    errors.push({
      code: 'trial_balance_too_sparse',
      message:
        'This Trial Balance shows account groups, not the individual ledgers. It has to be exported Ledger-wise, with every ledger on its own row.',
    });
  }

  const voucherDateError = checkVoucherDatesInPeriod(dayBook, booksBeginDate, exercise);
  if (voucherDateError) {
    errors.push(voucherDateError);
  }

  // Another month's export is one problem with one fix, so it is reported
  // alone: a count note on top would only send the learner looking for
  // missing postings in the wrong file.
  const wrongMonthError = checkDayBookMonth(dayBook, exercise);
  if (wrongMonthError) {
    errors.push(wrongMonthError);
  }

  const voucherCountError = wrongMonthError ? null : checkVoucherCount(dayBook, exercise);
  if (voucherCountError) {
    errors.push(voucherCountError);
  }
  const blankVoucherError = checkBlankVouchers(dayBook);
  if (blankVoucherError) {
    errors.push(blankVoucherError);
  }

  if (errors.length > 0) {
    return { status: 'invalid', errors };
  }

  return { status: 'valid' };
}

const MONTH_ABBREVIATIONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Tally's 20240430 as a learner reads a date: 30-Apr-2024.
function readableDate(value: string): string {
  const date = parseTallyDate(value);
  return date ? `${String(date.getUTCDate()).padStart(2, '0')}-${MONTH_ABBREVIATIONS[date.getUTCMonth()]}-${date.getUTCFullYear()}` : value;
}

function parseTallyDate(value: string): Date | null {
  const match = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const [, year, month, day] = match;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
}

// The exercise timeline runs one calendar month per batch, so it outruns the
// wall clock: Praveen's Level 6 is dated September 2026 and was exported on
// 3 September 2026 — the old "never in the future" rule rejected it
// (2026-09-03). The window now ends at the later of today and the end of
// the latest month the exercise's own transactions name; wrong years are
// still caught.
function exercisePeriodEnd(exercise: ExerciseForLearner): Date {
  let end = new Date();
  for (const transaction of exercise.transactions) {
    const date = extractTransactionDate(transaction.description);
    if (!date) continue;
    const monthEnd = new Date(Date.UTC(date.year, date.monthIndex + 1, 0, 23, 59, 59));
    if (monthEnd > end) end = monthEnd;
  }
  return end;
}

function checkVoucherDatesInPeriod(
  dayBook: ParsedDayBook,
  booksBeginDate: string,
  exercise: ExerciseForLearner,
): ValidityError | null {
  const periodStart = new Date(booksBeginDate);
  const periodEnd = exercisePeriodEnd(exercise);

  const outOfRange = dayBook.vouchers.some((voucher) => {
    const voucherDate = parseTallyDate(voucher.date);
    if (!voucherDate) {
      return true;
    }
    return voucherDate < periodStart || voucherDate > periodEnd;
  });

  if (outOfRange) {
    return {
      code: 'voucher_dates_out_of_period',
      message:
        'Some vouchers in this Day Book fall outside your Books Begin Date or are dated in the future. Check the dates on each voucher in Tally, correct any that are wrong, and re-export.',
    };
  }

  return null;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function monthLabel(key: string): string {
  const [year, month] = key.split('-');
  return `${MONTH_NAMES[Number(month)]} ${year}`;
}

// A Day Book with no voucher in the exercise's own month is another month's
// export (2026-12-10). The date window above runs from the Books Begin Date,
// so last month's file passed it, and with the same number of vouchers it
// passed the count too: G Nethraan's December file was scored against
// January (43.8%), which failed every January concept, reset nine mastered
// concepts and took his next month out of documents mode; Prajwal's July file
// was scored against August the same way. One voucher inside the month is
// enough to pass: a learner may correct an earlier month and export a wider
// range, and the count check still judges that. Exercises whose transactions
// name no date (the pack, older drills) are not checked.
function checkDayBookMonth(dayBook: ParsedDayBook, exercise: ExerciseForLearner): ValidityError | null {
  const exerciseMonths = new Set<string>();
  for (const transaction of exercise.transactions) {
    const date = extractTransactionDate(transaction.description);
    if (date) exerciseMonths.add(`${date.year}-${date.monthIndex}`);
  }
  if (exerciseMonths.size === 0) {
    return null;
  }

  const voucherMonths = new Map<string, number>();
  for (const voucher of dayBook.vouchers) {
    const date = parseTallyDate(voucher.date);
    if (!date) continue;
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
    voucherMonths.set(key, (voucherMonths.get(key) ?? 0) + 1);
  }
  if (voucherMonths.size === 0 || [...voucherMonths.keys()].some((key) => exerciseMonths.has(key))) {
    return null;
  }

  const asked = [...exerciseMonths].map(monthLabel).join(' and ');
  const sent = [...voucherMonths.entries()].sort((a, b) => b[1] - a[1]).map(([key]) => monthLabel(key)).slice(0, 2).join(' and ');
  return {
    code: 'day_book_wrong_month',
    message: `This exercise is for ${asked}, but every voucher in this Day Book is dated ${sent}. It looks like another month's export, so it was not scored. Export the Day Book and the Trial Balance for ${asked} and send those.`,
  };
}

// Pack exercises tolerate a small voucher-count deviation instead of
// requiring exact equality. On a ~100-voucher realistic month, legitimate
// bookkeeping-style differences change the count (an opening JV instead of
// ledger-creation openings, month-end adjustment JVs combined or split,
// per-bill payments instead of one split payment) — the pilot programme's
// reviewer scored Elina's 99-voucher daybook against a 98-voucher key
// without bouncing it, and the engine handles the difference anyway
// (similarity matching + VOUCHER_MISSING scoring). The gate still rejects
// a submission that is OBVIOUSLY incomplete (outside the tolerance band).
// Generated drills (no expectedVoucherCount) keep the exact check: at 3-8
// transactions, any mismatch really does mean a skipped/extra posting.
// 2026-09-30 (production audit): generated months take the same band. A
// learner who posts one entry as two vouchers, or two entries as one, is
// right, and the scorer already reads such composites, but the exact rule
// bounced them before scoring with "post all of them (and only them)". A
// missed posting is now scored as missing, by name, which is better
// feedback than a count.
const VOUCHER_COUNT_TOLERANCE = 0.1;

function checkVoucherCount(
  dayBook: ParsedDayBook,
  exercise: ExerciseForLearner,
): ValidityError | null {
  // Unit 14R: a pack exercise's transactions live inside its authored files,
  // not in exercise.transactions — expectedVoucherCount (set at pack
  // assignment from the authored answer key) is the count source for those.
  const expectedCount = exercise.expectedVoucherCount ?? exercise.transactions.length;
  const actualCount = dayBook.vouchers.length;
  const allowedDeviation = Math.ceil(expectedCount * VOUCHER_COUNT_TOLERANCE);
  if (actualCount > 0 && Math.abs(actualCount - expectedCount) <= allowedDeviation) {
    return null;
  }

  if (exercise.expectedVoucherCount !== null) {
    return {
      code: 'voucher_count_mismatch',
      message: `This exercise works out to around ${expectedCount} vouchers, but the Day Book export contains ${actualCount}: that looks like a big chunk is missing or a different period was exported. Check the export covers the full month, then resubmit.`,
    };
  }

  return {
    code: 'voucher_count_mismatch',
    message: `This exercise has ${expectedCount} transaction${expectedCount === 1 ? '' : 's'} to post, but the Day Book export contains ${actualCount}. Check you have posted all of them in Tally, then export both files again.`,
  };
}

// A saved voucher with no ledger line, or nothing but zero amounts, is not a
// posting (Garima's 1 April purchase no. 3, Yeshas's April payment,
// 2026-09-10 audits). It never matches a transaction and only muddies the
// count, so the upload is bounced with the voucher named: deleting it takes
// seconds and the scored export is then real.
function checkBlankVouchers(dayBook: ParsedDayBook): ValidityError | null {
  const blank = dayBook.vouchers
    .map((voucher, index) => ({ voucher, position: index + 1 }))
    .filter(
      ({ voucher }) =>
        voucher.ledgerEntries.length === 0 || voucher.ledgerEntries.every((entry) => Math.abs(entry.amount) < 0.005),
    );
  if (blank.length === 0) {
    return null;
  }
  // No voucher in the whole file carries a ledger line: these are not blank
  // postings to delete, the Day Book was exported without its detail
  // (2026-09-29). Telling the learner to delete every voucher would be wrong.
  if (dayBook.vouchers.every((voucher) => voucher.ledgerEntries.length === 0)) {
    return {
      code: 'day_book_not_detailed',
      message: 'This Day Book lists the vouchers but not their ledger lines, so it was not exported in Detailed format.',
    };
  }
  const named = blank
    .slice(0, 3)
    .map(({ voucher, position }) => `${voucher.voucherType} voucher no. ${position} dated ${readableDate(voucher.date)}`)
    .join(', ');
  return {
    code: 'blank_vouchers',
    message: `The Day Book contains ${blank.length === 1 ? 'a blank voucher' : `${blank.length} blank vouchers`} with no ledger lines (${named}). Delete ${blank.length === 1 ? 'it' : 'them'} in Tally, then export both files again.`,
  };
}
