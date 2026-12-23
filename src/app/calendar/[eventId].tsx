import { useLocalSearchParams } from 'expo-router';
import { CalendarEventEditorScreen } from '../../screens/CalendarEventEditorScreen';

export default function CalendarEventEditorRoute() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const resolvedEventId = Array.isArray(eventId) ? eventId[0] : eventId;

  return <CalendarEventEditorScreen eventId={resolvedEventId} />;
}
