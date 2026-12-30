'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Plus, Trash2, Edit2, Package } from 'lucide-react'

interface Item {
  id: number
  name: string
  description: string
  quantity: number
  imageUrl: string
  categoryId: number
}

interface Category {
  id: number
  name: string
  items: Item[]
}

type Draft = Omit<Item, 'quantity'> & { quantity: string }
type Run = (action: () => Promise<void>, success: string) => Promise<boolean>

const LOW_STOCK = 5
const EMPTY: Draft = { id: 0, name: '', description: '', quantity: '', imageUrl: '', categoryId: 0 }

const field =
  'w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500'
const primary =
  'rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-black hover:bg-white disabled:opacity-50'
const secondary = 'rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium hover:bg-zinc-700'

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Something went wrong. Please try again.')
  }
}

export default function InventoryPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')
  const [query, setQuery] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [newCategory, setNewCategory] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/category', { cache: 'no-store' })
      if (!res.ok) throw new Error()
      setCategories(await res.json())
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [message])

  // Every change goes through here, so success only shows when the server agrees
  const run: Run = async (action, success) => {
    setBusy(true)
    try {
      await action()
      await load()
      setMessage({ text: success, ok: true })
      return true
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Request failed', ok: false })
      return false
    } finally {
      setBusy(false)
    }
  }

  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    const name = newCategory.trim()
    if (!name) return
    if (await run(() => send('/api/category', 'POST', { name }), 'Category added')) setNewCategory('')
  }

  const saveItem = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft) return
    const { id, ...data } = { ...draft, name: draft.name.trim(), quantity: Number(draft.quantity) }
    const saved = await run(
      () => (id ? send(`/api/item/${id}`, 'PUT', { id, ...data }) : send('/api/item', 'POST', data)),
      id ? 'Item updated' : 'Item added'
    )
    if (saved) setDraft(null)
  }

  const items = categories.flatMap((c) => c.items)
  const lowCount = items.filter((i) => i.quantity < LOW_STOCK).length
  const filtering = query.trim() !== '' || lowOnly
  const visible = categories
    .map((c) => ({
      ...c,
      items: c.items.filter(
        (i) =>
          `${i.name} ${i.description ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()) &&
          (!lowOnly || i.quantity < LOW_STOCK)
      ),
    }))
    .filter((c) => !filtering || c.items.length > 0)

  return (
    <main className="min-h-screen bg-[#0a0a0a] p-6 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 text-3xl font-bold tracking-tight text-white">Inventory</h1>
            <p className="text-sm text-zinc-500">
              {items.length} products, {items.reduce((sum, i) => sum + i.quantity, 0)} units in stock
            </p>
          </div>
          <button
            className={`${primary} flex items-center gap-2`}
            disabled={categories.length === 0}
            onClick={() => setDraft({ ...EMPTY })}
          >
            <Plus className="h-4 w-4" /> Add item
          </button>
        </header>

        <div className="flex flex-wrap gap-3">
          <input aria-label="Search items" placeholder="Search items" value={query}
            onChange={(e) => setQuery(e.target.value)} className={`${field} max-w-xs`} />
          <button
            aria-pressed={lowOnly}
            onClick={() => setLowOnly(!lowOnly)}
            className={lowOnly ? 'rounded-lg bg-red-500/20 px-4 py-2 text-sm text-red-300' : secondary}
          >
            Low stock ({lowCount})
          </button>
          <form onSubmit={addCategory} className="ml-auto flex gap-2">
            <input aria-label="New category" placeholder="New category" value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)} className={field} />
            <button className={`${secondary} shrink-0`} disabled={busy}>Add category</button>
          </form>
        </div>

        {status === 'loading' && <p className="text-sm text-zinc-500">Loading inventory…</p>}
        {status === 'error' && <p className="text-sm text-red-400">Couldn’t load your inventory. Refresh to try again.</p>}
        {status === 'ready' && visible.length === 0 && (
          <p className="py-16 text-center text-sm text-zinc-500">
            {filtering ? 'No items match.' : 'Add a category to get started.'}
          </p>
        )}

        {visible.map((category) => (
          <section key={category.id}>
            <div className="mb-3 flex items-center justify-between border-b border-zinc-800 pb-2">
              <h2 className="text-lg font-semibold">
                {category.name} <span className="text-sm font-normal text-zinc-500">{category.items.length}</span>
              </h2>
              <button
                aria-label={`Delete category ${category.name}`}
                disabled={busy}
                className="p-2 text-zinc-500 hover:text-red-400"
                onClick={() => {
                  if (confirm(`Delete "${category.name}" and all its items?`))
                    run(() => send(`/api/category/${category.id}`, 'DELETE'), 'Category deleted')
                }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {category.items.length === 0 && <p className="text-sm text-zinc-500">No items yet.</p>}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {category.items.map((item) => (
                <ItemCard key={item.id} item={item} busy={busy} run={run}
                  onEdit={() => setDraft({ ...item, quantity: String(item.quantity) })} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
        >
          <form onSubmit={saveItem} className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h2 className="text-lg font-semibold">{draft.id ? 'Edit item' : 'Add item'}</h2>
            <input autoFocus required aria-label="Name" placeholder="Name" value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} />
            <input aria-label="Description" placeholder="Description" value={draft.description ?? ''}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={field} />
            <input required type="number" min="0" step="1" aria-label="Quantity" placeholder="Quantity" value={draft.quantity}
              onChange={(e) => setDraft({ ...draft, quantity: e.target.value })} className={field} />
            <input aria-label="Image URL" placeholder="Image URL" value={draft.imageUrl ?? ''}
              onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })} className={field} />
            <select required aria-label="Category" value={draft.categoryId || ''}
              onChange={(e) => setDraft({ ...draft, categoryId: Number(e.target.value) })} className={field}>
              <option value="" disabled>Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" className={secondary} onClick={() => setDraft(null)}>Cancel</button>
              <button className={primary} disabled={busy}>{draft.id ? 'Save changes' : 'Add item'}</button>
            </div>
          </form>
        </div>
      )}

      {message && (
        <div role="status" className={`fixed bottom-4 right-4 z-[60] rounded-lg border px-4 py-3 text-sm ${message.ok ? 'border-emerald-900 bg-emerald-950 text-emerald-300' : 'border-red-900 bg-red-950 text-red-300'}`}>
          {message.text}
        </div>
      )}
    </main>
  )
}

function ItemCard({ item, busy, run, onEdit }: { item: Item; busy: boolean; run: Run; onEdit: () => void }) {
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')

  const sell = async (e: FormEvent) => {
    e.preventDefault()
    const sale = { itemId: item.id, quantity: Number(quantity), price: Number(price) }
    if (await run(() => send('/api/sale', 'POST', sale), 'Sale recorded')) {
      setQuantity('')
      setPrice('')
    }
  }

  const stockColor =
    item.quantity === 0 ? 'text-red-400' : item.quantity < LOW_STOCK ? 'text-amber-400' : 'text-zinc-400'

  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="flex gap-3">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-800">
          <Package className="h-6 w-6 text-zinc-600" />
          {item.imageUrl && (
            <img key={item.imageUrl} src={item.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => (e.currentTarget.style.display = 'none')} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{item.name}</h3>
          <p className="truncate text-sm text-zinc-500">{item.description || 'No description'}</p>
          <p className={`text-sm ${stockColor}`}>
            {item.quantity === 0 ? 'Out of stock' : `${item.quantity} in stock`}
          </p>
        </div>
        <div className="flex flex-col">
          <button aria-label={`Edit ${item.name}`} onClick={onEdit} className="p-2 text-zinc-500 hover:text-white">
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            aria-label={`Delete ${item.name}`}
            disabled={busy}
            className="p-2 text-zinc-500 hover:text-red-400"
            onClick={() => {
              if (confirm(`Delete "${item.name}"?`)) run(() => send(`/api/item/${item.id}`, 'DELETE'), 'Item deleted')
            }}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <form onSubmit={sell} className="mt-3 flex gap-2 border-t border-zinc-800 pt-3">
        <input required type="number" min="1" max={item.quantity} step="1" aria-label="Quantity sold" placeholder="Qty"
          value={quantity} onChange={(e) => setQuantity(e.target.value)} className={field} />
        <input required type="number" min="0.01" step="0.01" aria-label="Price" placeholder="Price €"
          value={price} onChange={(e) => setPrice(e.target.value)} className={field} />
        <button className={`${secondary} shrink-0`} disabled={busy || item.quantity === 0}>Sell</button>
      </form>
    </article>
  )
}