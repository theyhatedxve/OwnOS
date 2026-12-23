import { useLocalSearchParams } from 'expo-router';
import { TaskEditorScreen } from '../../screens/TaskEditorScreen';

export default function TaskEditorRoute() {
  const { taskId } = useLocalSearchParams<{ taskId?: string }>();
  const resolvedTaskId = Array.isArray(taskId) ? taskId[0] : taskId;

  return <TaskEditorScreen taskId={resolvedTaskId} />;
}
