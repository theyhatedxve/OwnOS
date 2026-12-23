import {
  ArrowLeft,
  ArrowUp,
  Bold,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Folder,
  FolderInput,
  Heading1,
  Heading2,
  Home,
  Italic,
  KeyRound,
  LayoutGrid,
  Link,
  List,
  ListOrdered,
  Lock,
  Mail,
  Menu,
  Minus,
  Moon,
  MoreVertical,
  Pencil,
  Pill,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SquareCheck,
  Star,
  Strikethrough,
  Sun,
  Trash2,
  TrendingDown,
  TrendingUp,
  Underline,
  Wallet,
  WandSparkles,
  X,
  type LucideIcon,
} from 'lucide-react-native';

export type AppIconName =
  | 'home'
  | 'tasks'
  | 'notes'
  | 'calendar'
  | 'folders'
  | 'budget'
  | 'medicine'
  | 'vault'
  | 'favorites'
  | 'settings'
  | 'lock'
  | 'check'
  | 'plus'
  | 'minus'
  | 'x'
  | 'arrow-left'
  | 'arrow-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'pin'
  | 'search'
  | 'pencil'
  | 'trash'
  | 'eye'
  | 'eye-off'
  | 'download'
  | 'refresh-cw'
  | 'check-circle'
  | 'key-round'
  | 'trending-up'
  | 'trending-down'
  | 'envelope'
  | 'clock'
  | 'shield-check'
  | 'menu'
  | 'moon'
  | 'sun'
  | 'layout-grid'
  | 'list'
  | 'copy'
  | 'wand'
  | 'folder-input'
  | 'more-vertical'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'link'
  | 'h1'
  | 'h2'
  | 'list-ordered';

const ICON_MAP: Record<AppIconName, LucideIcon> = {
  home: Home,
  tasks: SquareCheck,
  notes: FileText,
  calendar: Calendar,
  folders: Folder,
  budget: Wallet,
  medicine: Pill,
  vault: Shield,
  favorites: Star,
  settings: Settings,
  lock: Lock,
  check: Check,
  plus: Plus,
  minus: Minus,
  x: X,
  'arrow-left': ArrowLeft,
  'arrow-up': ArrowUp,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  pin: Pin,
  search: Search,
  pencil: Pencil,
  trash: Trash2,
  eye: Eye,
  'eye-off': EyeOff,
  download: Download,
  'refresh-cw': RefreshCw,
  'check-circle': CheckCircle2,
  'key-round': KeyRound,
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  envelope: Mail,
  clock: Clock,
  'shield-check': ShieldCheck,
  menu: Menu,
  moon: Moon,
  sun: Sun,
  'layout-grid': LayoutGrid,
  list: List,
  copy: Copy,
  wand: WandSparkles,
  'folder-input': FolderInput,
  'more-vertical': MoreVertical,
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strikethrough: Strikethrough,
  code: Code,
  link: Link,
  h1: Heading1,
  h2: Heading2,
  'list-ordered': ListOrdered,
};

export type AppIconProps = {
  name: AppIconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

export function AppIcon({
  name,
  size = 20,
  color,
  strokeWidth = 1.9,
}: AppIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}
