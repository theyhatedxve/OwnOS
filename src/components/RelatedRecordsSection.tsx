import { Pressable, Text, View } from 'react-native';
import {
  getRecordTypeLabel,
  type OrganizableRecordType,
} from '../logic/folders/folderLogic';
import { useRecordOrganization } from '../logic/folders/useRecordOrganization';
import { foldersStyles as styles } from '../styles/folders.styles';

export type RelatedRecordsSectionProps = {
  recordType: OrganizableRecordType;
  recordId: string;
  enabled: boolean;
};

export function RelatedRecordsSection({
  recordType,
  recordId,
  enabled,
}: RelatedRecordsSectionProps) {
  const {
    folders,
    assignedFolderIds,
    linkedRecords,
    linkCandidates,
    showLinkPicker,
    setShowLinkPicker,
    handleToggleFolder,
    handleAddLink,
    handleRemoveLink,
    openLinkedRecord,
  } = useRecordOrganization(recordType, recordId, enabled);

  if (!enabled) return null;

  return (
    <View style={styles.relatedContainer}>
      <View style={styles.sectionCard}>
        <Text style={styles.fieldLabel}>Folders</Text>
        {folders.length === 0 ? (
          <Text style={styles.hintText}>
            No folders yet. Create one in the Folders tab to group items.
          </Text>
        ) : (
          <View style={styles.chipsWrap}>
            {folders.map((folder) => {
              const assigned = assignedFolderIds.includes(folder.id);
              return (
                <Pressable
                  key={folder.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: assigned }}
                  onPress={() => handleToggleFolder(folder.id)}
                  style={[styles.chip, assigned && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipLabel,
                      assigned && styles.chipLabelActive,
                    ]}
                  >
                    {assigned ? `✓ ${folder.name}` : folder.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.fieldLabel}>Linked Records</Text>
          {linkCandidates.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowLinkPicker(!showLinkPicker)}
              style={styles.secondarySmallBtn}
            >
              <Text style={styles.secondarySmallBtnLabel}>
                {showLinkPicker ? 'Close' : '+ Link Item'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {linkedRecords.length === 0 ? (
          <Text style={styles.hintText}>
            No linked notes, tasks, or events yet.
          </Text>
        ) : (
          linkedRecords.map((item) => (
            <View key={item.linkId} style={styles.rowItem}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open linked ${getRecordTypeLabel(item.targetType)} ${item.title}`}
                onPress={() => openLinkedRecord(item)}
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
                accessibilityLabel={`Unlink ${item.title}`}
                onPress={() => handleRemoveLink(item.linkId)}
                style={styles.unlinkButton}
              >
                <Text style={styles.deleteText}>✕</Text>
              </Pressable>
            </View>
          ))
        )}

        {showLinkPicker ? (
          <View style={styles.pickerBox}>
            <Text style={styles.hintText}>Tap an item below to link it:</Text>
            {linkCandidates.map((candidate) => (
              <View
                key={`${candidate.targetType}:${candidate.targetId}`}
                style={styles.rowItem}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleAddLink(candidate)}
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
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}
