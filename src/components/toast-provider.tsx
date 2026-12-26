'use client'

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'

type ToastTone = 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void
  pushToast: (message: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => undefined,
  pushToast: () => undefined,
})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, message, tone }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3500)
  }, [])

  const dismiss = (id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }

  return (
    <ToastContext.Provider value={{ notify, pushToast: notify }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="lo-elevated pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs shadow-2xl"
            style={{
              borderColor:
                toast.tone === 'error'
                  ? 'var(--lo-coral)'
                  : 'var(--lo-sage)',
            }}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--lo-coral)]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--lo-sage)]" />
            )}
            <span className="flex-1 text-[var(--lo-text)]">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
