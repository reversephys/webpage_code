"use client";

import Link from "next/link";
import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { FlatCard } from "@/components/sd/FlatCard";
import { profileHref, type CardMember } from "@/lib/sdcard/design";
import { newHover, sd, wake, type Slot } from "@/lib/sdcard/store";
import "./members.css";

/**
 * Registers a card-sized box with the 3D engine and tracks the pointer over the
 * surrounding link, so the card can lift and tilt towards it.
 */
function useSlot(slots: Map<string, Slot>, member: CardMember, order: number) {
    const box = useRef<HTMLSpanElement>(null);
    const hov = useRef(newHover());

    useEffect(() => {
        if (!box.current) return;
        slots.set(member.id, { el: box.current, hov: hov.current, order, member });
        wake();
        return () => {
            slots.delete(member.id);
        };
    }, [slots, member, order]);

    const handlers = {
        onPointerEnter: () => {
            hov.current.on = true;
        },
        onPointerLeave: () => {
            hov.current.on = false;
        },
        onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
            const r = e.currentTarget.getBoundingClientRect();
            hov.current.x = (e.clientX - r.left) / r.width - 0.5;
            hov.current.y = (e.clientY - r.top) / r.height - 0.5;
        },
        onFocus: () => {
            hov.current.on = true;
            hov.current.x = 0;
            hov.current.y = 0;
        },
        onBlur: () => {
            hov.current.on = false;
        },
    };
    return { box, handlers };
}

/** One member in the members grid. */
export function GridSlot({ card, order }: { card: CardMember; order: number }) {
    const { box, handlers } = useSlot(sd.slots, card, order);
    return (
        <Link className="slot" href={profileHref(card)} {...handlers}>
            <span className="slot-arrow" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={1.6} />
            </span>
            <span className="slot-card" ref={box}>
                <FlatCard member={card} k={14} />
            </span>
            <span className="slot-cap">
                <b>{card.name}</b>
                {card.role}
            </span>
        </Link>
    );
}

/** One member in the rack along the bottom of a profile. */
export function RackSlot({ card, order, current }: { card: CardMember; order: number; current: boolean }) {
    const { box, handlers } = useSlot(sd.minis, card, order);
    return (
        <Link
            className={clsx("mini", current && "on")}
            href={profileHref(card)}
            title={card.name}
            aria-label={card.name}
            aria-current={current ? "page" : undefined}
            {...handlers}
        >
            <span className="mini-card" ref={box}>
                <FlatCard member={card} k={5} always={current} />
            </span>
            <span className="mini-name">{card.name}</span>
        </Link>
    );
}
