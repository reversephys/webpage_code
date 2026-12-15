import styles from "./LabView.module.css";

const RESEARCH_AREAS = [
    {
        title: "Hardware Reverse Engineering",
        body: "We dissect the internal architecture of hardware systems. From verifying internal logic to component-level precision analysis, we reveal how systems truly operate.",
    },
    {
        title: "Side-Channel Analysis & Fault Injection",
        body: "We induce micro-perturbations or capture side-channel signals to bypass seemingly impenetrable security boundaries.",
    },
    {
        title: "Wireless & RF Security",
        body: "We investigate wireless communication attack vectors, focusing on RF (Radio Frequency) protocols. By reverse engineering proprietary signals and analyzing OTA (Over-the-Air) transmissions, we verify vulnerabilities in wireless control systems.",
    },
    {
        title: "Security Verification Tools",
        body: "We do not wait for external tools to be built. By crafting custom security tools and conducting hands-on tests on live hardware, we ensure our security is practical and verifiable.",
    },
];

export function ResearchAreas() {
    return (
        <ul className={styles.areas}>
            {RESEARCH_AREAS.map(({ title, body }) => (
                <li key={title} data-enter="unfold">
                    <h3>{title}</h3>
                    <p data-enter-trigger="">{body}</p>
                </li>
            ))}
        </ul>
    );
}
