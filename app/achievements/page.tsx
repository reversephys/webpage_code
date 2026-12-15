import { LabSection } from "@/components/LabSection";
import { Timeline } from "@/components/showcase/Timeline";
import { getAchievementsContent } from "@/lib/achievements";
import { readShowcase } from "@/lib/showcase";

export const dynamic = "force-dynamic";
export const metadata = {
    title: "Achievements — Physical Lab",
    description: "Competition awards and research milestones from the Physical Lab team.",
};

export default function AchievementsPage() {
    const { preamble, records } = readShowcase(getAchievementsContent());
    return (
        <LabSection title="Achievements" description={metadata.description} preamble={preamble}>
            {records.length > 0 && <Timeline records={records} />}
        </LabSection>
    );
}
