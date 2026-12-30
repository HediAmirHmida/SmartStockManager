'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts'

interface Category { id: number; name: string; items: { id: number; quantity: number }[] }
interface LowStock { id: number; name: string; quantity: number }
interface Prediction { itemId: number; itemName: string; quantity: number; daysUntilOut: number | null }
interface Summary { itemName?: string; name?: string; _sum: { total: number | null } }
interface Day { date: string; total: number }
type Data = [Category[], LowStock[], Prediction[], Summary[], Day[]]

const URLS = ['/api/category', '/api/low-stock', '/api/restock-prediction', '/api/sale?type=summary', '/api/sale?type=by-date']
const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const shortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const panel = 'rounded-xl border border-zinc-800 bg-zinc-900/40 p-5'

export default function DashboardPage() {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all(
      URLS.map(async (url) => {
        const res = await fetch(url, { cache: 'no-store' })
        if (!res.ok) throw new Error(url)
        return res.json()
      })
    )
      .then((results) => setData(results as Data))
      .catch(() => setFailed(true))
  }, [])

  if (!data) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] p-6 text-zinc-500">
        {failed ? 'Couldn’t load your dashboard. Refresh to try again.' : 'Loading your dashboard…'}
      </main>
    )
  }

  const [categories, lowStock, predictions, summary, byDate] = data
  const items = categories.flatMap((c) => c.items)
  const revenue = summary.reduce((sum, e) => sum + Number(e._sum.total ?? 0), 0)

  // Same rules as the Restock page: 3 days or less is urgent, 7 or less is soon
  const ids = new Set([...lowStock.map((i) => i.id), ...predictions.map((p) => p.itemId)])
  const attention = [...ids]
    .map((id) => {
      const low = lowStock.find((i) => i.id === id)
      const p = predictions.find((x) => x.itemId === id)
      const quantity = p?.quantity ?? low?.quantity ?? 0
      const days = quantity === 0 ? 0 : p?.daysUntilOut ?? null
      return { id, name: p?.itemName ?? low?.name, quantity, days, low: !!low }
    })
    .filter((r) => r.low || (r.days !== null && r.days <= 7))
    .sort((a, b) => (a.days ?? Infinity) - (b.days ?? Infinity) || a.quantity - b.quantity)

  const days = new Map<string, number>()
  byDate.forEach((d) => {
    const key = d.date.slice(0, 10)
    days.set(key, (days.get(key) ?? 0) + Number(d.total))
  })
  const trend = [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, total]) => ({ date, total }))

  const best = [...summary].sort((a, b) => Number(b._sum.total ?? 0) - Number(a._sum.total ?? 0)).slice(0, 5)

  const stats = [
    { label: 'Products', value: items.length, note: `${categories.length} categories`, href: '/inventory' },
    { label: 'Units in stock', value: items.reduce((s, i) => s + i.quantity, 0), note: 'Across all products', href: '/inventory' },
    { label: 'Need attention', value: attention.length, note: 'Low or running out', href: '/restock', alert: attention.length > 0 },
    { label: 'Total revenue', value: euro.format(revenue), note: 'All time', href: '/earnings' },
  ]

  return (
    <main className="min-h-screen bg-[#0a0a0a] p-6 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header>
          <h1 className="mb-2 text-4xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-zinc-500">
            {items.length === 0
              ? 'Start by adding your products on the Inventory page.'
              : attention.length === 0 ? 'Your stock looks fine right now.' : `${attention.length} ${attention.length === 1 ? 'product needs' : 'products need'} your attention.`}
          </p>
        </header>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className={`${panel} group hover:border-zinc-600`}>
              <p className="flex items-center justify-between text-sm text-zinc-500">
                {s.label} <ArrowRight className="h-4 w-4 group-hover:text-white" />
              </p>
              <p className={`mt-2 text-2xl font-bold tabular-nums sm:text-3xl ${s.alert ? 'text-amber-400' : ''}`}>{s.value}</p>
              <p className="mt-1 text-sm text-zinc-500">{s.note}</p>
            </Link>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-5">
          <div className={`${panel} lg:col-span-3`}>
            <h2 className="mb-4 font-semibold">Revenue, last {trend.length} sales days</h2>
            {trend.length === 0 ? (
              <p className="py-16 text-center text-sm text-zinc-500">No sales recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trend}>
                  <XAxis dataKey="date" tickFormatter={shortDate} stroke="#71717a" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
                    labelFormatter={(l) => shortDate(String(l))}
                    formatter={(v) => [euro.format(Number(v)), 'Revenue']}
                  />
                  <Area type="monotone" dataKey="total" stroke="#34d399" strokeWidth={2} fill="#34d399" fillOpacity={0.1} dot={{ r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className={`${panel} lg:col-span-2`}>
            <h2 className="mb-4 font-semibold">Restock first</h2>
            {attention.length === 0 && <p className="text-sm text-zinc-500">Nothing to restock.</p>}
            <ul className="divide-y divide-zinc-800">
              {attention.slice(0, 5).map((r) => (
                <li key={r.id} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="truncate">{r.name}</span>
                  <span className={`shrink-0 ${r.days !== null && r.days <= 3 ? 'text-red-400' : 'text-amber-400'}`}>
                    {r.quantity === 0 ? 'Out of stock' : `${r.quantity} left${r.days !== null ? `, ${r.days} ${r.days === 1 ? 'day' : 'days'}` : ''}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {best.length > 0 && (
          <section className={panel}>
            <h2 className="mb-2 font-semibold">Best sellers by revenue</h2>
            <ol className="divide-y divide-zinc-800">
              {best.map((b, i) => (
                <li key={i} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="truncate">{b.itemName ?? b.name ?? 'Unnamed item'}</span>
                  <span className="tabular-nums text-zinc-400">{euro.format(Number(b._sum.total ?? 0))}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </main>
  )
}