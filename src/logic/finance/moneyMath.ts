// Pure integer minor-unit (centavo) math — zero floating-point money calculations.

import { fail, ok, type ActionResult } from '../utils/result';

export const DEFAULT_CURRENCY_CODE = 'PHP';

// Max minor units: 9,000,000,000.00 (900 billion centavos), safely within JS 53-bit integer limits.
export const MAX_SAFE_MINOR_UNITS = 900_000_000_000;

const CURRENCY_SYMBOLS: Record<string, string> = {
  PHP: '₱',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
};

export function isValidMinorInt(value: number): boolean {
  return (
    Number.isSafeInteger(value) && Math.abs(value) <= MAX_SAFE_MINOR_UNITS
  );
}

export function addMinor(a: number, b: number): ActionResult<number> {
  if (!isValidMinorInt(a) || !isValidMinorInt(b)) {
    return fail('Invalid integer minor currency unit.');
  }
  const sum = a + b;
  if (!isValidMinorInt(sum)) {
    return fail('Amount exceeds the maximum supported currency value.');
  }
  return ok(sum);
}

export function subtractMinor(a: number, b: number): ActionResult<number> {
  if (!isValidMinorInt(a) || !isValidMinorInt(b)) {
    return fail('Invalid integer minor currency unit.');
  }
  const diff = a - b;
  if (!isValidMinorInt(diff)) {
    return fail('Amount exceeds the maximum supported currency value.');
  }
  return ok(diff);
}

export function sumMinor(values: readonly number[]): ActionResult<number> {
  let total = 0;
  for (const value of values) {
    const next = addMinor(total, value);
    if (!next.ok) return next;
    total = next.data;
  }
  return ok(total);
}

// Parse user text like "1,234.56", "₱250", or "0.05" into integer centavos without parseFloat.
export function parseMoneyInputToMinor(
  rawInput: string,
  allowNegative = false,
  currencyCode: string = DEFAULT_CURRENCY_CODE
): ActionResult<number> {
  const normalizedCurrency = currencyCode.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) return fail('Enter a three-letter currency code.');
  const fractionDigits = currencyFractionDigits(normalizedCurrency);

  const cleaned = rawInput
    .trim()
    .replace(/^[₱$€£¥]|^PHP\s*/i, '')
    .trim();

  if (!cleaned) {
    return fail('Enter an amount.');
  }

  const match = /^([+-])?(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) return fail('Enter a valid amount.');
  if ((match[3]?.length ?? 0) > fractionDigits) {
    return fail(fractionDigits === 0 ? 'Enter a whole amount.' : `Use at most ${fractionDigits} decimal places.`);
  }

  const signChar = match[1];
  const wholeDigits = (match[2] ?? '0').replace(/,/g, '');
  const fracDigits = (match[3] ?? '').padEnd(fractionDigits, '0');

  if (signChar === '-' && !allowNegative) {
    return fail('Amount cannot be negative.');
  }

  // Prevent huge digit strings before Number conversion.
  if (wholeDigits.replace(/^0+/, '').length > String(MAX_SAFE_MINOR_UNITS).length) {
    return fail('Amount is too large.');
  }

  const majorUnits = Number(wholeDigits);
  const minorPart = Number(fracDigits);

  if (!Number.isSafeInteger(majorUnits) || !Number.isSafeInteger(minorPart)) {
    return fail('Enter a valid amount.');
  }

  const unsignedMinor = majorUnits * 10 ** fractionDigits + minorPart;
  const signedMinor = signChar === '-' ? -unsignedMinor : unsignedMinor;

  if (!isValidMinorInt(signedMinor)) {
    return fail('Amount exceeds the maximum supported currency value.');
  }

  return ok(signedMinor);
}

function currencyFractionDigits(code: string): number {
  return new Intl.NumberFormat('en', { style: 'currency', currency: code })
    .resolvedOptions().maximumFractionDigits ?? 2;
}

function addThousandsCommas(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Format integer minor units into a readable currency string (e.g., 123456 -> "₱1,234.56").
export function formatMinorToMoney(
  amountMinor: number,
  currencyCode: string = DEFAULT_CURRENCY_CODE
): string {
  const safeMinor = Number.isSafeInteger(amountMinor)
    ? amountMinor
    : Math.trunc(amountMinor);
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);

  const normalizedCode = currencyCode.trim().toUpperCase();
  const digits = /^[A-Z]{3}$/.test(normalizedCode) ? currencyFractionDigits(normalizedCode) : 2;
  const scale = 10 ** digits;
  const wholePart = addThousandsCommas(String(Math.trunc(absMinor / scale)));
  const fraction = digits ? '.' + String(absMinor % scale).padStart(digits, '0') : '';
  const formattedNumber = wholePart + fraction;
  const symbol = CURRENCY_SYMBOLS[normalizedCode];
  const prefix = symbol ? symbol : `${normalizedCode} `;

  return isNegative ? `-${prefix}${formattedNumber}` : `${prefix}${formattedNumber}`;
}

// Format integer minor units into plain decimal text for editing inputs (e.g., 123456 -> "1234.56").
export function formatMinorToInput(
  amountMinor: number,
  currencyCode: string = DEFAULT_CURRENCY_CODE
): string {
  const safeMinor = Number.isSafeInteger(amountMinor)
    ? amountMinor
    : Math.trunc(amountMinor);
  const absoluteMinor = Math.abs(safeMinor);
  const digits = currencyFractionDigits(currencyCode.trim().toUpperCase());
  const scale = 10 ** digits;
  const whole = Math.trunc(absoluteMinor / scale);
  const fraction = digits ? `.${String(absoluteMinor % scale).padStart(digits, '0')}` : '';
  return `${safeMinor < 0 ? '-' : ''}${whole}${fraction}`;
}

// Divide totalMinor across basis points (10,000 = 100.00%) with exact centavo conservation.
export function divideMinorByBasisPoints(
  totalMinor: number,
  basisPointsList: readonly number[]
): ActionResult<number[]> {
  if (!isValidMinorInt(totalMinor) || totalMinor < 0) {
    return fail('Total amount to divide must be zero or positive.');
  }

  if (basisPointsList.length === 0) {
    return fail('Provide at least one allocation share.');
  }

  let bpSum = 0;
  for (const bp of basisPointsList) {
    if (!Number.isSafeInteger(bp) || bp < 0) {
      return fail('Allocation percentages must be non-negative.');
    }
    bpSum += bp;
  }

  if (bpSum !== 10_000) {
    return fail('Allocation percentages must add up to 100%.');
  }

  const totalBig = BigInt(totalMinor);
  const scaleBig = 10_000n;

  const shares: number[] = [];
  const remainders: { index: number; remainder: bigint }[] = [];
  let allocatedSum = 0;

  for (let i = 0; i < basisPointsList.length; i += 1) {
    const bpBig = BigInt(basisPointsList[i] ?? 0);
    const numerator = totalBig * bpBig;
    const floorShare = Number(numerator / scaleBig);
    const remainder = numerator % scaleBig;

    shares.push(floorShare);
    remainders.push({ index: i, remainder });
    allocatedSum += floorShare;
  }

  let leftoverCentavos = totalMinor - allocatedSum;

  // Deterministic largest-remainder distribution (tie-break by earlier index).
  remainders.sort((a, b) => {
    if (a.remainder > b.remainder) return -1;
    if (a.remainder < b.remainder) return 1;
    return a.index - b.index;
  });

  for (let i = 0; i < remainders.length && leftoverCentavos > 0; i += 1) {
    const target = remainders[i];
    if (target) {
      shares[target.index] = (shares[target.index] ?? 0) + 1;
      leftoverCentavos -= 1;
    }
  }

  return ok(shares);
}
