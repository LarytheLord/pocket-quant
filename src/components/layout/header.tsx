'use client';

import { useAppStore } from '@/stores/app-store';
import { formatRelativeTime } from '@/lib/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { AlertCircle, LoaderCircle, RefreshCw, User, LogOut, Menu } from 'lucide-react';

interface HeaderProps {
  userName?: string | null;
  userEmail?: string | null;
}

export function Header({ userName, userEmail }: HeaderProps) {
  const { lastSyncedAt, portfolioMode, taskRuns, toggleSidebar } = useAppStore();
  const syncTaskRun = taskRuns.portfolio_sync ?? null;

  const initials = userName
    ? userName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : userEmail?.[0]?.toUpperCase() ?? 'U';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#0B1120]/80 px-4 backdrop-blur-xl md:px-6">
      {/* Left: Mobile menu + Sync status */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="text-slate-400 hover:text-white md:hidden"
          onClick={toggleSidebar}
        >
          <Menu className="h-5 w-5" />
        </Button>

        {portfolioMode === 'demo' ? (
          <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
            <Badge
              variant="outline"
              className="border-amber-500/30 bg-amber-500/10 text-amber-400"
            >
              Demo data active
            </Badge>
          </div>
        ) : syncTaskRun?.status === 'running' ? (
          <div className="hidden items-center gap-2 text-sm text-sky-300 sm:flex">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            <span>{syncTaskRun.progress.message || 'Syncing portfolio'}</span>
          </div>
        ) : syncTaskRun?.status === 'failed' ? (
          <div className="hidden items-center gap-2 text-sm text-red-300 sm:flex">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{syncTaskRun.error?.message || 'Last sync failed'}</span>
          </div>
        ) : lastSyncedAt ? (
          <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Last synced {formatRelativeTime(lastSyncedAt)}</span>
          </div>
        ) : (
          <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>No live sync yet</span>
          </div>
        )}
      </div>

      {/* Right: User menu */}
      <div className="flex items-center gap-3">
        <Badge
          variant="outline"
          className="hidden border-emerald-500/30 bg-emerald-500/10 text-emerald-400 sm:inline-flex"
        >
          Free Tier
        </Badge>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button className="relative flex h-9 w-9 items-center justify-center rounded-full hover:ring-2 hover:ring-white/10">
                <Avatar className="h-9 w-9 border border-white/10">
                  <AvatarFallback className="bg-slate-800 text-sm text-emerald-400">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </button>
            }
          />
          <DropdownMenuContent
            align="end"
            className="w-56 border-white/10 bg-[#1E293B] text-white"
          >
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">{userName || 'User'}</p>
              <p className="text-xs text-slate-400">{userEmail}</p>
            </div>
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuItem className="cursor-pointer text-slate-300 hover:text-white focus:bg-white/5 focus:text-white">
              <User className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuItem className="cursor-pointer text-red-400 hover:text-red-300 focus:bg-red-500/10 focus:text-red-300">
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
