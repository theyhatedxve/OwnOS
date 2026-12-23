import { Pressable, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { NoteRecord } from '../logic/notes/noteRepository';
import { formatNoteTimestamp } from '../logic/notes/useNoteEditor';
import { getNotesStyles } from '../styles/notes.styles';
import { AppIcon } from './AppIcon';

export type NoteCardProps = {
  note: NoteRecord;
  showDivider?: boolean;
  onOpen: (id: string) => void;
  onOpenMenu?: (note: NoteRecord) => void;
};

export function NoteCard({
  note,
  showDivider = false,
  onOpen,
  onOpenMenu,
}: NoteCardProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getNotesStyles(palette, isDark, preferences.largeText);

  const displayTitle = note.title.trim() || 'Untitled note';
  const preview = note.body
    .replace(/[#*_~`>-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const timestamp = formatNoteTimestamp(note.lastEditedAt);
  const metaText = note.folderName
    ? `${timestamp} · ${note.folderName}`
    : timestamp;

  return (
    <View>
      {showDivider ? <View style={styles.cardDivider} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open note ${displayTitle}. ${metaText}`}
        onPress={() => onOpen(note.id)}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <View style={styles.cardMain}>
          <View style={styles.cardTitleRow}>
            {note.isFavorite ? (
              <AppIcon name="favorites" color={palette.primary} size={13} />
            ) : null}
            <Text style={styles.cardTitle} numberOfLines={1}>
              {displayTitle}
            </Text>
          </View>

          {preview ? (
            <Text style={styles.cardPreview} numberOfLines={2}>
              {preview}
            </Text>
          ) : null}

          <Text style={styles.cardMeta} numberOfLines={1}>
            {metaText}
          </Text>
        </View>

        {onOpenMenu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Actions for ${displayTitle}`}
            hitSlop={8}
            onPress={() => onOpenMenu(note)}
            style={styles.moreIconBtn}
          >
            <AppIcon name="more-vertical" color={palette.muted} size={17} />
          </Pressable>
        ) : null}
      </Pressable>
    </View>
  );
}
