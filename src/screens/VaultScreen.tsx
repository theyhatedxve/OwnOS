import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { VaultCredentials } from '../components/VaultCredentials';
import { VaultEditor } from '../components/VaultEditor';
import { VaultMoveFolder } from '../components/VaultMoveFolder';
import { VaultPreview } from '../components/VaultPreview';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useVault } from '../logic/vault/useVault';
import { getVaultStyles } from '../styles/vault.styles';

export type VaultProps = {
  vault: ReturnType<typeof useVault>;
  styles: ReturnType<typeof getVaultStyles>;
  palette: ReturnType<typeof usePreferences>['palette'];
};

export function VaultScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedVaultScreen /> : null;
}

function UnlockedVaultScreen() {
  const vault = useVault();
  const { palette, isDark, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getVaultStyles(palette, preferences.largeText, isDark);

  const props = { vault, styles, palette };

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  const countText =
    vault.items.length === 1
      ? '1 saved login · Encrypted locally'
      : `${vault.items.length} saved logins · Encrypted locally`;

  return (
    <View
      style={[
        styles.safeArea,
        { paddingTop: Math.max(insets.top, 12) + 12 },
      ]}
    >
      {/* Focused Mobile Header (Apple Passwords / 1Password inspired) */}
      <View style={styles.topHeader}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Dashboard"
              hitSlop={8}
              onPress={goBack}
              style={({ pressed }) => [
                styles.backBtn,
                pressed && styles.pressed,
              ]}
            >
              <AppIcon
                name="arrow-left"
                color={isDark ? palette.heroText : palette.heroBg}
                size={22}
              />
            </Pressable>
            <Text accessibilityRole="header" style={styles.title}>
              Vault
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add new credential"
            onPress={vault.openNewModal}
            style={({ pressed }) => [
              styles.addCircleBtn,
              pressed && styles.pressed,
            ]}
          >
            <AppIcon name="plus" color={palette.primaryText} size={22} />
          </Pressable>
        </View>

        <Text style={styles.countMeta}>{countText}</Text>
      </View>

      {/* Search Bar with Integrated View Mode Toggle */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <AppIcon name="search" color={palette.muted} size={17} />
          <TextInput
            accessibilityLabel="Search vault"
            value={vault.searchQuery}
            onChangeText={vault.setSearchQuery}
            placeholder="Search logins or usernames"
            placeholderTextColor={palette.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {vault.searchQuery ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={6}
              onPress={() => vault.setSearchQuery('')}
            >
              <AppIcon name="x" color={palette.muted} size={16} />
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              vault.viewMode === 'list'
                ? 'Switch to grid view'
                : 'Switch to list view'
            }
            onPress={() =>
              vault.setViewMode(vault.viewMode === 'list' ? 'grid' : 'list')
            }
            style={({ pressed }) => [
              styles.inlineViewBtn,
              pressed && styles.pressed,
            ]}
          >
            <AppIcon
              name={vault.viewMode === 'list' ? 'layout-grid' : 'list'}
              color={palette.primary}
              size={16}
            />
          </Pressable>
        </View>
      </View>

      {/* Tag Filter Pills */}
      {vault.allTags.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tagsScroll}
          style={{ flexGrow: 0 }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => vault.setSelectedTag(null)}
            style={[
              styles.tagChip,
              vault.selectedTag === null && styles.tagChipActive,
            ]}
          >
            <Text
              style={[
                styles.tagChipText,
                vault.selectedTag === null && styles.tagChipTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>
          {vault.allTags.map((tag) => {
            const active = vault.selectedTag === tag;
            return (
              <Pressable
                key={tag}
                accessibilityRole="button"
                onPress={() => vault.setSelectedTag(active ? null : tag)}
                style={[styles.tagChip, active && styles.tagChipActive]}
              >
                <Text
                  style={[
                    styles.tagChipText,
                    active && styles.tagChipTextActive,
                  ]}
                >
                  #{tag}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {vault.busy ? (
          <ActivityIndicator
            accessibilityLabel="Updating vault"
            color={palette.primary}
          />
        ) : null}

        {vault.error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {vault.error}
          </Text>
        ) : null}

        {vault.message ? (
          <View style={styles.infoBanner} accessibilityLiveRegion="polite">
            <Text style={styles.infoBannerText}>{vault.message}</Text>
          </View>
        ) : null}

        <VaultCredentials {...props} />
      </ScrollView>

      {vault.editorOpen ? <VaultEditor {...props} /> : null}
      <VaultPreview {...props} />
      <VaultMoveFolder {...props} />
    </View>
  );
}
