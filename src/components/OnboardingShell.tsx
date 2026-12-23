import { useMemo, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePreferences } from '../context/PreferencesContext';
import { getOnboardingStyles } from '../styles/onboarding.styles';
import { AppIcon } from './AppIcon';

type OnboardingShellProps = {
  step?: 1 | 2 | 3;
  stepText?: string;
  title: string;
  subtitle: string;
  stageRight: ReactNode;
  errorMessage?: string | null;
  footerText: string;
  onBack?: () => void;
  backLabel?: string;
  backDisabled?: boolean;
  children: ReactNode;
};

export function OnboardingShell({
  step,
  stepText,
  title,
  subtitle,
  stageRight,
  errorMessage,
  footerText,
  onBack,
  backLabel = 'Go back',
  backDisabled = false,
  children,
}: OnboardingShellProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = useMemo(
    () => getOnboardingStyles(palette, isDark, preferences.largeText),
    [palette, isDark, preferences.largeText]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SafeAreaView style={styles.stage} edges={['top']}>
            <View style={styles.stageGlow} />

            <View style={styles.topBar}>
              {onBack ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={backLabel}
                  disabled={backDisabled}
                  hitSlop={8}
                  onPress={onBack}
                  style={styles.backBtn}
                >
                  <AppIcon name="arrow-left" size={18} color="#FFFFFF" />
                </Pressable>
              ) : null}

              {step ? (
                <View style={styles.progressTrack}>
                  {[1, 2, 3].map((idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.progressSeg,
                        idx <= step && styles.progressSegActive,
                      ]}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.flex} />
              )}

              <Text style={styles.stepLabel}>
                {stepText ?? (step ? `${step} / 3` : '')}
              </Text>
            </View>

            <View style={styles.stageHeader}>
              <View style={styles.stageTextCol}>
                <Text accessibilityRole="header" style={styles.stageTitle}>
                  {title}
                </Text>
                <Text style={styles.stageSubtitle}>{subtitle}</Text>
              </View>
              {stageRight}
            </View>
          </SafeAreaView>

          <View style={styles.sheetWrap}>
            {errorMessage ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            ) : null}

            <View style={styles.card}>{children}</View>
          </View>

          <View style={styles.footer}>
            <AppIcon name="lock" size={13} color={palette.muted} />
            <Text style={styles.footerText}>{footerText}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
