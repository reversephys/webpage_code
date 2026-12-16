/*
 * Shared state between the pages and the 3D card engine. Browser only.
 *
 * Pages register the DOM boxes a card should sit in ("anchors"); the engine reads
 * them every frame and flies the cards there. Nothing here is React state on
 * purpose: it changes on every pointer move and scroll.
 */
import type { CardMember } from "./design";

export interface Hover {
    on: boolean;
    /** Pointer position inside the element, -0.5…0.5. */
    x: number;
    y: number;
}

/** One card-sized box in the members grid or in the profile rack. */
export interface Slot {
    el: HTMLElement;
    hov: Hover;
    /** Position in the list, used to stagger the fly-in. */
    order: number;
    member: CardMember;
}

/** Fan positions are relative to the middle of the About page's deck, in CSS pixels. */
export interface FanCard {
    member: CardMember;
    x: number;
    y: number;
    z: number;
    height: number;
    roll: number;
    yaw: number;
}

export interface Fan {
    anchor: HTMLElement;
    cards: FanCard[];
    active: string | null;
}

export interface Stage {
    anchor: HTMLElement;
    member: CardMember;
    /** Rest rotation around the vertical axis; multiples of π flip the card. */
    yaw: number;
    /** Pointer position over the stage, -0.5…0.5. */
    sx: number;
    sy: number;
    over: boolean;
    dragging: boolean;
}

/** The parts of a 3D card the profile page drives directly while dragging. */
export interface CardHandle {
    r: { x: number; y: number; z: number };
    v: { x: number; y: number; z: number };
    drag: boolean;
    locked: boolean;
}

export interface EngineApi {
    cardOf(id: string): CardHandle | null;
    resize(): void;
    /** Force one more render, e.g. after the layout changed without any card moving. */
    kick(): void;
    dispose(): void;
}

export type EngineStatus = "idle" | "loading" | "ready" | "failed";

export const sd = {
    /** Pointer position in the viewport, -1…1. */
    ptr: { x: 0, y: 0 },
    /** Bumped when a list is re-laid out, so its cards fly in again. */
    epoch: 0,
    slots: new Map<string, Slot>(),
    minis: new Map<string, Slot>(),
    stage: null as Stage | null,
    fan: null as Fan | null,
    engine: null as EngineApi | null,
    status: "idle" as EngineStatus,
};

const listeners = new Set<() => void>();

export function subscribeStatus(fn: () => void): () => void {
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
}

export const getStatus = (): EngineStatus => sd.status;
export const getServerStatus = (): EngineStatus => "idle";

export function setStatus(s: EngineStatus): void {
    if (sd.status === s) return;
    sd.status = s;
    listeners.forEach((fn) => fn());
}

/** Called by a page that has cards to show: loads the engine on first use. */
export function wake(): void {
    if (sd.status === "idle") setStatus("loading");
    sd.engine?.kick();
}

/** Makes the cards of a re-laid-out list fly to their new places. */
export function bumpEpoch(): void {
    sd.epoch++;
}

export const newHover = (): Hover => ({ on: false, x: 0, y: 0 });
