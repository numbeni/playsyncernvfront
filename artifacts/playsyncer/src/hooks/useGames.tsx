import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { games as initialGames } from "@/mocks/playSyncerMockData";
import type { Game, GameStatus, Platform } from "@/domain/games/types";
import type { Account, AccountInput } from "@/domain/accounts/types";
import type { AccountSlot } from "@/domain/slots/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateSlots(platform: Platform, accountId: string): AccountSlot[] {
  const ts = Date.now();
  const id = (suffix: string) => `${accountId}-slot-${suffix}-${ts}`;
  const slots: AccountSlot[] = [
    { id: id("z2ps5-1"), type: "Z2_PS5_1", label: "Z2 PS5 #1", customers: [] },
    { id: id("z2ps5-2"), type: "Z2_PS5_2", label: "Z2 PS5 #2", customers: [] },
  ];
  if (platform === "PS4_AND_PS5") {
    slots.push({ id: id("z2ps4-1"), type: "Z2_PS4_1", label: "Z2 PS4 #1", customers: [] });
  }
  slots.push({ id: id("z3ps5"), type: "Z3_PS5", label: "Z3 PS5", customers: [] });
  return slots;
}

function generateAccountNumber(gameId: string, accounts: Account[]): string {
  const max = accounts.reduce((m, a) => {
    const match = a.number.match(/(\d+)$/);
    return match ? Math.max(m, parseInt(match[1], 10)) : m;
  }, 0);
  return `#${gameId.toUpperCase()}-${String(max + 1).padStart(3, "0")}`;
}

/** Adjust slots when account platform changes. */
function applyPlatformChange(
  currentSlots: AccountSlot[],
  oldPlatform: Platform,
  newPlatform: Platform,
  accountId: string,
): AccountSlot[] {
  if (oldPlatform === newPlatform) return currentSlots;

  if (oldPlatform === "PS5_ONLY" && newPlatform === "PS4_AND_PS5") {
    const hasPs4 = currentSlots.some((s) => s.type === "Z2_PS4_1");
    if (!hasPs4) {
      const ts = Date.now();
      const newSlot: AccountSlot = {
        id: `${accountId}-slot-z2ps4-1-${ts}`,
        type: "Z2_PS4_1",
        label: "Z2 PS4 #1",
        customers: [],
      };
      // Insert before Z3_PS5
      const z3Idx = currentSlots.findIndex((s) => s.type === "Z3_PS5");
      const result = [...currentSlots];
      result.splice(z3Idx >= 0 ? z3Idx : result.length, 0, newSlot);
      return result;
    }
    return currentSlots;
  }

  if (oldPlatform === "PS4_AND_PS5" && newPlatform === "PS5_ONLY") {
    // Remove Z2 PS4 #1 (customers inside are lost — per spec, simple/mock-only)
    return currentSlots.filter((s) => s.type !== "Z2_PS4_1");
  }

  return currentSlots;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GameMutations {
  addGame: (data: { title: string; cover: string; platform: Platform; status: GameStatus }) => void;
  editGame: (id: string, data: { title: string; cover: string; platform: Platform; status: GameStatus }) => void;
  toggleGameStatus: (id: string) => void;
  deleteGame: (id: string) => void;
}

export interface AccountMutations {
  addAccount: (gameId: string, data: AccountInput) => void;
  editAccount: (gameId: string, accountId: string, data: AccountInput) => void;
  toggleAccountStatus: (gameId: string, accountId: string) => void;
  deleteAccount: (gameId: string, accountId: string) => void;
}

interface GamesContextValue {
  games: Game[];
  mutations: GameMutations;
  accountMutations: AccountMutations;
}

const GamesContext = createContext<GamesContextValue | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function GamesProvider({ children }: { children: ReactNode }) {
  const [games, setGames] = useState<Game[]>(initialGames);

  // -- Game mutations --------------------------------------------------------

  const addGame = useCallback<GameMutations["addGame"]>((data) => {
    const newGame: Game = {
      id: `game-${Date.now()}`,
      accounts: [],
      ...data,
    };
    setGames((prev) => [newGame, ...prev]);
  }, []);

  const editGame = useCallback<GameMutations["editGame"]>((id, data) => {
    setGames((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...data } : g)),
    );
  }, []);

  const toggleGameStatus = useCallback<GameMutations["toggleGameStatus"]>((id) => {
    setGames((prev) =>
      prev.map((g) =>
        g.id === id ? { ...g, status: g.status === "active" ? "inactive" : "active" } : g,
      ),
    );
  }, []);

  const deleteGame = useCallback<GameMutations["deleteGame"]>((id) => {
    setGames((prev) => prev.filter((g) => g.id !== id));
  }, []);

  // -- Account mutations -----------------------------------------------------

  const addAccount = useCallback<AccountMutations["addAccount"]>((gameId, data) => {
    setGames((prev) =>
      prev.map((g) => {
        if (g.id !== gameId) return g;
        const id = `${gameId}-acc-${Date.now()}`;
        const newAccount: Account = {
          ...data,
          id,
          number: generateAccountNumber(gameId, g.accounts),
          slots: generateSlots(data.platform, id),
        };
        return { ...g, accounts: [...g.accounts, newAccount] };
      }),
    );
  }, []);

  const editAccount = useCallback<AccountMutations["editAccount"]>(
    (gameId, accountId, data) => {
      setGames((prev) =>
        prev.map((g) => {
          if (g.id !== gameId) return g;
          const accounts = g.accounts.map((a) => {
            if (a.id !== accountId) return a;
            const updatedSlots = applyPlatformChange(a.slots, a.platform, data.platform, a.id);
            return { ...a, ...data, id: a.id, number: a.number, slots: updatedSlots };
          });
          return { ...g, accounts };
        }),
      );
    },
    [],
  );

  const toggleAccountStatus = useCallback<AccountMutations["toggleAccountStatus"]>(
    (gameId, accountId) => {
      setGames((prev) =>
        prev.map((g) => {
          if (g.id !== gameId) return g;
          const accounts = g.accounts.map((a) =>
            a.id === accountId
              ? { ...a, status: a.status === "active" ? ("disabled" as const) : ("active" as const) }
              : a,
          );
          return { ...g, accounts };
        }),
      );
    },
    [],
  );

  const deleteAccount = useCallback<AccountMutations["deleteAccount"]>((gameId, accountId) => {
    setGames((prev) =>
      prev.map((g) => {
        if (g.id !== gameId) return g;
        return { ...g, accounts: g.accounts.filter((a) => a.id !== accountId) };
      }),
    );
  }, []);

  return (
    <GamesContext.Provider
      value={{
        games,
        mutations: { addGame, editGame, toggleGameStatus, deleteGame },
        accountMutations: { addAccount, editAccount, toggleAccountStatus, deleteAccount },
      }}
    >
      {children}
    </GamesContext.Provider>
  );
}

export function useGames(): GamesContextValue {
  const ctx = useContext(GamesContext);
  if (!ctx) throw new Error("useGames must be used inside <GamesProvider>");
  return ctx;
}
