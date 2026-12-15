// Positions are measured in card pitches. Resize and wrap without reordering
// the DOM or moving keyboard focus to another copy of a project.
export function mountReel(track: HTMLUListElement) {
    const slots = Array.from(track.children) as HTMLLIElement[];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const count = slots.length;
    let frame = 0, previous = 0, width = 0, pitch = 1, origin = 0;
    let position = 0, hover = false, visible = false;
    let focus = false, modal = false, resume = 0, wheelEnd = 0;
    let travel: { from: number; to: number; start: number; duration: number } | null = null;
    let drag: {
        id: number; x: number; y: number; from: number;
        last: number; time: number; velocity: number; moved: boolean;
    } | null = null;
    let suppressClick = false;
    const mod = (x: number, n: number) => ((x % n) + n) % n;
    const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));

    function left(index: number) {
        return mod(origin + (index - position + 1) * pitch, count * pitch) - pitch;
    }
    function paint() {
        slots.forEach((slot, index) => {
            slot.style.transform = `translate3d(${left(index).toFixed(3)}px, 0, 0)`;
        });
    }
    function measure() {
        const style = getComputedStyle(track);
        width = track.clientWidth;
        pitch = slots[0].getBoundingClientRect().width + parseFloat(style.columnGap);
        origin = parseFloat(style.paddingLeft);
        paint();
    }
    function canDrift() {
        return !motion.matches && !hover && !focus && !drag && !modal;
    }
    function wake() {
        if (!frame && visible && !document.hidden && !modal && (travel || canDrift())) {
            frame = requestAnimationFrame(step);
        }
    }
    function step(now: number) {
        frame = 0;
        if (!visible || document.hidden || modal) return;
        const elapsed = Math.min(48, now - previous);
        previous = now;
        if (travel) {
            const t = Math.max(0, Math.min(1, (now - travel.start) / travel.duration));
            position = travel.to + (travel.from - travel.to) * (1 - t) ** 3.5;
            if (t === 1) travel = null;
        } else if (canDrift() && now >= resume) {
            position = mod(position + elapsed / 19500, count);
        }
        paint();
        wake();
    }
    function settle(to: number) {
        const start = performance.now();
        resume = start + 1750;
        if (motion.matches) {
            travel = null;
            position = to;
            paint();
            return;
        }
        travel = { from: position, to, start, duration: 520 + Math.min(2, Math.abs(to - position)) * 70 };
        wake();
    }
    function advance(by: number) {
        if (drag) return;
        clearTimeout(wheelEnd);
        settle(Math.round(travel?.to ?? position) + by);
    }
    function down(e: PointerEvent) {
        if (!e.isPrimary || e.button !== 0) return;
        clearTimeout(wheelEnd);
        suppressClick = false;
        travel = null;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: position,
            last: e.clientX, time: e.timeStamp, velocity: 0, moved: false };
    }
    function move(e: PointerEvent) {
        if (!drag || drag.id !== e.pointerId) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.moved) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
            if (Math.abs(dy) > Math.abs(dx)) {
                drag = null;
                wake();
                return;
            }
            drag.moved = true;
            track.setPointerCapture(e.pointerId);
            track.dataset.dragging = "true";
        }
        const dt = Math.max(8, e.timeStamp - drag.time);
        drag.velocity = .6 * drag.velocity + .4 * (drag.last - e.clientX) / dt;
        drag.last = e.clientX;
        drag.time = e.timeStamp;
        position = drag.from - dx / pitch;
        paint();
    }
    function up(e: PointerEvent) {
        if (!drag || drag.id !== e.pointerId) return;
        const gesture = drag;
        drag = null;
        delete track.dataset.dragging;
        if (gesture.moved) {
            suppressClick = true;
            const distance = position - gesture.from;
            const flick = e.type === "pointerup" && e.timeStamp - gesture.time < 100
                ? clamp(gesture.velocity * 125 / pitch, .65) : 0;
            const start = Math.round(gesture.from);
            let next = Math.round(position + flick);
            if (Math.abs(distance) < 1) {
                // A quick flick on a narrow phone should not skip a project.
                next = start + clamp(next - start, 1);
                if (next === start && Math.abs(distance) > .16) next += Math.sign(distance);
            }
            settle(next);
        }
        wake();
    }
    function click(e: MouseEvent) {
        if (suppressClick && e.detail > 0) {
            e.preventDefault();
            e.stopPropagation();
        }
        suppressClick = false;
    }
    function wheel(e: WheelEvent) {
        if (e.ctrlKey || drag) return;
        const delta = e.deltaX || (e.shiftKey ? e.deltaY : 0);
        if (!delta || (!e.shiftKey && Math.abs(delta) <= Math.abs(e.deltaY))) return;
        e.preventDefault();
        clearTimeout(wheelEnd);
        if (e.deltaMode !== 0 || e.shiftKey) {
            advance(Math.sign(delta));
        } else {
            travel = null;
            position += delta / pitch;
            resume = performance.now() + 1300;
            paint();
            wheelEnd = window.setTimeout(() => settle(Math.round(position)), 140);
        }
    }
    function focusIn(e: FocusEvent) {
        const button = e.target as HTMLElement;
        if (!button.matches(":focus-visible")) return;
        const index = slots.indexOf(button.closest("li")!);
        if (index === -1) return;
        focus = true;
        travel = null;
        // A tab stop must never sit behind the clipped edge of the reel.
        const x = left(index);
        if (x < 0 || x + slots[index].offsetWidth > width) {
            position = index;
            paint();
        }
    }
    function focusOut() { focus = false; wake(); }
    function keys(e: KeyboardEvent) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const i = slots.indexOf((e.target as HTMLElement).closest("li")!);
        if (i === -1) return;
        e.preventDefault();
        const next = mod(i + (e.key === "ArrowRight" ? 1 : -1), count);
        slots[next].querySelector("button")?.focus({ preventScroll: true });
    }
    function enter(e: PointerEvent) { if (e.pointerType === "mouse") hover = true; }
    function leave() { hover = false; wake(); }
    function motionChange() {
        if (motion.matches && travel) settle(travel.to);
        wake();
    }

    const events = new AbortController();
    const options = { signal: events.signal };
    track.addEventListener("pointerdown", down, options);
    track.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", up, options);
    window.addEventListener("pointercancel", up, options);
    track.addEventListener("lostpointercapture", up, options);
    track.addEventListener("click", click, { ...options, capture: true });
    track.addEventListener("wheel", wheel, { ...options, passive: false });
    track.addEventListener("pointerenter", enter, options);
    track.addEventListener("pointerleave", leave, options);
    track.addEventListener("keydown", keys, options);
    track.addEventListener("focusin", focusIn, options);
    track.addEventListener("focusout", focusOut, options);
    motion.addEventListener("change", motionChange, options);
    document.addEventListener("visibilitychange", wake, options);

    const resize = new ResizeObserver(measure);
    resize.observe(track);
    const view = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
    });
    view.observe(track);
    measure();
    resume = performance.now() + 1150;
    return {
        advance,
        setModal(value: boolean) { modal = value; wake(); },
        dispose() {
            events.abort();
            clearTimeout(wheelEnd);
            cancelAnimationFrame(frame);
            resize.disconnect();
            view.disconnect();
        },
    };
}
