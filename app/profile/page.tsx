'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

type Message = { text: string; ok: boolean } | null

const field =
  'mt-2 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:text-zinc-500'
const button =
  'rounded-lg bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-black hover:bg-white disabled:opacity-50'
const panel = 'space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/40 p-6'

export default function ProfilePage() {
  const [name, setName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/user/profile', { cache: 'no-store' })
        if (!res.ok) throw new Error()
        const data = await res.json()
        setName(data.name ?? '')
        setSavedName(data.name ?? '')
        setEmail(data.email ?? '')
        setStatus('ready')
      } catch {
        setStatus('error')
      }
    }
    load()
  }, [])

  const update = async (body: { name: string; password?: string }, success: string) => {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Couldn’t save your changes')
      setName(body.name)
      setSavedName(body.name)
      setPassword('')
      setConfirm('')
      setMessage({ text: success, ok: true })
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Couldn’t save your changes', ok: false })
    } finally {
      setSaving(false)
    }
  }

  const saveName = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setMessage({ text: 'Enter your name', ok: false })
    update({ name: name.trim() }, 'Name saved')
  }

  const savePassword = (e: FormEvent) => {
    e.preventDefault()
    if (password.length < 6) return setMessage({ text: 'Use at least 6 characters', ok: false })
    if (password !== confirm) return setMessage({ text: 'Passwords don’t match', ok: false })
    update({ name: savedName, password }, 'Password changed')
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] p-6 text-zinc-100">
      <div className="mx-auto max-w-xl space-y-6">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <h1 className="text-4xl font-bold tracking-tight text-white">Profile</h1>

        {status === 'loading' && <p className="text-zinc-500">Loading your profile…</p>}
        {status === 'error' && <p className="text-red-400">Couldn’t load your profile. Refresh to try again.</p>}

        {message && (
          <p role="status" className={`rounded-lg border p-3 text-sm ${message.ok ? 'border-emerald-900 bg-emerald-950/40 text-emerald-400' : 'border-red-900 bg-red-950/40 text-red-400'}`}>
            {message.text}
          </p>
        )}

        {status === 'ready' && (
          <>
            <form onSubmit={saveName} className={panel}>
              <h2 className="text-lg font-semibold">Your details</h2>
              <label className="block text-sm text-zinc-400">
                Name
                <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
              </label>
              <label className="block text-sm text-zinc-400">
                Email (can’t be changed)
                <input type="email" disabled value={email} className={field} />
              </label>
              <button className={button} disabled={saving || name.trim() === savedName}>Save name</button>
            </form>

            <form noValidate onSubmit={savePassword} className={panel}>
              <h2 className="text-lg font-semibold">Change password</h2>
              <label className="block text-sm text-zinc-400">
                New password
                <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
              </label>
              <label className="block text-sm text-zinc-400">
                Confirm new password
                <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
              </label>
              <button className={button} disabled={saving || !password || !confirm}>Change password</button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}