import { router, type Href } from 'expo-router';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronRight,
  Clock,
  Lock,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { DashboardCounts } from '../logic/dashboard/dashboardCounts';
import { scaleFontSize } from '../styles/theme';
import { AppIcon, type AppIconName } from './AppIcon';

type SidebarItem = {
  key: string;
  label: string;
  icon: AppIconName;
  route: Href;
  count?: number;
  active?: boolean;
};

export type SidebarDrawerProps = {
  visible: boolean;
  counts: DashboardCounts;
  onClose: () => void;
  onOpenSettings: () => void;
  onLockNow: () => void;
};

export function SidebarDrawer({
  visible,
  counts,
  onClose,
  onOpenSettings,
  onLockNow,
}: SidebarDrawerProps) {
  const { palette, isDark, preferences, setThemeMode } = usePreferences();
  const softBg = palette.surfaceSoft;
  const activeBg = palette.primaryLight;
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const spaceItems: SidebarItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'layout-grid', route: '/(tabs)', active: true },
    { key: 'vault', label: 'Vault', icon: 'key-round', route: '/vault', count: counts.vaultItems },
    { key: 'notes', label: 'Notes', icon: 'notes', route: '/(tabs)/notes', count: counts.savedNotes },
    { key: 'tasks', label: 'Tasks', icon: 'tasks', route: '/(tabs)/tasks', count: counts.openTasks },
    { key: 'calendar', label: 'Calendar', icon: 'calendar', route: '/(tabs)/calendar', count: counts.upcomingEvents },
    { key: 'budget', label: 'Budget', icon: 'trending-up', route: '/finance' },
    { key: 'medicine', label: 'Medicine', icon: 'medicine', route: '/medicine', count: counts.activeMedications },
  ];

  const toolItems: SidebarItem[] = [
    { key: 'folders', label: 'Folders', icon: 'folders', route: '/(tabs)/folders', count: counts.totalFolders },
    { key: 'favorites', label: 'Favorites', icon: 'favorites', route: '/favorites', count: counts.favoriteCount },
    { key: 'password-generator', label: 'Password Generator', icon: 'wand', route: '/password-generator' },
  ];

  function handleNavigate(route: Href, isActive?: boolean) {
    onClose();
    if (!isActive) router.navigate(route);
  }

  function renderItem(item: SidebarItem) {
    const isActive = Boolean(item.active);
    return (
      <Pressable
        key={item.key}
        accessibilityRole="button"
        onPress={() => handleNavigate(item.route, isActive)}
        style={({ pressed }) => [
          styles.navItem,
          isActive && { backgroundColor: activeBg },
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            styles.iconBox,
            { backgroundColor: isActive ? palette.primary : softBg },
          ]}
        >
          <AppIcon
            name={item.icon}
            size={16}
            color={isActive ? palette.primaryText : palette.primary}
          />
        </View>
        <Text
          style={[
            styles.navLabel,
            { color: isActive ? palette.primary : palette.text, fontSize: size(14) },
            isActive && styles.navLabelActive,
          ]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
        {item.count !== undefined && item.count > 0 ? (
          <Text
            style={[
              styles.countText,
              { color: isActive ? palette.primary : palette.muted, fontSize: size(12) },
            ]}
          >
            {item.count}
          </Text>
        ) : null}
      </Pressable>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SafeAreaView
          style={[
            styles.drawer,
            { backgroundColor: palette.surface, borderRightColor: palette.border },
          ]}
          edges={['top', 'bottom', 'left']}
        >
          {/* Sleek Profile Header */}
          <View style={[styles.headerCard, { backgroundColor: palette.heroBg, borderColor: palette.heroBorder }]}>
            <View style={styles.headerTop}>
              <Text style={[styles.brand, { fontSize: size(12) }]}>OwnOS</Text>
              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
                  style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
                >
                  {isDark ? <Sun size={15} color="#FFFFFF" /> : <Moon size={15} color="#FFFFFF" />}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                  onPress={onClose}
                  style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
                >
                  <X size={16} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open account settings"
              onPress={() => { onClose(); onOpenSettings(); }}
              style={({ pressed }) => [styles.profileRow, pressed && styles.pressed]}
            >
              <View style={[styles.avatar, { backgroundColor: preferences.avatarColor }]}>
                {preferences.avatarUri ? (
                  <Image source={{ uri: preferences.avatarUri }} style={styles.avatarImg} resizeMode="cover" />
                ) : (
                  <Text style={[styles.initials, { fontSize: size(15) }]}>
                    {preferences.avatarInitials}
                  </Text>
                )}
              </View>
              <View style={styles.profileMeta}>
                <Text style={[styles.profileName, { fontSize: size(16) }]} numberOfLines={1}>
                  {preferences.displayName}
                </Text>
                <Text style={[styles.profileSub, { fontSize: size(12) }]} numberOfLines={1}>
                  Encrypted local vault
                </Text>
              </View>
              <ChevronRight size={16} color="rgba(255,255,255,0.65)" />
            </Pressable>
          </View>

          {/* Grouped Navigation */}
          <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
            <View style={styles.section}>
              <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(10) }]}>
                SPACES
              </Text>
              {spaceItems.map(renderItem)}
            </View>

            <View style={[styles.sectionDivider, { borderTopColor: palette.border }]} />

            <View style={styles.section}>
              <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(10) }]}>
                TOOLS
              </Text>
              {toolItems.map(renderItem)}
            </View>
          </ScrollView>

          {/* Minimal Utility Footer */}
          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <View style={styles.footerRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => handleNavigate('/activity-log')}
                style={({ pressed }) => [styles.utilBtn, { backgroundColor: softBg }, pressed && styles.pressed]}
              >
                <Clock size={15} color={palette.primary} strokeWidth={2.1} />
                <Text style={[styles.utilText, { color: palette.text, fontSize: size(13) }]}>Activity</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => { onClose(); onOpenSettings(); }}
                style={({ pressed }) => [styles.utilBtn, { backgroundColor: softBg }, pressed && styles.pressed]}
              >
                <Settings size={15} color={palette.primary} strokeWidth={2.1} />
                <Text style={[styles.utilText, { color: palette.text, fontSize: size(13) }]}>Settings</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => { onClose(); onLockNow(); }}
              style={({ pressed }) => [styles.lockBtn, { backgroundColor: activeBg }, pressed && styles.pressed]}
            >
              <Lock size={15} color={palette.primary} strokeWidth={2.2} />
              <Text style={[styles.lockText, { color: palette.primary, fontSize: size(13) }]}>
                Lock OwnOS
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close sidebar"
          onPress={onClose}
          style={styles.backdrop}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(11, 13, 17, 0.52)' },
  drawer: { width: '82%', maxWidth: 320, borderRightWidth: 1 },
  backdrop: { flex: 1 },
  headerCard: { margin: 12, borderRadius: 20, borderWidth: 1, padding: 14, gap: 14 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: 'rgba(255,255,255,0.72)', fontWeight: '800', letterSpacing: 1.4 },
  headerActions: { flexDirection: 'row', gap: 6 },
  iconCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  initials: { color: '#FFFFFF', fontWeight: '800' },
  profileMeta: { flex: 1, gap: 1 },
  profileName: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.2 },
  profileSub: { color: 'rgba(255,255,255,0.68)', fontWeight: '500' },
  scrollBody: { paddingHorizontal: 12, paddingTop: 4, paddingBottom: 16, gap: 12 },
  section: { gap: 2 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.9, paddingHorizontal: 10, paddingBottom: 4 },
  sectionDivider: { borderTopWidth: StyleSheet.hairlineWidth, marginHorizontal: 10 },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 8, paddingVertical: 8, borderRadius: 12 },
  iconBox: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  navLabel: { flex: 1, fontWeight: '600' },
  navLabelActive: { fontWeight: '800' },
  countText: { fontWeight: '700', fontVariant: ['tabular-nums'], paddingRight: 4 },
  footer: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  footerRow: { flexDirection: 'row', gap: 8 },
  utilBtn: { flex: 1, minHeight: 40, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  utilText: { fontWeight: '700' },
  lockBtn: { minHeight: 42, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  lockText: { fontWeight: '800' },
  pressed: { opacity: 0.72 },
});
