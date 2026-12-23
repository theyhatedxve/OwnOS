import { useMemo } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';

import { AppIcon } from '../components/AppIcon';
import { OnboardingShell } from '../components/OnboardingShell';
import { SetupPasswordFields } from '../components/SetupPasswordFields';
import { usePreferences } from '../context/PreferencesContext';
import {
  computeProfileInitials,
  useSetupPasswordForm,
} from '../logic/auth/useAuthForms';
import { getOnboardingStyles } from '../styles/onboarding.styles';

import { SecurityQuestionScreen } from './SecurityQuestionScreen';

const AVATAR_SWATCHES = [
  '#D13E1E',
  '#111318',
  '#0E7A5F',
  '#1D5ED8',
  '#B45309',
  '#BE123C',
] as const;

export function SetupPasswordScreen() {
  const { palette, isDark, preferences } = usePreferences();
  const styles = useMemo(
    () => getOnboardingStyles(palette, isDark, preferences.largeText),
    [palette, isDark, preferences.largeText]
  );
  const form = useSetupPasswordForm();

  if (form.step === 'question') {
    return (
      <SecurityQuestionScreen
        setup={form.handleSubmit}
        onBack={() => form.setStep('password')}
        busy={form.isLoading}
        setupError={form.errorMessage}
      />
    );
  }

  const isProfileStep = form.step === 'profile';
  const trimmedName = form.displayName.trim();
  const initials = computeProfileInitials(form.displayName);

  const stageRight = isProfileStep ? (
    <View style={[styles.avatarRing, { backgroundColor: form.avatarColor }]}>
      {form.avatarUri ? (
        <Image
          source={{ uri: form.avatarUri }}
          style={styles.avatarImage}
          resizeMode="cover"
        />
      ) : (
        <Text style={styles.avatarInitials}>{initials}</Text>
      )}
    </View>
  ) : (
    <View style={styles.stageIconBadge}>
      <AppIcon name="lock" size={26} color="#FFFFFF" />
    </View>
  );

  return (
    <OnboardingShell
      step={isProfileStep ? 1 : 2}
      title={
        isProfileStep
          ? trimmedName
            ? `Hi, ${trimmedName}`
            : 'Welcome to OwnOS'
          : 'Encrypt your device'
      }
      subtitle={
        isProfileStep
          ? 'Create your local profile. Everything stays on this phone.'
          : 'Set a master password to lock your vault, notes, tasks, and budget.'
      }
      stageRight={stageRight}
      errorMessage={form.errorMessage}
      onBack={isProfileStep ? undefined : () => form.setStep('profile')}
      backLabel="Back to profile setup"
      backDisabled={form.isLoading}
      footerText={
        isProfileStep
          ? 'Stored locally on this device. No account or cloud sync.'
          : 'Save your password safely. There is no cloud reset.'
      }
    >
      {isProfileStep ? (
        <>
          <View style={styles.fieldBlock}>
            <Text style={styles.label}>Display name</Text>
            <TextInput
              accessibilityLabel="Display name"
              autoCapitalize="words"
              onChangeText={form.setDisplayName}
              onSubmitEditing={form.handleContinueToPassword}
              placeholder="What should we call you?"
              placeholderTextColor={palette.muted}
              returnKeyType="next"
              maxLength={40}
              style={[styles.input, form.nameError && styles.inputError]}
              value={form.displayName}
            />
            {form.nameError ? (
              <Text accessibilityRole="alert" style={styles.fieldError}>
                {form.nameError}
              </Text>
            ) : (
              <Text style={styles.helperText}>
                Shown in your dashboard greeting and navigation menu.
              </Text>
            )}
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.label}>Avatar (optional)</Text>
            <View style={styles.swatchRow}>
              {AVATAR_SWATCHES.map((hex) => {
                const selected = !form.avatarUri && form.avatarColor === hex;
                return (
                  <Pressable
                    key={hex}
                    accessibilityRole="button"
                    accessibilityLabel={`Select avatar color ${hex}`}
                    accessibilityState={{ selected }}
                    hitSlop={4}
                    onPress={() => {
                      form.clearAvatarUri();
                      form.setAvatarColor(hex);
                    }}
                    style={[
                      styles.swatch,
                      { backgroundColor: hex },
                      selected && styles.swatchActive,
                    ]}
                  >
                    {selected ? (
                      <AppIcon name="check" size={16} color="#FFFFFF" />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.actionRow, { marginTop: 8 }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => void form.handlePickPhoto()}
                style={({ pressed }) => [
                  styles.chipBtn,
                  pressed && styles.primaryBtnPressed,
                ]}
              >
                <AppIcon name="pencil" size={14} color={palette.primary} />
                <Text style={styles.chipText}>Choose photo</Text>
              </Pressable>

              {form.avatarUri ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={form.clearAvatarUri}
                  style={styles.chipBtn}
                >
                  <AppIcon name="trash" size={14} color={palette.danger} />
                  <Text style={[styles.chipText, { color: palette.danger }]}>
                    Remove
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={form.handleContinueToPassword}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.primaryBtnPressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Continue</Text>
            <AppIcon name="chevron-right" size={18} color="#FFFFFF" />
          </Pressable>
        </>
      ) : (
        <SetupPasswordFields form={form} />
      )}
    </OnboardingShell>
  );
}
