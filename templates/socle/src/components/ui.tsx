// Façade simple au-dessus des composants shadcn/ui de src/components/ui/ (même interface qu'avant :
// les pages de la bibliothèque et les templates d'agence qui en héritent n'ont rien à changer).
// Pour un écran sur mesure, on peut aussi importer directement les composants shadcn :
// import { Button } from '@/components/ui/button', '@/components/ui/card', '@/components/ui/table'…
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { cn as merge } from '../lib/utils'
import { Icon } from './icons'
import { Button as ShadButton } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'
import { Input as ShadInput } from './ui/input'
import { Label as ShadLabel } from './ui/label'
import { NativeSelect } from './ui/native-select'

export function cn(...classes: (string | false | null | undefined)[]): string {
  return merge(...classes)
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline'
const VARIANTS = { primary: 'default', secondary: 'secondary', ghost: 'ghost', outline: 'outline' } as const

export function Button({ variant = 'primary', icon, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: string }) {
  return (
    <ShadButton variant={VARIANTS[variant]} className={className} {...rest}>
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </ShadButton>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div data-slot="card" className={cn('rounded-xl border bg-card text-card-foreground shadow-xs', className)}>
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold leading-none text-foreground">{title}</h3>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

// Badges de statut : contour fin et fond très léger, la couleur ne sert qu'à dire l'état.
const BADGE_COLORS: Record<string, string> = {
  vert: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  orange: 'border-amber-200 bg-amber-50 text-amber-800',
  rouge: 'border-red-200 bg-red-50 text-red-700',
  bleu: 'border-sky-200 bg-sky-50 text-sky-800',
  violet: 'border-violet-200 bg-violet-50 text-violet-700',
  gris: 'border-border bg-background text-muted-foreground',
  marque: 'border-primary/25 bg-primary/10 text-primary'
}

export function Badge({ color = 'gris', children }: { color?: string; children: ReactNode }) {
  return (
    <span data-slot="badge" className={cn('inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium', BADGE_COLORS[color] ?? BADGE_COLORS.gris)}>
      {children}
    </span>
  )
}

/** Couleur automatique d'un statut s'il n'y en a pas de définie. */
export function statusColor(value: string, explicit?: Record<string, string>): string {
  if (explicit?.[value]) return explicit[value]
  const v = value.toLowerCase()
  if (/(retard|annul|bloqu|refus|perdu|impay|urgent|critique|rupture|dérive|derive)/.test(v)) return 'rouge'
  if (/(attente|valider|en validation|brouillon|envoy|prévu|planifi|à faire|à traiter|nouveau|maintenance|faible|saisi|démarrer|demarrer)/.test(v)) return 'orange'
  if (/(termin|valid|pay|livr|clos|actif|ok|gagn|sign|réalis|réception|reception|disponible|en stock|transmis|export|résolu|resolu|confirm|publi)/.test(v)) return 'vert'
  if (/(cours|ouvert|démarr|traitement|affect|mission|expédi|expedi|négociation|proposition)/.test(v)) return 'bleu'
  return 'gris'
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <ShadInput className={className} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <NativeSelect className={className} {...rest}>
      {children}
    </NativeSelect>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <ShadLabel className="mb-2">{children}</ShadLabel>
}

/** Sélecteur de vue (style TabsList de shadcn/ui). */
export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: string }[] }) {
  return (
    <div role="tablist" className="inline-flex h-9 w-fit items-center rounded-lg bg-muted p-[3px] text-muted-foreground">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-full items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2.5 text-sm font-medium transition-[color,box-shadow]',
            value === o.value ? 'bg-background text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'
          )}
        >
          {o.icon && <Icon name={o.icon} className="size-4" />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription className="sr-only">{title}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[65vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <DialogFooter className="border-t px-6 py-4">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Avatar({ name, size = 'h-8 w-8' }: { name: string; size?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  return <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground', size)}>{initials}</span>
}

export function EmptyState({ icon = 'folder', title, text }: { icon?: string; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
        <Icon name={icon} className="size-5" />
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}
    </div>
  )
}
