import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpRight, Lock } from 'lucide-react-native';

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
  const {
    greeting,
    counts,
    overview,
    worldClocks,
    availableCities,
    showCityPicker,
    setShowCityPicker,
    addClockCity,
    removeClockCity,
    protectionChecks,
    readyCheckCount,
    openTasks,
    openNotes,
    openVault,
    openFinance,
    openBackup,
    openSettings,
    openTaskById,
    lockNow,
  } = useDashboard();
  const { palette, isDark, preferences } = usePreferences();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <SidebarDrawer
        visible={sidebarOpen}
        counts={counts}
        onClose={() => setSidebarOpen(false)}
        onOpenSettings={openSettings}
        onLockNow={lockNow}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <DashboardHero
          greeting={greeting}
          dateLabel={todayLabel}
          counts={counts}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenVault={openVault}
          onOpenNotes={openNotes}
          onOpenTasks={openTasks}
        />

        {/* Primary Focal Point: Obsidian Income Stage */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Finance and Income Activity"
          onPress={openFinance}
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
              <Text style={[styles.openPillText, { color: palette.heroText, fontSize: size(12) }]}>
                Finance
              </Text>
              <ArrowUpRight size={13} color={palette.heroText} strokeWidth={2.4} />
            </View>
          </View>

          <View style={styles.incomeAmounts}>
            <Text style={[styles.incomePrimary, { color: palette.heroText, fontSize: size(34) }]} numberOfLines={1}>
              {formatMinorToMoney(overview.thisMonthIncomeMinor, overview.incomeCurrency)}
            </Text>
            <Text style={[styles.incomeAllTime, { color: palette.heroMuted, fontSize: size(12) }]} numberOfLines={1}>
              All-time {formatMinorToMoney(overview.allTimeIncomeMinor, overview.incomeCurrency)}
            </Text>
          </View>

          <IncomeAreaChart
            data={overview.monthlyIncomeSeries}
            currencyCode={overview.incomeCurrency}
            strokeColor={palette.primary}
            gridColor="rgba(255,255,255,0.10)"
            labelColor="rgba(255,255,255,0.52)"
          />
        </Pressable>

        {overview.overdueTaskCount > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={openTasks}
            style={({ pressed }) => [
              styles.overduePill,
              { backgroundColor: isDark ? '#351520' : '#FDECEC', borderColor: isDark ? '#5C2232' : '#F5C7C7' },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.overdueLeft}>
              <View style={[styles.overdueDot, { backgroundColor: palette.danger }]} />
              <Text style={[styles.overdueText, { color: palette.danger, fontSize: size(13) }]}>
                {overview.overdueTaskCount === 1
                  ? '1 task overdue'
                  : `${overview.overdueTaskCount} tasks overdue`}
              </Text>
            </View>
            <Text style={[styles.overdueLink, { color: palette.danger, fontSize: size(12) }]}>
              Review
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.text, fontSize: size(16) }]}>
              Upcoming tasks
            </Text>
            <Pressable accessibilityRole="button" onPress={openTasks}>
              <Text style={[styles.action, { color: palette.primary, fontSize: size(13) }]}>
                See all
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {overview.upcomingTasks.length === 0 ? (
              <Text style={[styles.emptyText, { color: palette.muted, fontSize: size(13) }]}>
                All caught up. No upcoming tasks.
              </Text>
            ) : (
              overview.upcomingTasks.map((task, idx) => (
                <View key={task.id}>
                  {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openTaskById(task.id)}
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
            <Pressable accessibilityRole="button" onPress={openVault}>
              <Text style={[styles.action, { color: palette.primary, fontSize: size(13) }]}>
                Open vault
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {overview.recentCredentials.length === 0 ? (
              <Text style={[styles.emptyText, { color: palette.muted, fontSize: size(13) }]}>
                No credentials saved yet.
              </Text>
            ) : (
              overview.recentCredentials.map((cred, idx) => (
                <View key={cred.id}>
                  {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={openVault}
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
          worldClocks={worldClocks}
          availableCities={availableCities}
          showCityPicker={showCityPicker}
          onToggleCityPicker={() => setShowCityPicker((open) => !open)}
          onAddCity={addClockCity}
          onRemoveCity={removeClockCity}
        />

        <DashboardProtectionCard
          checks={protectionChecks}
          readyCount={readyCheckCount}
          onOpenBackup={openBackup}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 112, gap: 20 },
  incomeHero: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 12 },
  incomeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  incomeLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accentTick: { width: 8, height: 8, borderRadius: 2 },
  incomeLabel: { fontWeight: '600' },
  openPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 },
  openPillText: { fontWeight: '700' },
  incomeAmounts: { gap: 2 },
  incomePrimary: { fontWeight: '800', letterSpacing: -1.1, fontVariant: ['tabular-nums'] },
  incomeAllTime: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  overduePill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  overdueLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  overdueDot: { width: 7, height: 7, borderRadius: 4 },
  overdueText: { fontWeight: '700' },
  overdueLink: { fontWeight: '800' },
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
