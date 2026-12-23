import { useLocalSearchParams } from 'expo-router';
import { FinanceScreen } from '../../../screens/FinanceScreen';

export default function FinanceEditRoute() {
  const { accountId } = useLocalSearchParams<{ accountId: string }>();
  return <FinanceScreen page="walletEdit" id={accountId} />;
}
