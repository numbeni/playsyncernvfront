import { useState } from "react";
import {
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Key,
  Mail,
  ShieldCheck,
  UserCircle2,
  Users,
  Layers,
  Check,
  Pencil,
  Trash2,
  PowerOff,
  Power,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Account } from "@/domain/accounts/types";
import { platformLabel } from "@/domain/games/platform";
import type { Platform } from "@/domain/games/types";
import type { AccountSlot } from "@/domain/slots/types";
import { can } from "@/domain/permissions/permissions";

interface Props {
  account: Account;
  platform: Platform;
  gameTitle: string;
  highlighted?: boolean;
  onEdit?: (account: Account) => void;
  onViewDetails?: (account: Account) => void;
  onToggleStatus?: (accountId: string) => void;
  onDelete?: (accountId: string) => void;
}

export function AccountCard({
  account,
  platform,
  gameTitle,
  highlighted,
  onEdit,
  onViewDetails,
  onToggleStatus,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(highlighted ?? false);
  const [showPass, setShowPass] = useState(false);

  const hasActions = onEdit || onViewDetails || onToggleStatus || onDelete;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-soft transition-all",
        highlighted ? "border-primary ring-2 ring-primary/30 shadow-glow" : "border-border",
      )}
    >
      {/* Accordion header — div instead of button so action buttons can nest inside */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4 text-right hover:bg-accent/40 cursor-pointer select-none"
      >
        {/* Left: avatar + info */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl gradient-primary text-primary-foreground font-bold text-sm shadow-glow">
            {account.number.slice(-3)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold">{account.number}</span>
              <StatusBadge status={account.status} />
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="truncate">{gameTitle}</span>
              <span className="text-border">•</span>
              <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                {platformLabel(account.platform)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: slot count + actions + chevron */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1.5 rounded-lg bg-muted px-2 py-1 text-[11px] text-muted-foreground">
            <Layers className="h-3 w-3" />
            <span className="tabular-nums">{account.slots.length}</span>
            <span>اسلات</span>
          </div>

          {hasActions && (
            <span
              className="flex items-center gap-0.5"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {onViewDetails && can("account.view.details") && (
                <ActionButton
                  label="مشاهده اطلاعات اکانت"
                  onClick={() => onViewDetails(account)}
                >
                  <Eye className="h-3.5 w-3.5" />
                </ActionButton>
              )}
              {onEdit && can("account.edit.email") && (
                <ActionButton label="ویرایش اکانت" onClick={() => onEdit(account)}>
                  <Pencil className="h-3.5 w-3.5" />
                </ActionButton>
              )}
              {onToggleStatus && can("account.disable") && (
                <ActionButton
                  label={account.status === "active" ? "غیرفعال کردن" : "فعال کردن"}
                  onClick={() => onToggleStatus(account.id)}
                >
                  {account.status === "active" ? (
                    <PowerOff className="h-3.5 w-3.5" />
                  ) : (
                    <Power className="h-3.5 w-3.5" />
                  )}
                </ActionButton>
              )}
              {onDelete && can("account.delete") && (
                <ActionButton
                  label="حذف اکانت"
                  variant="danger"
                  onClick={() => onDelete(account.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </ActionButton>
              )}
            </span>
          )}

          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </div>
      </div>

      {/* Expanded: credentials + slots */}
      {open && (
        <>
          <div className="grid grid-cols-1 gap-3 border-t border-border bg-muted/30 p-4 md:grid-cols-2">
            <InfoRow icon={Mail} label="ایمیل" value={account.email} copy />
            <InfoRow
              icon={Key}
              label="رمز عبور"
              value={showPass ? account.password : "•".repeat(Math.min(account.password.length, 16))}
              copyValue={account.password}
              copy
              trailing={
                <button
                  onClick={() => setShowPass((v) => !v)}
                  className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-accent"
                  aria-label={showPass ? "مخفی کردن رمز" : "نمایش رمز"}
                >
                  {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              }
            />
            <InfoRow icon={UserCircle2} label="Online ID" value={account.onlineId} copy />
            <InfoRow
              icon={ShieldCheck}
              label="کدهای پشتیبان"
              value={
                account.backupCodes.length > 0
                  ? account.backupCodes.slice(0, 2).join("  •  ") + (account.backupCodes.length > 2 ? "  …" : "")
                  : "—"
              }
            />
          </div>

          <div className="border-t border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                اسلات‌ها
              </h4>
              <span className="text-[11px] text-muted-foreground">
                {account.slots.reduce((n, s) => n + s.customers.length, 0).toLocaleString("fa-IR")} تخصیص
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {account.slots.map((slot) => (
                <SlotBlock key={slot.id} slot={slot} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ActionButton({
  label,
  variant,
  onClick,
  children,
}: {
  label: string;
  variant?: "danger";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-md transition-colors",
        variant === "danger"
          ? "text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function StatusBadge({ status }: { status: "active" | "disabled" }) {
  const active = status === "active";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
        active ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          active ? "bg-success animate-pulse" : "bg-destructive",
        )}
      />
      {active ? "فعال" : "غیرفعال"}
    </span>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-accent"
      aria-label="کپی"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-success" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  copyValue,
  copy,
  trailing,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  copyValue?: string;
  copy?: boolean;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] text-muted-foreground">{label}</span>
        <span className="block truncate font-mono text-xs" dir="ltr">
          {value}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        {copy && <CopyButton value={copyValue ?? value} />}
        {trailing}
      </span>
    </div>
  );
}

function SlotBlock({ slot }: { slot: AccountSlot }) {
  const isPs5 = slot.type.includes("PS5");
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                isPs5 ? "bg-primary/15 text-primary" : "bg-accent text-accent-foreground",
              )}
            >
              {isPs5 ? "PS5" : "PS4"}
            </span>
            <span className="truncate text-sm font-semibold">{slot.label}</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Users className="h-3 w-3" />
            <span className="tabular-nums">{slot.customers.length.toLocaleString("fa-IR")}</span>
            <span>مشتری</span>
          </div>
        </div>
        <button
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent"
          aria-label="actions"
          title="تخصیص به سفارش · مشاهده مشتریان · کپی اطلاعات"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {slot.customers.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {slot.customers.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs"
            >
              <span className="truncate font-mono" dir="ltr">
                {c.maskedIdentifier}
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground" dir="ltr">
                {c.orderNumber}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-lg border border-dashed border-border px-2.5 py-2 text-center text-[11px] text-muted-foreground">
          هنوز مشتری‌ای تخصیص نیافته
        </div>
      )}
    </div>
  );
}
