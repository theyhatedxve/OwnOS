import { useLocalSearchParams } from 'expo-router';
import { FinanceScreen } from '../../../screens/FinanceScreen';

export default function FinanceEditRoute() {
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  return <FinanceScreen page="categoryEdit" id={categoryId} />;
}
