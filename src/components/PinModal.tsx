import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Lock, X} from 'lucide-react';

interface PinModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const DEMO_PIN = '1234';

export function PinModal({open, onClose, onSuccess}: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setPin('');
    setError('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === DEMO_PIN) {
      setError('');
      onSuccess();
    } else {
      setError('Incorrect staff PIN. Use demo PIN 1234.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#132A1E]/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.94, y: 24}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.95, y: 16}}
            transition={{type: 'spring', stiffness: 360, damping: 28}}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-t-2xl border border-[#1B3B2B]/15 bg-[#F8F5F0] p-5 text-[#1B3B2B] shadow-2xl sm:rounded-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PIN prompt"
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full text-[#1B3B2B]/70 hover:bg-[#1B3B2B]/10 hover:text-[#1B3B2B]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B3B2B] text-[#E5A271]">
              <Lock className="h-5 w-5" />
            </div>

            <h3 id="pin-modal-title" className="mt-4 font-serif text-2xl font-semibold">
              Amahle Staff Portal
            </h3>
            <p className="mt-1.5 text-sm text-[#1B3B2B]/75">
              Enter your staff PIN to manage tours, verify deposits, and export passenger manifests.{' '}
              <span className="font-semibold text-[#C86D3B]">Demo PIN: 1234</span>
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="staff-pin-input"
                  className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/75"
                >
                  4-Digit Staff PIN
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="staff-pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      setError('');
                    }}
                    placeholder="••••"
                    autoFocus
                    className="h-11 min-w-0 flex-1 rounded-lg border border-[#1B3B2B]/20 bg-white px-4 text-base font-semibold tracking-widest text-[#1B3B2B] tabular-nums focus:border-[#C86D3B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPin(DEMO_PIN);
                      setError('');
                    }}
                    className="h-11 shrink-0 rounded-lg border border-[#1B3B2B]/20 bg-white px-4 text-xs font-semibold whitespace-nowrap text-[#1B3B2B] hover:bg-[#EDE7DD]"
                  >
                    Fill 1234
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#C86D3B]/35 bg-[#C86D3B]/10 px-3 py-2 text-xs font-medium text-[#9A491E]"
                >
                  {error}
                </p>
              )}

              <motion.button
                type="submit"
                whileHover={{scale: 1.015}}
                whileTap={{scale: 0.98}}
                className="min-h-[46px] w-full rounded-lg bg-[#1B3B2B] px-5 py-3 text-sm font-semibold text-[#F8F5F0] transition-colors hover:bg-[#132A1E]"
              >
                Unlock Admin Portal
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
