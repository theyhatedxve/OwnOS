import { Pressable, Text } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { getOnboardingStyles } from '../styles/onboarding.styles';
import { AppIcon } from './AppIcon';

type Props = {
  setup: boolean;
  resetting: boolean;
  disabled: boolean;
  styles: ReturnType<typeof getOnboardingStyles>;
  onSubmit: () => void;
  onSkip: () => void;
};

export function SecurityQuestionActions({
  setup,
  resetting,
  disabled,
  styles,
  onSubmit,
  onSkip,
}: Props) {
  const { palette } = usePreferences();

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onSubmit}
        style={({ pressed }) => [
          styles.primaryBtn,
          pressed && styles.primaryBtnPressed,
          disabled && styles.primaryBtnDisabled,
        ]}
      >
        <Text style={styles.primaryBtnText}>
          {disabled
            ? 'Please wait...'
            : setup
              ? 'Create encrypted space'
              : resetting
                ? 'Reset master password'
                : 'Save security questions'}
        </Text>
        {!disabled ? (
          <AppIcon name="check" size={18} color={palette.primaryText} />
        ) : null}
      </Pressable>

      {setup ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onSkip}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.primaryBtnPressed,
            disabled && styles.primaryBtnDisabled,
          ]}
        >
          <Text style={styles.secondaryBtnText}>Skip for now</Text>
        </Pressable>
      ) : null}
    </>
  );
}
