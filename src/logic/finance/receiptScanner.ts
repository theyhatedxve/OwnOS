import { fail, ok, type ActionResult } from '../utils/result';

export type ReceiptScanResult = {
  amountText: string | null;
  merchant: string | null;
  currencyCode: 'PHP' | 'USD' | 'EUR' | null;
  rawText: string;
  matchedLine: string | null;
};

const TOTAL_KEYWORDS = [
  /\bgrand\s*total\b/i,
  /\btotal\s*amount\s*due\b/i,
  /\bamount\s*due\b/i,
  /\btotal\s*due\b/i,
  /\bnet\s*total\b/i,
  /\bbalance\s*due\b/i,
  /\btotal\s*payable\b/i,
  /\btotal\b/i,
];

const IGNORE_LINE =
  /\b(sub\s*total|subtotal|cash|change|tendered|vat|tax|discount|tin|receipt|invoice|or\s*#|ref|tel|phone|qty|items?|date|time)\b/i;

const MONEY_TOKEN = /(?:[₱$€]|PHP|USD|EUR)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})|\d+\.\d{2})/gi;

function detectCurrency(text: string): 'PHP' | 'USD' | 'EUR' | null {
  if (/₱|\bPHP\b/i.test(text)) return 'PHP';
  if (/€|\bEUR\b/i.test(text)) return 'EUR';
  if (/\$|\bUSD\b/i.test(text)) return 'USD';
  return null;
}

function extractLineAmounts(line: string): number[] {
  const values: number[] = [];
  let match: RegExpExecArray | null;
  MONEY_TOKEN.lastIndex = 0;
  while ((match = MONEY_TOKEN.exec(line)) !== null) {
    const num = Number(match[1].replace(/,/g, ''));
    if (Number.isFinite(num) && num > 0 && num < 10_000_000) {
      values.push(num);
    }
  }
  return values;
}

export function parseReceiptText(rawText: string): ReceiptScanResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const currencyCode = detectCurrency(rawText);
  let bestAmount: number | null = null;
  let matchedLine: string | null = null;

  // Pass 1: Look for explicit total lines (bottom-up prefers final grand total).
  for (const pattern of TOTAL_KEYWORDS) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (!pattern.test(line) || IGNORE_LINE.test(line)) continue;

      let candidates = extractLineAmounts(line);
      // Some thermal receipts place the total figure on the very next line.
      if (candidates.length === 0 && i + 1 < lines.length) {
        candidates = extractLineAmounts(lines[i + 1]);
      }
      if (candidates.length > 0) {
        bestAmount = Math.max(...candidates);
        matchedLine = line;
        break;
      }
    }
    if (bestAmount !== null) break;
  }

  // Pass 2: Fallback to the largest decimal money value on non-ignored lines.
  if (bestAmount === null) {
    for (const line of lines) {
      if (IGNORE_LINE.test(line)) continue;
      for (const val of extractLineAmounts(line)) {
        if (bestAmount === null || val > bestAmount) {
          bestAmount = val;
          matchedLine = line;
        }
      }
    }
  }

  // Merchant heuristic: first clean header line with letters.
  const merchant =
    lines.find(
      (line) =>
        line.length >= 2 &&
        line.length <= 48 &&
        /[A-Za-z]{2,}/.test(line) &&
        !/\b(receipt|invoice|official|vat\s*reg|tin|address|tel|www\.|http)\b/i.test(line)
    ) ?? null;

  return {
    amountText: bestAmount !== null ? bestAmount.toFixed(2) : null,
    merchant,
    currencyCode,
    rawText,
    matchedLine,
  };
}

type MlKitModule = {
  recognizeText?: (uri: string) => Promise<{ text?: string }>;
};

type TextExtractorModule = {
  extractText?: (uri: string) => Promise<string | string[]>;
  extractTextFromImage?: (uri: string) => Promise<string[]>;
};

async function runNativeOcr(uri: string): Promise<ActionResult<string>> {
  // Try Infinite Red ML Kit text recognition if compiled into this build.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mlkit = require('@infinitered/react-native-mlkit-text-recognition') as MlKitModule;
    if (typeof mlkit?.recognizeText === 'function') {
      const res = await mlkit.recognizeText(uri);
      return ok(res?.text ?? '');
    }
  } catch {
    // Not installed in this native build; try fallback module.
  }

  // Try expo-text-extractor if compiled into this build.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const extractor = require('expo-text-extractor') as TextExtractorModule;
    if (typeof extractor?.extractText === 'function') {
      const res = await extractor.extractText(uri);
      return ok(Array.isArray(res) ? res.join('\n') : String(res ?? ''));
    }
    if (typeof extractor?.extractTextFromImage === 'function') {
      const lines = await extractor.extractTextFromImage(uri);
      return ok(Array.isArray(lines) ? lines.join('\n') : '');
    }
  } catch {
    // Not installed in this native build.
  }

  return fail(
    'On-device OCR module is not in this build yet. Install @infinitered/react-native-mlkit-text-recognition and rebuild, or enter the total below.'
  );
}

export async function pickReceiptPhoto(
  fromCamera: boolean
): Promise<ActionResult<string | null>> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ImagePicker = require('expo-image-picker') as {
      requestCameraPermissionsAsync: () => Promise<{ granted: boolean }>;
      requestMediaLibraryPermissionsAsync: () => Promise<{ granted: boolean }>;
      launchCameraAsync: (o: { quality?: number }) => Promise<{ canceled: boolean; assets?: { uri: string }[] }>;
      launchImageLibraryAsync: (o: { mediaTypes?: string[]; quality?: number }) => Promise<{ canceled: boolean; assets?: { uri: string }[] }>;
    };
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return fail('Allow camera or photo permission to scan a receipt.');
    }
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    return ok(!res.canceled ? (res.assets?.[0]?.uri ?? null) : null);
  } catch {
    return fail('Receipt capture requires expo-image-picker in this build.');
  }
}

export async function scanReceiptImage(
  uri: string
): Promise<ActionResult<ReceiptScanResult>> {
  const ocr = await runNativeOcr(uri);
  if (!ocr.ok) return ocr;
  if (!ocr.data.trim()) {
    return fail('No readable text found on this receipt. Try a clearer photo.');
  }
  return ok(parseReceiptText(ocr.data));
}
