// The published files use a level-two heading per record followed by a few
// bold fields. Keep prose, images, tables and unknown fields as Markdown.
type Field = "period" | "role" | "date" | "award" | "team";

export type LabRecord = Partial<Record<Field, string>> & {
    title: string;
    body: string;
};

export function readShowcase(source: string | null) {
    const preamble: string[] = [];
    const sections: { heading: string; lines: string[] }[] = [];
    let lines = preamble;
    let fence = "";
    for (const line of (source ?? "").split(/\r?\n/)) {
        const code = line.match(/^ {0,3}(`{3,}|~{3,})/);
        if (code) {
            if (!fence) fence = code[1];
            else if (line.trim().startsWith(fence) && line.trim().replaceAll(fence[0], "") === "") fence = "";
        }
        const heading = !fence && line.match(/^ {0,3}##\s+(.+?)\s*$/);
        if (heading) {
            lines = [];
            sections.push({ heading: heading[1], lines });
        } else lines.push(line);
    }

    const records = sections.map(({ heading, lines }) => {
        const fields: Partial<Record<Field, string>> = {};
        const body: string[] = [];
        let readingFields = true;
        for (const line of lines) {
            if (!readingFields || !line.trim()) {
                body.push(line);
                continue;
            }
            const field = line.match(/^\s*(?:[-*]\s+)?\*\*(Period|Role|Date|Award|Team|Details?):?\*\*\s*:?\s*(.*)$/i);
            const key = field?.[1].toLowerCase();
            if (field && key && !key.startsWith("detail")) {
                fields[key as Field] = field[2].replace(/<br\s*\/?>\s*$/i, "").trim();
            } else {
                readingFields = false;
                body.push(field ? field[2] : line);
            }
        }
        return { title: heading, ...fields, body: body.join("\n").trim() };
    });
    return { preamble: preamble.join("\n").trim(), records };
}

export function formatMonth(value: string, monthOnly = false) {
    const match = value.match(/^(\d{4})[./-](0?[1-9]|1[0-2])$/);
    if (!match) return value;
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
    return date.toLocaleDateString("en-US", {
        month: monthOnly ? "long" : "short",
        year: monthOnly ? undefined : "numeric",
        timeZone: "UTC",
    });
}
