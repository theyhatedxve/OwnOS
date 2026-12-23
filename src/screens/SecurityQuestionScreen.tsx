import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { IdentityPassCard } from '../components/IdentityPassCard';
import { OnboardingShell } from '../components/OnboardingShell';
import { SecurityQuestionActions } from '../components/SecurityQuestionActions';
import {
  SecretField,
  SecurityAnswerFields,
} from '../components/SecurityAnswerFields';
import { SecurityQuestionDropdown } from '../components/SecurityQuestionDropdown';
import { usePreferences } from '../context/PreferencesContext';
import { MIN_PASSWORD_LENGTH } from '../logic/auth/authService';
import {
  MIN_QUESTIONS,
  readSecurityQuestions,
  updateRecovery,
  validateQuestions,
  type SecurityQuestion,
} from '../logic/auth/passwordRecovery';
import { getOnboardingStyles } from '../styles/onboarding.styles';

type ProfilePreview = {
  displayName: string;
  initials: string;
  avatarColor: string;
  avatarUri: string | null;
};

type Props = {
  setup?: (questions: SecurityQuestion[]) => Promise<void>;
  busy?: boolean;
  setupError?: string | null;
  profile?: ProfilePreview;
  onBack: (message?: string) => void;
};

export function SecurityQuestionScreen({
  setup,
  busy,
  setupError,
  profile,
  onBack,
}: Props) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = useMemo(
    () => getOnboardingStyles(palette, isDark, preferences.largeText),
    [palette, isDark, preferences.largeText]
  );

  const [saved, setSaved] = useState<string[] | undefined>(
    setup ? [] : undefined
  );
  const [upgrading, setUpgrading] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [checks, setChecks] = useState<string[]>([]);
  const [confirm, setConfirm] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  const disabled = Boolean(saving || busy);
  const resetting = Boolean(saved?.length) && !upgrading;
  const questions = resetting ? (saved ?? []) : selected;

  function toggleQuestion(question: string) {
    const idx = selected.indexOf(question);
    if (idx < 0) {
      setSelected([...selected, question]);
      setAnswers([...answers, '']);
      setChecks([...checks, '']);
    } else {
      setSelected(selected.filter((_, i) => i !== idx));
      setAnswers(answers.filter((_, i) => i !== idx));
      setChecks(checks.filter((_, i) => i !== idx));
    }
    setError('');
  }

  function toggleUpgrade() {
    setUpgrading(!upgrading);
    setSelected([]);
    setAnswers([]);
    setChecks([]);
    setConfirm('');
    setPassword('');
    setError('');
  }

  useEffect(() => {
    if (setup) return;
    let active = true;
    readSecurityQuestions()
      .then((value) => {
        if (active) setSaved(value);
      })
      .catch(() => {
        if (active) {
          setError('Could not read recovery settings. Go back and try again.');
        }
      });
    return () => {
      active = false;
    };
  }, [setup]);

  async function skipSetup() {
    if (!setup || submitting.current || disabled) return;
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      await setup([]);
    } catch {
      setError('Could not create your encrypted space. Please try again.');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  async function submit() {
    if (submitting.current || disabled || saved === undefined) return;
    setError('');
    const input = questions.map((question, i) => ({
      question,
      answer: answers[i] ?? '',
    }));

    if (!setup && !password) return setError('Enter your master password.');
    if (resetting) {
      if (input.some((item) => !item.answer.trim())) {
        return setError('Answer every question.');
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        return setError(
          `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`
        );
      }
      if (password !== confirm) return setError('Passwords do not match.');
    } else {
      const issue = validateQuestions(input);
      if (issue) return setError(issue);
      const mismatch = input.findIndex(
        (item, i) => item.answer.trim() !== checks[i]?.trim()
      );
      if (mismatch >= 0) {
        return setError(`Check your confirmation for question ${mismatch + 1}.`);
      }
    }

    submitting.current = true;
    setSaving(true);
    try {
      if (setup) {
        await setup(input);
        return;
      }
      const result = await updateRecovery(
        resetting
          ? { mode: 'reset', password, answers }
          : { mode: 'enroll', password, input }
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onBack(
        resetting
          ? 'Password reset. Unlock with your new master password.'
          : 'Security questions saved. Unlock with your master password.'
      );
    } catch {
      setError('Could not save changes. Please try again.');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  const stageTitle =
    saved === undefined
      ? 'Password recovery'
      : resetting
        ? 'Reset password'
        : 'Security questions';
  const stageSubtitle = resetting
    ? 'Answer every question to set a new master password.'
    : setup
      ? `Optional: pick ${MIN_QUESTIONS} questions for offline recovery, or skip for now.`
      : `Pick at least ${MIN_QUESTIONS} questions for offline recovery.`;

  const footerActions =
    saved !== undefined ? (
      <SecurityQuestionActions
        setup={Boolean(setup)}
        resetting={resetting}
        disabled={disabled}
        styles={styles}
        onSubmit={() => void submit()}
        onSkip={() => void skipSetup()}
      />
    ) : null;

  return (
    <OnboardingShell
      step={setup ? 3 : undefined}
      stepText={setup ? '03 / 03' : 'Recovery'}
      title={stageTitle}
      subtitle={stageSubtitle}
      hero={
        profile ? (
          <IdentityPassCard
            displayName={profile.displayName}
            initials={profile.initials}
            avatarColor={profile.avatarColor}
            avatarUri={profile.avatarUri}
            compact
          />
        ) : undefined
      }
      onBack={() => onBack()}
      backLabel={setup ? 'Back to password setup' : 'Back to unlock'}
      backDisabled={disabled}
      errorMessage={error || setupError}
      footerActions={footerActions}
      footerText="Answers are case-sensitive and verified only on this device."
    >
      {saved === undefined ? (
        <Text style={styles.helperText}>
          {error || 'Loading recovery settings...'}
        </Text>
      ) : (
        <>
          {saved.length === 1 ? (
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              onPress={toggleUpgrade}
              style={styles.chipBtn}
            >
              <Text style={styles.chipText}>
                {upgrading
                  ? 'Back to password reset'
                  : 'Upgrade with current password'}
              </Text>
            </Pressable>
          ) : null}

          {!resetting && !setup ? (
            <>
              <Text style={styles.helperText}>
                {upgrading
                  ? 'Verify your password to replace your old question.'
                  : 'No questions saved yet. Enter your password to add them.'}
              </Text>
              <SecretField
                label="Current master password"
                value={password}
                disabled={disabled}
                styles={styles}
                onChangeText={setPassword}
              />
            </>
          ) : null}

          {!resetting ? (
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Choose questions</Text>
              <SecurityQuestionDropdown
                selected={selected}
                disabled={disabled}
                onToggle={toggleQuestion}
              />
              <Text style={styles.helperText}>
                Use different answers totaling at least 12 characters.
              </Text>
            </View>
          ) : null}

          <SecurityAnswerFields
            questions={questions}
            answers={answers}
            checks={checks}
            resetting={resetting}
            disabled={disabled}
            palette={palette}
            styles={styles}
            onChangeAnswer={(i, value) => {
              const next = [...answers];
              next[i] = value;
              setAnswers(next);
            }}
            onChangeCheck={(i, value) => {
              const next = [...checks];
              next[i] = value;
              setChecks(next);
            }}
          />

          {resetting ? (
            <>
              <SecretField label="New master password" value={password} disabled={disabled} styles={styles} onChangeText={setPassword} />
              <SecretField label="Confirm new password" value={confirm} disabled={disabled} styles={styles} onChangeText={setConfirm} />
            </>
          ) : null}
        </>
      )}
    </OnboardingShell>
  );
}
