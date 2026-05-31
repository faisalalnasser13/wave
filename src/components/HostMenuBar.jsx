import { useState } from 'react'
import { resetToLobby } from '../lib/game'
import { Button } from './ui'

export default function HostMenuBar({
  code,
  room,
  userId,
  onError,
  endLabel = 'إنهاء اللعبة',
  confirmMessage = 'إنهاء اللعبة وإرسال الجميع لاختيار الفرق؟',
}) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  function closeMenu() {
    setOpen(false)
    setConfirming(false)
  }

  async function handleEndGame() {
    setBusy(true)
    try {
      await resetToLobby(code, userId, room)
      closeMenu()
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <nav className="relative rounded-xl border border-violet-200 bg-violet-50">
      <button
        type="button"
        className="flex min-h-12 w-full items-center justify-between px-4 text-base font-semibold text-violet-900"
        onClick={() => {
          setOpen((v) => !v)
          setConfirming(false)
        }}
        aria-expanded={open}
      >
        <span>قائمة المضيف</span>
        <span className="text-violet-600">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="border-t border-violet-200 p-3">
          {!confirming ? (
            <button
              type="button"
              className="min-h-12 w-full rounded-lg px-3 text-right text-base font-medium text-red-700 transition hover:bg-red-50"
              onClick={() => setConfirming(true)}
            >
              {endLabel}
            </button>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-center text-sm text-neutral-700">{confirmMessage}</p>
              <Button
                className="!min-h-12 !bg-red-600 hover:!bg-red-700"
                onClick={handleEndGame}
                disabled={busy}
              >
                {busy ? 'جاري الإنهاء…' : 'نعم، متابعة'}
              </Button>
              <Button variant="secondary" className="!min-h-12" onClick={() => setConfirming(false)} disabled={busy}>
                إلغاء
              </Button>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
