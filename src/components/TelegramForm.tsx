import { forwardRef, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Mail, Send, Skull, User, X } from "lucide-react";
import { isTelegramConfigured, sendLead } from "../lib/telegram";
import { insertLead } from "../lib/api";

type Status = "idle" | "sending" | "ok" | "error";

type FieldProps = {
  Icon: typeof User;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
};

const Field = forwardRef<HTMLInputElement, FieldProps>(
  ({ Icon, label, value, onChange, placeholder, disabled }, ref) => (
    <label className="flex flex-col gap-1.5">
      <span className="font-slab text-[11px] uppercase tracking-[0.28em] text-leather-700">
        {label}
      </span>
      <div className="flex items-center gap-2 rounded-lg border-2 border-leather-500/50 bg-[#faf3e4] px-3 py-2 focus-within:border-leather-700">
        <Icon className="h-4 w-4 text-leather-600" />
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 bg-transparent font-body text-sm text-leather-900 placeholder:text-leather-500/70 focus:outline-none disabled:opacity-70"
        />
      </div>
    </label>
  ),
);
Field.displayName = "TelegramField";

export function TelegramFormModal({
  open,
  onClose,
  source = "cta",
  onResult,
}: {
  open: boolean;
  onClose: () => void;
  source?: string;
  onResult?: (ok: boolean, message: string) => void;
}) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const firstRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setStatus("idle");
    setError(null);
    const t = setTimeout(() => firstRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !contact.trim()) return;
    setStatus("sending");
    setError(null);
    try {
      await sendLead({
        name: name.trim(),
        contact: contact.trim(),
        message: message.trim() || undefined,
        source,
      });
      void insertLead({
        name: name.trim(),
        contact: contact.trim(),
        message: message.trim() || undefined,
        source,
      });
      setStatus("ok");
      onResult?.(true, "Голубь улетел. Мы напишем в ответ.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Голубь сбился с пути.";
      setError(msg);
      setStatus("error");
      onResult?.(false, msg);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
          <button
            aria-label="Закрыть"
            onClick={onClose}
            className="absolute inset-0 bg-leather-950/80 backdrop-blur-sm"
          />
          <motion.form
            onSubmit={onSubmit}
            initial={{ scale: 0.9, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
            className="relative z-10 w-full max-w-md"
          >
            <div className="relative overflow-hidden rounded-2xl border-2 border-leather-500/60 bg-[linear-gradient(180deg,#f3dfa8,#e7ca84)] p-6 text-leather-900 shadow-[0_40px_90px_-20px_rgba(0,0,0,0.8)]">
              {/* torn paper edges */}
              <div
                aria-hidden
                className="pointer-events-none absolute -top-3 left-0 right-0 h-3"
                style={{
                  background:
                    "radial-gradient(circle at 10px 0, #f3dfa8 6px, transparent 7px) repeat-x",
                  backgroundSize: "20px 12px",
                }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-3 left-0 right-0 h-3"
                style={{
                  background:
                    "radial-gradient(circle at 10px 12px, #e7ca84 6px, transparent 7px) repeat-x",
                  backgroundSize: "20px 12px",
                }}
              />

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="absolute right-3 top-3 rounded-full p-1.5 text-leather-800 hover:bg-leather-900/10"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-1 font-slab text-[10px] uppercase tracking-[0.4em] text-leather-600">
                Телеграмма · срочно
              </div>
              <h3 className="font-slab text-2xl leading-tight">
                Подать заявку в банду
              </h3>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-leather-600">
                отправим прямо в Telegram оператору
              </p>

              <div className="mt-5 flex flex-col gap-3">
                <Field
                  ref={firstRef}
                  Icon={User}
                  label="Имя / позывной"
                  value={name}
                  onChange={setName}
                  placeholder="Клинт"
                  disabled={status === "sending" || status === "ok"}
                />
                <Field
                  Icon={Mail}
                  label="Telegram / e-mail / телефон"
                  value={contact}
                  onChange={setContact}
                  placeholder="@username или почта"
                  disabled={status === "sending" || status === "ok"}
                />
                <label className="flex flex-col gap-1.5">
                  <span className="font-slab text-[11px] uppercase tracking-[0.28em] text-leather-700">
                    Послание (необязательно)
                  </span>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    disabled={status === "sending" || status === "ok"}
                    placeholder="Хочу научиться приручать ИИ…"
                    className="resize-none rounded-lg border-2 border-leather-500/50 bg-[#faf3e4] px-3 py-2 font-body text-sm text-leather-900 placeholder:text-leather-500/70 focus:border-leather-700 focus:outline-none"
                  />
                </label>
              </div>

              {!isTelegramConfigured() && (
                <div className="mt-4 rounded-md border border-leather-500/40 bg-leather-900/5 p-3 font-mono text-[10px] leading-relaxed text-leather-700">
                  ⚠︎ Telegram-бот ещё не настроен: добавь
                  <code className="mx-1 rounded bg-leather-900/10 px-1">
                    VITE_TELEGRAM_BOT_TOKEN
                  </code>
                  и
                  <code className="mx-1 rounded bg-leather-900/10 px-1">
                    VITE_TELEGRAM_CHAT_ID
                  </code>
                  в .env.local — тогда голубь полетит по-настоящему.
                </div>
              )}

              {error && status === "error" && (
                <div className="mt-4 flex items-start gap-2 rounded-md border border-[#7a1d0f] bg-[#fce6cf] p-3 font-mono text-[11px] text-[#7a1d0f]">
                  <Skull className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  status === "sending" ||
                  status === "ok" ||
                  !name.trim() ||
                  !contact.trim()
                }
                className={[
                  "mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 font-slab text-sm uppercase tracking-[0.3em] transition-all",
                  status === "ok"
                    ? "bg-gradient-to-r from-[#3f6b34] via-[#5a8a45] to-[#3f6b34] text-sand-50 shadow-[0_0_24px_-4px_rgba(90,138,69,0.7)]"
                    : "btn-hot text-leather-900 shadow-ember hover:-translate-y-0.5",
                  (status === "sending" || status === "ok") && "cursor-default",
                ].join(" ")}
              >
                {status === "sending" && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Отправляем голубя…
                  </>
                )}
                {status === "idle" && (
                  <>
                    <Send className="h-4 w-4" />
                    Отправить в Telegram
                  </>
                )}
                {status === "error" && (
                  <>
                    <Send className="h-4 w-4" />
                    Попробовать ещё раз
                  </>
                )}
                {status === "ok" && (
                  <>
                    <Check className="h-4 w-4" />
                    Отправлено почтовым голубем
                  </>
                )}
              </button>

              {status === "ok" && (
                <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-[0.28em] text-leather-700">
                  оператор увидит заявку в ближайшие минуты
                </p>
              )}
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
