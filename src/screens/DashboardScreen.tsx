import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpRight, Lock } from 'lucide-react-native';

import { DashboardAlerts } from '../components/DashboardAlerts';
import { DashboardClocksCard } from '../components/DashboardClocksCard';
import { DashboardHero } from '../components/DashboardHero';
import { DashboardProtectionCard } from '../components/DashboardProtectionCard';
import { IncomeAreaChart } from '../components/IncomeAreaChart';
import { SidebarDrawer } from '../components/SidebarDrawer';
import { usePreferences } from '../context/PreferencesContext';
import { useDashboard } from '../logic/dashboard/useDashboard';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { scaleFontSize } from '../styles/theme';

export function DashboardScreen() {
  const vm = useDashboard();
  const { palette, preferences } = usePreferences();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const stats = [
    { label: 'Credentials', value: vm.counts.vaultItems, onPress: vm.openVault },
    { label: 'Notes', value: vm.counts.savedNotes, onPress: vm.openNotes },
    { label: 'Tasks', value: vm.counts.openTasks, onPress: vm.openTasks },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <SidebarDrawer
        visible={sidebarOpen}
        counts={vm.counts}
        onClose={() => setSidebarOpen(false)}
        onOpenSettings={vm.openSettings}
        onLockNow={vm.lockNow}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <DashboardHero
          greeting={vm.greeting}
          dateLabel={todayLabel}
          counts={vm.counts}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenSettings={vm.openSettings}
          onLockNow={vm.lockNow}
          onOpenVault={vm.openVault}
          onOpenFinance={vm.openFinance}
          onOpenMedicine={vm.openMedicine}
          onOpenPasswordGenerator={vm.openPasswordGenerator}
        />

        {/* Primary Focal Point: Obsidian Income Stage */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Finance and Income Activity"
          onPress={vm.openFinance}
          style={({ pressed }) => [
            styles.incomeHero,
            { backgroundColor: palette.heroBg, borderColor: palette.heroBorder },
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.incomeTop}>
            <View style={styles.incomeLabelWrap}>
              <View style={[styles.accentTick, { backgroundColor: palette.primary }]} />
              <Text style={[styles.incomeLabel, { color: palette.heroMuted, fontSize: size(12) }]}>
                Income this month
              </Text>
            </View>
            <View style={[styles.openPill, { backgroundColor: palette.heroSurface }]}>
              <Text style={[styles.openPillText, { color: palette.heroText, fontSize: size(11) }]}>
                Finance
              </Text>
              <ArrowUpRight size={13} color={palette.heroText} strokeWidth={2.4} />
            </View>
          </View>

          <View style={styles.incomeAmounts}>
            <Text style={[styles.incomePrimary, { color: palette.heroText, fontSize: size(34) }]} numberOfLines={1}>
              {formatMinorToMoney(vm.overview.thisMonthIncomeMinor, vm.overview.incomeCurrency)}
            </Text>
            <Text style={[styles.incomeAllTime, { color: palette.heroMuted, fontSize: size(12) }]} numberOfLines={1}>
              All-time {formatMinorToMoney(vm.overview.allTimeIncomeMinor, vm.overview.incomeCurrency)}
            </Text>
          </View>

          <IncomeAreaChart
            data={vm.overview.monthlyIncomeSeries}
            currencyCode={vm.overview.incomeCurrency}
            strokeColor={palette.primary}
            gridColor="rgba(255,255,255,0.10)"
            labelColor="rgba(255,255,255,0.52)"
          />
        </Pressable>

        <DashboardAlerts
          overdueTaskCount={vm.overview.overdueTaskCount}
          dosesDueToday={vm.counts.dosesDueToday}
          pendingBills={vm.counts.pendingBills}
          onOpenTasks={vm.openTasks}
          onOpenMedicine={vm.openMedicine}
          onOpenRecurring={vm.openRecurring}
        />

        <View
          style={[
            styles.statsStrip,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {stats.map((stat, idx) => (
            <Pressable
              key={stat.label}
              accessibilityRole="button"
              onPress={stat.onPress}
              style={({ pressed }) => [
                styles.statCell,
                idx > 0 && { borderLeftWidth: 1, borderLeftColor: palette.border },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.statVal, { color: palette.text, fontSize: size(20) }]}>
                {stat.value}
              </Text>
              <Text style={[styles.statLabel, { color: palette.muted, fontSize: size(11) }]}>
                {stat.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.text, fontSize: size(16) }]}>
              Upcoming tasks
            </Text>
            <Pressable accessibilityRole="button" onPress={vm.openTasks}>
              <Text style={[styles.action, { color: palette.primary, fontSize: size(13) }]}>
                See all
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {vm.overview.upcomingTasks.length === 0 ? (
              <Text style={[styles.emptyText, { color: palette.muted, fontSize: size(13) }]}>
                All caught up. No upcoming tasks.
              </Text>
            ) : (
              vm.overview.upcomingTasks.map((task, idx) => (
                <View key={task.id}>
                  {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => vm.openTaskById(task.id)}
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor:
                            task.urgency === 'overdue'
                              ? palette.danger
                              : task.urgency === 'soon'
                                ? palette.warning
                                : palette.primary,
                        },
                      ]}
                    />
                    <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]} numberOfLines={1}>
                      {task.title}
                    </Text>
                    <Text style={[styles.rowTrailing, { color: palette.muted, fontSize: size(12) }]}>
                      {task.dueDateLabel}
                    </Text>
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.text, fontSize: size(16) }]}>
              Recent credentials
            </Text>
            <Pressable accessibilityRole="button" onPress={vm.openVault}>
              <Text style={[styles.action, { color: palette.primary, fontSize: size(13) }]}>
                Open vault
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {vm.overview.recentCredentials.length === 0 ? (
              <Text style={[styles.emptyText, { color: palette.muted, fontSize: size(13) }]}>
                No credentials saved yet.
              </Text>
            ) : (
              vm.overview.recentCredentials.map((cred, idx) => (
                <View key={cred.id}>
                  {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={vm.openVault}
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  >
                    <View style={[styles.iconBadge, { backgroundColor: palette.surfaceSoft }]}>
                      <Lock size={14} color={palette.primary} strokeWidth={2.2} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]} numberOfLines={1}>
                        {cred.title}
                      </Text>
                      <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                        {cred.typeLabel}
                      </Text>
                    </View>
                    <ArrowUpRight size={15} color={palette.muted} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </View>

        <DashboardClocksCard
          worldClocks={vm.worldClocks}
          availableCities={vm.availableCities}
          showCityPicker={vm.showCityPicker}
          onToggleCityPicker={() => vm.setShowCityPicker((open) => !open)}
          onAddCity={vm.addClockCity}
          onRemoveCity={vm.removeClockCity}
        />

        <DashboardProtectionCard
          checks={vm.protectionChecks}
          readyCount={vm.readyCheckCount}
          onOpenBackup={vm.openBackup}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 112, gap: 18 },
  incomeHero: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 10 },
  incomeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  incomeLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accentTick: { width: 8, height: 8, borderRadius: 2 },
  incomeLabel: { fontWeight: '600' },
  openPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  openPillText: { fontWeight: '700' },
  incomeAmounts: { gap: 2 },
  incomePrimary: { fontWeight: '800', letterSpacing: -1.1, fontVariant: ['tabular-nums'] },
  incomeAllTime: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  statsStrip: { flexDirection: 'row', borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  statCell: { flex: 1, alignItems: 'flex-start', paddingHorizontal: 14, paddingVertical: 12, gap: 1 },
  statVal: { fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.4 },
  statLabel: { fontWeight: '600' },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 },
  sectionTitle: { fontWeight: '800', letterSpacing: -0.3 },
  action: { fontWeight: '700' },
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 13 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  rowBody: { flex: 1, gap: 1 },
  rowTitle: { flex: 1, fontWeight: '600' },
  rowSub: { fontWeight: '500' },
  rowTrailing: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  iconBadge: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emptyText: { padding: 16, fontWeight: '500' },
  pressed: { opacity: 0.74 },
});
