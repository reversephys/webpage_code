import { useId } from "react";

const repeat = (count: number, draw: (index: number) => React.ReactNode) =>
    Array.from({ length: count }, (_, i) => draw(i));

const round = (x: number) => Math.round(x * 10) / 10;
const shadow = "#10151f";
const ice = "#dfedff";
const blue = "#809fff";

type Ink = { id: string; line: string; metal: string };

function Ripple({ id, line }: Ink) {
    // Each ring is a horizontal section of a damped radial wave.
    return (
        <g transform="translate(0 21)">
            <g opacity=".3" stroke={blue} strokeDasharray="2 5">
                <ellipse rx="155" ry="47" />
                <path d="M-153 0H153m-262-34 218 68M-109 34l218-68" />
            </g>
            <defs>
                <path id={`${id}-ray`} d="M0-92C10-114 21-62 30-35S46 5 54 5S72-9 81-9S108 7 116 7S134-1 141-3"/>
            </defs>
            {repeat(36, i => {
                const r = 141 - 3.94 * i;
                const z = -87 * Math.exp(-((r / 31) ** 2)) + 16 * Math.cos((r - 48) / 11) * Math.exp(-r / 140);
                return (
                    <ellipse key={i} rx={round(r)} ry={round(.303 * r)} cy={round(z)}
                        stroke={line} fill={shadow} fillOpacity=".28" strokeWidth={i % 6 ? .86 : 1.55} />
                );
            })}
            <g stroke={blue} opacity=".74" strokeWidth=".73">
                {repeat(22, i => {
                    const a = i * Math.PI / 21;
                    return <use key={i} href={`#${id}-ray`}
                        transform={`matrix(${Math.cos(a).toFixed(3)} ${(.303 * Math.sin(a)).toFixed(3)} 0 1 0 0)`} />;
                })}
            </g>
            <path d="M-20-91H20M0-99V-83" opacity=".54" stroke={blue} strokeDasharray="2 3" />
            <circle cy="-91" r="3" fill={ice} />
        </g>
    );
}

function Board({ id, line, metal }: Ink) {
    const board = `#${id}-base`, trace = `#${id}-trace`;
    return (
        <g transform="matrix(.97 -.44 .9 .48 -126 6)" strokeWidth="1.45">
            <defs>
                <path id={board.slice(1)} d="M8 0H147L155 8V106L147 114H8L0 106V8Z" />
                <g id={trace.slice(1)} stroke={blue} strokeWidth="1.3">
                    <path d="M-19-7V-32L-28-41H-44M-13-7V-33L-20-40V-47M-7-7V-37L-4-40V-49M-1-7V-31L8-40H15M5-7V-27L11-33H31M11-7V-24L15-28H25M17-7V-22H27" />
                    <path stroke={ice} strokeWidth="9" strokeDasharray="2.5 3.5" d="M-22-23H23" />
                    <circle cx="-44" cy="-41" r="2"/><circle cx="32" cy="-33" r="2"/>
                    <circle cx="26" cy="-28" r="2"/><circle cx="17" cy="-40" r="2"/>
                </g>
            </defs>
            <use href={board} x="-6" y="6" fill={shadow} stroke={metal} strokeWidth="3" />
            <use href={board} fill="#121c30" stroke={line} strokeWidth="2" />
            <rect x="5" y="5" width="145" height="104" rx="6" stroke={blue} opacity=".48" />
            {repeat(4, i => (
                <circle key={i} cx={i % 2 ? 142 : 13} cy={i < 2 ? 13 : 101} r="5" stroke={ice} fill={shadow} />
            ))}
            <g transform="translate(77 58)">
                {repeat(4, i => <use key={i} href={trace} transform={`rotate(${i * 90})`} />)}
                <rect x="-22" y="-22" width="44" height="44" rx="3" fill={shadow} stroke={blue}/>
                <rect x="-17" y="-27" width="44" height="44" rx="3" fill="#17243d" stroke={line} strokeWidth="2"/>
                <path d="M-12-12H22M-12-7H22M-12-2H22M-12 3H22" stroke={blue} opacity=".7"/>
                <circle cx="-10" cy="-20" r="2.25" fill={ice} />
            </g>
            <path d="M15 33V85M142 31V85" stroke={metal} strokeWidth="9" strokeDasharray="5 4" />
            <path d="M30 17V33M33 84V100M120 21V37M113 89V101" stroke={line} strokeWidth="11" strokeDasharray="3 3"/>
            <path d="M11 67H-8V45L0 37H20V59Z" stroke={ice} fill={shadow} />
            <path d="M-8 45H11V67M11 45L20 37" stroke={blue} />
        </g>
    );
}

function Turbine({ id, line, metal }: Ink) {
    const wing = `#${id}-wing`;
    return (
        <g transform="rotate(-14) scale(1 .67) translate(0 -7)">
            <defs>
                <g id={wing.slice(1)}>
                    <path d="M-7-26Q-17-62 18-87L42-78Q4-59 4-25Z" fill={line} fillOpacity=".19" stroke={line} />
                    <path d="M-4-26Q-9-60 27-83M0-26Q-2-60 36-80" stroke={line} opacity=".75" strokeWidth=".9"/>
                </g>
            </defs>
            {repeat(4, i => <circle key={i} r="99" cy={12 - i * 3} stroke={metal} />)}
            <circle r="99" fill={shadow} stroke={metal} strokeWidth="2"/>
            <circle r="94" stroke={line} strokeWidth="3" strokeDasharray="1 4"/>
            <circle r="90" stroke={line} />
            {repeat(16, i => <use key={i} href={wing} transform={`rotate(${i * 22.5})`} />)}
            <circle r="27" fill="#1b2953" stroke={line}/>
            <circle cy="-4" r="27" fill={shadow} stroke={metal} strokeWidth="2" />
            <circle cy="-4" r="21" stroke={blue} strokeDasharray="1 3" />
            <circle cy="-4" r="11" stroke={metal} strokeWidth="3" />
            <circle cy="-4" r="4" fill={ice} />
        </g>
    );
}

function Coil({ id, line }: Ink) {
    const loop = `#${id}-loop`;
    return (
        <g transform="rotate(-10)">
            <defs><ellipse id={loop.slice(1)} rx="44" ry="16" stroke={line} /></defs>
            {repeat(52, i => {
                const t = i * Math.PI / 26;
                const x = round(81 * Math.cos(t)), y = round(34 * Math.sin(t));
                return <use key={i} href={loop} transform={`translate(${x} ${y}) rotate(${round(i * 540 / 52)})`} />;
            })}
        </g>
    );
}

function Pulse({ id, line }: Ink) {
    const signal = `#${id}-signal`;
    return (
        <g transform="rotate(5)">
            <defs>
                <path id={signal.slice(1)} d="M-131 14H-84Q-80 14-77 11L-70 5L-61 23L-54 14H-29L-17-54L-7 45L5-28L14 17L21-8L31 9L44 14H65L71-2L75 14H131"/>
            </defs>
            <g stroke={blue} opacity=".5">
                <path d="M-154 32H109L154-4H-109ZM-57-62V70M66-55V74" strokeDasharray="2 5"/>
                <path d="M-57 27v10M-62 32h10M66-9V1M61-4H71"/>
            </g>
            {repeat(25, i => <use key={i} href={signal} x={22 - 1.84 * i} y={-18 + 1.5 * i} stroke={line}
                opacity={round(.33 + i / 36)} strokeWidth={i === 24 ? 1.8 : .83} />)}
        </g>
    );
}

function Lock({ id, line, metal }: Ink) {
    const wires = `#${id}-wires`;
    return (
        <>
            <defs>
                <g id={wires.slice(1)} stroke={line} opacity=".77">
                    <path d="M41 9H87L113-17H130M43 17H91L108 0H150M42 25H117M44 33H89L108 52H137M36 41H82L106 65"/>
                    <circle cx="133" cy="-17" r="3"/><circle cx="120" cy="25" r="3"/><circle cx="109" cy="67" r="3"/>
                </g>
            </defs>
            <use href={wires}/><use href={wires} transform="scale(-1 1)"/>
            <g transform="rotate(-9)">
                {repeat(7, i => <path key={i} d={`M-${27 + i * 2} 0V-29a${27 + i * 2} ${27 + i * 2} 0 0 1 ${54 + i * 4} 0V0`} stroke={metal} />)}
                {repeat(5, i => <rect key={i} x={-45 - 2 * i} y={-20 + i} rx="10" width="98" height="80" stroke={line} fill={shadow}/>)}
                <rect x="-47" y="-10" width="86" height="68" rx="7" stroke={blue} opacity=".8"/>
                <path d="M-8 26a10 10 0 1 1 8 0L3 42H-11Z" stroke={ice} fill={metal} />
                {repeat(4, i => <circle key={i} cx={i % 2 ? 30 : -38} cy={i < 2 ? 0 : 48} r="2.5" stroke={ice}/>)}
            </g>
        </>
    );
}

function Field({ id, line, metal }: Ink) {
    const poles = `#${id}-field`;
    return (
        <g transform="rotate(-9)">
            <defs>
                <g id={poles.slice(1)} stroke={line}>
                    {repeat(13, i => (
                        <path key={i} d={`M-45 0 C-${29 + i * 19} -${11 + i * 6.7} ${29 + i * 19} -${11 + i * 6.7} 45 0`}/>
                    ))}
                </g>
            </defs>
            <use href={poles}/><use href={poles} transform="scale(1 -1)"/>
            <rect x="-45" y="-13" width="90" height="26" fill={shadow} stroke={metal} />
            {repeat(16, i => <ellipse key={i} cx={-45 + i * 6} rx="5" ry="13" fill={shadow} stroke={i % 5 ? blue : ice} />)}
        </g>
    );
}

function Illustration({ title, ...ink }: Ink & { title: string }) {
    const key = title.toLowerCase();
    if (key.includes("rf experiment")) return <Ripple {...ink} />;
    if (key.includes("badge")) return <Board {...ink} />;
    if (key.includes("gpu")) return <Turbine {...ink} />;
    if (key.includes("tesla")) return <Pulse {...ink} />;
    if (key.includes("trezor")) return <Lock {...ink} />;
    if (key.includes("magbackdoor")) return <Field {...ink} />;
    if (key.includes("firmwire")) return <Coil {...ink} />;
    return (
        <g transform="rotate(-12)">
            {repeat(22, i => <ellipse key={i} stroke={ink.line} rx="104" ry="43"
                transform={`rotate(${i * 2 - 21}) scale(1 ${1 - i / 32})`} />)}
        </g>
    );
}

export function ProjectArt({ title }: { title: string }) {
    const id = useId();
    return (
        <svg aria-hidden="true" viewBox="0 0 400 180" fill="none" strokeLinejoin="round">
            <defs>
                <linearGradient id={`${id}-line`} x1="0" y1="0" x2=".93" y2=".55">
                    <stop stopColor="#4e68be"/>
                    <stop offset=".3" stopColor="#b7ceff"/>
                    <stop offset=".46" stopColor="#e6efff"/>
                    <stop offset=".72" stopColor="#5b7ad3"/>
                    <stop offset="1" stopColor="#93aafb"/>
                </linearGradient>
                <linearGradient id={`${id}-metal`} x1=".2" y1="0" x2=".8" y2="1">
                    <stop stopColor="#748dde"/>
                    <stop offset=".24" stopColor="#e4ecff"/>
                    <stop offset=".5" stopColor="#596ca9"/>
                    <stop offset=".84" stopColor="#d5e2ff"/>
                    <stop offset="1" stopColor="#798ed6"/>
                </linearGradient>
            </defs>
            <g transform="translate(200 90)">
                <Illustration title={title} id={id} line={`url(#${id}-line)`} metal={`url(#${id}-metal)`} />
            </g>
        </svg>
    );
}
