import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { FolderCollection } from '../components/FolderCollection';
import { FolderModals } from '../components/FolderModals';
import { SkeletonGrid, SkeletonListCard } from '../components/LoadingSkeleton';
import { usePreferences } from '../context/PreferencesContext';
import { useFolders } from '../logic/folders/useFolders';
import { getFoldersStyles } from '../styles/folders.styles';

export function FoldersScreen() {
  const { palette, isDark, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getFoldersStyles(palette, isDark, preferences.largeText);
  const vm = useFolders();

  const scopeNoun = vm.activeScope === 'passwords' ? 'password' : 'note';
  const countLabel =
    vm.folders.length === 1
      ? `1 ${scopeNoun} folder`
      : `${vm.folders.length} ${scopeNoun} folders`;

  return (
    <View
      style={[
        styles.safeArea,
        { paddingTop: Math.max(insets.top, 12) + 12 },
      ]}
    >
      <View style={styles.screenContainer}>
        {/* Open-Canvas Large Title Header */}
        <View style={styles.header}>
          <View style={styles.titleCluster}>
            <Text accessibilityRole="header" style={styles.headerTitle}>
              Folders
            </Text>
            <Text style={styles.headerSubtitle}>{countLabel}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create new folder"
            onPress={vm.openNewFolderModal}
            style={({ pressed }) => [
              styles.plusCircleBtn,
              pressed && styles.primaryActionPressed,
            ]}
          >
            <AppIcon name="plus" size={21} color={palette.primaryText} />
          </Pressable>
        </View>

        {/* Segmented Scope Switcher */}
        <View style={styles.scopeSeg}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: vm.activeScope === 'passwords' }}
            onPress={() => vm.setActiveScope('passwords')}
            style={[
              styles.scopeTab,
              vm.activeScope === 'passwords' && styles.scopeTabActive,
            ]}
          >
            <Text
              style={[
                styles.scopeTabText,
                vm.activeScope === 'passwords' && styles.scopeTabTextActive,
              ]}
            >
              Passwords
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: vm.activeScope === 'notes' }}
            onPress={() => vm.setActiveScope('notes')}
            style={[
              styles.scopeTab,
              vm.activeScope === 'notes' && styles.scopeTabActive,
            ]}
          >
            <Text
              style={[
                styles.scopeTabText,
                vm.activeScope === 'notes' && styles.scopeTabTextActive,
              ]}
            >
              Notes
            </Text>
          </Pressable>
        </View>

        {/* Sort + Grid/List Toggle */}
        <View style={styles.controlsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={vm.toggleSort}
            style={({ pressed }) => [
              styles.sortPill,
              pressed && styles.cardPressed,
            ]}
          >
            <Text style={styles.sortPillText}>
              Name {vm.sortAsc ? '↑' : '↓'}
            </Text>
          </Pressable>

          <View style={styles.viewToggle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Grid view"
              onPress={() => vm.setViewMode('grid')}
              style={[
                styles.viewToggleBtn,
                vm.viewMode === 'grid' && styles.viewToggleBtnActive,
              ]}
            >
              <AppIcon
                name="layout-grid"
                size={16}
                color={vm.viewMode === 'grid' ? palette.primary : palette.muted}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="List view"
              onPress={() => vm.setViewMode('list')}
              style={[
                styles.viewToggleBtn,
                vm.viewMode === 'list' && styles.viewToggleBtnActive,
              ]}
            >
              <AppIcon
                name="list"
                size={16}
                color={vm.viewMode === 'list' ? palette.primary : palette.muted}
              />
            </Pressable>
          </View>
        </View>

        {vm.errorMessage ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorBannerText}>{vm.errorMessage}</Text>
          </View>
        ) : null}

        {vm.isLoading ? (
          vm.viewMode === 'grid' ? <SkeletonGrid count={6} /> : <SkeletonListCard rows={5} />
        ) : vm.folders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No {vm.activeScope === 'passwords' ? 'password' : 'note'} folders
              yet
            </Text>
            <Text style={styles.emptyMessage}>
              {vm.activeScope === 'passwords'
                ? 'Create color-coded folders to organize your vault credentials.'
                : 'Create color-coded folders to organize your notes.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={vm.openNewFolderModal}
              style={({ pressed }) => [
                styles.emptyCtaButton,
                pressed && styles.primaryActionPressed,
              ]}
            >
              <Text style={styles.primaryActionLabel}>New folder</Text>
            </Pressable>
          </View>
        ) : (
          <FolderCollection
            vm={vm}
            styles={styles}
            mutedColor={palette.muted}
          />
        )}
      </View>

      <FolderModals
        vm={vm}
        styles={styles}
        primaryColor={palette.primary}
        mutedColor={palette.muted}
        dangerColor={palette.danger}
      />
    </View>
  );
}
