import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type {
  ActivityActionKind,
  ActivityCategory,
} from '../logic/activity/activityLogRepository';
import {
  formatRelativeTime,
  useActivityLog,
} from '../logic/activity/useActivityLog';
import { getActivityLogStyles } from '../styles/activityLog.styles';

const FILTERS: { id: ActivityCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'security', label: 'Security' },
  { id: 'vault', label: 'Vault' },
  { id: 'folders', label: 'Folders' },
  { id: 'notes', label: 'Notes' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'finance', label: 'Finance' },
  { id: 'backup', label: 'Backup' },
];

export function ActivityLogScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedActivityLogScreen /> : null;
}

function actionTint(
  action: ActivityActionKind,
  isDark: boolean
): { bg: string; color: string } {
  if (action === 'deleted' || action === 'reset') {
    return {
      bg: isDark ? '#351420' : '#FFF1F2',
      color: isDark ? '#FB7185' : '#BE123C',
    };
  }
  if (action === 'created') {
    return {
      bg: isDark ? '#122B1E' : '#ECFDF3',
      color: isDark ? '#4ADE80' : '#15803D',
    };
  }
  if (action === 'backup' || action === 'imported') {
    return {
      bg: isDark ? '#172554' : '#EFF6FF',
      color: isDark ? '#60A5FA' : '#2563EB',
    };
  }
  if (action === 'security') {
    return {
      bg: isDark ? '#2B1B46' : '#F3E8FF',
      color: isDark ? '#C084FC' : '#7525D8',
    };
  }
  return {
    bg: isDark ? '#211932' : '#F3EEF9',
    color: isDark ? '#A78BFA' : '#6D28D9',
  };
}

function UnlockedActivityLogScreen() {
  const vm = useActivityLog();
  const { palette, isDark, preferences } = usePreferences();
  const styles = getActivityLogStyles(palette, isDark, preferences.largeText);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={vm.goBack}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <AppIcon name="arrow-left" size={20} color={palette.text} />
          </Pressable>
          <Text accessibilityRole="header" style={styles.title}>
            Activity Log
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear Activity Log"
          disabled={vm.totalCount === 0}
          onPress={vm.confirmClear}
          style={({ pressed }) => [
            styles.clearBtn,
            pressed && styles.pressed,
            vm.totalCount === 0 && styles.disabled,
          ]}
        >
          <AppIcon name="trash" size={14} color={palette.muted} />
          <Text style={styles.clearBtnText}>Clear Log</Text>
        </Pressable>
      </View>

      <Text style={styles.subtitle}>
        Review local vault changes. This log never leaves this device.
      </Text>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTERS.map((item) => {
            const active = vm.filter === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => vm.setFilter(item.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {vm.error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{vm.error}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {vm.isLoading ? (
          <ActivityIndicator
            color={palette.primary}
            size="large"
            style={{ marginTop: 32 }}
          />
        ) : vm.entries.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <AppIcon name="clock" size={24} color={palette.primary} />
            </View>
            <Text style={styles.emptyTitle}>No activity logged</Text>
            <Text style={styles.emptyBody}>
              Created, updated, deleted, imported, backup, and security events
              will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.feedCard}>
            {vm.entries.map((entry, idx) => {
              const tint = actionTint(entry.action, isDark);
              return (
                <View
                  key={entry.id}
                  style={[styles.row, idx > 0 && styles.rowDivider]}
                >
                  <View
                    style={[styles.iconBox, { backgroundColor: tint.bg }]}
                  >
                    <AppIcon name={entry.icon} size={18} color={tint.color} />
                  </View>

                  <View style={styles.rowMid}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {entry.title}
                    </Text>
                    <Text style={styles.rowDetail} numberOfLines={1}>
                      {entry.detail}
                    </Text>
                  </View>

                  <Text style={styles.rowTime}>
                    {formatRelativeTime(entry.timestampMs)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
