// D'après shadcn/ui (MIT) — https://ui.shadcn.com/docs/components/chart
// Enveloppe Recharts : couleurs par série (config) via des variables CSS, infobulle au style du kit.
import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

export type ChartConfig = Record<string, { label?: React.ReactNode; color?: string }>

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null)

export function useChart() {
  const ctx = React.useContext(ChartContext)
  if (!ctx) throw new Error('useChart doit être utilisé dans <ChartContainer />')
  return ctx
}

export function ChartContainer({ id, className, children, config, ...props }: React.ComponentProps<'div'> & { config: ChartConfig; children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children'] }) {
  const uid = React.useId()
  const chartId = `chart-${id || uid.replace(/:/g, '')}`
  const vars = Object.fromEntries(Object.entries(config).filter(([, c]) => c.color).map(([k, c]) => [`--color-${k}`, c.color])) as React.CSSProperties
  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        style={vars}
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/60 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
          className
        )}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

export const ChartTooltip = RechartsPrimitive.Tooltip

type TooltipItem = { name?: string | number; value?: unknown; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }

export function ChartTooltipContent({ active, payload, label, hideLabel = false, formatter, className }: { active?: boolean; payload?: readonly TooltipItem[]; label?: React.ReactNode; hideLabel?: boolean; formatter?: (value: unknown) => React.ReactNode; className?: string }) {
  const { config } = useChart()
  if (!active || !payload?.length) return null
  return (
    <div className={cn('grid min-w-[8rem] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl', className)}>
      {!hideLabel && label !== undefined && <div className="font-medium">{label}</div>}
      <div className="grid gap-1.5">
        {payload.map((item, i) => {
          const key = String(item.dataKey ?? item.name ?? i)
          const conf = config[key] ?? config[String(item.name)]
          const color = (item.payload?.fill as string | undefined) ?? item.color ?? `var(--color-${key})`
          return (
            <div key={i} className="flex w-full items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: color }} />
              <span className="text-muted-foreground">{conf?.label ?? item.name}</span>
              <span className="ml-auto font-mono font-medium tabular-nums text-foreground">{formatter ? formatter(item.value) : String(item.value)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
