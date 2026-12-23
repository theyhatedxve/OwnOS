import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { AppIcon } from '../components/AppIcon';
import { RelatedRecordsSection } from '../components/RelatedRecordsSection';
import { usePreferences } from '../context/PreferencesContext';
import { REMINDER_OFFSET_CHOICES } from '../logic/calendar/calendarLogic';
import { useCalendarEditor } from '../logic/calendar/useCalendarEditor';
import { getCalendarStyles } from '../styles/calendar.styles';

export type CalendarEventEditorScreenProps = {
  eventId?: string;
};

export function CalendarEventEditorScreen({
  eventId,
}: CalendarEventEditorScreenProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getCalendarStyles(palette, isDark, preferences.largeText);

  const {
    isCreatingNew,
    title,
    setTitle,
    locationText,
    setLocationText,
    description,
    setDescription,
    allDay,
    setAllDay,
    startDateText,
    setStartDateText,
    startTimeText,
    setStartTimeText,
    endDateText,
    setEndDateText,
    endTimeText,
    setEndTimeText,
    reminderOffsetMinutes,
    setReminderOffsetMinutes,
    isLoading,
    isSaving,
    notFound,
    errorMessage,
    applyDatePreset,
    handleSave,
    handleDelete,
    goBackToList,
  } = useCalendarEditor(eventId);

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
          <Text style={styles.emptyTitle}>Event not found</Text>
          <Text style={styles.emptyMessage}>
            This event may have been deleted.
          </Text>
          <View style={styles.headerRow}>
            <AppButton title="Back to Calendar" onPress={goBackToList} />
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
              accessibilityLabel="Back to Calendar"
              onPress={goBackToList}
              style={styles.backIconButton}
            >
              <AppIcon name="arrow-left" color={palette.text} size={20} />
            </Pressable>
            <Text accessibilityRole="header" style={styles.editorTitle}>
              {isCreatingNew ? 'New event' : 'Edit event'}
            </Text>
          </View>

          {!isCreatingNew ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete event"
              onPress={handleDelete}
              style={styles.deleteIconButton}
            >
              <AppIcon name="trash" color={palette.danger} size={18} />
            </Pressable>
          ) : null}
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

          <View style={styles.sectionCard}>
            <Text style={styles.fieldLabel}>Event title</Text>
            <TextInput
              accessibilityLabel="Event title"
              onChangeText={setTitle}
              placeholder="e.g., Study session"
              placeholderTextColor={palette.muted}
              style={styles.textInput}
              value={title}
            />

            <Text style={styles.fieldLabel}>Location (optional)</Text>
            <TextInput
              accessibilityLabel="Event location"
              onChangeText={setLocationText}
              placeholder="Room, clinic, or address"
              placeholderTextColor={palette.muted}
              style={styles.textInput}
              value={locationText}
            />

            <Text style={styles.fieldLabel}>Description (optional)</Text>
            <TextInput
              accessibilityLabel="Event description"
              multiline
              onChangeText={setDescription}
              placeholder="Notes for this event..."
              placeholderTextColor={palette.muted}
              style={[styles.textInput, styles.descriptionInput]}
              value={description}
            />
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLabelWrap}>
                <Text style={styles.toggleTitle}>All-day event</Text>
                <Text style={styles.toggleHint}>
                  Spans the full day without specific clock hours.
                </Text>
              </View>
              <Switch
                accessibilityLabel="All-day event"
                onValueChange={setAllDay}
                trackColor={{
                  false: palette.border,
                  true: palette.primary,
                }}
                value={allDay}
              />
            </View>

            <View style={styles.presetRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => applyDatePreset(0)}
                style={styles.presetButton}
              >
                <Text style={styles.presetButtonLabel}>Today</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => applyDatePreset(1)}
                style={styles.presetButton}
              >
                <Text style={styles.presetButtonLabel}>Tomorrow</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => applyDatePreset(7)}
                style={styles.presetButton}
              >
                <Text style={styles.presetButtonLabel}>+7 Days</Text>
              </Pressable>
            </View>

            <View style={styles.rangeInputsRow}>
              <View style={styles.dateCol}>
                <Text style={styles.fieldLabel}>Start Date (YYYY-MM-DD)</Text>
                <TextInput
                  accessibilityLabel="Start date YYYY-MM-DD"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onChangeText={setStartDateText}
                  placeholder="2026-12-01"
                  placeholderTextColor={palette.muted}
                  style={styles.textInput}
                  value={startDateText}
                />
              </View>

              {!allDay ? (
                <View style={styles.timeCol}>
                  <Text style={styles.fieldLabel}>Start (24h)</Text>
                  <TextInput
                    accessibilityLabel="Start time HH:MM"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={setStartTimeText}
                    placeholder="09:00"
                    placeholderTextColor={palette.muted}
                    style={styles.textInput}
                    value={startTimeText}
                  />
                </View>
              ) : null}
            </View>

            <View style={styles.rangeInputsRow}>
              <View style={styles.dateCol}>
                <Text style={styles.fieldLabel}>End Date (YYYY-MM-DD)</Text>
                <TextInput
                  accessibilityLabel="End date YYYY-MM-DD"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onChangeText={setEndDateText}
                  placeholder="2026-12-01"
                  placeholderTextColor={palette.muted}
                  style={styles.textInput}
                  value={endDateText}
                />
              </View>

              {!allDay ? (
                <View style={styles.timeCol}>
                  <Text style={styles.fieldLabel}>End (24h)</Text>
                  <TextInput
                    accessibilityLabel="End time HH:MM"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={setEndTimeText}
                    placeholder="10:00"
                    placeholderTextColor={palette.muted}
                    style={styles.textInput}
                    value={endTimeText}
                  />
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.fieldLabel}>Local Reminder</Text>
            <Text style={styles.toggleHint}>
              Sends a private masked notification on this device.
            </Text>

            <View style={styles.reminderChoicesWrap}>
              {REMINDER_OFFSET_CHOICES.map((choice) => {
                const selected = reminderOffsetMinutes === choice.minutes;
                return (
                  <Pressable
                    key={choice.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setReminderOffsetMinutes(choice.minutes)}
                    style={[
                      styles.reminderOption,
                      selected && styles.reminderOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.reminderOptionLabel,
                        selected && styles.reminderOptionLabelActive,
                      ]}
                    >
                      {choice.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <RelatedRecordsSection
            recordType="calendar_event"
            recordId={eventId ?? ''}
            enabled={!isCreatingNew && Boolean(eventId)}
          />
        </ScrollView>

        <View style={styles.editorFooter}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving }}
            disabled={isSaving}
            onPress={() => {
              void handleSave();
            }}
            style={({ pressed }) => [
              styles.saveButtonReady,
              pressed && styles.primaryActionPressed,
            ]}
          >
            <Text style={styles.saveButtonReadyLabel}>
              {isSaving ? 'Saving event…' : 'Save event'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
