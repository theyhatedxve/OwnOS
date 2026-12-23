import { useMemo } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import {
  getPasswordStrength,
  type useSetupPasswordForm,
} from '../logic/auth/useAuthForms';
import { getOnboardingStyles } from '../styles/onboarding.styles';
import { AppIcon } from './AppIcon';

const STRENGTH_COLORS = ['', '#DC2626', '#D97706', '#2563EB', '#16A34A'];

type Props = { form: ReturnType<typeof useSetupPasswordForm> };

export function SetupPasswordFields({ form }: Props) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = useMemo(
    () => getOnboardingStyles(palette, isDark, preferences.largeText),
    [palette, isDark, preferences.largeText]
  );

  const strength = getPasswordStrength(form.password);
  const strengthColor = STRENGTH_COLORS[strength.score] || palette.muted;
  const passwordsMatch =
    form.confirmPassword.length > 0 && form.confirmPassword === form.password;

  return (
    <>
      <View style={styles.fieldBlock}>
        <Text style={styles.label}>Master password</Text>
        <View
          style={[
            styles.passwordWrap,
            form.passwordError && styles.inputError,
          ]}
        >
          <TextInput
            accessibilityLabel="Master password"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!form.isLoading}
            onChangeText={form.setPassword}
            placeholder="At least 8 characters"
            placeholderTextColor={palette.muted}
            secureTextEntry={!form.showPassword}
            style={styles.passwordInput}
            value={form.password}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              form.showPassword ? 'Hide password' : 'Show password'
            }
            hitSlop={8}
            onPress={form.toggleShowPassword}
            style={styles.iconBtn}
          >
            <AppIcon
              name={form.showPassword ? 'eye-off' : 'eye'}
              size={18}
              color={palette.muted}
            />
          </Pressable>
        </View>

        <View style={styles.strengthRow}>
          {[1, 2, 3, 4].map((bar) => (
            <View
              key={bar}
              style={[
                styles.strengthBar,
                strength.score >= bar && { backgroundColor: strengthColor },
              ]}
            />
          ))}
          <Text style={[styles.strengthLabel, { color: strengthColor }]}>
            {form.password ? strength.label : 'Strength'}
          </Text>
        </View>

        {form.passwordError ? (
          <Text accessibilityRole="alert" style={styles.fieldError}>
            {form.passwordError}
          </Text>
        ) : null}
      </View>

      <View style={styles.fieldBlock}>
        <Text style={styles.label}>Confirm password</Text>
        <View
          style={[
            styles.passwordWrap,
            form.confirmError && styles.inputError,
            passwordsMatch && { borderColor: palette.success },
          ]}
        >
          <TextInput
            accessibilityLabel="Confirm master password"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!form.isLoading}
            onChangeText={form.setConfirmPassword}
            onSubmitEditing={form.continueToQuestion}
            placeholder="Re-enter your password"
            placeholderTextColor={palette.muted}
            returnKeyType="done"
            secureTextEntry={!form.showPassword}
            style={styles.passwordInput}
            value={form.confirmPassword}
          />
          {passwordsMatch ? (
            <View style={styles.iconBtn} accessible={false}>
              <AppIcon name="check-circle" size={18} color={palette.success} />
            </View>
          ) : null}
        </View>
        {form.confirmError ? (
          <Text accessibilityRole="alert" style={styles.fieldError}>
            {form.confirmError}
          </Text>
        ) : null}
      </View>

      {form.biometricAvailable ? (
        <View style={styles.settingRow}>
          <AppIcon name="shield-check" size={20} color={palette.primary} />
          <View style={styles.settingTextCol}>
            <Text style={styles.settingTitle}>Biometric unlock</Text>
            <Text style={styles.settingHint}>
              Use fingerprint or face to open faster.
            </Text>
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Quick unlock with biometrics"
            accessibilityState={{
              checked: form.enableBio,
              disabled: form.isLoading,
            }}
            disabled={form.isLoading}
            hitSlop={6}
            onPress={() => form.setEnableBio(!form.enableBio)}
            style={[
              styles.switchTrack,
              form.enableBio && styles.switchTrackOn,
            ]}
          >
            <View
              style={[
                styles.switchKnob,
                form.enableBio && styles.switchKnobOn,
              ]}
            />
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: form.isLoading }}
        disabled={form.isLoading}
        onPress={form.continueToQuestion}
        style={({ pressed }) => [
          styles.primaryBtn,
          pressed && styles.primaryBtnPressed,
          form.isLoading && styles.primaryBtnDisabled,
        ]}
      >
        <Text style={styles.primaryBtnText}>Continue</Text>
        <AppIcon name="chevron-right" size={18} color="#FFFFFF" />
      </Pressable>
    </>
  );
}
