import { useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { QUESTION_OPTIONS } from '../logic/auth/passwordRecovery';
import { getOnboardingStyles } from '../styles/onboarding.styles';
import { AppIcon } from './AppIcon';

type Props = {
  selected: string[];
  disabled?: boolean;
  onToggle: (question: string) => void;
};

export function SecurityQuestionDropdown({
  selected,
  disabled,
  onToggle,
}: Props) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = useMemo(
    () => getOnboardingStyles(palette, isDark, preferences.largeText),
    [palette, isDark, preferences.largeText]
  );
  const [expanded, setExpanded] = useState(false);

  const countLabel =
    selected.length > 0
      ? `${selected.length} of ${QUESTION_OPTIONS.length} selected`
      : 'Select security questions';

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Security questions, ${countLabel}`}
        accessibilityState={{ expanded, disabled }}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          setExpanded((open) => !open);
        }}
        style={[
          styles.input,
          layout.trigger,
          expanded && { borderColor: palette.primary },
        ]}
      >
        <Text
          accessibilityLiveRegion="polite"
          style={[
            layout.triggerText,
            { color: selected.length ? palette.text : palette.muted },
          ]}
        >
          {countLabel}
        </Text>
        <View style={[layout.badge, { backgroundColor: palette.primaryLight }]}>
          <Text style={[layout.badgeText, { color: palette.primary }]}>
            {selected.length}
          </Text>
        </View>
        <View style={expanded && layout.flipped}>
          <AppIcon name="chevron-down" color={palette.muted} size={18} />
        </View>
      </Pressable>

      {expanded ? (
        <View
          style={[
            layout.menu,
            {
              borderColor: palette.border,
              backgroundColor: palette.surface,
            },
          ]}
        >
          {QUESTION_OPTIONS.map((question) => {
            const checked = selected.includes(question);
            return (
              <Pressable
                key={question}
                accessibilityRole="checkbox"
                accessibilityState={{ checked, disabled }}
                disabled={disabled}
                onPress={() => onToggle(question)}
                style={({ pressed }) => [
                  layout.option,
                  { borderBottomColor: palette.border },
                  checked && { backgroundColor: palette.primaryLight },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text
                  style={[
                    layout.optionText,
                    {
                      color: palette.text,
                      fontWeight: checked ? '700' : '500',
                    },
                  ]}
                >
                  {question}
                </Text>
                <View
                  style={[
                    layout.box,
                    {
                      borderColor: checked ? palette.primary : palette.muted,
                      backgroundColor: checked ? palette.primary : 'transparent',
                    },
                  ]}
                >
                  {checked ? (
                    <AppIcon name="check" size={14} color="#FFFFFF" />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => setExpanded(false)}
            style={layout.done}
          >
            <Text style={[layout.doneText, { color: palette.primary }]}>
              Done ({selected.length} selected)
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const layout = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  triggerText: { flex: 1, fontSize: 15, fontWeight: '600' },
  badge: {
    minWidth: 26,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 12, fontWeight: '800' },
  flipped: { transform: [{ rotate: '180deg' }] },
  menu: {
    borderWidth: 1,
    borderRadius: 16,
    marginTop: 8,
    overflow: 'hidden',
  },
  option: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: { flex: 1, fontSize: 14, lineHeight: 19 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontSize: 14, fontWeight: '700' },
});
