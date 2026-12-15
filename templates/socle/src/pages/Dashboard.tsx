import { BarChart, DonutChart, LineChart } from '../components/charts'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { CardAction, CardContent, CardDescription, CardFooter, CardTitle, Card as ShadCard, CardHeader as ShadCardHeader } from '../components/ui/card'
import { Badge, Card, CardHeader, PageHeader, statusColor } from '../components/ui'
import { formatValue } from '../lib/format'
import { Link } from '../lib/router'
import { useRows } from '../lib/store'
import { app, brand, getEntity } from '../mockup'

export function Dashboard() {
  const tb = app.tableauDeBord
  return (
    <div>
      <PageHeader title={tb.titre} subtitle={tb.intro ?? `Bonjour ${app.utilisateur.nom.split(' ')[0]}, voici l'activité de ${brand.nomEntreprise}.`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tb.kpis.map((k) => (
          <ShadCard key={k.label} className="gap-4 py-5">
            <ShadCardHeader className="px-5">
              <CardDescription>{k.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight">{formatValue(k.valeur, k.format)}</CardTitle>
              {k.evolution !== undefined && (
                <CardAction>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                    {k.evolution >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                    {k.evolution >= 0 ? '+' : '−'}
                    {Math.abs(k.evolution)} %
                  </span>
                </CardAction>
              )}
            </ShadCardHeader>
            {k.evolution !== undefined && (
              <CardFooter className="px-5 text-sm text-muted-foreground">
                Sur un mois
              </CardFooter>
            )}
          </ShadCard>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {tb.graphiques.map((g) => (
          <ShadCard key={g.titre} className="gap-4">
            <ShadCardHeader>
              <CardTitle>{g.titre}</CardTitle>
              <CardDescription>{g.type === 'donut' ? 'Répartition actuelle' : `${g.donnees[0]?.label ?? ''} – ${g.donnees[g.donnees.length - 1]?.label ?? ''}`}</CardDescription>
            </ShadCardHeader>
            <CardContent>
              {g.type === 'barres' && <BarChart data={g.donnees} format={g.format} />}
              {g.type === 'courbe' && <LineChart data={g.donnees} format={g.format} />}
              {g.type === 'donut' && <DonutChart data={g.donnees} format={g.format} />}
            </CardContent>
          </ShadCard>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {tb.listes.map((l) => (
          <RecentList key={l.titre} titre={l.titre} entityId={l.entite} limite={l.limite} />
        ))}
      </div>
    </div>
  )
}

function RecentList({ titre, entityId, limite }: { titre: string; entityId: string; limite: number }) {
  const entity = getEntity(entityId)
  const rows = useRows(entityId)
  const nav = app.navigation.find((n) => n.type === 'entite' && n.cible === entityId)
  if (!entity) return null
  const secondary = entity.champs.filter((c) => c.id !== entity.champTitre && c.type !== 'statut').slice(0, 2)
  return (
    <Card>
      <CardHeader title={titre} action={nav && <Link to={nav.id} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Tout voir</Link>} />
      <ul className="divide-y">
        {rows.slice(0, limite).map((r) => (
          <li key={String(r.id)} className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <Link to={nav ? `${nav.id}/${r.id}` : ''} className="truncate text-sm font-medium text-foreground hover:underline">
                {String(r[entity.champTitre] ?? '')}
              </Link>
              <p className="truncate text-xs text-muted-foreground">{secondary.map((c) => formatValue(r[c.id], c.type)).join(' · ')}</p>
            </div>
            {entity.champStatut && r[entity.champStatut] && (
              <Badge color={statusColor(String(r[entity.champStatut]), entity.champs.find((c) => c.id === entity.champStatut)?.couleurs)}>{String(r[entity.champStatut])}</Badge>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}
