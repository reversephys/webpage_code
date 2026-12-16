import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import type { CardMember } from "@/lib/sdcard/design";
import { RevealHeading } from "@/components/RevealHeading";
import { RevealSection } from "@/components/RevealSection";
import motion from "@/components/SectionMotion.module.css";
import { Processor } from "./Processor";
import { ResearchAreas } from "./ResearchAreas";
import { MemberFan } from "./MemberFan";
import styles from "./LabView.module.css";

const TRAITS = [
    {
        title: "Passion for Hardware Hacking",
        body: "Individuals with a genuine interest in hardware hacking and physical layer reverse engineering.",
    },
    {
        title: "Deep-Dive Experience",
        body: "Those who have experience diving deep into a topic of interest.",
    },
    {
        title: "Continuous Self-Improvement",
        body: "Proactive learners who pursue self-improvement daily in a self-driven, non-coercive culture.",
    },
    {
        title: "Courage to Share",
        body: "Brave creators willing to share their research, experiences, and failures openly.",
    },
    {
        title: "Community Fit",
        body: "Collaborative peers who seek daily community integration and fit smoothly with existing members.",
    },
];

export function LabView({ fan }: { fan: CardMember[] }) {
    return (
        <main className={styles.page} id="lab">
            <section className={`${styles.intro} ${motion.intro}`} id="mission">
                <div>
                    <RevealHeading lead="Mission" />
                    <p className={styles.tagline}>Defining the Frontiers of the Physical Layer</p>
                    <p>Physical Lab is a collective of researchers, engineers, and hackers dedicated to exploring the hidden phenomena within hardware and physical systems. In an era where everything is hyper-connected, we believe the physical layer is the frontline where security succeeds or fails, and the final frontier where true innovation begins.</p>
                    <div className={styles.actions}>
                        <a href="#research">Research <ArrowDown size={16} aria-hidden /></a>
                        <a href="#join">Join us <ArrowDown size={16} aria-hidden /></a>
                    </div>
                </div>
                <Processor />
            </section>

            <RevealSection className={styles.section} id="research" aria-labelledby="research-heading">
                <div className={styles.researchHeading} data-enter="rise">
                    <h2 id="research-heading">Research Areas</h2>
                    <Signal />
                </div>
                <ResearchAreas />
            </RevealSection>

            {fan.length > 0 && <MemberFan members={fan} />}

            <RevealSection className={styles.section} id="join" aria-labelledby="community-heading talent-heading">
                <div id="community" data-enter="rise">
                    <h2 id="community-heading">Community Vision</h2>
                    <p>Hardware security research requires specialized equipment and environments, which can be difficult for individual researchers to establish. Physical Lab is formed to provide these resources and foster technical exchanges. Rather than short-term project cohorts, we aim to build a daily research community where enthusiasts naturally share findings, inspire one another, and access environments that cannot be built alone.</p>
                    <div className={styles.actions}>
                        <Link href="/notice">View notices <ArrowRight size={16} aria-hidden /></Link>
                        {!fan.length && <Link href="/member">Meet the Members <ArrowRight size={16} aria-hidden /></Link>}
                    </div>
                </div>
                <div>
                    <h2 id="talent-heading" data-enter="rise">Ideal Talent Profile</h2>
                    <ol className={styles.traits}>
                        {TRAITS.map(({ title, body }, i) => (
                            <li key={title} data-enter="rise">
                                <span className={styles.number} aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                                <div>
                                    <h3>{title}</h3>
                                    <p>{body}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </RevealSection>
        </main>
    );
}

// Offset the same sampled signal in depth to form a light wireframe surface.
function Signal() {
    const points = Array.from({ length: 121 }, (_, x) => {
        const t = (x - 60) / 14;
        const wave = Math.exp(-t * t / 3) * Math.cos(4 * t);
        return `${x * 2.5},${(-wave * 49).toFixed(1)}`;
    });
    return (
        <svg viewBox="0 0 360 150" className={styles.signal} fill="none" aria-hidden>
            <defs>
                <polyline id="lab-signal" points={points.join(" ")} stroke="currentColor" />
            </defs>
            {Array.from({ length: 20 }, (_, i) => (
                <use
                    key={i}
                    href="#lab-signal"
                    transform={`translate(${56 - i * 2.8} ${55 + i * 2.1}) scale(1 ${1 - 0.004 * (i - 10) ** 2})`}
                    opacity={0.14 + i * 0.04}
                />
            ))}
        </svg>
    );
}
