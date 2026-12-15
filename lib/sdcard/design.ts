import { hash } from "./util";

/** Label layout on a member's card. */
export type Template = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export type PaletteKey = "jade" | "glacier" | "cobalt" | "iris" | "mint" | "silver" | "violet" | "graphite" | "teal" | "sage";
export type LabelFont = "tomorrow" | "kanit" | "dela" | "shoulders" | "unbounded" | "inter" | "marker";
/** Plastic colour: black, graphite, white. */
export type BodyColor = "k" | "g" | "w";
/** Write-protect switch colour: blue, mint, white. */
export type SwitchColor = "b" | "m" | "w";

export interface Palette {
    bg: string;
    tone: string;
    st: string;
    st2: string;
}

export interface CardDesign {
    tpl: Template;
    pk: PaletteKey;
    font: LabelFont;
    body: BodyColor;
    sw: SwitchColor;
}

/** Everything the card (label, back, 3D body) and the UI around it need to know about one person. */
export interface CardMember extends CardDesign {
    id: string;
    name: string;
    /** 1-based position in the member list. */
    no: number;
    /** Number of members. */
    total: number;
    role: string;
    /** Number of posts the current visitor can read. */
    logs: number;
    /** Up to three tags from this person's posts. */
    field: string[];
}

export const PAL: Record<PaletteKey, Palette> = {
    jade: { bg: "#497b74", tone: "#cef2ed", st: "#a3e1cc", st2: "#ebf4f7" },
    glacier: { bg: "#a8c8ed", tone: "#d9e9fb", st: "#162846", st2: "#e4eaff" },
    cobalt: { bg: "#395697", tone: "#a7c9fe", st: "#bcefdc", st2: "#f3f6fe" },
    iris: { bg: "#9188c6", tone: "#efeaff", st: "#342b55", st2: "#eeedfe" },
    mint: { bg: "#94ccbd", tone: "#d4f9ee", st: "#1a332b", st2: "#d7dfee" },
    silver: { bg: "#c5cdd9", tone: "#ebeef7", st: "#344465", st2: "#172131" },
    violet: { bg: "#655591", tone: "#e2dafa", st: "#d5ccf6", st2: "#ecf2fa" },
    graphite: { bg: "#344359", tone: "#abc4e7", st: "#acc9ee", st2: "#182235" },
    teal: { bg: "#296169", tone: "#92dfdd", st: "#b3e6e7", st2: "#e9fbfe" },
    sage: { bg: "#b6cdb6", tone: "#e1ede3", st: "#23352d", st2: "#1e493a" },
};

type Preset = [Template, PaletteKey, LabelFont, BodyColor, SwitchColor];

/**
 * Hand-picked cards, keyed by username. PocketBase has no field for this, so the
 * designs live here; anyone not listed gets a card derived from their name.
 */
const PRESETS: Record<string, Preset> = {
    y260613: ["F", "cobalt", "unbounded", "k", "b"],
    olive: ["A", "sage", "dela", "k", "b"],
    Papya: ["G", "glacier", "kanit", "k", "m"],
    arbi: ["C", "mint", "shoulders", "k", "b"],
    IRev: ["D", "graphite", "tomorrow", "k", "b"],
    clalxk: ["B", "violet", "inter", "g", "w"],
    SwollowS: ["F", "teal", "unbounded", "k", "m"],
    haro001: ["E", "graphite", "marker", "w", "b"],
    entropy: ["A", "violet", "tomorrow", "k", "b"],
    jmp4rk_b: ["G", "cobalt", "kanit", "g", "b"],
    hyunjung: ["A", "iris", "kanit", "k", "w"],
    leehojune: ["B", "glacier", "inter", "k", "b"],
    Dian: ["D", "silver", "dela", "w", "b"],
    tw0n3: ["C", "glacier", "shoulders", "k", "m"],
    m0nd2y: ["E", "cobalt", "marker", "k", "b"],
    exit1100: ["F", "graphite", "unbounded", "k", "w"],
    YunjeShin: ["G", "teal", "kanit", "k", "b"],
    SEORY0: ["A", "jade", "tomorrow", "k", "b"],
    rlozll: ["B", "graphite", "inter", "k", "b"],
    "void.sh": ["D", "sage", "tomorrow", "k", "b"],
};

const TEMPLATES: Template[] = ["A", "B", "C", "D", "E", "F", "G"];
const PALETTES = Object.keys(PAL) as PaletteKey[];
const LOGOTYPES: LabelFont[] = ["tomorrow", "kanit", "dela", "shoulders", "unbounded", "inter"];
const BODIES: BodyColor[] = ["k", "k", "k", "k", "g", "w"];
const SWITCHES: SwitchColor[] = ["b", "b", "b", "m", "w"];

/** The card design for a username: the hand-picked one, or a stable one derived from the name. */
export function designFor(name: string): CardDesign {
    const p = PRESETS[name];
    if (p) return { tpl: p[0], pk: p[1], font: p[2], body: p[3], sw: p[4] };
    const h = hash(name);
    const tpl = TEMPLATES[h % TEMPLATES.length];
    return {
        tpl,
        pk: PALETTES[(h >>> 4) % PALETTES.length],
        font: tpl === "E" ? "marker" : LOGOTYPES[(h >>> 9) % LOGOTYPES.length],
        body: BODIES[(h >>> 14) % BODIES.length],
        sw: SWITCHES[(h >>> 18) % SWITCHES.length],
    };
}

/** Profile page of a member card. */
export const profileHref = (c: Pick<CardMember, "name">): string => `/member/${encodeURIComponent(c.name)}`;

/** Path data of the lab mark (viewBox 0 0 48 48), as in components/Logo.tsx. */
export const LOGO_PATHS = [
    "M2.09,48c.02-.12.13-.1.21-.12.75-.25,1.24-.31,1.98-.72,2.91-1.6,3.82-4.09,3.93-7.28.22-6.81-.08-13.79-.07-20.63.01-3.64-.37-8.27,1.06-11.65,4.24-10.05,19.44-10.1,24.05-.41.02.04.05.07.09.08l7.53,2.4c.13.04.15.22.02.28l-6.44,3.1s-.07.05-.08.1c-.08.29,0,1.16-.03,1.43-.37,5.54-4.26,10.09-9.64,11.34-3.13.73-6.17.13-9.28.37-.07,0-.14.02-.21.03s-.12.08-.12.15v21.36s-.02.08-.04.11h0s-.07.04-.11.04H2.09ZM25.57,18.13c1.22-1.21,1.84-3.19,1.86-4.87.07-7.69-9.39-9.02-11.8-2.93-.28.71-.44,1.87-.46,2.22-.16,2.23-.28,4.8-.07,6.96.02.2.03.32.27.33,0,0,7.59.89,10.2-1.7Z",
    "M34.33,21.12c.11,5.18.02,10.45,0,15.64,0,1.48-.08,3.1,0,4.56,0,.08.05.47.06.54.02.13.63.15.65.15l10.87-.06-3.33,6.05h-25.93l2.05-.44c6.26-1.69,10.74-7.45,11.02-13.92.1-2.26.02-4.7-.05-6.97,0-.16,0-.78.06-.93.08-.19,1.23-.98,1.49-1.21,1.2-1.06,2.4-2.43,3.1-3.88",
];
