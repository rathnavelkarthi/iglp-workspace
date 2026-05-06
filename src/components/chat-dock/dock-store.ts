"use client";

import { useSyncExternalStore } from "react";

export type DockWindow = {
  conversationId: string;
  minimized: boolean;
};

export type DockState = {
  openWindows: DockWindow[];
  pickerOpen: boolean;
};

type Listener = () => void;

const STORAGE_PREFIX = "iglp-chat-dock";

function storageKey(viewerId: string): string {
  return `${STORAGE_PREFIX}:${viewerId}`;
}

function readFromStorage(viewerId: string): DockWindow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(storageKey(viewerId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is DockWindow =>
          x &&
          typeof x === "object" &&
          typeof x.conversationId === "string" &&
          typeof x.minimized === "boolean"
      )
      .slice(0, 8);
  } catch {
    return [];
  }
}

function writeToStorage(viewerId: string, windows: DockWindow[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey(viewerId), JSON.stringify(windows));
  } catch {
    /* quota exceeded etc — ignore */
  }
}

class DockStore {
  private state: DockState;
  private listeners = new Set<Listener>();
  private viewerId: string;

  constructor(viewerId: string) {
    this.viewerId = viewerId;
    this.state = {
      openWindows: readFromStorage(viewerId),
      pickerOpen: false,
    };
  }

  getSnapshot = (): DockState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private commit(next: DockState, persistWindows = true) {
    this.state = next;
    if (persistWindows) writeToStorage(this.viewerId, next.openWindows);
    this.listeners.forEach((l) => l());
  }

  togglePicker = (open?: boolean) => {
    const pickerOpen = typeof open === "boolean" ? open : !this.state.pickerOpen;
    this.commit({ ...this.state, pickerOpen }, false);
  };

  openConversation = (conversationId: string, maxWindows: number) => {
    const existing = this.state.openWindows;
    const idx = existing.findIndex((w) => w.conversationId === conversationId);
    let next: DockWindow[];
    if (idx >= 0) {
      // Restore (unminimize) and pull to front-right.
      next = [
        ...existing.slice(0, idx),
        ...existing.slice(idx + 1),
        { conversationId, minimized: false },
      ];
    } else {
      next = [...existing, { conversationId, minimized: false }];
    }
    // Cap to max — drop oldest non-minimized first, else the head.
    while (next.length > maxWindows) {
      const dropIdx = next.findIndex((w) => w.minimized);
      if (dropIdx >= 0) next.splice(dropIdx, 1);
      else next.shift();
    }
    this.commit({ ...this.state, openWindows: next, pickerOpen: false });
  };

  closeConversation = (conversationId: string) => {
    const next = this.state.openWindows.filter(
      (w) => w.conversationId !== conversationId
    );
    this.commit({ ...this.state, openWindows: next });
  };

  setMinimized = (conversationId: string, minimized: boolean) => {
    const next = this.state.openWindows.map((w) =>
      w.conversationId === conversationId ? { ...w, minimized } : w
    );
    this.commit({ ...this.state, openWindows: next });
  };
}

const stores = new Map<string, DockStore>();

function getStore(viewerId: string): DockStore {
  let s = stores.get(viewerId);
  if (!s) {
    s = new DockStore(viewerId);
    stores.set(viewerId, s);
  }
  return s;
}

const EMPTY_STATE: DockState = { openWindows: [], pickerOpen: false };

export function useDockStore(viewerId: string) {
  const store = getStore(viewerId);
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => EMPTY_STATE
  );
  return {
    state,
    togglePicker: store.togglePicker,
    openConversation: store.openConversation,
    closeConversation: store.closeConversation,
    setMinimized: store.setMinimized,
  };
}
