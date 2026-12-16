import type { CSSProperties } from "react";
import styles from "./RevealHeading.module.css";

function letters(text: string) {
    return [...text].map((char, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties}>{char}</span>
    ));
}

export function RevealHeading({ lead, end, glint = false }: { lead: string; end?: string; glint?: boolean }) {
    return (
        <h1 className={styles.heading} aria-label={end ? `${lead} ${end}` : lead}>
            <span aria-hidden="true">{letters(lead)}</span>
            {end && <>{" "}
                <span aria-hidden="true" className={glint ? styles.glint : undefined}
                    style={{ "--offset": [...lead].length + 1 } as CSSProperties}>
                    {letters(end)}
                </span>
            </>}
        </h1>
    );
}
