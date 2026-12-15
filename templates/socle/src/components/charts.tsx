// Graphiques Recharts (https://recharts.org) dans l'enveloppe « chart » de shadcn/ui, aux couleurs de la marque.
// Même interface qu'avant : <BarChart data={[{ label, valeur }]} format="euro" />, LineChart, DonutChart.
// Pour un graphique sur mesure : import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
// et les composants de 'recharts' (AreaChart, BarChart, LineChart, PieChart, RadialBarChart…).
import { Area, AreaChart, Bar, BarChart as RBarChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { formatValue } from '../lib/format'
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from './ui/chart'

type Datum = { label: string; valeur: number }

const PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'oklch(0.556 0 0)']

const config: ChartConfig = { valeur: { label: 'Valeur', color: 'var(--chart-1)' } }

/** Valeur courte pour les axes (espaces insécables : Recharts coupe les étiquettes sur les espaces). */
function compact(v: number, format?: string): string {
  return compactRaw(v, format).replace(/ /g, '\u00a0')
}

function compactRaw(v: number, format?: string): string {
  if (format === 'pourcent') return `${v} %`
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M${format === 'euro' ? ' €' : ''}`
  if (Math.abs(v) >= 1_000) return `${(v / 1_000).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} k${format === 'euro' ? ' €' : ''}`
  return v.toLocaleString('fr-FR')
}

export function BarChart({ data, format }: { data: Datum[]; format?: string }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <RBarChart accessibilityLayer data={data} margin={{ top: 8, left: 4, right: 4 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} />
        <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => compact(v, format)} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(v) => formatValue(v as number, format)} />} />
        <Bar dataKey="valeur" fill="var(--color-valeur)" radius={[6, 6, 0, 0]} maxBarSize={48} />
      </RBarChart>
    </ChartContainer>
  )
}

export function LineChart({ data, format }: { data: Datum[]; format?: string }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <AreaChart accessibilityLayer data={data} margin={{ top: 8, left: 4, right: 12 }}>
        <defs>
          <linearGradient id="fillValeur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-valeur)" stopOpacity={0.25} />
            <stop offset="95%" stopColor="var(--color-valeur)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} />
        <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => compact(v, format)} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(v) => formatValue(v as number, format)} />} />
        <Area dataKey="valeur" type="monotone" fill="url(#fillValeur)" stroke="var(--color-valeur)" strokeWidth={2} />
      </AreaChart>
    </ChartContainer>
  )
}

export function DonutChart({ data, format }: { data: Datum[]; format?: string }) {
  const total = data.reduce((s, d) => s + d.valeur, 0)
  const rows = data.map((d, i) => ({ ...d, fill: PALETTE[i % PALETTE.length] }))
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ChartContainer config={config} className="aspect-square h-48 shrink-0">
        <PieChart>
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel formatter={(v) => formatValue(v as number, format)} />} />
          <Pie data={rows} dataKey="valeur" nameKey="label" innerRadius={56} outerRadius={80} strokeWidth={2} stroke="var(--background)">
            {rows.map((r) => (
              <Cell key={r.label} fill={r.fill} />
            ))}
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !('cx' in viewBox)) return null
                return (
                  <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-xl font-semibold">
                      {compact(total, format)}
                    </tspan>
                    <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">
                      Total
                    </tspan>
                  </text>
                )
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className="grid min-w-40 flex-1 gap-2 text-sm">
        {rows.map((d) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: d.fill }} />
            <span className="text-muted-foreground">{d.label}</span>
            <span className="ml-auto font-medium tabular-nums text-foreground">{formatValue(d.valeur, format)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
