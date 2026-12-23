import { useMemo } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { AppIcon } from '../components/AppIcon';
import { IdentityPassCard } from '../components/IdentityPassCard';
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
  const initials = computeProfileInitials(form.displayName);

  if (form.step === 'question') {
    return (
      <SecurityQuestionScreen
        setup={form.handleSubmit}
        onBack={() => form.setStep('password')}
        busy={form.isLoading}
        setupError={form.errorMessage}
        profile={{
          displayName: form.displayName,
          initials,
          avatarColor: form.avatarColor,
          avatarUri: form.avatarUri,
        }}
      />
    );
  }

  const isProfileStep = form.step === 'profile';

  const footerActions = isProfileStep ? (
    <Pressable
      accessibilityRole="button"
      onPress={form.handleContinueToPassword}
      style={({ pressed }) => [
        styles.primaryBtn,
        pressed && styles.primaryBtnPressed,
      ]}
    >
      <Text style={styles.primaryBtnText}>Continue</Text>
      <AppIcon name="chevron-right" size={18} color={palette.primaryText} />
    </Pressable>
  ) : (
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
      <AppIcon name="chevron-right" size={18} color={palette.primaryText} />
    </Pressable>
  );

  return (
    <OnboardingShell
      step={isProfileStep ? 1 : 2}
      title={isProfileStep ? 'Create your local profile' : 'Lock your space'}
      subtitle={
        isProfileStep
          ? 'Build your offline identity pass. Nothing leaves this device.'
          : 'Set a master password to encrypt your vault, notes, tasks, and budget.'
      }
      hero={
        <IdentityPassCard
          displayName={form.displayName}
          initials={initials}
          avatarColor={form.avatarColor}
          avatarUri={form.avatarUri}
          compact={!isProfileStep}
        />
      }
      errorMessage={form.errorMessage}
      onBack={isProfileStep ? undefined : () => form.setStep('profile')}
      backLabel="Back to profile setup"
      backDisabled={form.isLoading}
      footerActions={footerActions}
      footerText={
        isProfileStep
          ? 'Stored locally on this device. No account or cloud sync.'
          : 'Remember your password. There is no cloud reset.'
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
                Appears on your dashboard greeting and navigation menu.
              </Text>
            )}
          </View>

          <View style={styles.fieldBlock}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Identity tint</Text>
              <View style={styles.actionRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void form.handlePickPhoto()}
                  style={({ pressed }) => [
                    styles.chipBtn,
                    pressed && styles.primaryBtnPressed,
                  ]}
                >
                  <AppIcon name="pencil" size={13} color={palette.primary} />
                  <Text style={styles.chipText}>
                    {form.avatarUri ? 'Change photo' : 'Photo'}
                  </Text>
                </Pressable>
                {form.avatarUri ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove photo"
                    onPress={form.clearAvatarUri}
                    style={styles.chipBtn}
                  >
                    <AppIcon name="trash" size={13} color={palette.danger} />
                  </Pressable>
                ) : null}
              </View>
            </View>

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
          </View>
        </>
      ) : (
        <SetupPasswordFields form={form} />
      )}
    </OnboardingShell>
  );
}
