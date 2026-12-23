import { useState } from 'react';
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
import { NoteActionModals } from '../components/NoteActionModals';
import { NoteCard } from '../components/NoteCard';
import { usePreferences } from '../context/PreferencesContext';
import type { NoteRecord } from '../logic/notes/noteRepository';
import { useNotesList } from '../logic/notes/useNotesList';
import { getNotesStyles } from '../styles/notes.styles';

export function NotesScreen() {
  const { palette, isDark, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getNotesStyles(palette, isDark, preferences.largeText);

  const {
    notes,
    folders,
    folderFilter,
    setFolderFilter,
    searchQuery,
    setSearchQuery,
    clearSearch,
    isLoading,
    errorMessage,
    openNewNote,
    openNote,
    handleToggleFavorite,
    handleDuplicateNote,
    handleMoveToFolder,
    handleRequestDelete,
  } = useNotesList();

  const [menuNote, setMenuNote] = useState<NoteRecord | null>(null);
  const [moveNote, setMoveNote] = useState<NoteRecord | null>(null);

  const isSearching = searchQuery.trim().length > 0;
  const favCount = notes.filter((n) => n.isFavorite).length;
  const summaryText =
    favCount > 0
      ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'} · ${favCount} favorite${favCount === 1 ? '' : 's'}`
      : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'} · Encrypted locally`;

  return (
    <View
      style={[
        styles.safeArea,
        { paddingTop: Math.max(insets.top, 12) + 12 },
      ]}
    >
      <View style={styles.screenContainer}>
        {/* Modern Large-Title Mobile Header */}
        <View style={styles.topHeader}>
          <View style={styles.headerRow}>
            <Text accessibilityRole="header" style={styles.headerTitle}>
              Notes
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create new note"
              onPress={openNewNote}
              style={({ pressed }) => [
                styles.addCircleBtn,
                pressed && styles.primaryActionPressed,
              ]}
            >
              <AppIcon name="plus" color={palette.primaryText} size={22} />
            </Pressable>
          </View>

          <Text style={styles.headerSubtitle}>{summaryText}</Text>
        </View>

        {/* Soft Full-Width Search Bar */}
        <View style={styles.searchToolbarRow}>
          <View style={styles.searchRow}>
            <AppIcon name="search" color={palette.muted} size={17} />
            <TextInput
              accessibilityLabel="Search notes"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setSearchQuery}
              placeholder="Search notes"
              placeholderTextColor={palette.muted}
              style={styles.searchInput}
              value={searchQuery}
            />
            {searchQuery ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={6}
                onPress={clearSearch}
                style={styles.clearButton}
              >
                <AppIcon name="x" color={palette.muted} size={16} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* High-Contrast Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.folderFilterScroll}
          style={{ flexGrow: 0 }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => setFolderFilter('all')}
            style={[
              styles.filterChip,
              folderFilter === 'all' && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                folderFilter === 'all' && styles.filterChipTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setFolderFilter('favorites')}
            style={[
              styles.filterChip,
              folderFilter === 'favorites' && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                folderFilter === 'favorites' && styles.filterChipTextActive,
              ]}
            >
              Favorites
            </Text>
          </Pressable>

          {folders.map((folder) => {
            const active = folderFilter === folder.id;
            return (
              <Pressable
                key={folder.id}
                accessibilityRole="button"
                onPress={() => setFolderFilter(folder.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {folder.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {errorMessage ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator color={palette.primary} size="large" />
          </View>
        ) : notes.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <AppIcon name="notes" color={palette.primary} size={20} />
            </View>
            <Text style={styles.emptyTitle}>
              {isSearching ? 'No matching notes' : 'No notes yet'}
            </Text>
            <Text style={styles.emptyMessage}>
              {isSearching
                ? 'Try another keyword or clear your search.'
                : 'Tap + to capture your first encrypted markdown note.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={isSearching ? clearSearch : openNewNote}
              style={({ pressed }) => [
                styles.emptyCtaButton,
                pressed && styles.primaryActionPressed,
              ]}
            >
              <Text style={styles.primaryActionLabel}>
                {isSearching ? 'Clear search' : 'Create note'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.listSurface}>
              {notes.map((item, idx) => (
                <NoteCard
                  key={item.id}
                  note={item}
                  showDivider={idx > 0}
                  onOpen={openNote}
                  onOpenMenu={setMenuNote}
                />
              ))}
            </View>
            <Text style={styles.footerHint}>
              Encrypted locally · Markdown supported
            </Text>
          </ScrollView>
        )}
      </View>

      <NoteActionModals
        menuNote={menuNote}
        moveNote={moveNote}
        folders={folders}
        styles={styles}
        onCloseMenu={() => setMenuNote(null)}
        onStartMove={setMoveNote}
        onToggleFavorite={(note) => {
          void handleToggleFavorite(note);
        }}
        onDuplicate={(note) => {
          void handleDuplicateNote(note);
        }}
        onRequestDelete={handleRequestDelete}
        onCloseMove={() => setMoveNote(null)}
        onMoveToFolder={(noteId, folderId) => {
          void handleMoveToFolder(noteId, folderId);
        }}
      />
    </View>
  );
}
