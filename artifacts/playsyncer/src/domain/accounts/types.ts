import type { AccountSlot } from "@/domain/slots/types";
import type { Platform } from "@/domain/games/types";

export type AccountStatus = "active" | "disabled";

export interface Account {
  id: string;
  number: string;
  email: string;
  password: string;
  emailPassword: string;
  onlineId: string;
  birthDate: string;
  familyManagementEmail: string;
  backupCodes: string[];
  platform: Platform;
  status: AccountStatus;
  slots: AccountSlot[];
}

/** Fields required to create or edit an account (id, number, slots are auto-managed). */
export type AccountInput = Omit<Account, "id" | "number" | "slots">;
