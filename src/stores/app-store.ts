import { create } from 'zustand';
import type { PortfolioData } from '@/lib/exchange/types';
import type { QuantTaskKind } from '@/lib/runtime/task-policies';
import type { QuantTaskRun, QuantTaskRunMap } from '@/lib/runtime/task-runs';

export type PortfolioMode = 'demo' | 'live';

interface AppState {
  // Sidebar
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // Portfolio mode and data
  portfolioMode: PortfolioMode;
  setPortfolioMode: (mode: PortfolioMode) => void;
  portfolio: PortfolioData | null;
  setPortfolio: (portfolio: PortfolioData | null) => void;
  portfolioError: string | null;
  setPortfolioError: (error: string | null) => void;

  // Active exchange
  activeExchange: string | null;
  setActiveExchange: (exchange: string | null) => void;

  // Last sync timestamp
  lastSyncedAt: Date | null;
  setLastSyncedAt: (date: Date | null) => void;

  // Runtime task runs
  taskRuns: QuantTaskRunMap;
  setTaskRun: (run: QuantTaskRun) => void;
  clearTaskRun: (kind: QuantTaskKind) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Sidebar starts collapsed on mobile, open on desktop
  sidebarOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // Portfolio mode and data
  portfolioMode: 'demo',
  setPortfolioMode: (mode) => set({ portfolioMode: mode }),
  portfolio: null,
  setPortfolio: (portfolio) =>
    set({
      portfolio,
      activeExchange: portfolio?.exchange ?? null,
      lastSyncedAt: portfolio?.lastSyncedAt ?? null,
    }),
  portfolioError: null,
  setPortfolioError: (error) => set({ portfolioError: error }),

  // Active exchange
  activeExchange: null,
  setActiveExchange: (exchange) => set({ activeExchange: exchange }),

  // Last sync
  lastSyncedAt: null,
  setLastSyncedAt: (date) => set({ lastSyncedAt: date }),

  // Task runs
  taskRuns: {},
  setTaskRun: (run) =>
    set((state) => ({
      taskRuns: {
        ...state.taskRuns,
        [run.kind]: run,
      },
    })),
  clearTaskRun: (kind) =>
    set((state) => {
      const taskRuns = { ...state.taskRuns };
      delete taskRuns[kind];
      return { taskRuns };
    }),
}));
