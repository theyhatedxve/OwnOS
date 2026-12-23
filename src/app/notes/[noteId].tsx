import { useLocalSearchParams } from 'expo-router';
import { NoteEditorScreen } from '../../screens/NoteEditorScreen';

export default function NoteEditorRoute() {
  const { noteId } = useLocalSearchParams<{ noteId?: string }>();
  const resolvedNoteId = Array.isArray(noteId) ? noteId[0] : noteId;

  return <NoteEditorScreen noteId={resolvedNoteId} />;
}
