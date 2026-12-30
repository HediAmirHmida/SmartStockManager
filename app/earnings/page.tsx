'use client'

import { useEffect, useState } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'

interface Category {
  id: number
  name: string
}

interface SummaryEntry {
  _sum: { total: number | null }
  itemName?: string
  name?: string
  categoryId?: number
}

interface DateEntry {
  date: string
  total: number
  categoryId?: number
}

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const compactEuro = new Intl.NumberFormat('en-IE', {
  style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1,
})
// UTC keeps "2026-12-30" from showing as the day before in some time zones
const shortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const SLICES = ['#34d399', '#60a5fa', '#fbbf24', '#a78bfa', '#f472b6', '#a1a1aa']
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const tip = { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed: ${url}`)
  return res.json()
}

export default function EarningsPage() {
  const [summary, setSummary] = useState<SummaryEntry[]>([])
  const [byDate, setByDate] = useState<DateEntry[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState<number | 'all'>('all')
  const [groupBy, setGroupBy] = useState<'product' | 'category'>('product')
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')

  useEffect(() => {
    Promise.all([
      getJson<SummaryEntry[]>('/api/sale?type=summary'),
      getJson<DateEntry[]>('/api/sale?type=by-date'),
      getJson<Category[]>('/api/category'),
    ])
      .then(([s, d, c]) => {
        setSummary(s)
        setByDate(d)
        setCategories(c)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  const sales = summary.filter((e) => categoryId === 'all' || e.categoryId === categoryId)
  const total = sales.reduce((sum, e) => sum + Number(e._sum.total ?? 0), 0)

  // Ranking: by product, or summed by category
  const totals = new Map<string, number>()
  sales.forEach((e) => {
    const label =
      groupBy === 'product'
        ? e.itemName ?? e.name ?? 'Unnamed item'
        : categories.find((c) => c.id === e.categoryId)?.name ?? 'Uncategorized'
    totals.set(label, (totals.get(label) ?? 0) + Number(e._sum.total ?? 0))
  })
  const ranking = [...totals].sort((a, b) => b[1] - a[1])
  const top = ranking[0]

  // Trend: one point per day, oldest first
  const canFilterDates = categoryId === 'all' || byDate.some((e) => e.categoryId !== undefined)
  const days = new Map<string, number>()
  byDate
    .filter((e) => categoryId === 'all' || e.categoryId === categoryId)
    .forEach((e) => {
      const day = e.date.slice(0, 10)
      days.set(day, (days.get(day) ?? 0) + Number(e.total))
    })
  const trend = [...days]
    .map(([date, value]) => ({ date, total: value }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const latest = trend.at(-1)
  const previous = trend.at(-2)
  const change =
    latest && previous && previous.total > 0
      ? ((latest.total - previous.total) / previous.total) * 100
      : null

  // Category share, largest first; anything past the fifth becomes "Other"
  const byCategory = new Map<string, number>()
  sales.forEach((e) => {
    const name = categories.find((c) => c.id === e.categoryId)?.name ?? 'Uncategorized'
    byCategory.set(name, (byCategory.get(name) ?? 0) + Number(e._sum.total ?? 0))
  })
  const sorted = [...byCategory].sort((a, b) => b[1] - a[1])
  const slices = sorted.slice(0, 5).map(([name, value]) => ({ name, value }))
  const rest = sorted.slice(5).reduce((sum, [, value]) => sum + value, 0)
  if (rest > 0) slices.push({ name: 'Other', value: rest })

  const running = trend.map((d, i) => ({
    date: d.date,
    total: trend.slice(0, i + 1).reduce((sum, x) => sum + x.total, 0),
  }))

  const weekdays = WEEKDAYS.map((day, i) => ({
    day,
    total: trend
      .filter((d) => (new Date(d.date).getUTCDay() + 6) % 7 === i)
      .reduce((sum, d) => sum + d.total, 0),
  }))
  const bestDay = Math.max(...weekdays.map((d) => d.total))

  const panel = 'rounded-xl border border-zinc-800 bg-zinc-900/40 p-5'
  const control =
    'rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-500'

  return (
    <main className="min-h-screen bg-[#0a0a0a] p-6 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 text-3xl font-bold tracking-tight text-white">Earnings</h1>
            <p className="text-sm text-zinc-500">See what sells and how revenue is moving</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Category"
              value={categoryId}
              onChange={(e) =>
                setCategoryId(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className={control}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              aria-label="Group by"
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as 'product' | 'category')}
              className={control}
            >
              <option value="product">By product</option>
              <option value="category">By category</option>
            </select>
          </div>
        </header>

        {status === 'loading' && <p className="text-sm text-zinc-500">Loading sales…</p>}
        {status === 'error' && (
          <p className="rounded-lg border border-red-900/50 bg-red-950/30 p-3 text-sm text-red-400">
            Couldn’t load your sales. Refresh the page to try again.
          </p>
        )}

        {status === 'ready' && (
          <>
            <section className="grid gap-4 md:grid-cols-3">
              <div className={panel}>
                <p className="text-sm text-zinc-500">Total revenue</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">{euro.format(total)}</p>
              </div>
              <div className={panel}>
                <p className="text-sm text-zinc-500">Latest sales day</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  {canFilterDates && latest ? euro.format(latest.total) : '—'}
                </p>
                {canFilterDates && change !== null && (
                  <p className={`mt-1 text-sm ${change > 0 ? 'text-emerald-400' : change < 0 ? 'text-red-400' : 'text-zinc-500'}`}>
                    {change > 0 ? '▲' : change < 0 ? '▼' : '='} {Math.abs(change).toFixed(0)}% vs previous sales day
                  </p>
                )}
              </div>
              <div className={panel}>
                <p className="text-sm text-zinc-500">Best seller by revenue</p>
                <p className="mt-2 truncate text-3xl font-bold text-emerald-400">{top?.[0] ?? '—'}</p>
                {top && total > 0 && (
                  <p className="mt-1 text-sm text-zinc-500">
                    {euro.format(top[1])}, {((top[1] / total) * 100).toFixed(0)}% of revenue
                  </p>
                )}
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-5">
              <div className={`${panel} lg:col-span-3`}>
                <h2 className="mb-4 font-semibold">Revenue over time</h2>
                {!canFilterDates || trend.length === 0 ? (
                  <p className="py-20 text-center text-sm text-zinc-500">
                    {canFilterDates ? 'No sales yet. Record a sale on the Inventory page.' : 'Daily data can’t be filtered by category yet.'}
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={trend}>
                      <CartesianGrid stroke="#27272a" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={shortDate} stroke="#71717a" fontSize={12} tickLine={false} />
                      <YAxis tickFormatter={(v) => compactEuro.format(v)} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
                        labelFormatter={(label) => shortDate(String(label))}
                        formatter={(v) => [euro.format(Number(v)), 'Revenue']}
                      />
                      <Area type="monotone" dataKey="total" stroke="#e4e4e7" strokeWidth={2} fill="#e4e4e7" fillOpacity={0.08} dot={{ r: 3 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className={`${panel} lg:col-span-2`}>
                <h2 className="mb-4 font-semibold">
                  Top {groupBy === 'product' ? 'products' : 'categories'}
                </h2>
                {ranking.length === 0 && <p className="text-sm text-zinc-500">No sales to show.</p>}
                <ul className="space-y-4">
                  {ranking.slice(0, 8).map(([label, value], i) => {
                    const share = total > 0 ? (value / total) * 100 : 0
                    return (
                      <li key={label}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <span className="truncate">{label}</span>
                          <span className="shrink-0 tabular-nums text-zinc-400">
                            {euro.format(value)} ({share.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-800">
                          <div
                            className={`h-2 rounded-full ${i === 0 ? 'bg-emerald-400' : 'bg-zinc-500'}`}
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-3">
              <div className={panel}>
                <h2 className="mb-4 font-semibold">Revenue by category</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={slices} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} stroke="#0a0a0a">
                      {slices.map((s, i) => (
                        <Cell key={s.name} fill={SLICES[i]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tip} itemStyle={{ color: '#f4f4f5' }} formatter={(v) => euro.format(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
                <ul className="mt-3 space-y-1 text-sm">
                  {slices.map((s, i) => (
                    <li key={s.name} className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: SLICES[i] }} />
                      <span className="flex-1 truncate">{s.name}</span>
                      <span className="text-zinc-400">{total > 0 ? ((s.value / total) * 100).toFixed(0) : 0}%</span>
                    </li>
                  ))}
                </ul>
              </div>

              {canFilterDates && trend.length > 0 && (
                <>
                  <div className={panel}>
                    <h2 className="mb-4 font-semibold">Running total</h2>
                    <ResponsiveContainer width="100%" height={260}>
                      <AreaChart data={running}>
                        <XAxis dataKey="date" tickFormatter={shortDate} stroke="#71717a" fontSize={12} tickLine={false} />
                        <YAxis tickFormatter={(v) => compactEuro.format(v)} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={tip} labelFormatter={(l) => shortDate(String(l))} formatter={(v) => [euro.format(Number(v)), 'Total so far']} />
                        <Area type="monotone" dataKey="total" stroke="#e4e4e7" strokeWidth={2} fill="#e4e4e7" fillOpacity={0.08} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className={panel}>
                    <h2 className="mb-4 font-semibold">Revenue by weekday</h2>
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={weekdays}>
                        <CartesianGrid stroke="#27272a" vertical={false} />
                        <XAxis dataKey="day" stroke="#71717a" fontSize={12} tickLine={false} />
                        <YAxis tickFormatter={(v) => compactEuro.format(v)} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={tip} cursor={{ fill: '#27272a' }} formatter={(v) => [euro.format(Number(v)), 'Revenue']} />
                        <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                          {weekdays.map((d) => (
                            <Cell key={d.day} fill={d.total === bestDay && bestDay > 0 ? '#34d399' : '#71717a'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}