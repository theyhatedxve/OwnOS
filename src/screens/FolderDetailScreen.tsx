import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { AppIcon } from '../components/AppIcon';
import { usePreferences } from '../context/PreferencesContext';
import {
  getRecordTypeLabel,
  type OrganizableRecordType,
} from '../logic/folders/folderLogic';
import { useFolderDetail } from '../logic/folders/useFolderDetail';
import { getFoldersStyles } from '../styles/folders.styles';

export type FolderDetailScreenProps = {
  folderId?: string;
};

const PICKER_FILTERS: { key: 'all' | OrganizableRecordType; label: string }[] =
  [
    { key: 'all', label: 'All' },
    { key: 'note', label: 'Notes' },
    { key: 'task', label: 'Tasks' },
    { key: 'calendar_event', label: 'Events' },
  ];

export function FolderDetailScreen({ folderId }: FolderDetailScreenProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getFoldersStyles(palette, isDark, preferences.largeText);

  const {
    isCreatingNew,
    name,
    setName,
    parentFolderId,
    setParentFolderId,
    eligibleParents,
    childFolders,
    items,
    availableToPick,
    showPicker,
    setShowPicker,
    pickerTypeFilter,
    setPickerTypeFilter,
    isLoading,
    isSaving,
    notFound,
    errorMessage,
    handleSaveFolder,
    handleDeleteFolder,
    handleAddMember,
    handleRemoveMember,
    openMemberRecord,
    openChildFolder,
    goBackToList,
  } = useFolderDetail(folderId);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerState}>
          <ActivityIndicator color={palette.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (notFound) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerState}>
          <Text style={styles.emptyTitle}>Folder not found</Text>
          <Text style={styles.emptyMessage}>
            This folder may have been deleted.
          </Text>
          <View style={styles.headerRow}>
            <AppButton title="Back to Folders" onPress={goBackToList} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.editorKeyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.editorHeaderRow}>
          <View style={styles.editorHeaderLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to folders"
              onPress={goBackToList}
              style={styles.backIconButton}
            >
              <AppIcon name="arrow-left" color={palette.text} size={20} />
            </Pressable>
            <Text accessibilityRole="header" style={styles.editorTitle}>
              {isCreatingNew ? 'New folder' : 'Folder'}
            </Text>
          </View>

          {!isCreatingNew ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete folder"
              onPress={handleDeleteFolder}
              style={styles.deleteIconButton}
            >
              <AppIcon name="trash" color={palette.danger} size={18} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.sectionCard}>
            <Text style={styles.fieldLabel}>Folder name</Text>
            <TextInput
              accessibilityLabel="Folder name"
              onChangeText={setName}
              placeholder="e.g., School, Work, Personal"
              placeholderTextColor={palette.muted}
              style={styles.textInput}
              value={name}
            />

            <Text style={styles.fieldLabel}>Parent folder (optional)</Text>
            <View style={styles.chipsWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: parentFolderId === null }}
                onPress={() => setParentFolderId(null)}
                style={[
                  styles.chip,
                  parentFolderId === null && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipLabel,
                    parentFolderId === null && styles.chipLabelActive,
                  ]}
                >
                  None (Root)
                </Text>
              </Pressable>

              {eligibleParents.map((parent) => {
                const selected = parentFolderId === parent.id;
                return (
                  <Pressable
                    key={parent.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setParentFolderId(parent.id)}
                    style={[styles.chip, selected && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipLabel,
                        selected && styles.chipLabelActive,
                      ]}
                    >
                      {parent.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {!isCreatingNew && childFolders.length > 0 ? (
            <View style={styles.sectionCard}>
              <Text style={styles.fieldLabel}>Subfolders</Text>
              {childFolders.map((child) => (
                <View key={child.id} style={styles.rowItem}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openChildFolder(child.id)}
                    style={styles.rowMainButton}
                  >
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeBadgeText}>Folder</Text>
                    </View>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {child.name}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {!isCreatingNew ? (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.fieldLabel}>Items in folder</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setShowPicker(!showPicker)}
                  style={styles.secondarySmallBtn}
                >
                  <Text style={styles.secondarySmallBtnLabel}>
                    {showPicker ? 'Close' : '+ Add item'}
                  </Text>
                </Pressable>
              </View>

              {items.length === 0 ? (
                <Text style={styles.hintText}>
                  No items assigned yet. Tap &ldquo;+ Add item&rdquo; to include
                  notes, tasks, or events.
                </Text>
              ) : (
                items.map((item) => (
                  <View key={item.membershipId} style={styles.rowItem}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openMemberRecord(item)}
                      style={styles.rowMainButton}
                    >
                      <View style={styles.typeBadge}>
                        <Text style={styles.typeBadgeText}>
                          {getRecordTypeLabel(item.targetType)}
                        </Text>
                      </View>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.title} from folder`}
                      onPress={() => handleRemoveMember(item)}
                      style={styles.unlinkButton}
                    >
                      <AppIcon name="x" color={palette.danger} size={16} />
                    </Pressable>
                  </View>
                ))
              )}

              {showPicker ? (
                <View style={styles.pickerBox}>
                  <View style={styles.chipsWrap}>
                    {PICKER_FILTERS.map((filterOpt) => {
                      const active = pickerTypeFilter === filterOpt.key;
                      return (
                        <Pressable
                          key={filterOpt.key}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => setPickerTypeFilter(filterOpt.key)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipLabel,
                              active && styles.chipLabelActive,
                            ]}
                          >
                            {filterOpt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {availableToPick.length === 0 ? (
                    <Text style={styles.hintText}>
                      No unlinked items available in this category.
                    </Text>
                  ) : (
                    availableToPick.map((candidate) => (
                      <View
                        key={`${candidate.targetType}:${candidate.targetId}`}
                        style={styles.rowItem}
                      >
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => handleAddMember(candidate)}
                          style={styles.rowMainButton}
                        >
                          <View style={styles.typeBadge}>
                            <Text style={styles.typeBadgeText}>
                              {getRecordTypeLabel(candidate.targetType)}
                            </Text>
                          </View>
                          <Text style={styles.rowTitle} numberOfLines={1}>
                            {candidate.title}
                          </Text>
                        </Pressable>
                      </View>
                    ))
                  )}
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.editorFooter}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving }}
            disabled={isSaving}
            onPress={() => {
              void handleSaveFolder();
            }}
            style={({ pressed }) => [
              styles.saveButtonReady,
              pressed && styles.primaryActionPressed,
            ]}
          >
            <Text style={styles.saveButtonReadyLabel}>
              {isSaving
                ? 'Saving folder…'
                : isCreatingNew
                  ? 'Create folder'
                  : 'Save folder'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
