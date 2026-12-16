"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, ArrowUpRight, Lock, LockOpen, Rotate3d } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { RackSlot } from "@/components/member/CardSlots";
import { FlatCard } from "@/components/sd/FlatCard";
import { prefersReducedMotion, useSdStatus } from "@/components/sd/hooks";
import { profileHref, type CardMember } from "@/lib/sdcard/design";
import { sd, wake, type Stage } from "@/lib/sdcard/store";
import { clamp } from "@/lib/sdcard/util";

export interface ProfilePost {
    slug: string;
    title: string;
    /** `2026.11.20` */
    date: string;
    tags: string[];
}

interface Props {
    member: CardMember;
    /** The member's own introduction (markdown). */
    intro: string;
    posts: ProfilePost[];
    /** Every member, in list order, for the rack and previous/next. */
    cards: CardMember[];
    publicOnly: boolean;
}

interface Drag {
    id: number;
    x: number;
    y: number;
    t: number;
    yaw: number;
    pitch: number;
    moved: boolean;
    lx: number;
    lt: number;
    vy: number;
}

const URL_RE = /https?:\/\/\S+/;
const MARKDOWN_RE = /[*_`#>[\]]|\n\s*[-\d]/;
const isBack = (yaw: number) => Math.abs(Math.round(yaw / Math.PI)) % 2 === 1;

// The rack is rebuilt for every profile; this keeps its scroll position across them.
const memo = { rackScroll: 0 };

/** Keep the printed back readable when WebGL isn't available. */
function PrintedBack({ member }: { member: CardMember }) {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let active = true;
        import("@/lib/sdcard/labels").then(async ({ loadLabelFonts, paintBack }) => {
            await loadLabelFonts();
            if (active) el.replaceChildren(paintBack(member, 40));
        }).catch(() => undefined);
        return () => { active = false; };
    }, [member]);
    return <span ref={ref} className="flat printed-back" data-body={member.body} />;
}

/** A member’s profile, articles and interactive card. */
export function ProfileView({ member, intro, posts, cards, publicOnly }: Props) {
    const flat = useSdStatus() === "failed";
    const router = useRouter();
    const [back, setBack] = useState(false);
    const [locked, setLocked] = useState(() => sd.engine?.cardOf(member.id)?.locked ?? false);

    const anchor = useRef<HTMLDivElement>(null);
    const rack = useRef<HTMLElement>(null);
    const drag = useRef<Drag | null>(null);

    const total = cards.length;
    const at = cards.findIndex((c) => c.id === member.id);
    const prev = cards[(at + total - 1) % total];
    const next = cards[(at + 1) % total];

    const url = intro.match(URL_RE)?.[0];
    const rich = MARKDOWN_RE.test(intro.replace(new RegExp(URL_RE, "g"), ""));
    const plain = rich ? "" : intro.replace(new RegExp(URL_RE, "g"), "").trim();

    // the stage anchor for the 3D engine
    useEffect(() => {
        if (!anchor.current) return;
        const stage: Stage = { anchor: anchor.current, member, yaw: 0, sx: 0, sy: 0, over: false, dragging: false };
        sd.stage = stage;
        wake();
        return () => {
            if (sd.stage === stage) sd.stage = null;
        };
    }, [member]);

    // bring the current card to the middle of the rack
    useEffect(() => {
        const el = rack.current;
        const mini = el?.querySelector<HTMLElement>(".mini.on");
        if (!el || !mini) return;
        el.scrollLeft = memo.rackScroll;
        el.scrollTo({
            left: mini.offsetLeft - el.clientWidth / 2 + mini.offsetWidth / 2,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
        return () => {
            memo.rackScroll = el.scrollLeft;
        };
    }, [member.id]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
            if (e.target instanceof Element && e.target.closest("header,dialog,input,textarea,[contenteditable]")) return;
            if (e.key === "ArrowRight" && next) router.push(profileHref(next));
            else if (e.key === "ArrowLeft" && prev) router.push(profileHref(prev));
            else if (e.key === "Escape") router.push("/member");
            else if ((e.key === "f" || e.key === "F") && sd.stage) {
                sd.stage.yaw += Math.PI;
                setBack(isBack(sd.stage.yaw));
            }
        };
        addEventListener("keydown", onKey);
        return () => removeEventListener("keydown", onKey);
    }, [router, prev, next]);

    const setFace = (wantBack: boolean) => {
        const stage = sd.stage;
        if (!stage) return;
        const k = Math.round(stage.yaw / Math.PI);
        if ((Math.abs(k) % 2 === 1) !== wantBack) stage.yaw = (k + 1) * Math.PI;
        setBack(wantBack);
    };

    const toggleLock = () => {
        const card = sd.engine?.cardOf(member.id);
        if (!card) return;
        card.locked = !card.locked;
        setLocked(card.locked);
    };

    // stage: drag to rotate, click to flip
    const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!e.isPrimary || e.button !== 0 || (e.target as HTMLElement).closest("button,a")) return;
        const card = sd.engine?.cardOf(member.id);
        if (!card || !sd.stage) return;
        const now = performance.now();
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now, yaw: card.r.y, pitch: card.r.x, moved: false, lx: e.clientX, lt: now, vy: 0 };
        sd.stage.dragging = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.classList.add("grabbing");
    };
    const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const stage = sd.stage;
        if (!stage) return;
        const r = e.currentTarget.getBoundingClientRect();
        stage.sx = (e.clientX - r.left) / r.width - 0.5;
        stage.sy = (e.clientY - r.top) / r.height - 0.5;
        stage.over = true;
        const d = drag.current;
        const card = sd.engine?.cardOf(member.id);
        if (!d || !card || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (Math.hypot(dx, dy) > 6) d.moved = true;
        if (!d.moved) return;
        const now = performance.now();
        card.drag = true;
        card.r.y = d.yaw + dx * 0.011;
        card.r.x = clamp(d.pitch + dy * 0.006, -0.75, 0.75);
        d.vy = (((e.clientX - d.lx) * 0.011) / Math.max(1, now - d.lt)) * 1000;
        d.lx = e.clientX;
        d.lt = now;
    };
    const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        const stage = sd.stage;
        if (!d || e.pointerId !== d.id) return;
        drag.current = null;
        e.currentTarget.classList.remove("grabbing");
        const card = sd.engine?.cardOf(member.id);
        if (!stage) return;
        stage.dragging = false;
        if (!card) return;
        if (d.moved) {
            // let go: keep the spin, then settle on the nearest face
            card.v.y = clamp(d.vy, -14, 14);
            card.v.x = 0;
            stage.yaw = Math.round((card.r.y + card.v.y * 0.16) / Math.PI) * Math.PI;
        } else if (e.type === "pointerup" && performance.now() - d.t < 450) {
            const r = e.currentTarget.getBoundingClientRect();
            stage.yaw += (e.clientX - r.left < r.width / 2 ? -1 : 1) * Math.PI;
        }
        card.drag = false;
        setBack(isBack(stage.yaw));
    };

    return (
        <main id="vProfile" className="sd">
            <div
                className={clsx("stage", flat && "flat-stage")}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onPointerLeave={() => {
                    if (sd.stage) sd.stage.over = false;
                }}
            >
                <div className="studio" aria-hidden="true" />
                {!flat && (
                    <div className="stage-top">
                        <Rotate3d size={16} aria-hidden /> Drag to rotate
                    </div>
                )}
                <div className="stage-anchor" ref={anchor} aria-hidden="true">
                    {flat && back ? <PrintedBack member={member} /> : <FlatCard member={member} k={40} />}
                </div>
                {flat && <button className="flip-card" aria-label="Flip card" onClick={() => setFace(!back)} />}
                <div className="stage-bot">
                    <div className="seg" role="group" aria-label="Card side">
                        <button className={clsx(!back && "on")} aria-pressed={!back} onClick={() => setFace(false)}>
                            Front
                        </button>
                        <button className={clsx(back && "on")} aria-pressed={back} onClick={() => setFace(true)}>
                            Back
                        </button>
                    </div>
                    {!flat && (
                        <button
                            className="switch"
                            aria-label="Lock switch on the 3D SD card"
                            title="Slide the lock switch on the 3D SD card"
                            aria-pressed={locked}
                            onClick={toggleLock}
                        >
                            {locked ? <Lock size={14} aria-hidden="true" /> : <LockOpen size={14} aria-hidden="true" />}
                            Lock switch
                        </button>
                    )}
                </div>
            </div>

            <div className="sheet" id="sheet">
                <div className="sheet-bar">
                    <Link href="/member"><ArrowLeft size={16} aria-hidden="true" /> All members</Link>
                    {total > 1 && prev && next && (
                        <nav className="profile-pager" aria-label="Member profiles">
                            <Link href={profileHref(prev)} aria-label={`Previous member, ${prev.name}`} title={prev.name}>
                                <ArrowLeft size={16} aria-hidden="true" />
                            </Link>
                            <Link href={profileHref(next)} aria-label={`Next member, ${next.name}`} title={next.name}>
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                        </nav>
                    )}
                </div>
                <p className="sh-role">
                    {member.role}
                </p>
                <h1 className="sh-name">{member.name}</h1>
                {rich ? (
                    <div className="intro">
                        <MarkdownRenderer content={intro} />
                    </div>
                ) : plain && (
                    <p className="intro">{plain}</p>
                )}
                {(!!member.field.length || (url && !rich)) && (
                    <dl className="spec">
                        {!!member.field.length && (
                            <div>
                                <dt>Research</dt>
                                <dd>{member.field.join(" · ")}</dd>
                            </div>
                        )}
                        {url && !rich && (
                            <div>
                                <dt>Link</dt>
                                <dd>
                                    <a className="lnk" href={url} target="_blank" rel="noopener noreferrer">
                                        {url.replace(/^https?:\/\//, "").replace(/\/$/, "")} <ArrowUpRight size={15} aria-hidden />
                                    </a>
                                </dd>
                            </div>
                        )}
                    </dl>
                )}
                <section className="sh-block">
                    <h2>{publicOnly ? "Public posts" : "Posts"}</h2>
                    {posts.length ? (
                        <ul className="files">
                            {posts.map((p) => (
                                <li key={p.slug}>
                                    <Link href={`/blog/${p.slug}`} prefetch={false}>
                                        <span className="ft">
                                            {p.title}
                                            {!!p.tags.length && <span className="tags">
                                                {p.tags.map((t) => (
                                                    <i key={t}>{t}</i>
                                                ))}
                                            </span>}
                                        </span>
                                        <time className="fd" dateTime={p.date.replaceAll(".", "-")}>{p.date}</time>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="empty">{publicOnly ? "No public posts yet." : "No posts yet."}</p>
                    )}
                </section>
            </div>

            <nav className="rack" ref={rack} aria-label="Browse member cards">
                {cards.map((c, i) => (
                    <RackSlot key={c.id} card={c} order={i} current={c.id === member.id} />
                ))}
            </nav>
        </main>
    );
}
