import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { usePreferences } from '../context/PreferencesContext';
import { useUnlockForm } from '../logic/auth/useAuthForms';
import { getSetupAuthStyles } from '../styles/auth.styles';

import { SecurityQuestionScreen } from './SecurityQuestionScreen';

const APP_ICON = require('../../assets/OwnOS/app/OwnOS-icon.png');

export function UnlockScreen() {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getSetupAuthStyles(palette, isDark, preferences.largeText);
  const [showPassword, setShowPassword] = useState(false);

  const {
    biometricEnabled,
    password,
    setPassword,
    isLoading,
    errorMessage,
    clearError,
    handlePasswordUnlock,
    handleBiometricUnlock,
  } = useUnlockForm();

  const [recovering, setRecovering] = useState(false);
  const [notice, setNotice] = useState('');
  if (recovering) {
    return (
      <SecurityQuestionScreen
        onBack={(message) => {
          setNotice(message ?? '');
          setRecovering(false);
        }}
      />
    );
  }

  const firstName = preferences.displayName.trim().split(/\s+/)[0];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.unlockScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View>
            {/* Deep Purple Atmospheric Brand Stage */}
            <SafeAreaView style={styles.unlockStage} edges={['top']}>
              <View style={styles.unlockOrbitOuter} />
              <View style={styles.unlockOrbitInner} />

              <View style={styles.unlockIconTile}>
                <Image
                  source={APP_ICON}
                  style={styles.heroIconImage}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                />
              </View>

              <View style={[styles.heroProfileChip, { alignSelf: 'center', marginBottom: 2 }]}>
                <AppIcon name="lock" size={11} color={palette.primary} />
                <Text style={styles.heroProfileChipText}>OwnOS Vault</Text>
              </View>

              <Text accessibilityRole="header" style={styles.unlockTitle}>
                {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
              </Text>
              <Text style={styles.unlockSubtitle}>
                Enter your master password to unlock your private Life OS.
              </Text>
            </SafeAreaView>

            {/* Overlapping Elevated Unlock Sheet */}
            <View style={styles.unlockSheetWrap}>
              {notice && !errorMessage ? (
                <Text accessibilityLiveRegion="polite" style={styles.sectionSubtitle}>{notice}</Text>
              ) : null}
              {errorMessage ? (
                <View style={styles.errorBanner} accessibilityRole="alert">
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.unlockFormCard}>
                <View style={styles.unlockProfileBar}>
                  <View
                    style={[
                      styles.unlockAvatar,
                      { backgroundColor: preferences.avatarColor },
                    ]}
                  >
                    {preferences.avatarUri ? (
                      <Image
                        source={{ uri: preferences.avatarUri }}
                        style={styles.heroIconImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <Text style={styles.unlockAvatarInitials}>
                        {preferences.avatarInitials}
                      </Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.unlockProfileName} numberOfLines={1}>
                      {preferences.displayName}
                    </Text>
                    <Text style={styles.unlockProfileHint}>
                      Encrypted on this device
                    </Text>
                  </View>
                </View>

                <View>
                  <Text style={styles.label}>Master password</Text>
                  <View style={styles.passwordInputWrap}>
                    <View style={styles.unlockInputLeading}>
                      <AppIcon
                        name="key-round"
                        size={17}
                        color={palette.muted}
                      />
                    </View>
                    <TextInput
                      accessibilityLabel="Master password"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!isLoading}
                      onChangeText={setPassword}
                      onSubmitEditing={() => void handlePasswordUnlock()}
                      placeholder="Enter your password"
                      placeholderTextColor={palette.muted}
                      returnKeyType="go"
                      secureTextEntry={!showPassword}
                      style={styles.passwordInputInner}
                      value={password}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeToggleBtn}
                    >
                      <AppIcon
                        name={showPassword ? 'eye-off' : 'eye'}
                        size={18}
                        color={palette.muted}
                      />
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading }}
                  disabled={isLoading}
                  onPress={() => void handlePasswordUnlock()}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.primaryButtonPressed,
                    isLoading && styles.primaryButtonDisabled,
                  ]}
                >
                  <Text style={styles.primaryButtonLabel}>
                    {isLoading ? 'Unlocking…' : 'Unlock'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  disabled={isLoading}
                  style={[styles.secondaryChipBtn, { justifyContent: 'center', minHeight: 48 }]}
                  onPress={() => {
                    setPassword('');
                    setShowPassword(false);
                    clearError();
                    setRecovering(true);
                  }}
                >
                  <Text style={styles.secondaryChipText}>Forgot master password?</Text>
                </Pressable>

                {biometricEnabled ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isLoading }}
                    disabled={isLoading}
                    onPress={() => void handleBiometricUnlock()}
                    style={({ pressed }) => [
                      styles.secondaryChipBtn,
                      { justifyContent: 'center', minHeight: 48 },
                      pressed && styles.primaryButtonPressed,
                    ]}
                  >
                    <AppIcon
                      name="shield-check"
                      size={16}
                      color={palette.primary}
                    />
                    <Text
                      style={[
                        styles.secondaryChipText,
                        { color: palette.primary },
                      ]}
                    >
                      Unlock with Biometrics
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.unlockFooter}>
            <AppIcon name="lock" color={palette.muted} size={13} />
            <Text style={styles.unlockFooterText}>
              Encrypted locally · Zero cloud sync
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
