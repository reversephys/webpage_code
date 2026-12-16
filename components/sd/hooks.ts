"use client";

import { useSyncExternalStore } from "react";
import { getServerStatus, getStatus, subscribeStatus, type EngineStatus } from "@/lib/sdcard/store";

export function useSdStatus(): EngineStatus {
    return useSyncExternalStore(subscribeStatus, getStatus, getServerStatus);
}

export const prefersReducedMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
