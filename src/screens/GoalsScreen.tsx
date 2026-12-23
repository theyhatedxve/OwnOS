import { useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PiggyBank } from 'lucide-react-native';

import { AppIcon } from '../components/AppIcon';
import { GoalCard } from '../components/GoalCard';
import { MoveGoalSheet } from '../components/GoalModals';
import { NewGoalSheet } from '../components/NewGoalSheet';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  DEFAULT_CURRENCY_CODE,
  formatMinorToMoney,
} from '../logic/finance/moneyMath';
import { useGoals } from '../logic/finance/useGoalsAndReports';
import { scaleFontSize } from '../styles/theme';

export function GoalsScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedGoalsScreen /> : null;
}

function UnlockedGoalsScreen() {
  const goalsState = useGoals();
  const { palette, isDark, preferences } = usePreferences();
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const btnBg = isDark ? '#1D162B' : '#FFFFFF';

  const selectedMoveGoal = goalsState.goals.find(
    (item) => item.id === goalsState.moveGoalId
  );
  const primaryCurrency =
    goalsState.goals[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE;
  const totalSavedMinor = goalsState.goals
    .filter((g) => g.currencyCode === primaryCurrency)
    .reduce((sum, g) => sum + g.savedMinor, 0);
  const totalTargetMinor = goalsState.goals
    .filter((g) => g.currencyCode === primaryCurrency)
    .reduce((sum, g) => sum + g.targetMinor, 0);
  const overallPct =
    totalTargetMinor > 0
      ? Math.min(100, Math.round((totalSavedMinor / totalTargetMinor) * 100))
      : 0;
  const completedCount = goalsState.goals.filter(
    (g) => g.status === 'completed' || g.percentComplete >= 100
  ).length;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/finance');
  }

  async function handleCreateGoal() {
    await goalsState.addGoal();
    setNewModalOpen(false);
  }

  async function handleMovement(mode: 'add' | 'withdraw') {
    await goalsState.saveMovement(mode);
    setMoveModalOpen(false);
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Finance"
          disabled={goalsState.busy}
          onPress={goBack}
          style={({ pressed }) => [
            styles.circleBtn,
            { backgroundColor: btnBg, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="arrow-left" size={20} color={palette.text} />
        </Pressable>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: palette.text, fontSize: size(22) }]}
          numberOfLines={1}
        >
          Savings Goals
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={[styles.heroLabel, { fontSize: size(11) }]}>
              TOTAL EARMARKED · {primaryCurrency}
            </Text>
            <View style={styles.heroPctPill}>
              <Text style={[styles.heroPctText, { fontSize: size(11) }]}>
                {overallPct}% reached
              </Text>
            </View>
          </View>

          <Text style={[styles.heroAmount, { fontSize: size(34) }]}>
            {formatMinorToMoney(totalSavedMinor, primaryCurrency)}
          </Text>

          <View style={styles.heroTrack}>
            <View
              style={[
                styles.heroFill,
                {
                  width: `${overallPct}%`,
                  backgroundColor: overallPct >= 100 ? '#4ADE80' : '#C084FC',
                },
              ]}
            />
          </View>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.statLabel}>TARGET</Text>
              <Text style={[styles.statVal, { fontSize: size(15) }]} numberOfLines={1}>
                {formatMinorToMoney(totalTargetMinor, primaryCurrency)}
              </Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.statLabel}>GOALS</Text>
              <Text style={[styles.statVal, { fontSize: size(15) }]} numberOfLines={1}>
                {goalsState.goals.length} active
                {completedCount > 0 ? ` · ${completedCount} done` : ''}
              </Text>
            </View>
          </View>
        </View>

        {goalsState.busy ? (
          <ActivityIndicator accessibilityLabel="Updating savings goals" color={palette.primary} />
        ) : null}
        {goalsState.error ? (
          <View style={[styles.banner, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}>
            <Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(13) }}>
              {goalsState.error}
            </Text>
          </View>
        ) : null}
        {goalsState.message ? (
          <View style={[styles.banner, { backgroundColor: isDark ? '#122B1E' : '#E6F7ED' }]}>
            <Text style={{ color: isDark ? '#4ADE80' : '#15803D', fontWeight: '600', fontSize: size(13) }}>
              {goalsState.message}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.sectionLabel, { color: palette.muted, fontSize: size(11) }]}>
          ACTIVE GOALS
        </Text>

        {goalsState.goals.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: isDark ? '#2A1D42' : '#F2EAFF' }]}>
              <PiggyBank size={26} color={palette.primary} strokeWidth={2} />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.text, fontSize: size(16) }]}>
              Start your first goal
            </Text>
            <Text style={[styles.emptyBody, { color: palette.muted, fontSize: size(13) }]}>
              Track emergency funds, travel, or big purchases without duplicating wallet balances.
            </Text>
            <Pressable
              onPress={() => setNewModalOpen(true)}
              style={[styles.emptyCta, { backgroundColor: palette.primary }]}
            >
              <AppIcon name="plus" size={16} color="#FFFFFF" />
              <Text style={[styles.emptyCtaText, { fontSize: size(14) }]}>New savings goal</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            {goalsState.goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                busy={goalsState.busy}
                onMove={() => {
                  goalsState.setMoveGoalId(goal.id);
                  setMoveModalOpen(true);
                }}
                onArchive={() => void goalsState.archiveGoal(goal.id)}
              />
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setNewModalOpen(true)}
              style={({ pressed }) => [
                styles.bottomAddBtn,
                { backgroundColor: palette.primary },
                pressed && styles.pressed,
              ]}
            >
              <AppIcon name="plus" size={18} color="#FFFFFF" />
              <Text style={[styles.emptyCtaText, { fontSize: size(15) }]}>
                Add New Goals
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <NewGoalSheet
        visible={newModalOpen}
        vm={goalsState}
        onClose={() => setNewModalOpen(false)}
        onCreate={() => void handleCreateGoal()}
      />
      <MoveGoalSheet
        visible={moveModalOpen}
        goal={selectedMoveGoal}
        vm={goalsState}
        onClose={() => setMoveModalOpen(false)}
        onSubmit={(mode) => void handleMovement(mode)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12,
  },
  circleBtn: {
    width: 40, height: 40, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { flex: 1, fontWeight: '800', letterSpacing: -0.4 },
  bottomAddBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, minHeight: 50, borderRadius: 16, marginTop: 4,
  },
  content: { paddingHorizontal: 16, paddingBottom: 40, gap: 14 },
  hero: { backgroundColor: '#2B0D4F', borderRadius: 22, padding: 18, gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroLabel: { color: 'rgba(255,255,255,0.68)', fontWeight: '700', letterSpacing: 0.7 },
  heroPctPill: { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  heroPctText: { color: '#FFFFFF', fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroAmount: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  heroTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  heroFill: { height: '100%', borderRadius: 3 },
  heroStats: { flexDirection: 'row', alignItems: 'center', paddingTop: 4 },
  heroStat: { flex: 1, gap: 2 },
  heroStatDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.16)', marginHorizontal: 12 },
  statLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  statVal: { color: '#FFFFFF', fontWeight: '700', fontVariant: ['tabular-nums'] },
  banner: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  sectionLabel: { fontWeight: '700', letterSpacing: 0.7, marginTop: 4, paddingHorizontal: 2 },
  list: { gap: 10 },
  empty: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 24, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800' },
  emptyBody: { textAlign: 'center', lineHeight: 19 },
  emptyCta: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, minHeight: 44, borderRadius: 14, marginTop: 4 },
  emptyCtaText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.75 },
});
