import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

const ROWS: readonly (readonly string[])[] = [
  ['back', 'AC', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['00', '0', '.', '='],
];

const OPS = new Set(['÷', '×', '−', '+']);

// Tiny safe arithmetic evaluator (no eval / Function)
function evaluateExpression(expr: string): string {
  const normalized = expr
    .replace(/÷/g, '/')
    .replace(/×/g, '*')
    .replace(/−/g, '-')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

  const tokens = normalized.match(/\d+(?:\.\d+)?|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return expr;

  // Handle simple chained operations with standard precedence (*, / before +, -)
  const values: number[] = [];
  const ops: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === '+' || tok === '-' || tok === '*' || tok === '/') {
      ops.push(tok);
    } else {
      let num = Number(tok);
      if (!Number.isFinite(num)) return expr;
      while (ops.length > 0 && (ops[ops.length - 1] === '*' || ops[ops.length - 1] === '/')) {
        const op = ops.pop();
        const prev = values.pop() ?? 0;
        if (op === '*') num = prev * num;
        else if (op === '/') num = num === 0 ? 0 : prev / num;
      }
      values.push(num);
    }
  }

  let result = values[0] ?? 0;
  for (let i = 0; i < ops.length; i++) {
    const right = values[i + 1] ?? 0;
    if (ops[i] === '+') result += right;
    else if (ops[i] === '-') result -= right;
  }

  if (!Number.isFinite(result) || result < 0) return '0';
  const rounded = Math.round(result * 100) / 100;
  return rounded % 1 === 0 ? String(rounded) : rounded.toFixed(2);
}

function applyCalcKey(current: string, key: string): string {
  if (key === 'AC') return '';
  if (key === 'back') return current.slice(0, -1);
  if (key === '=') return current ? evaluateExpression(current) : '';
  if (key === '%') {
    if (!current) return '';
    return evaluateExpression(`${current}%`);
  }
  if (OPS.has(key)) {
    if (!current) return '';
    const last = current.slice(-1);
    if (OPS.has(last)) return `${current.slice(0, -1)}${key}`;
    const hasOperator = /[÷×−+]/.test(current);
    const evaluated = hasOperator ? evaluateExpression(current) : current;
    return `${evaluated}${key}`;
  }
  if (key === '.') {
    const lastChunk = current.split(/[÷×−+]/).pop() ?? '';
    if (lastChunk.includes('.')) return current;
    return lastChunk.length === 0 ? `${current}0.` : `${current}.`;
  }
  if (current === '0' && key !== '00') return key;
  if (current.length >= 18) return current;
  return `${current}${key}`;
}

export type AmountNumpadProps = {
  value: string;
  accent?: 'income' | 'expense';
  onChange: (nextValue: string) => void;
};

export function AmountNumpad({
  value,
  accent = 'income',
  onChange,
}: AmountNumpadProps) {
  const { palette, isDark, preferences } = usePreferences();
  const isIncome = accent === 'income';
  const padBg = isDark ? '#140F20' : '#F0EAF8';
  const digitBg = isDark ? '#1D162B' : '#FFFFFF';
  const dangerBg = isDark ? '#3B1822' : '#FEE2E2';
  const dangerFg = isDark ? '#FB7185' : '#BE123C';
  const opBg = isIncome
    ? isDark
      ? '#163024'
      : '#E6F7ED'
    : isDark
      ? '#361A26'
      : '#FFE8EC';
  const opFg = isIncome
    ? isDark
      ? '#4ADE80'
      : '#15803D'
    : isDark
      ? '#FB7185'
      : '#BE123C';
  const eqBg = isIncome ? '#16A34A' : '#E11D48';
  const fontSize = scaleFontSize(19, preferences.largeText);

  return (
    <View style={[styles.pad, { backgroundColor: padBg }]}>
      {ROWS.map((row, rowIdx) => (
        <View key={rowIdx} style={styles.row}>
          {row.map((key) => {
            const isBack = key === 'back';
            const isAc = key === 'AC';
            const isEq = key === '=';
            const isOp = OPS.has(key) || key === '%';
            const bg = isEq
              ? eqBg
              : isBack || isAc
                ? dangerBg
                : isOp
                  ? opBg
                  : digitBg;
            const fg = isEq
              ? '#FFFFFF'
              : isBack || isAc
                ? dangerFg
                : isOp
                  ? opFg
                  : palette.text;

            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={
                  isBack
                    ? 'Backspace'
                    : isAc
                      ? 'Clear'
                      : isEq
                        ? 'Equals'
                        : key
                }
                onPress={() => onChange(applyCalcKey(value, key))}
                style={({ pressed }) => [
                  styles.key,
                  { backgroundColor: bg },
                  pressed && styles.keyPressed,
                ]}
              >
                {isBack ? (
                  <AppIcon name="x" size={18} color={fg} />
                ) : (
                  <Text style={[styles.keyText, { color: fg, fontSize }]}>
                    {key}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    borderRadius: 20,
    padding: 10,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  keyText: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
