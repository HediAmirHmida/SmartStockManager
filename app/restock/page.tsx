'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

interface LowStockItem {
  id: number
  name: string
  quantity: number
  category?: { name: string }
  reason?: string
}

interface Prediction {
  itemId: number
  itemName: string
  quantity: number
  dailyRate: string
  daysUntilOut: number | null
  estimatedRestockDate: string | null
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(url)
  return res.json()
}

const COLORS = { urgent: '#f87171', soon: '#fbbf24', ok: '#71717a' }
const LABELS = { urgent: 'Order now', soon: 'Order soon', ok: 'OK' }

export default function RestockPage() {
  const [lowStock, setLowStock] = useState<LowStockItem[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')
  const [coverDays, setCoverDays] = useState(30)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    Promise.all([
      getJson<LowStockItem[]>('/api/low-stock'),
      getJson<Prediction[]>('/api/restock-prediction'),
    ])
      .then(([l, p]) => {
        setLowStock(l)
        setPredictions(p)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  // One row per item, combining the alert and the prediction
  const ids = new Set([...lowStock.map((i) => i.id), ...predictions.map((p) => p.itemId)])
  const rows = [...ids]
    .map((id) => {
      const alert = lowStock.find((i) => i.id === id)
      const p = predictions.find((x) => x.itemId === id)
      const quantity = p?.quantity ?? alert?.quantity ?? 0
      const rate = Number(p?.dailyRate) || 0
      const days = quantity === 0 ? 0 : p?.daysUntilOut ?? null
      const level: keyof typeof COLORS =
        days !== null && days <= 3 ? 'urgent' : alert || (days !== null && days <= 7) ? 'soon' : 'ok'
      return {
        id,
        name: p?.itemName ?? alert?.name ?? 'Unnamed item',
        category: alert?.category?.name,
        quantity,
        rate,
        days,
        date: p?.estimatedRestockDate,
        level,
        order: rate > 0 ? Math.max(0, Math.ceil(rate * coverDays - quantity)) : null,
      }
    })
    .sort((a, b) => (a.days ?? Infinity) - (b.days ?? Infinity) || a.quantity - b.quantity)

  const chart = rows.filter((r) => r.days !== null).slice(0, 8)
  const toOrder = rows.filter((r) => r.level !== 'ok' && r.order)

  const copyList = async () => {
    try {
      await navigator.clipboard.writeText(toOrder.map((r) => `${r.name}: ${r.order}`).join('\n'))
      setCopied('Copied')
    } catch {
      setCopied('Couldn’t copy')
    }
    setTimeout(() => setCopied(''), 2000)
  }

  const panel = 'rounded-xl border border-zinc-800 bg-zinc-900/40 p-5'

  return (
    <main className="min-h-screen bg-[#0a0a0a] p-6 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 text-3xl font-bold tracking-tight text-white">Restock</h1>
            <p className="text-sm text-zinc-500">What to order, and how soon</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Stock to cover"
              value={coverDays}
              onChange={(e) => setCoverDays(Number(e.target.value))}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm"
            >
              {[14, 30, 60].map((d) => (
                <option key={d} value={d}>Order for {d} days</option>
              ))}
            </select>
            <button
              onClick={copyList}
              disabled={toOrder.length === 0}
              className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-black hover:bg-white disabled:opacity-50"
            >
              {copied || 'Copy order list'}
            </button>
          </div>
        </header>

        {status === 'loading' && <p className="text-sm text-zinc-500">Checking stock…</p>}
        {status === 'error' && <p className="text-sm text-red-400">Couldn’t load restock data. Refresh to try again.</p>}
        {status === 'ready' && rows.length === 0 && (
          <p className="py-16 text-center text-sm text-zinc-500">
            Nothing to restock yet. Predictions appear once you record sales.
          </p>
        )}

        {status === 'ready' && rows.length > 0 && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              {(['urgent', 'soon', 'ok'] as const).map((level) => (
                <div key={level} className={panel}>
                  <p className="text-sm text-zinc-500">{LABELS[level]}</p>
                  <p className="mt-2 text-3xl font-bold" style={{ color: level === 'ok' ? undefined : COLORS[level] }}>
                    {rows.filter((r) => r.level === level).length}
                  </p>
                </div>
              ))}
            </section>

            {chart.length > 0 && (
              <section className={panel}>
                <h2 className="mb-4 font-semibold">Days of stock left</h2>
                <ResponsiveContainer width="100%" height={chart.length * 36 + 30}>
                  <BarChart data={chart} layout="vertical">
                    <XAxis type="number" stroke="#71717a" fontSize={12} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={130} stroke="#a1a1aa" fontSize={12} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: '#27272a' }}
                      contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
                      formatter={(v) => [`${v} days`, 'Stock left']}
                    />
                    <Bar dataKey="days" radius={[0, 4, 4, 0]} minPointSize={3}>
                      {chart.map((r) => (
                        <Cell key={r.id} fill={COLORS[r.level]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </section>
            )}

            <section className={`${panel} overflow-x-auto`}>
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-zinc-500">
                  <tr>
                    {['Item', 'Status', 'In stock', 'Sold per day', 'Days left', 'Restock date', 'Suggested order'].map((h) => (
                      <th key={h} className="pb-3 pr-4 font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-zinc-800">
                      <td className="py-3 pr-4">
                        {r.name}
                        {r.category && <span className="block text-xs text-zinc-500">{r.category}</span>}
                      </td>
                      <td className="pr-4" style={{ color: COLORS[r.level] }}>{LABELS[r.level]}</td>
                      <td className="pr-4">{r.quantity}</td>
                      <td className="pr-4">{r.rate || '—'}</td>
                      <td className="pr-4">{r.days ?? '—'}</td>
                      <td className="pr-4">{r.date ?? '—'}</td>
                      <td className="font-semibold">{r.order ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </main>
  )
}