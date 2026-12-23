import {
  BadgePercent,
  BarChart3,
  Briefcase,
  Car,
  CreditCard,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  LayoutGrid,
  Mail,
  PiggyBank,
  Plane,
  Receipt,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  // Income
  salary: Briefcase,
  bonus: Sparkles,
  freelance: Laptop,
  commission: BarChart3,
  business: Store,
  'side hustle': Zap,
  allowance: Wallet,
  gift: Gift,
  refund: RotateCcw,
  cashback: CreditCard,
  interest: BadgePercent,
  // Expenses
  food: Utensils,
  transport: Car,
  bills: Receipt,
  shopping: ShoppingBag,
  fun: Gamepad2,
  health: HeartPulse,
  phone: Smartphone,
  fees: CreditCard,
  other: LayoutGrid,
};

const CATEGORY_COLORS: Record<string, string> = {
  salary: '#16A34A',
  bonus: '#D13E1E',
  freelance: '#EA580C',
  commission: '#2563EB',
  business: '#0D9488',
  'side hustle': '#CA8A04',
  allowance: '#15803D',
  gift: '#DB2777',
  refund: '#6366F1',
  cashback: '#0891B2',
  interest: '#0284C7',
  food: '#EA580C',
  transport: '#2563EB',
  bills: '#CA8A04',
  shopping: '#DB2777',
  fun: '#D13E1E',
  health: '#DC2626',
  phone: '#0D9488',
  fees: '#64748B',
  other: '#6B7280',
};

const FALLBACK_COLORS = [
  '#16A34A',
  '#D13E1E',
  '#EA580C',
  '#2563EB',
  '#DB2777',
  '#0D9488',
  '#CA8A04',
  '#DC2626',
];

export function getCategoryColor(name: string, fallbackIndex = 0): string {
  return (
    CATEGORY_COLORS[name.trim().toLowerCase()] ??
    FALLBACK_COLORS[fallbackIndex % FALLBACK_COLORS.length]
  );
}

export function CategoryIcon({
  name,
  size = 14,
  color,
}: {
  name: string;
  size?: number;
  color: string;
}) {
  const Icon = CATEGORY_ICONS[name.trim().toLowerCase()] ?? LayoutGrid;
  return <Icon size={size} color={color} strokeWidth={2.1} />;
}

const ENVELOPE_ICONS: Record<string, LucideIcon> = {
  extra: Sparkles,
  home: Home,
  groceries: ShoppingCart,
  food: Utensils,
  bills: Receipt,
  phone: Smartphone,
  transport: Car,
  savings: PiggyBank,
  health: HeartPulse,
  education: GraduationCap,
  shopping: ShoppingBag,
  fun: Gamepad2,
  travel: Plane,
  gift: Gift,
  fees: CreditCard,
  default: Mail,
};

function resolveEnvelopeIconKey(name: string, isExtraMoney?: boolean): string {
  if (isExtraMoney) return 'extra';
  const key = name.trim().toLowerCase();
  if (/extra|remainder|spare|leftover/.test(key)) return 'extra';
  if (/rent|apartment|house|home|mortgage|condo/.test(key)) return 'home';
  if (/grocer|market/.test(key)) return 'groceries';
  if (/food|eat|dine|meal|coffee/.test(key)) return 'food';
  if (/bill|util|electric|water|internet|wifi|power/.test(key)) return 'bills';
  if (/phone|mobile|load|data/.test(key)) return 'phone';
  if (/transport|commute|gas|fuel|fare|car|ride/.test(key)) return 'transport';
  if (/sav|emerg|fund|reserve|goal|vault/.test(key)) return 'savings';
  if (/health|med|clinic|hospital|gym|fit/.test(key)) return 'health';
  if (/school|tuition|edu|book|study/.test(key)) return 'education';
  if (/shop|clothes|mall|online/.test(key)) return 'shopping';
  if (/fun|play|game|entertain|movie/.test(key)) return 'fun';
  if (/travel|trip|flight|vacation/.test(key)) return 'travel';
  if (/gift|treat|party/.test(key)) return 'gift';
  if (/sub|fee|card|debt|loan/.test(key)) return 'fees';
  return 'default';
}

export function EnvelopeIcon({
  name,
  isExtraMoney,
  size = 15,
  color,
}: {
  name: string;
  isExtraMoney?: boolean;
  size?: number;
  color: string;
}) {
  const Icon = ENVELOPE_ICONS[resolveEnvelopeIconKey(name, isExtraMoney)];
  return <Icon size={size} color={color} strokeWidth={2.1} />;
}
