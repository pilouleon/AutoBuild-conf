// Icônes : bibliothèque Lucide (lucide-react, plus de 1 500 icônes) — https://lucide.dev/icons
// Utilisation : <Icon name="truck" /> ou n'importe quel nom Lucide, en kebab-case ou en PascalCase
// (<Icon name="hard-hat" />, <Icon name="ClipboardCheck" />). Dans le code, on peut aussi importer directement :
// import { HardHat } from 'lucide-react'.
import type { LucideIcon } from 'lucide-react'
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Building2,
  Calendar,
  ChartColumn,
  ChartPie,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Euro,
  Factory,
  FileText,
  Folder,
  GraduationCap,
  HardHat,
  Heart,
  House,
  LayoutDashboard,
  Layers,
  List,
  ListFilter,
  LogOut,
  Mail,
  Map,
  MapPin,
  Menu,
  MessageSquare,
  Newspaper,
  Package,
  Phone,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SquareKanban,
  Star,
  Tag,
  Ticket,
  Truck,
  User,
  Users,
  Wrench,
  X,
  icons
} from 'lucide-react'

/** Noms historiques des templates (template.json, app.json) → icône Lucide. */
const ALIASES: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  folder: Folder,
  users: Users,
  user: User,
  building: Building2,
  truck: Truck,
  box: Package,
  invoice: ReceiptText,
  euro: Euro,
  cart: ShoppingCart,
  calendar: Calendar,
  clock: Clock,
  chart: ChartColumn,
  pie: ChartPie,
  file: FileText,
  settings: Settings,
  search: Search,
  plus: Plus,
  check: Check,
  x: X,
  bell: Bell,
  map: Map,
  pin: MapPin,
  wrench: Wrench,
  hardhat: HardHat,
  factory: Factory,
  message: MessageSquare,
  ticket: Ticket,
  shield: ShieldCheck,
  home: House,
  news: Newspaper,
  list: List,
  kanban: SquareKanban,
  logout: LogOut,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  phone: Phone,
  mail: Mail,
  star: Star,
  tag: Tag,
  layers: Layers,
  download: Download,
  filter: ListFilter,
  menu: Menu,
  heart: Heart,
  graduation: GraduationCap
}

export const ICON_NAMES = Object.keys(ALIASES)

function pascal(name: string): string {
  return name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')
}

export function resolveIcon(name: string): LucideIcon {
  const all = icons as Record<string, LucideIcon>
  return ALIASES[name] ?? all[name] ?? all[pascal(name)] ?? Folder
}

export function Icon({ name, className = 'h-5 w-5', strokeWidth = 2 }: { name: string; className?: string; strokeWidth?: number }) {
  const C = resolveIcon(name)
  return <C aria-hidden="true" className={className} strokeWidth={strokeWidth} />
}
