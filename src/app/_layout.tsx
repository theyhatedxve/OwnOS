import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthGate } from '../components/AuthGate';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { UpdateAvailablePrompt } from '../components/UpdateAvailablePrompt';
import { AuthProvider } from '../context/AuthContext';
import { PreferencesProvider } from '../context/PreferencesContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AuthProvider>
          <PreferencesProvider>
            <AuthGate />
            <UpdateAvailablePrompt />
          </PreferencesProvider>
        </AuthProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
