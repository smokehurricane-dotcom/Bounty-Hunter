import { useState, useCallback } from "react";

const STORAGE_KEY = "bounties_hunter_handle";
const CLAIMED_KEY = "bounties_claimed_ids";

export function useHunterHandle() {
  const [handle, setHandleState] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  });

  const setHandle = useCallback((value: string) => {
    setHandleState(value);
    localStorage.setItem(STORAGE_KEY, value);
  }, []);

  const clearHandle = useCallback(() => {
    setHandleState("");
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { handle, setHandle, clearHandle, hasHandle: handle.trim().length > 0 };
}

export function useClaimedBounties() {
  const [claimed, setClaimedState] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLAIMED_KEY) ?? "[]");
    } catch {
      return [];
    }
  });

  const addClaimed = useCallback((id: number) => {
    setClaimedState((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      localStorage.setItem(CLAIMED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { claimedIds: claimed, addClaimed };
}
