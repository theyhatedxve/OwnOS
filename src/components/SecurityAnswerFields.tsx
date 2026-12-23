import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { ThemeColors } from '../styles/theme';
import type { getOnboardingStyles } from '../styles/onboarding.styles';

type Styles = ReturnType<typeof getOnboardingStyles>;

export function SecretField({
  label,
  value,
  disabled,
  styles,
  onChangeText,
}: {
  label: string;
  value: string;
  disabled: boolean;
  styles: Styles;
  onChangeText: (text: string) => void;
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        secureTextEntry
        editable={!disabled}
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

export function SecurityAnswerFields({
  questions,
  answers,
  checks,
  resetting,
  disabled,
  palette,
  styles,
  onChangeAnswer,
  onChangeCheck,
}: {
  questions: string[];
  answers: string[];
  checks: string[];
  resetting: boolean;
  disabled: boolean;
  palette: ThemeColors;
  styles: Styles;
  onChangeAnswer: (index: number, value: string) => void;
  onChangeCheck: (index: number, value: string) => void;
}) {
  return (
    <>
      {questions.map((question, i) => (
        <View
          key={question}
          style={[local.group, { borderColor: palette.border }]}
        >
          <SecretField
            label={`${i + 1}. ${question}`}
            value={answers[i] ?? ''}
            disabled={disabled}
            styles={styles}
            onChangeText={(value) => onChangeAnswer(i, value)}
          />
          {!resetting ? (
            <SecretField
              label={`Confirm answer ${i + 1}`}
              value={checks[i] ?? ''}
              disabled={disabled}
              styles={styles}
              onChangeText={(value) => onChangeCheck(i, value)}
            />
          ) : null}
        </View>
      ))}
    </>
  );
}

const local = StyleSheet.create({
  group: {
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
