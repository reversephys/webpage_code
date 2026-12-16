import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { RevealHeading } from "./RevealHeading";
import motion from "./SectionMotion.module.css";
import { Exhibit } from "./showcase/Exhibit";
import styles from "./LabSection.module.css";

type Props = {
    title: "Projects" | "Achievements";
    description: string;
    preamble: string;
    children?: React.ReactNode;
};

export function LabSection({ title, description, preamble, children }: Props) {
    const projects = title === "Projects";
    return (
        <main className={styles.section}>
            <header className={`${styles.hero} ${motion.intro}`}>
                <div>
                    <RevealHeading lead={title} />
                    <p>{description}</p>
                    <div className={styles.actions}>
                        <a href="#archive">{projects ? "View projects" : "View timeline"} <ArrowDown size={16} aria-hidden /></a>
                        <Link href={projects ? "/achievements" : "/projects"}>
                            {projects ? "Achievements" : "Projects"} <ArrowRight size={16} aria-hidden />
                        </Link>
                    </div>
                </div>
                <Exhibit kind={projects ? "scope" : "medal"} />
            </header>
            <section id="archive" className={styles.archive} aria-label={projects ? "Project archive" : "Timeline"}>
                {preamble && <article className={styles.prose}><MarkdownRenderer content={preamble} /></article>}
                {children || (!preamble && <p className={styles.empty}>No {title.toLowerCase()} have been published yet.</p>)}
            </section>
        </main>
    );
}
