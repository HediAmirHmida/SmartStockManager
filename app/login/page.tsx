'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, User, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'

const EMPTY = { name: '', email: '', password: '', confirm: '' }
type Field = keyof typeof EMPTY

export default function LoginSignup() {
  const router = useRouter()
  const [isLogin, setIsLogin] = useState(true)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  const validate = () => {
    const found: Partial<Record<Field, string>> = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) found.email = 'Enter a valid email address'
    if (!values.password) found.password = 'Enter your password'
    if (!isLogin) {
      if (values.name.trim().length < 2) found.name = 'Enter at least 2 characters'
      if (values.password.length < 6) found.password = 'Use at least 6 characters'
      if (values.confirm !== values.password) found.confirm = 'Passwords don’t match'
    }
    return found
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    setMessage(null)
    if (Object.keys(found).length > 0) return

    setIsLoading(true)
    const email = values.email.trim()
    const { password } = values
    try {
      const res = await fetch(`/api/auth/${isLogin ? 'login' : 'signup'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isLogin ? { email, password, rememberMe } : { email, password, name: values.name.trim() }
        ),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || (isLogin ? 'Sign in failed' : 'Sign up failed'))

      if (isLogin) {
        router.push('/dashboard')
        return // keep the spinner until the dashboard opens
      }
      setIsLogin(true)
      setValues({ ...EMPTY, email }) // keep the email so signing in is quicker
      setShowPassword(false)
      setMessage({ text: 'Account created. Sign in to continue.', ok: true })
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Something went wrong', ok: false })
    }
    setIsLoading(false)
  }

  const switchMode = () => {
    setIsLogin(!isLogin)
    setValues(EMPTY)
    setErrors({})
    setMessage(null)
    setShowPassword(false)
  }

  // Called as a function, not used as <Component />, so inputs keep focus while typing
  const input = (key: Field, label: string, Icon: typeof User, type: string, autoComplete: string) => (
    <div>
      <label htmlFor={key} className="mb-2 block text-sm font-medium text-zinc-300">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          id={key}
          type={type === 'password' && showPassword ? 'text' : type}
          autoComplete={autoComplete}
          value={values[key]}
          aria-invalid={!!errors[key]}
          onChange={(e) => {
            setValues({ ...values, [key]: e.target.value })
            setErrors({ ...errors, [key]: undefined })
          }}
          className={`w-full rounded-lg border bg-zinc-950 py-3 pl-10 pr-11 text-base text-white focus:outline-none focus:ring-2 focus:ring-zinc-500 ${errors[key] ? 'border-red-500' : 'border-zinc-800'}`}
        />
        {type === 'password' && (
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {errors[key] && <p className="mt-1.5 text-sm text-red-400">{errors[key]}</p>}
    </div>
  )

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4 py-20 text-white">
      <Link href="/" className="absolute left-6 top-6 flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="mb-3 text-4xl font-bold tracking-tight sm:text-5xl">StockManager</h1>
          <p className="text-base text-zinc-400">{isLogin ? 'Sign in to your account' : 'Create your account'}</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
          <form noValidate onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && input('name', 'Full name', User, 'text', 'name')}
            {input('email', 'Email', Mail, 'email', 'email')}
            {input('password', 'Password', Lock, 'password', isLogin ? 'current-password' : 'new-password')}
            {!isLogin && input('confirm', 'Confirm password', Lock, 'password', 'new-password')}

            {isLogin && (
              <label className="flex items-center gap-2 text-sm text-zinc-400">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 accent-zinc-100" />
                Keep me signed in
              </label>
            )}

            {message && (
              <div role="alert" className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${message.ok ? 'border-emerald-900 bg-emerald-950/40 text-emerald-400' : 'border-red-900 bg-red-950/40 text-red-400'}`}>
                {message.ok ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                {message.text}
              </div>
            )}

            <button
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-100 py-3 font-semibold text-black hover:bg-white disabled:opacity-60"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <button type="button" onClick={switchMode} disabled={isLoading} className="mt-6 w-full text-sm text-zinc-400 hover:text-white">
            {isLogin ? 'Don’t have an account? Sign up' : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    </main>
  )
}