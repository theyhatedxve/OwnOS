import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { createRecordId } from '../utils/id';
import {
  confirmEventDelete,
  formatDateInput,
  formatTimeInput,
  getPresetCalendarDate,
  MAX_EVENT_TITLE_LENGTH,
  parseEventRangeInput,
} from './calendarLogic';
import {
  getCalendarEventDetail,
  saveCalendarEvent,
  softDeleteCalendarEvent,
} from './calendarRepository';

function navigateBackToCalendar() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/calendar');
  }
}

export function useCalendarEditor(routeEventId?: string) {
  const isCreatingNew = !routeEventId || routeEventId === 'new';
  const [eventId] = useState<string>(() =>
    isCreatingNew ? createRecordId() : routeEventId
  );

  const [title, setTitle] = useState('');
  const [locationText, setLocationText] = useState('');
  const [description, setDescription] = useState('');
  const [allDay, setAllDay] = useState(false);

  const [startDateText, setStartDateText] = useState(() =>
    getPresetCalendarDate(0)
  );
  const [startTimeText, setStartTimeText] = useState('09:00');
  const [endDateText, setEndDateText] = useState(() =>
    getPresetCalendarDate(0)
  );
  const [endTimeText, setEndTimeText] = useState('10:00');
  const [reminderOffsetMinutes, setReminderOffsetMinutes] = useState<
    number | null
  >(10);

  const [isLoading, setIsLoading] = useState(!isCreatingNew);
  const [isSaving, setIsSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isCreatingNew) return;

    let isMounted = true;

    async function loadEvent() {
      const result = await getCalendarEventDetail(eventId);
      if (!isMounted) return;

      if (!result.ok) {
        setErrorMessage(result.error);
        setIsLoading(false);
        return;
      }

      if (!result.data) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      setTitle(result.data.title);
      setLocationText(result.data.locationText);
      setDescription(result.data.description);
      setAllDay(result.data.allDay);
      setStartDateText(formatDateInput(result.data.startAt));
      setStartTimeText(formatTimeInput(result.data.startAt));
      setEndDateText(formatDateInput(result.data.endAt));
      setEndTimeText(formatTimeInput(result.data.endAt));
      setReminderOffsetMinutes(result.data.reminderOffsetMinutes);
      setIsLoading(false);
    }

    loadEvent();

    return () => {
      isMounted = false;
    };
  }, [isCreatingNew, eventId]);

  function applyDatePreset(daysFromToday: number) {
    const dateStr = getPresetCalendarDate(daysFromToday);
    setStartDateText(dateStr);
    setEndDateText(dateStr);
  }

  async function handleSave() {
    if (isSaving) return;
    setErrorMessage(null);

    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > MAX_EVENT_TITLE_LENGTH) {
      setErrorMessage(
        `Enter an event title (1–${MAX_EVENT_TITLE_LENGTH} characters).`
      );
      return;
    }

    const parsedRange = parseEventRangeInput({
      allDay,
      startDateText,
      startTimeText,
      endDateText,
      endTimeText,
    });

    if (!parsedRange.ok) {
      setErrorMessage(parsedRange.error);
      return;
    }

    setIsSaving(true);
    const result = await saveCalendarEvent({
      id: eventId,
      title: cleanTitle,
      description,
      locationText,
      startAt: parsedRange.startAt,
      endAt: parsedRange.endAt,
      allDay,
      reminderOffsetMinutes,
    });
    setIsSaving(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    if (result.data.reminderWarning) {
      Alert.alert('Event saved', result.data.reminderWarning, [
        { text: 'OK', onPress: navigateBackToCalendar },
      ]);
      return;
    }

    navigateBackToCalendar();
  }

  function handleDelete() {
    if (isCreatingNew) {
      navigateBackToCalendar();
      return;
    }

    confirmEventDelete(title.trim() || 'this event', async () => {
      const result = await softDeleteCalendarEvent(eventId);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      navigateBackToCalendar();
    });
  }

  return {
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
    goBackToList: navigateBackToCalendar,
  };
}
