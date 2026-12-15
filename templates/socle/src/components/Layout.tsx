// Mise en page de la maquette, sur le modèle des blocs shadcn/ui (sidebar-07, navbar) :
// barre latérale neutre + en-tête avec fil d'Ariane, ou menu horizontal pour les portails.
// La marque du prospect est portée par le logo, l'action principale, les graphiques et l'élément actif.
import type { ReactNode } from 'react'
import { Bell, ChevronsUpDown, LogOut, Search } from 'lucide-react'
import { agence, app, brand } from '../mockup'
import { Link } from '../lib/router'
import { Icon } from './icons'
import { Avatar, cn } from './ui'
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from './ui/breadcrumb'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Separator } from './ui/separator'

export function BrandMark({ size = 'h-9' }: { size?: string }) {
  if (brand.logo) return <img src={brand.logo} alt={brand.nomEntreprise} className={cn(size, 'w-auto max-w-[160px] object-contain')} />
  return (
    <span className={cn('inline-flex aspect-square items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-fg', size)}>
      {brand.nomEntreprise.slice(0, 2).toUpperCase()}
    </span>
  )
}

type LayoutProps = { active: string; role: string; onRole: (r: string) => void; onLogout: () => void; children: ReactNode }

export function Layout(props: LayoutProps) {
  return app.layout === 'topnav' ? <TopnavLayout {...props} /> : <SidebarLayout {...props} />
}

function roleLabel(role: string): string {
  return app.roles.find((r) => r.id === role)?.label ?? app.utilisateur.poste
}

/** Menu de l'utilisateur : changement de vue (rôle) et déconnexion. */
function UserMenu({ role, onRole, onLogout, compact }: Pick<LayoutProps, 'role' | 'onRole' | 'onLogout'> & { compact?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={cn('flex min-w-0 items-center gap-2.5 rounded-md p-1.5 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50', !compact && 'w-full')}>
          <Avatar name={app.utilisateur.nom} />
          <span className={cn('grid min-w-0 flex-1 leading-tight', compact && 'hidden lg:grid')}>
            <span className="truncate text-sm font-medium text-foreground">{app.utilisateur.nom}</span>
            <span className="truncate text-xs text-muted-foreground">{roleLabel(role)}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-sm font-medium">{app.utilisateur.nom}</span>
          <span className="block text-xs text-muted-foreground">{app.utilisateur.poste}</span>
        </DropdownMenuLabel>
        {app.roles.length > 1 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Voir l'application en tant que</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={role} onValueChange={onRole}>
              {app.roles.map((r) => (
                <DropdownMenuRadioItem key={r.id} value={r.id}>
                  {r.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Notifications() {
  return (
    <button className="relative inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Notifications">
      <Bell className="size-4" />
      <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />
    </button>
  )
}

function SearchField({ className }: { className?: string }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input placeholder="Rechercher…" className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-12 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50" />
      <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">⌘K</kbd>
    </div>
  )
}

/** Portail, intranet, extranet : menu horizontal sous l'en-tête, contenu centré. */
function TopnavLayout({ active, role, onRole, onLogout, children }: LayoutProps) {
  const items = app.navigation.filter((n) => !n.roles || n.roles.includes(role))
  return (
    <div className="flex min-h-screen flex-col bg-background font-brand text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="h-7" />
            <span className="min-w-0 leading-tight">
              {!brand.logo && <span className="block truncate text-sm font-semibold">{brand.nomEntreprise}</span>}
              <span className="block truncate text-xs text-muted-foreground">{app.titre}</span>
            </span>
          </div>
          <SearchField className="ml-auto hidden w-64 md:block" />
          <div className="flex items-center gap-1">
            <Notifications />
            <UserMenu role={role} onRole={onRole} onLogout={onLogout} compact />
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4">
          {items.map((item) => (
            <Link
              key={item.id}
              to={item.id}
              className={cn(
                'relative flex shrink-0 items-center gap-2 px-3 py-2.5 text-sm transition-colors',
                active === item.id ? 'font-medium text-foreground after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon name={item.icone} className={cn('size-4', active === item.id && 'text-primary')} />
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>
      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        {brand.nomEntreprise} · {agence.nom} · {agence.mention}
      </footer>
    </div>
  )
}

function SidebarLayout({ active, role, onRole, onLogout, children }: LayoutProps) {
  const items = app.navigation.filter((n) => !n.roles || n.roles.includes(role))
  const sections = [...new Set(items.map((i) => i.section ?? ''))]
  const current = items.find((i) => i.id === active)
  return (
    <div className="flex h-screen bg-sidebar font-brand text-foreground">
      <aside className="flex w-64 shrink-0 flex-col">
        {brand.logo ? (
          // Logo complet (souvent avec le nom) : sur sa propre ligne, le titre de l'application dessous.
          <div className="grid gap-1.5 px-4 pb-2 pt-4">
            <BrandMark size="h-7" />
            <span className="truncate text-xs text-muted-foreground">{app.titre}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 px-4 pb-2 pt-4">
            <BrandMark size="h-8" />
            <span className="grid min-w-0 leading-tight">
              <span className="truncate text-sm font-semibold">{brand.nomEntreprise}</span>
              <span className="truncate text-xs text-muted-foreground">{app.titre}</span>
            </span>
          </div>
        )}
        <nav className="flex-1 overflow-y-auto px-2 py-2">
          {sections.map((section) => (
            <div key={section || 'main'} className="mb-3">
              {section && <p className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">{section}</p>}
              {items
                .filter((i) => (i.section ?? '') === section)
                .map((item) => (
                  <Link
                    key={item.id}
                    to={item.id}
                    className={cn(
                      'mb-px flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors',
                      active === item.id ? 'bg-black/[0.06] font-medium text-foreground' : 'text-foreground/75 hover:bg-black/[0.04] hover:text-foreground'
                    )}
                  >
                    <Icon name={item.icone} className={cn('size-4', active === item.id ? 'text-primary' : 'text-muted-foreground')} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                ))}
            </div>
          ))}
        </nav>
        <div className="p-2">
          <UserMenu role={role} onRole={onRole} onLogout={onLogout} />
          <p className="px-2 pb-1 pt-2 text-[11px] leading-snug text-muted-foreground/80">
            {agence.nom} · {agence.mention}
          </p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col p-2 pl-0">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-background shadow-xs">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-6">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:inline-flex">{brand.nomEntreprise}</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{current?.label ?? app.titre}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="ml-auto flex items-center gap-2">
              <SearchField className="hidden w-64 md:block" />
              <Separator orientation="vertical" className="mx-1 h-5" />
              <Notifications />
            </div>
          </header>
          <main className="flex-1 overflow-y-auto px-8 py-7">{children}</main>
        </div>
      </div>
    </div>
  )
}
