import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { Banknote } from 'lucide-react-native';

import type { AccountType } from '../logic/finance/financeTypes';

const WALLET_IMAGES: Record<string, ImageSourcePropType> = {
  gcash: require('../../assets/wallets/gcash.png'),
  maya: require('../../assets/wallets/maya.png'),
  maribank: require('../../assets/wallets/maribank.png'),
  atome: require('../../assets/wallets/atome.png'),
  landbank: require('../../assets/wallets/landbank.png'),
  bdo: require('../../assets/wallets/bdo.png'),
  bpi: require('../../assets/wallets/bpi.png'),
  gotyme: require('../../assets/wallets/gotyme.png'),
  unionbank: require('../../assets/wallets/unionbank.png'),
  metrobank: require('../../assets/wallets/metrobank.png'),
};

export type PopularWalletPreset = {
  name: string;
  type: AccountType;
  bg: string;
  accent?: string;
  iconKey?: keyof typeof WALLET_IMAGES;
};

export const POPULAR_WALLETS: PopularWalletPreset[] = [
  { name: 'GCash', type: 'ewallet', bg: '#007DFE', iconKey: 'gcash' },
  { name: 'Maya', type: 'ewallet', bg: '#00B25A', iconKey: 'maya' },
  { name: 'MariBank', type: 'bank', bg: '#F95E1B', iconKey: 'maribank' },
  { name: 'Atome', type: 'ewallet', bg: '#1F242D', accent: '#E2F632', iconKey: 'atome' },
  { name: 'GoTyme', type: 'bank', bg: '#00A8B5', iconKey: 'gotyme' },
  { name: 'BDO', type: 'bank', bg: '#0033A0', iconKey: 'bdo' },
  { name: 'BPI', type: 'bank', bg: '#B11116', iconKey: 'bpi' },
  { name: 'Landbank', type: 'bank', bg: '#007A3D', iconKey: 'landbank' },
  { name: 'UnionBank', type: 'bank', bg: '#F37021', iconKey: 'unionbank' },
  { name: 'Metrobank', type: 'bank', bg: '#1E3A8A', iconKey: 'metrobank' },
  { name: 'Cash', type: 'cash', bg: '#15803D' },
];

export function resolveWalletIconKey(name: string): string | null {
  const n = name.trim().toLowerCase();
  if (!n) return null;
  if (n.includes('gcash')) return 'gcash';
  if (n.includes('maya')) return 'maya';
  if (n.includes('maribank') || n.includes('seabank')) return 'maribank';
  if (n.includes('atome')) return 'atome';
  if (n.includes('landbank')) return 'landbank';
  if (n.includes('bdo')) return 'bdo';
  if (n.includes('bpi')) return 'bpi';
  if (n.includes('gotyme')) return 'gotyme';
  if (n.includes('unionbank') || n === 'ub') return 'unionbank';
  if (n.includes('metrobank')) return 'metrobank';
  return null;
}

export function WalletBrandIcon({
  name,
  type = 'other',
  size = 32,
}: {
  name: string;
  type?: AccountType;
  size?: number;
}) {
  const iconKey = resolveWalletIconKey(name);
  const src = iconKey ? WALLET_IMAGES[iconKey] : undefined;
  const radius = Math.round(size * 0.28);

  if (src) {
    return (
      <View
        style={[
          styles.frame,
          { width: size, height: size, borderRadius: radius, backgroundColor: '#FFFFFF' },
        ]}
      >
        <Image
          source={src}
          style={{ width: size, height: size, borderRadius: radius }}
          resizeMode="cover"
        />
      </View>
    );
  }

  const isCash = type === 'cash' || name.trim().toLowerCase() === 'cash';
  if (isCash) {
    return (
      <View
        style={[
          styles.frame,
          { width: size, height: size, borderRadius: radius, backgroundColor: '#E6F7ED' },
        ]}
      >
        <Banknote size={Math.round(size * 0.56)} color="#15803D" strokeWidth={2.1} />
      </View>
    );
  }

  const fallbackBg =
    type === 'bank' ? '#1E40AF' : type === 'ewallet' ? '#D13E1E' : '#475569';
  const words = name.trim().split(/\s+/).filter(Boolean);
  const monogram =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (words[0]?.slice(0, 2) ?? 'W').toUpperCase();

  return (
    <View
      style={[
        styles.frame,
        { width: size, height: size, borderRadius: radius, backgroundColor: fallbackBg },
      ]}
    >
      <Text style={[styles.monogram, { fontSize: Math.max(10, Math.round(size * 0.36)) }]}>
        {monogram}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  monogram: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
