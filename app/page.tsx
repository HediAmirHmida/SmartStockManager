'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Box, Loader2 } from 'lucide-react'

const STEPS = [
  { title: 'Add your stock', text: 'Create categories, then add products with a quantity, description and picture.' },
  { title: 'Record each sale', text: 'Enter how many you sold and the price. Stock goes down automatically.' },
  { title: 'Act on what you learn', text: 'See what to reorder, what earns the most and when you sell best.' },
]

const FEATURES = [
  { title: 'Inventory', color: 'border-t-zinc-400', text: 'Search your products, filter for low stock and update items without digging through spreadsheets.' },
  { title: 'Restock predictions', color: 'border-t-amber-400', text: 'Your daily sales rate estimates how many days each product has left and how many units to order.' },
  { title: 'Earnings', color: 'border-t-emerald-400', text: 'Charts show revenue over time, your best sellers, top categories and strongest weekdays.' },
]

const CHAT = [
  { you: true, text: 'What should I reorder first?' },
  { you: false, text: 'Paper cups. You have 6 left and sell about 4 a day, so they run out in under 2 days.' },
  { you: true, text: 'What earned the most?' },
  { you: false, text: 'Espresso beans are your top product by revenue.' },
]

const signUp =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-100 px-6 py-3 font-semibold text-black hover:bg-white'

export default function Home() {
  const [demoState, setDemoState] = useState<'idle' | 'loading' | 'error'>('idle')

  const openDemo = async () => {
    setDemoState('loading')
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' })
      if (!res.ok) throw new Error()
      window.location.href = '/dashboard'
    } catch {
      setDemoState('error')
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100">
      <nav className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <span className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <Box className="h-6 w-6" /> StockManager
        </span>
        <Link href="/login" className="text-sm font-medium text-zinc-400 hover:text-white">Sign in</Link>
      </nav>

      <main className="mx-auto max-w-6xl px-6">
        <section className="py-20 text-center lg:py-28">
          <div className="mx-auto max-w-3xl">
            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-7xl">
              Know what to reorder before the shelf is empty.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-zinc-400">
              StockManager helps small businesses avoid empty shelves and understand what sells, with restock predictions and an AI assistant that knows your inventory.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/login?mode=signup" className={signUp}>
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                onClick={openDemo}
                disabled={demoState === 'loading'}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 px-6 py-3 font-semibold hover:bg-zinc-900 disabled:opacity-60"
              >
                {demoState === 'loading' && <Loader2 className="h-4 w-4 animate-spin" />}
                Explore the app directly without an account
              </button>
            </div>
            {demoState === 'error' && (
              <p role="alert" className="mt-3 text-sm text-red-400">The demo didn’t open. Please try again.</p>
            )}
          </div>

        </section>

        <section className="grid items-center gap-10 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-6 md:p-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ask your inventory a question.</h2>
            <p className="mt-4 text-lg text-zinc-400">
              The built-in assistant, powered by Gemini, uses your inventory data as context. Ask about stock levels, sales or what’s running low, in plain words.
            </p>
          </div>
          <div aria-label="Example conversation" className="space-y-3">
            <p className="text-sm text-zinc-500">Example conversation</p>
            {CHAT.map((m) => (
              <p key={m.text} className={`w-fit max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.you ? 'ml-auto bg-zinc-100 text-black' : 'bg-zinc-800'}`}>
                {m.text}
              </p>
            ))}
          </div>
        </section>

        <section className="grid gap-4 py-20 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className={`rounded-xl border border-t-4 border-zinc-800 p-6 ${f.color}`}>
              <h2 className="mb-3 text-xl font-semibold">{f.title}</h2>
              <p className="text-zinc-400">{f.text}</p>
            </div>
          ))}
        </section>

        <section className="border-t border-zinc-800 pt-16">
          <h2 className="mb-10 text-3xl font-bold tracking-tight">How it works</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 font-bold text-black">{i + 1}</span>
                <h3 className="mb-2 text-lg font-semibold">{step.title}</h3>
                <p className="text-zinc-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="py-20 text-center">
          <h2 className="mb-6 text-3xl font-bold tracking-tight">Start with your first category.</h2>
          <Link href="/login?mode=signup" className={signUp}>Create free account</Link>
        </section>
      </main>

      <footer className="py-8 text-center text-sm text-zinc-500">© {new Date().getFullYear()} StockManager</footer>
    </div>
  )
}