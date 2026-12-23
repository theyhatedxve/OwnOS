import { fail, ok, type ActionResult } from '../utils/result';
import {
  computeNextPeriodOpeningRollover,
  normalizeCurrencyCode,
} from './ledgerRules';
import {
  divideMinorByBasisPoints,
  isValidMinorInt,
  sumMinor,
} from './moneyMath';

export type BudgetSelection = {
  month: string;
  currencyCode: string;
  startDate: string;
  endDate: string;
};

export type AllocationLine = {
  envelopeId: string;
  amountMinor: number;
};

export type BudgetChange =
  | {
      kind: 'allocate';
      envelopeId: string;
      amountMinor: number;
    }
  | {
      kind: 'transfer';
      sourceId: string;
      destinationId: string;
      amountMinor: number;
    }
  | {
      kind: 'divide';
      amountMinor: number;
      shares: {
        envelopeId: string;
        basisPoints: number;
      }[];
    };

export function parseBudgetSelection(
  month: string,
  currencyCode: string
): ActionResult<BudgetSelection> {
  const value = month.trim();

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return fail('Enter a month in YYYY-MM format.');
  }

  const year = Number(value.slice(0, 4));
  const monthNumber = Number(value.slice(5, 7));

  if (year < 1970 || year > 9999) {
    return fail('Choose a year between 1970 and 9999.');
  }

  const currency = normalizeCurrencyCode(currencyCode);
  if (!currency.ok) return currency;

  const lastDay = new Date(
    Date.UTC(year, monthNumber, 0)
  ).getUTCDate();

  return ok({
    month: value,
    currencyCode: currency.data,
    startDate: `${value}-01`,
    endDate: `${value}-${String(lastDay).padStart(2, '0')}`,
  });
}

export function buildBudgetChange(
  change: BudgetChange
): ActionResult<AllocationLine[]> {
  if (
    !isValidMinorInt(change.amountMinor) ||
    change.amountMinor <= 0
  ) {
    return fail('Enter an amount greater than zero.');
  }

  if (change.kind === 'allocate') {
    if (!change.envelopeId.trim()) {
      return fail('Choose an envelope.');
    }

    return ok([{
      envelopeId: change.envelopeId,
      amountMinor: change.amountMinor,
    }]);
  }

  if (change.kind === 'transfer') {
    if (!change.sourceId.trim() || !change.destinationId.trim()) {
      return fail('Choose both envelopes.');
    }

    if (change.sourceId === change.destinationId) {
      return fail('Choose two different envelopes.');
    }

    return ok([
      {
        envelopeId: change.sourceId,
        amountMinor: -change.amountMinor,
      },
      {
        envelopeId: change.destinationId,
        amountMinor: change.amountMinor,
      },
    ]);
  }

  // Stable ordering also makes rounding ties repeatable.
  const shares = [...change.shares].sort((a, b) =>
    a.envelopeId.localeCompare(b.envelopeId)
  );

  const ids = shares.map((share) => share.envelopeId);

  if (
    ids.some((id) => !id.trim()) ||
    new Set(ids).size !== ids.length
  ) {
    return fail('Choose each envelope only once.');
  }

  const divided = divideMinorByBasisPoints(
    change.amountMinor,
    shares.map((share) => share.basisPoints)
  );
  if (!divided.ok) return divided;

  return ok(
    shares
      .map((share, index) => ({
        envelopeId: share.envelopeId,
        amountMinor: divided.data[index] ?? 0,
      }))
      .filter((line) => line.amountMinor > 0)
  );
}

export type RolloverLine = {
  envelopeId: string;
  name: string;
  openingRolloverMinor: number;
  positiveRolloverMinor: number;
  carriedDeficitMinor: number;
};

export type RolloverPlan = {
  lines: RolloverLine[];
  totalPositiveRolloverMinor: number;
  totalCarriedDeficitMinor: number;
};

export function nextBudgetMonth(month: string): ActionResult<string> {
  const value = month.trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return fail('Enter a month in YYYY-MM format.');
  }

  const year = Number(value.slice(0, 4));
  const monthNumber = Number(value.slice(5, 7));
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;

  if (nextYear > 9999) {
    return fail('Next month exceeds the supported year range.');
  }

  return ok(`${nextYear}-${String(nextMonth).padStart(2, '0')}`);
}

export function buildPeriodRolloverPlan(
  envelopes: readonly { id: string; name: string; remainingMinor: number }[]
): ActionResult<RolloverPlan> {
  const lines: RolloverLine[] = [];
  const positives: number[] = [];
  const deficits: number[] = [];

  for (const envelope of envelopes) {
    if (envelope.remainingMinor === 0) continue;

    const rollover = computeNextPeriodOpeningRollover(envelope.remainingMinor);
    if (!rollover.ok) return rollover;

    lines.push({
      envelopeId: envelope.id,
      name: envelope.name,
      openingRolloverMinor: rollover.data.openingRolloverMinor,
      positiveRolloverMinor: rollover.data.positiveRolloverMinor,
      carriedDeficitMinor: rollover.data.carriedDeficitMinor,
    });

    if (rollover.data.positiveRolloverMinor > 0) {
      positives.push(rollover.data.positiveRolloverMinor);
    }
    if (rollover.data.carriedDeficitMinor > 0) {
      deficits.push(rollover.data.carriedDeficitMinor);
    }
  }

  const totalPositive = sumMinor(positives);
  if (!totalPositive.ok) return totalPositive;

  const totalDeficit = sumMinor(deficits);
  if (!totalDeficit.ok) return totalDeficit;

  return ok({
    lines,
    totalPositiveRolloverMinor: totalPositive.data,
    totalCarriedDeficitMinor: totalDeficit.data,
  });
}
