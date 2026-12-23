import { router } from 'expo-router';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Star } from 'lucide-react-native';

import { AppIcon } from '../components/AppIcon';
import { FavoritesCollection } from '../components/FavoritesCollection';
import { FavoritesModals } from '../components/FavoritesModals';
import { SkeletonGrid, SkeletonListCard } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  useFavorites,
  type FavoriteCategory,
} from '../logic/favorites/useFavorites';
import { scaleFontSize } from '../styles/theme';

const CATEGORY_OPTIONS: { id: FavoriteCategory; label: string }[] = [
  { id: 'folders', label: 'Folders' },
  { id: 'passwords', label: 'Passwords' },
  { id: 'notes', label: 'Notes' },
];

export function FavoritesScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedFavoritesScreen /> : null;
}

function UnlockedFavoritesScreen() {
  const vm = useFavorites();
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const btnBg = isDark ? '#1D162B' : '#FFFFFF';
  const trackBg = isDark ? '#1A1328' : '#EDE6F7';

  const counts: Record<FavoriteCategory, number> = {
    folders: vm.favoriteFolders.length,
    passwords: vm.favoritePasswords.length,
    notes: vm.favoriteNotes.length,
  };
  const totalStarred = counts.folders + counts.passwords + counts.notes;
  const activeCount = counts[vm.category];
  const activeLabel =
    CATEGORY_OPTIONS.find((opt) => opt.id === vm.category)?.label ?? 'Folders';

  function openSource() {
    if (vm.category === 'folders') router.push('/(tabs)/folders');
    else if (vm.category === 'passwords') router.push('/vault');
    else router.push('/(tabs)/notes');
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.container}>
        {/* Open-Canvas Header */}
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={vm.goBack}
            style={({ pressed }) => [
              styles.circleBtn,
              { backgroundColor: btnBg, borderColor: palette.border },
              pressed && styles.pressed,
            ]}
          >
            <AppIcon name="arrow-left" size={20} color={palette.text} />
          </Pressable>

          <View style={styles.titleCol}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: palette.text, fontSize: size(22) }]}
            >
              Favorites
            </Text>
            <Text style={[styles.subtitle, { color: palette.muted, fontSize: size(12) }]}>
              {totalStarred === 1 ? '1 starred item' : `${totalStarred} starred items`}
            </Text>
          </View>

          <View style={[styles.viewToggle, { backgroundColor: trackBg }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Grid view"
              onPress={() => vm.setViewMode('grid')}
              style={[
                styles.viewBtn,
                vm.viewMode === 'grid' && { backgroundColor: palette.surface },
              ]}
            >
              <AppIcon
                name="layout-grid"
                size={15}
                color={vm.viewMode === 'grid' ? palette.primary : palette.muted}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="List view"
              onPress={() => vm.setViewMode('list')}
              style={[
                styles.viewBtn,
                vm.viewMode === 'list' && { backgroundColor: palette.surface },
              ]}
            >
              <AppIcon
                name="list"
                size={15}
                color={vm.viewMode === 'list' ? palette.primary : palette.muted}
              />
            </Pressable>
          </View>
        </View>

        {/* One-Tap Segmented Category Switcher */}
        <View style={[styles.segBar, { backgroundColor: trackBg }]}>
          {CATEGORY_OPTIONS.map((opt) => {
            const active = vm.category === opt.id;
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => vm.setCategory(opt.id)}
                style={[styles.segTab, active && { backgroundColor: '#2B0D4F' }]}
              >
                <Text
                  style={[
                    styles.segLabel,
                    { color: active ? '#FFFFFF' : palette.muted, fontSize: size(13) },
                  ]}
                  numberOfLines={1}
                >
                  {opt.label} ({counts[opt.id]})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {vm.error ? (
          <View style={[styles.errorBanner, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}>
            <Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(13) }}>
              {vm.error}
            </Text>
          </View>
        ) : null}

        {vm.busy ? (
          vm.viewMode === 'grid' ? <SkeletonGrid count={4} /> : <SkeletonListCard rows={4} />
        ) : activeCount === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: isDark ? '#2A1D42' : '#F2EAFF' }]}>
              <Star size={24} color={palette.primary} strokeWidth={2} />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.text, fontSize: size(16) }]}>
              No favorite {vm.category} yet
            </Text>
            <Text style={[styles.emptyBody, { color: palette.muted, fontSize: size(13) }]}>
              {vm.category === 'folders'
                ? 'Star your most-used folders to pin them here.'
                : vm.category === 'passwords'
                  ? 'Star important logins in your Vault for quick access.'
                  : 'Star key notes to keep them within one tap.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={openSource}
              style={({ pressed }) => [
                styles.emptyCta,
                { backgroundColor: palette.primary },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.emptyCtaText, { fontSize: size(14) }]}>
                Open {activeLabel}
              </Text>
            </Pressable>
          </View>
        ) : (
          <FavoritesCollection
            category={vm.category}
            viewMode={vm.viewMode}
            vm={vm}
          />
        )}
      </View>

      <FavoritesModals vm={vm} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, paddingBottom: 14 },
  circleBtn: {
    width: 40, height: 40, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center', justifyContent: 'center',
  },
  titleCol: { flex: 1, gap: 1 },
  title: { fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  viewToggle: { flexDirection: 'row', borderRadius: 10, padding: 3, gap: 2 },
  viewBtn: { width: 32, height: 30, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  segBar: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4, marginBottom: 14 },
  segTab: { flex: 1, minHeight: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segLabel: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  errorBanner: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12 },
  loader: { marginTop: 32 },
  emptyCard: {
    borderRadius: 20, borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 24, paddingVertical: 32, alignItems: 'center', gap: 10, marginTop: 4,
  },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800', textAlign: 'center' },
  emptyBody: { textAlign: 'center', lineHeight: 19 },
  emptyCta: { minHeight: 44, paddingHorizontal: 20, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  emptyCtaText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.75 },
});
