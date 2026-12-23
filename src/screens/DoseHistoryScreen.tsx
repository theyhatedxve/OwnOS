import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  formatClockTime,
  type DoseHistoryFilter,
} from '../logic/medicine/doseRepository';
import { localIsoDate } from '../logic/medicine/medicineRules';
import { useDoseHistory } from '../logic/medicine/useDoseHistory';
import { getMedicineStyles } from '../styles/medicine.styles';

const FILTERS: { id: DoseHistoryFilter; name: string }[] = [
  { id: 'all', name: 'All' },
  { id: 'taken', name: 'Taken' },
  { id: 'skipped', name: 'Skipped' },
  { id: 'missed', name: 'Missed' },
  { id: 'scheduled', name: 'Scheduled' },
];

export function DoseHistoryScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedDoseHistoryScreen /> : null;
}

function UnlockedDoseHistoryScreen() {
  const history = useDoseHistory();
  const { palette, preferences } = usePreferences();
  const styles = getMedicineStyles(palette, preferences.largeText);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/medicine');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={goBack}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionLabel}>Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          Dose history
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.choices}>
          {FILTERS.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: history.filter === item.id }}
              onPress={() => history.setFilter(item.id)}
              style={[
                styles.choice,
                history.filter === item.id && styles.selected,
              ]}
            >
              <Text style={styles.actionLabel}>{item.name}</Text>
            </Pressable>
          ))}
        </View>

        {history.busy ? (
          <ActivityIndicator
            accessibilityLabel="Loading dose history"
            color={palette.primary}
          />
        ) : null}

        {history.error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {history.error}
          </Text>
        ) : null}

        {history.message ? (
          <Text accessibilityLiveRegion="polite" style={styles.muted}>
            {history.message}
          </Text>
        ) : null}

        {history.entries.length === 0 ? (
          <Text style={styles.muted}>No dose history matches this filter.</Text>
        ) : (
          <View style={styles.group}>
            {history.entries.map((entry, index) => (
              <View
                key={entry.id}
                style={[styles.row, index > 0 && styles.dividedRow]}
              >
                <View style={styles.rowTop}>
                  <Text style={styles.rowTitle}>{entry.medicationName}</Text>
                  <Text style={styles.label}>{entry.status}</Text>
                </View>
                <Text style={styles.muted}>
                  {entry.doseLabel} · {localIsoDate(new Date(entry.scheduledAt))}{' '}
                  {formatClockTime(entry.scheduledAt)}
                </Text>
                {entry.resolvedAt ? (
                  <Text style={styles.muted}>
                    Recorded {localIsoDate(new Date(entry.resolvedAt))}{' '}
                    {formatClockTime(entry.resolvedAt)}
                  </Text>
                ) : null}
                {entry.status === 'missed' ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={history.busy}
                    onPress={() => {
                      void history.markTakenLate(entry.id);
                    }}
                    style={({ pressed }) => [
                      styles.action,
                      pressed && styles.pressed,
                      history.busy && styles.disabled,
                    ]}
                  >
                    <Text style={styles.actionLabel}>Mark taken late</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
