'use client'

import Link from 'next/link'
import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Package, TrendingUp, User, Settings, LogOut, LayoutDashboard } from 'lucide-react'
import { usePathname } from 'next/navigation'

export default function Navbar() {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  // Close dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/inventory', label: 'Inventory', icon: Package },
    { href: '/earnings', label: 'Earnings', icon: TrendingUp },
  ]

  const isActive = (href: string) => pathname === href

    return (
    <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-zinc-800/50">

      <nav className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        <Link 
          href="/dashboard" 
          className="text-xl font-bold text-white tracking-tight flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <Package className="w-5 h-5 text-blue-500" />
          Smart Stock Manager
        </Link>

        <div className="flex items-center gap-2">
          {navLinks.map((link) => {
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive(link.href)
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden md:inline">{link.label}</span>
              </Link>
            )
          })}

          {/* Profile Dropdown */}
          <div className="relative ml-4" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(prev => !prev)}
              className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center cursor-pointer hover:bg-zinc-700 transition-all border border-zinc-700"
            >
              <User className="w-4 h-4 text-zinc-300" />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-2 w-48 bg-zinc-900 rounded-xl shadow-2xl border border-zinc-800 z-50 overflow-hidden"
                >
                  <Link
                    href="/profile"
                    className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 transition-all"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <Settings className="w-4 h-4" />
                    <span>Profile Settings</span>
                  </Link>
                  <div className="h-px bg-zinc-800" />
                  <button
                    onClick={async () => {
                      setDropdownOpen(false);
                      try {
                        const res = await fetch('/api/auth/logout');
                                                if (res.ok) {
                          window.location.href = "/";
                        } else {
                          alert("Logout failed.");
                        }
                      } catch (error) {
                        console.error("Logout error:", error);
                        alert("An error occurred during logout.");
                      }
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-900/20 transition-all text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>
    </header>
  )

}
