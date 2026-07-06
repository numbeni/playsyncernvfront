import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, UserCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Account, AccountInput, AccountStatus } from "@/domain/accounts/types";
import type { Platform } from "@/domain/games/types";
import { platformLabel } from "@/domain/games/platform";

const OPEN_ANIMATION_MS = 520;
const CLOSE_ANIMATION_MS = 260;

interface Props {
  open: boolean;
  mode: "add" | "edit";
  gamePlatform: Platform;
  existingAccounts: Account[];
  initial?: Account;
  onSave: (data: AccountInput) => void;
  onClose: () => void;
}

/** Parse backup codes from a multiline / comma / pipe separated string. */
function parseBackupCodes(raw: string): string[] {
  return raw
    .split(/[\n,|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Allowed account platforms given game platform. */
function allowedPlatforms(gamePlatform: Platform): Platform[] {
  if (gamePlatform === "PS5_ONLY") return ["PS5_ONLY"];
  return ["PS5_ONLY", "PS4_AND_PS5"];
}

type FieldErrors = Partial<Record<"email" | "password" | "platform" | "duplicate", string>>;

export function AccountFormModal({
  open,
  mode,
  gamePlatform,
  existingAccounts,
  initial,
  onSave,
  onClose,
}: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [onlineId, setOnlineId] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [familyManagementEmail, setFamilyManagementEmail] = useState("");
  const [backupCodesText, setBackupCodesText] = useState("");
  const [platform, setPlatform] = useState<Platform>(gamePlatform);
  const [status, setStatus] = useState<AccountStatus>("active");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [entered, setEntered] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const previousBodyOverflow = useRef<string>("");
  const closeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearHandles = () => {
    if (closeTimerRef.current !== null) { window.clearTimeout(closeTimerRef.current); closeTimerRef.current = null; }
    if (rafRef.current !== null) { window.cancelAnimationFrame(rafRef.current); rafRef.current = null; }
  };

  const requestClose = () => {
    clearHandles();
    setEntered(false);
    closeTimerRef.current = window.setTimeout(() => { closeTimerRef.current = null; onClose(); }, CLOSE_ANIMATION_MS);
  };

  useEffect(() => {
    if (!open) return;
    clearHandles();
    setEntered(false);

    if (mode === "edit" && initial) {
      setEmail(initial.email);
      setPassword(initial.password);
      setEmailPassword(initial.emailPassword);
      setOnlineId(initial.onlineId);
      setBirthDate(initial.birthDate);
      setFamilyManagementEmail(initial.familyManagementEmail);
      setBackupCodesText(initial.backupCodes.join("\n"));
      setPlatform(initial.platform);
      setStatus(initial.status);
    } else {
      setEmail("");
      setPassword("");
      setEmailPassword("");
      setOnlineId("");
      setBirthDate("");
      setFamilyManagementEmail("");
      setBackupCodesText("");
      setPlatform(gamePlatform);
      setStatus("active");
    }

    setErrors({});

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => { setEntered(true); rafRef.current = null; });
    });

    if (typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches) {
      window.setTimeout(() => emailRef.current?.focus(), OPEN_ANIMATION_MS);
    }

    return clearHandles;
  }, [open, mode, initial, gamePlatform]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") requestClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    previousBodyOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousBodyOverflow.current; };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const validate = (): boolean => {
    const errs: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errs.email = "ایمیل الزامی است";
    } else {
      const duplicate = existingAccounts.find(
        (a) => a.email.trim().toLowerCase() === trimmedEmail.toLowerCase() && a.id !== initial?.id,
      );
      if (duplicate) errs.duplicate = `ایمیل «${trimmedEmail}» قبلاً در این بازی ثبت شده است`;
    }

    if (!password.trim()) errs.password = "رمز عبور PlayStation الزامی است";
    if (!platform) errs.platform = "پلتفرم اکانت الزامی است";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({
      email: email.trim(),
      password: password.trim(),
      emailPassword: emailPassword.trim(),
      onlineId: onlineId.trim(),
      birthDate: birthDate.trim(),
      familyManagementEmail: familyManagementEmail.trim(),
      backupCodes: parseBackupCodes(backupCodesText),
      platform,
      status,
    });
  };

  const platforms = allowedPlatforms(gamePlatform);

  const modal = (
    <div
      className="fixed inset-0 z-[300] flex items-end justify-center overflow-hidden sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-form-title"
    >
      {/* Backdrop */}
      <div
        className={cn(
          "absolute inset-0 bg-background/80 backdrop-blur-sm transition-opacity duration-300 ease-out",
          entered ? "opacity-100" : "opacity-0",
        )}
        onClick={requestClose}
      />

      {/* Panel: bottom sheet (mobile) / centered modal (desktop) */}
      <div
        className={cn(
          "relative z-[301] flex min-h-0 w-full flex-col overflow-hidden border border-border bg-card shadow-elevated",
          "max-h-[calc(100dvh-0.75rem)] rounded-t-3xl",
          "transform-gpu will-change-transform transition-[transform,opacity] duration-[520ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
          entered ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
          "sm:w-[calc(100vw-2rem)] sm:max-w-lg sm:max-h-[calc(100dvh-3rem)] sm:rounded-2xl",
          entered ? "sm:translate-y-0 sm:scale-100" : "sm:translate-y-4 sm:scale-[0.98]",
        )}
        style={{ transitionDuration: entered ? `${OPEN_ANIMATION_MS}ms` : `${CLOSE_ANIMATION_MS}ms` }}
      >
        {/* Mobile drag handle */}
        <div className="flex shrink-0 justify-center pt-2 sm:hidden">
          <div className="h-1 w-11 rounded-full bg-muted-foreground/30" />
        </div>

        {/* Header */}
        <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl gradient-primary text-primary-foreground shadow-glow">
              <UserCircle2 className="h-4 w-4" />
            </div>
            <h2 id="account-form-title" className="truncate text-sm font-semibold sm:text-base">
              {mode === "add" ? "افزودن اکانت جدید" : "ویرایش اکانت"}
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-accent transition-colors"
            aria-label="بستن"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable body */}
          <div className="min-h-0 flex-1 overscroll-contain touch-pan-y space-y-4 overflow-y-auto px-4 py-4 sm:space-y-5 sm:px-5 sm:py-5">
            {/* Duplicate error banner */}
            {errors.duplicate && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {errors.duplicate}
              </div>
            )}

            <Field label="ایمیل" required error={errors.email}>
              <input
                ref={emailRef}
                type="email"
                value={email}
                dir="ltr"
                onChange={(e) => { setEmail(e.target.value); if (errors.email || errors.duplicate) setErrors((p) => ({ ...p, email: undefined, duplicate: undefined })); }}
                placeholder="example@playstation.com"
                className={cn(
                  "w-full rounded-xl border bg-muted/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:ring-2 focus:ring-ring/30 sm:py-2.5",
                  errors.email ? "border-destructive focus:ring-destructive/30" : "border-border focus:border-primary/60",
                )}
              />
            </Field>

            <Field label="رمز عبور PlayStation" required error={errors.password}>
              <input
                type="text"
                value={password}
                dir="ltr"
                onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((p) => ({ ...p, password: undefined })); }}
                placeholder="PlayStation password"
                className={cn(
                  "w-full rounded-xl border bg-muted/40 px-4 py-3 font-mono text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:ring-2 focus:ring-ring/30 sm:py-2.5",
                  errors.password ? "border-destructive focus:ring-destructive/30" : "border-border focus:border-primary/60",
                )}
              />
            </Field>

            <Field label="رمز ایمیل" hint="رمز عبور حساب ایمیل اکانت">
              <input
                type="text"
                value={emailPassword}
                dir="ltr"
                onChange={(e) => setEmailPassword(e.target.value)}
                placeholder="Email password"
                className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 font-mono text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:border-primary/60 focus:ring-2 focus:ring-ring/30 sm:py-2.5"
              />
            </Field>

            <Field label="Online ID">
              <input
                type="text"
                value={onlineId}
                dir="ltr"
                onChange={(e) => setOnlineId(e.target.value)}
                placeholder="PSN username"
                className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:border-primary/60 focus:ring-2 focus:ring-ring/30 sm:py-2.5"
              />
            </Field>

            <Field label="تاریخ تولد">
              <input
                type="text"
                value={birthDate}
                dir="ltr"
                onChange={(e) => setBirthDate(e.target.value)}
                placeholder="1990/01/01"
                className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:border-primary/60 focus:ring-2 focus:ring-ring/30 sm:py-2.5"
              />
            </Field>

            <Field label="Family Management Email">
              <input
                type="email"
                value={familyManagementEmail}
                dir="ltr"
                onChange={(e) => setFamilyManagementEmail(e.target.value)}
                placeholder="family@email.com"
                className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:border-primary/60 focus:ring-2 focus:ring-ring/30 sm:py-2.5"
              />
            </Field>

            <Field
              label="کدهای پشتیبان"
              hint="هر کد در یک خط — یا با کاما/خط عمودی جدا کنید"
            >
              <textarea
                value={backupCodesText}
                dir="ltr"
                onChange={(e) => setBackupCodesText(e.target.value)}
                placeholder={"a4f9-22\nb7c1-88\ne6d3-14"}
                rows={4}
                className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 font-mono text-sm outline-none placeholder:text-muted-foreground/60 transition-all focus:border-primary/60 focus:ring-2 focus:ring-ring/30 resize-none"
              />
            </Field>

            {/* Platform */}
            <Field label="پلتفرم اکانت" required error={errors.platform}>
              <div className={cn("grid gap-2", platforms.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
                {platforms.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setPlatform(p); if (errors.platform) setErrors((prev) => ({ ...prev, platform: undefined })); }}
                    className={cn(
                      "rounded-xl border p-3 text-right transition-all",
                      platform === p
                        ? "border-primary bg-primary/10 shadow-glow"
                        : "border-border bg-muted/40 hover:border-primary/40",
                    )}
                  >
                    <div className="text-sm font-semibold">{platformLabel(p)}</div>
                  </button>
                ))}
              </div>
              {platforms.length === 1 && (
                <p className="text-[11px] text-muted-foreground">
                  این بازی فقط PS5 را پشتیبانی می‌کند.
                </p>
              )}
            </Field>

            {/* Status */}
            <Field label="وضعیت">
              <div className="grid grid-cols-2 gap-2">
                {(["active", "disabled"] as AccountStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={cn(
                      "rounded-xl border py-3 text-center text-sm font-medium transition-all sm:py-2",
                      status === s
                        ? s === "active"
                          ? "border-success bg-success/10 text-success"
                          : "border-destructive/40 bg-destructive/10 text-destructive"
                        : "border-border bg-muted/40 text-muted-foreground hover:border-muted-foreground/40",
                    )}
                  >
                    {s === "active" ? "فعال" : "غیرفعال"}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          {/* Footer */}
          <div
            className={cn(
              "sticky bottom-0 z-10 grid shrink-0 grid-cols-2 gap-2 border-t border-border bg-card/95 px-4 py-3 backdrop-blur",
              "pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
              "sm:flex sm:justify-end sm:px-5 sm:py-4 sm:pb-4",
            )}
          >
            <button
              type="button"
              onClick={requestClose}
              className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground hover:bg-accent transition-colors sm:py-2"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl gradient-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:shadow-glow sm:px-5 sm:py-2"
            >
              {mode === "add" ? "افزودن اکانت" : "ذخیره تغییرات"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">
        {label}
        {required && <span className="mr-1 text-destructive">*</span>}
      </label>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {children}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
