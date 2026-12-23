import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { FloatingTabBar } from '../../components/FloatingTabBar';
import { usePreferences } from '../../context/PreferencesContext';
import { TAB_SCREENS } from '../../logic/navigation/tabItems';

export default function TabsLayout() {
  const { palette, preferences } = usePreferences();

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          animation: preferences.reduceMotion ? 'none' : 'fade',
          sceneStyle: { backgroundColor: palette.background },
        }}
      >
        {TAB_SCREENS.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{ title: tab.title }}
          />
        ))}
      </Tabs>
    </View>
  );
}
