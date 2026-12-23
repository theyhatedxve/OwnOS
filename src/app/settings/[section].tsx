import { useLocalSearchParams } from 'expo-router';

import {
  SettingsScreen,
  type SettingsSection,
} from '../../screens/SettingsScreen';

const VALID_SECTIONS: SettingsSection[] = [
  'account',
  'appearance',
  'security',
  'data',
  'about',
];

export default function SettingsSectionRoute() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const resolved: SettingsSection = VALID_SECTIONS.includes(
    section as SettingsSection
  )
    ? (section as SettingsSection)
    : 'account';

  return <SettingsScreen section={resolved} />;
}
