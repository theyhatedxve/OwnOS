import { useLocalSearchParams } from 'expo-router';
import { FolderDetailScreen } from '../../screens/FolderDetailScreen';

export default function FolderDetailRoute() {
  const { folderId } = useLocalSearchParams<{ folderId?: string }>();
  const resolvedFolderId = Array.isArray(folderId) ? folderId[0] : folderId;

  return <FolderDetailScreen folderId={resolvedFolderId} />;
}
