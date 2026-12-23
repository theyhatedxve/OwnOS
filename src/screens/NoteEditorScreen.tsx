import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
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
import { RelatedRecordsSection } from '../components/RelatedRecordsSection';
import { usePreferences } from '../context/PreferencesContext';
import {
  applyTextEditToSpans,
  createEmptyBlock,
  EMPTY_INLINE_FORMAT,
  getBlockPlainText,
  getFormatAtCursor,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  splitSpansByNewline,
  toggleFormatOnRange,
  type InlineFormat,
  type RichBlockType,
  type RichNoteBlock,
} from '../logic/notes/richBlocks';
import {
  formatNoteTimestamp,
  useNoteEditor,
} from '../logic/notes/useNoteEditor';
import { getNotesStyles } from '../styles/notes.styles';

export type NoteEditorScreenProps = {
  noteId?: string;
};

export function NoteEditorScreen({ noteId }: NoteEditorScreenProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getNotesStyles(palette, isDark, preferences.largeText);

  const {
    noteId: activeNoteId,
    title,
    setTitle,
    body,
    setBody,
    isFavorite,
    folderId,
    folderName,
    folders,
    createdAt,
    lastEditedAt,
    isLoading,
    notFound,
    hasSavedOnce,
    saveStatusLabel,
    errorMessage,
    handleBack,
    handleToggleFavorite,
    handleMoveToFolder,
    handleDuplicate,
    handleDelete,
    goBackToList,
  } = useNoteEditor(noteId);

  const [blocks, setBlocks] = useState<RichNoteBlock[]>(() => [
    createEmptyBlock(),
  ]);
  const [activeBlockId, setActiveBlockId] = useState<string>('');
  const [activeFormat, setActiveFormat] =
    useState<InlineFormat>(EMPTY_INLINE_FORMAT);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showMoveFolderModal, setShowMoveFolderModal] = useState(false);

  const initializedBlocks = useRef(false);
  const inputRefs = useRef<
    Record<string, ComponentRef<typeof TextInput> | null>
  >({});

  useEffect(() => {
    if (isLoading || initializedBlocks.current) return;
    initializedBlocks.current = true;
    const parsed = parseMarkdownToBlocks(body);
    setBlocks(parsed);
    setActiveBlockId(parsed[0]?.id ?? '');
  }, [isLoading, body]);

  function commitBlocks(nextBlocks: RichNoteBlock[]) {
    const safe = nextBlocks.length > 0 ? nextBlocks : [createEmptyBlock()];
    setBlocks(safe);
    setBody(serializeBlocksToMarkdown(safe));
  }

  const activeBlock =
    blocks.find((b) => b.id === activeBlockId) ?? blocks[0] ?? null;

  function focusBlock(id: string) {
    setActiveBlockId(id);
    setTimeout(() => {
      inputRefs.current[id]?.focus();
    }, 30);
  }

  function toggleBlockType(targetType: RichBlockType) {
    if (!activeBlock) return;
    const nextType: RichBlockType =
      activeBlock.type === targetType ? 'paragraph' : targetType;
    commitBlocks(
      blocks.map((b) =>
        b.id === activeBlock.id ? { ...b, type: nextType } : b
      )
    );
  }

  function toggleInlineStyle(field: keyof InlineFormat) {
    if (activeBlock && selection.start !== selection.end) {
      const { spans, nextValue } = toggleFormatOnRange(
        activeBlock.spans,
        selection.start,
        selection.end,
        field
      );
      commitBlocks(
        blocks.map((b) => (b.id === activeBlock.id ? { ...b, spans } : b))
      );
      setActiveFormat((prev) => ({ ...prev, [field]: nextValue }));
      return;
    }

    // No text selected: ONLY toggle format for the NEXT characters typed!
    setActiveFormat((prev) => ({ ...prev, [field]: !prev[field] }));
  }

  function handleBlockChange(blockId: string, nextPlainText: string) {
    const idx = blocks.findIndex((b) => b.id === blockId);
    if (idx === -1) return;
    const current = blocks[idx];

    const updatedSpans = applyTextEditToSpans(
      current.spans,
      nextPlainText,
      activeFormat
    );

    if (nextPlainText.includes('\n')) {
      const lineSpanGroups = splitSpansByNewline(updatedSpans);

      // Empty Enter on a bullet/numbered line exits list mode cleanly.
      if (
        lineSpanGroups.length === 2 &&
        lineSpanGroups[0].length === 0 &&
        lineSpanGroups[1].length === 0 &&
        (current.type === 'bullet' || current.type === 'numbered')
      ) {
        commitBlocks(
          blocks.map((b) =>
            b.id === blockId ? { ...b, type: 'paragraph', spans: [] } : b
          )
        );
        return;
      }

      const nextLineType: RichBlockType =
        current.type === 'bullet' || current.type === 'numbered'
          ? current.type
          : 'paragraph';

      const updatedCurrent: RichNoteBlock = {
        ...current,
        spans: lineSpanGroups[0] ?? [],
      };
      const createdBlocks: RichNoteBlock[] = lineSpanGroups
        .slice(1)
        .map((spans) => ({
          ...createEmptyBlock(nextLineType),
          spans,
        }));

      const nextList = [
        ...blocks.slice(0, idx),
        updatedCurrent,
        ...createdBlocks,
        ...blocks.slice(idx + 1),
      ];
      commitBlocks(nextList);

      const lastCreated = createdBlocks[createdBlocks.length - 1];
      if (lastCreated) {
        focusBlock(lastCreated.id);
      }
      return;
    }

    commitBlocks(
      blocks.map((b) =>
        b.id === blockId ? { ...b, spans: updatedSpans } : b
      )
    );
  }

  function handleBlockKeyPress(blockId: string, key: string) {
    if (key !== 'Backspace') return;
    const idx = blocks.findIndex((b) => b.id === blockId);
    if (idx <= 0) return;
    const current = blocks[idx];
    if (getBlockPlainText(current).length > 0) return;

    if (current.type !== 'paragraph') {
      commitBlocks(
        blocks.map((b) =>
          b.id === blockId ? { ...b, type: 'paragraph' } : b
        )
      );
      return;
    }

    const prev = blocks[idx - 1];
    const nextList = blocks.filter((b) => b.id !== blockId);
    commitBlocks(nextList);
    focusBlock(prev.id);
  }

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
          <Text style={styles.emptyTitle}>Note not found</Text>
          <Text style={styles.emptyMessage}>
            This note may have been deleted.
          </Text>
          <View style={styles.headerRow}>
            <AppButton title="Back to Notes" onPress={goBackToList} />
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
        {/* Top Breadcrumb Bar */}
        <View style={styles.editorTopBar}>
          <View style={styles.editorHeaderLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Notes"
              onPress={handleBack}
              style={styles.backIconButton}
            >
              <AppIcon name="arrow-left" color={palette.primary} size={19} />
            </Pressable>

            <View style={styles.breadcrumbRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Return to Notes"
                hitSlop={8}
                onPress={() => {
                  void handleBack();
                }}
              >
                <Text style={styles.breadcrumbParent}>Notes</Text>
              </Pressable>
              <AppIcon name="chevron-right" color={palette.muted} size={14} />
              <Text style={styles.breadcrumbCurrent} numberOfLines={1}>
                {title.trim() || 'New note'}
              </Text>
            </View>
          </View>

          <View style={styles.topBarRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save note and return to Notes"
              onPress={() => {
                void handleBack();
              }}
              style={({ pressed }) => [
                styles.saveCheckButton,
                pressed && styles.primaryActionPressed,
              ]}
            >
              <AppIcon name="check" color="#FFFFFF" size={19} strokeWidth={2.4} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Note options"
              onPress={() => setShowActionsMenu(true)}
              style={styles.moreIconBtn}
            >
              <AppIcon name="more-vertical" color={palette.muted} size={18} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.editorScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.editorSurface}>
            {/* Title */}
            <TextInput
              accessibilityLabel="Note title"
              onChangeText={setTitle}
              placeholder="Note title"
              placeholderTextColor={palette.muted}
              returnKeyType="next"
              style={styles.editorTitleInput}
              value={title}
            />

            {/* Created / Last modified / Labels Metadata Grid */}
            <View style={styles.metaGrid}>
              <View style={styles.metaRow}>
                <Text style={styles.metaKey}>Created</Text>
                <Text style={styles.metaValue}>
                  {formatNoteTimestamp(createdAt)}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaKey}>Last modified</Text>
                <Text style={styles.metaValue}>
                  {formatNoteTimestamp(lastEditedAt)}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaKey}>Labels</Text>
                <View style={styles.labelsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setShowMoveFolderModal(true)}
                    style={styles.labelPill}
                  >
                    <Text style={styles.labelPillText}>
                      {folderName || 'Add folder'}
                    </Text>
                  </Pressable>

                  {isFavorite ? (
                    <View style={styles.labelPillFav}>
                      <Text style={styles.labelPillFavText}>Favorite</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Live Per-Word WYSIWYG Formatting Toolbar */}
            <View style={styles.formatToolbarWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.formatToolbarContent}
                keyboardShouldPersistTaps="always"
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Heading 1"
                  accessibilityState={{ selected: activeBlock?.type === 'h1' }}
                  onPress={() => toggleBlockType('h1')}
                  style={[
                    styles.formatBtn,
                    activeBlock?.type === 'h1' && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="h1"
                    color={
                      activeBlock?.type === 'h1'
                        ? palette.primary
                        : palette.text
                    }
                    size={17}
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Heading 2"
                  accessibilityState={{ selected: activeBlock?.type === 'h2' }}
                  onPress={() => toggleBlockType('h2')}
                  style={[
                    styles.formatBtn,
                    activeBlock?.type === 'h2' && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="h2"
                    color={
                      activeBlock?.type === 'h2'
                        ? palette.primary
                        : palette.text
                    }
                    size={17}
                  />
                </Pressable>

                <View style={styles.formatDivider} />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Bulleted list"
                  accessibilityState={{
                    selected: activeBlock?.type === 'bullet',
                  }}
                  onPress={() => toggleBlockType('bullet')}
                  style={[
                    styles.formatBtn,
                    activeBlock?.type === 'bullet' && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="list"
                    color={
                      activeBlock?.type === 'bullet'
                        ? palette.primary
                        : palette.text
                    }
                    size={17}
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Numbered list"
                  accessibilityState={{
                    selected: activeBlock?.type === 'numbered',
                  }}
                  onPress={() => toggleBlockType('numbered')}
                  style={[
                    styles.formatBtn,
                    activeBlock?.type === 'numbered' && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="list-ordered"
                    color={
                      activeBlock?.type === 'numbered'
                        ? palette.primary
                        : palette.text
                    }
                    size={17}
                  />
                </Pressable>

                <View style={styles.formatDivider} />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Bold"
                  accessibilityState={{ selected: activeFormat.bold }}
                  onPress={() => toggleInlineStyle('bold')}
                  style={[
                    styles.formatBtn,
                    activeFormat.bold && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="bold"
                    color={activeFormat.bold ? palette.primary : palette.text}
                    size={16}
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Italic"
                  accessibilityState={{ selected: activeFormat.italic }}
                  onPress={() => toggleInlineStyle('italic')}
                  style={[
                    styles.formatBtn,
                    activeFormat.italic && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="italic"
                    color={activeFormat.italic ? palette.primary : palette.text}
                    size={16}
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Underline"
                  accessibilityState={{ selected: activeFormat.underline }}
                  onPress={() => toggleInlineStyle('underline')}
                  style={[
                    styles.formatBtn,
                    activeFormat.underline && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="underline"
                    color={
                      activeFormat.underline ? palette.primary : palette.text
                    }
                    size={16}
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Strikethrough"
                  accessibilityState={{ selected: activeFormat.strike }}
                  onPress={() => toggleInlineStyle('strike')}
                  style={[
                    styles.formatBtn,
                    activeFormat.strike && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="strikethrough"
                    color={activeFormat.strike ? palette.primary : palette.text}
                    size={16}
                  />
                </Pressable>

                <View style={styles.formatDivider} />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Code block"
                  accessibilityState={{
                    selected: activeBlock?.type === 'code',
                  }}
                  onPress={() => toggleBlockType('code')}
                  style={[
                    styles.formatBtn,
                    activeBlock?.type === 'code' && styles.formatBtnActive,
                  ]}
                >
                  <AppIcon
                    name="code"
                    color={
                      activeBlock?.type === 'code'
                        ? palette.primary
                        : palette.text
                    }
                    size={16}
                  />
                </Pressable>
              </ScrollView>
            </View>

            {/* Body: Live Per-Word Rich Text Editor */}
            <View style={styles.richEditorContainer}>
              {blocks.map((block, index) => {
                let currentNum = 0;
                if (block.type === 'numbered') {
                  currentNum = 1;
                  for (let k = index - 1; k >= 0; k -= 1) {
                    if (blocks[k]?.type === 'numbered') currentNum += 1;
                    else break;
                  }
                }
                const plainText = getBlockPlainText(block);

                return (
                  <View key={block.id} style={styles.richBlockRow}>
                    {block.type === 'bullet' ? (
                      <Text style={styles.richBulletPrefix}>•</Text>
                    ) : block.type === 'numbered' ? (
                      <Text style={styles.richNumberPrefix}>
                        {currentNum}.
                      </Text>
                    ) : null}

                    <TextInput
                      ref={(el) => {
                        inputRefs.current[block.id] = el;
                      }}
                      accessibilityLabel={`Note line ${index + 1}`}
                      multiline
                      blurOnSubmit={false}
                      onFocus={() => {
                        setActiveBlockId(block.id);
                        if (plainText.length > 0) {
                          setActiveFormat(
                            getFormatAtCursor(block.spans, plainText.length)
                          );
                        }
                      }}
                      onSelectionChange={(e) => {
                        const nextSel = e.nativeEvent.selection;
                        setSelection(nextSel);
                      }}
                      onChangeText={(val) => handleBlockChange(block.id, val)}
                      onKeyPress={(e) =>
                        handleBlockKeyPress(block.id, e.nativeEvent.key)
                      }
                      placeholder={
                        index === 0 && blocks.length === 1
                          ? 'Start writing...'
                          : ''
                      }
                      placeholderTextColor={palette.muted}
                      style={[
                        styles.richBlockInput,
                        block.type === 'h1' && styles.richBlockH1,
                        block.type === 'h2' && styles.richBlockH2,
                        block.type === 'code' && styles.richBlockCode,
                      ]}
                    >
                      {block.spans.map((span, spanIdx) => {
                        const decoration =
                          span.underline && span.strike
                            ? 'underline line-through'
                            : span.underline
                              ? 'underline'
                              : span.strike
                                ? 'line-through'
                                : 'none';
                        return (
                          <Text
                            key={`${block.id}_${spanIdx}`}
                            style={{
                              fontWeight:
                                span.bold || block.type === 'h1'
                                  ? '800'
                                  : block.type === 'h2'
                                    ? '700'
                                    : '400',
                              fontStyle: span.italic ? 'italic' : 'normal',
                              textDecorationLine: decoration,
                            }}
                          >
                            {span.text}
                          </Text>
                        );
                      })}
                    </TextInput>
                  </View>
                );
              })}
            </View>

            <Text
              accessibilityLiveRegion="polite"
              style={styles.saveStatusFooter}
            >
              {saveStatusLabel}
            </Text>
          </View>

          <RelatedRecordsSection
            recordType="note"
            recordId={activeNoteId}
            enabled={hasSavedOnce}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Actions Pop-up Menu */}
      <Modal
        visible={showActionsMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowActionsMenu(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Note actions</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowActionsMenu(false)}
                style={styles.moreIconBtn}
              >
                <AppIcon name="x" color={palette.muted} size={18} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowActionsMenu(false);
                  setShowMoveFolderModal(true);
                }}
                style={styles.menuActionRow}
              >
                <AppIcon name="folders" color={palette.primary} size={18} />
                <Text style={styles.menuActionText}>Move to folder</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowActionsMenu(false);
                  void handleToggleFavorite();
                }}
                style={styles.menuActionRow}
              >
                <AppIcon name="favorites" color={palette.primary} size={18} />
                <Text style={styles.menuActionText}>
                  {isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowActionsMenu(false);
                  void handleDuplicate();
                }}
                style={styles.menuActionRow}
              >
                <AppIcon name="copy" color={palette.primary} size={18} />
                <Text style={styles.menuActionText}>Duplicate</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowActionsMenu(false);
                  handleDelete();
                }}
                style={styles.menuActionRow}
              >
                <AppIcon name="trash" color={palette.danger} size={18} />
                <Text style={styles.menuActionTextDanger}>Delete note</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Move to Folder Pop-up Modal */}
      <Modal
        visible={showMoveFolderModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMoveFolderModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Move to folder</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowMoveFolderModal(false)}
                style={styles.moreIconBtn}
              >
                <AppIcon name="x" color={palette.muted} size={18} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowMoveFolderModal(false);
                  void handleMoveToFolder(null);
                }}
                style={[
                  styles.menuActionRow,
                  folderId === null && styles.menuActionRowActive,
                ]}
              >
                <AppIcon name="folders" color={palette.muted} size={18} />
                <Text style={styles.menuActionText}>No folder</Text>
                {folderId === null ? (
                  <AppIcon name="check" color={palette.primary} size={18} />
                ) : null}
              </Pressable>

              {folders.map((folder) => {
                const selected = folderId === folder.id;
                return (
                  <Pressable
                    key={folder.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setShowMoveFolderModal(false);
                      void handleMoveToFolder(folder.id);
                    }}
                    style={[
                      styles.menuActionRow,
                      selected && styles.menuActionRowActive,
                    ]}
                  >
                    <AppIcon
                      name="folders"
                      color={selected ? palette.primary : palette.muted}
                      size={18}
                    />
                    <Text style={styles.menuActionText}>{folder.name}</Text>
                    {selected ? (
                      <AppIcon name="check" color={palette.primary} size={18} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
