import type { ComponentProps } from 'react';
import { Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { getTabIcon, TAB_SCREENS } from '../logic/navigation/tabItems';
import { getTabsStyles } from '../styles/tabs.styles';
import { AppIcon } from './AppIcon';

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getTabsStyles(
    palette,
    preferences.largeText,
    insets.bottom,
    isDark
  );

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const tabMeta = TAB_SCREENS.find((item) => item.name === route.name);
          const label =
            typeof options.title === 'string'
              ? options.title
              : (tabMeta?.title ?? route.name);
          const isFocused = state.index === index;
          const isHome = route.name === 'index';

          function onPress() {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          }

          function onLongPress() {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          }

          if (isHome) {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.homeSlot}
              >
                {({ pressed }) => (
                  <>
                    <View style={styles.homeHalo}>
                      <View
                        style={[
                          styles.homeCircle,
                          isFocused && styles.homeCircleFocused,
                          pressed &&
                            !preferences.reduceMotion &&
                            styles.homeCirclePressed,
                        ]}
                      >
                        <AppIcon
                          name={getTabIcon(route.name)}
                          color={
                            isFocused ? palette.primaryText : palette.primary
                          }
                          size={preferences.largeText ? 26 : 24}
                          strokeWidth={isFocused ? 2.3 : 2}
                        />
                      </View>
                    </View>
                    <Text
                      style={[styles.label, isFocused && styles.labelFocused]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </>
                )}
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              hitSlop={6}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabButton,
                pressed && styles.tabPressed,
              ]}
            >
              {isFocused ? <View style={styles.activeDot} /> : null}
              <AppIcon
                name={getTabIcon(route.name)}
                color={isFocused ? palette.primary : palette.muted}
                size={preferences.largeText ? 22 : 20}
                strokeWidth={isFocused ? 2.2 : 1.75}
              />
              <Text
                style={[styles.label, isFocused && styles.labelFocused]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
