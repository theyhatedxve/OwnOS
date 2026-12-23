import { Pressable, Text, View } from 'react-native';

import { getInitial } from '../logic/vault/useVault';
import type { VaultProps } from '../screens/VaultScreen';
import { AppIcon } from './AppIcon';

export function VaultCredentials({ vault, styles, palette }: VaultProps) {
  if (vault.filteredItems.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <View style={styles.avatarTile}>
          <AppIcon name="lock" color={palette.primary} size={20} />
        </View>
        <Text style={styles.emptyTitle}>
          {vault.items.length === 0
            ? 'No credentials yet'
            : 'No matching credentials'}
        </Text>
        <Text style={styles.emptyBody}>
          {vault.items.length === 0
            ? 'Tap + to save your first encrypted login.'
            : 'Try another search term or clear your filter.'}
        </Text>
        {vault.items.length === 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={vault.openNewModal}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Add credential</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  if (vault.viewMode === 'list') {
    return (
      <>
        <View style={styles.listSurface}>
          {vault.filteredItems.map((item, idx) => (
            <View key={item.id}>
              {idx > 0 ? <View style={styles.listRowDivider} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.title}`}
                onPress={() => vault.openPreview(item.id)}
                style={({ pressed }) => [
                  styles.listRow,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.avatarTile,
                    item.isFavorite && styles.avatarTileFav,
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarLetter,
                      item.isFavorite && styles.avatarLetterFav,
                    ]}
                  >
                    {getInitial(item.title)}
                  </Text>
                </View>

                <View style={styles.rowBody}>
                  <View style={styles.rowTitleLine}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </View>
                  <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {item.username || item.notes || 'Tap to view details'}
                  </Text>
                </View>

                <View style={styles.rowTrailing}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      item.isFavorite
                        ? `Remove ${item.title} from favorites`
                        : `Add ${item.title} to favorites`
                    }
                    hitSlop={6}
                    onPress={() => {
                      void vault.toggleVaultFavorite(item.id);
                    }}
                    style={styles.quickIconBtn}
                  >
                    <AppIcon
                      name="favorites"
                      color={item.isFavorite ? palette.primary : palette.border}
                      size={17}
                    />
                  </Pressable>
                  <AppIcon
                    name="chevron-right"
                    color={palette.muted}
                    size={16}
                  />
                </View>
              </Pressable>
            </View>
          ))}
        </View>

        <Text style={styles.footerHint}>
          Encrypted locally · Tap a login to reveal, copy, or edit
        </Text>
      </>
    );
  }

  return (
    <>
      <View style={styles.gridWrap}>
        {vault.filteredItems.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.title}`}
            onPress={() => vault.openPreview(item.id)}
            style={({ pressed }) => [
              styles.gridCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.gridTopRow}>
              <View
                style={[
                  styles.avatarTile,
                  item.isFavorite && styles.avatarTileFav,
                ]}
              >
                <Text
                  style={[
                    styles.avatarLetter,
                    item.isFavorite && styles.avatarLetterFav,
                  ]}
                >
                  {getInitial(item.title)}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  item.isFavorite ? 'Remove favorite' : 'Add favorite'
                }
                hitSlop={8}
                onPress={() => {
                  void vault.toggleVaultFavorite(item.id);
                }}
                style={styles.quickIconBtn}
              >
                <AppIcon
                  name="favorites"
                  color={item.isFavorite ? palette.primary : palette.border}
                  size={17}
                />
              </Pressable>
            </View>

            <View style={styles.gridTextGroup}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.cardSubtitle} numberOfLines={1}>
                {item.username || 'Encrypted login'}
              </Text>
              {item.tags.length > 0 ? (
                <Text style={styles.gridTagHint} numberOfLines={1}>
                  #{item.tags[0]}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ))}
      </View>

      <Text style={styles.footerHint}>
        Encrypted locally · Tap a login to reveal, copy, or edit
      </Text>
    </>
  );
}
