import { LabSection } from "@/components/LabSection";
import { Projects } from "@/components/showcase/Projects";
import { getProjectsContent } from "@/lib/projects";
import { readShowcase } from "@/lib/showcase";

// Read from Contents, which only changes by hand: built once, re-read at most every minute.
export const revalidate = 60;
export const metadata = {
    title: "Projects — Physical Lab",
    description: "We build training boards and study the security of chips, firmware, and wireless devices.",
};

export default function ProjectsPage() {
    const { preamble, records } = readShowcase(getProjectsContent());
    if (records.length) return <Projects records={records} preamble={preamble} />;
    return <LabSection title="Projects" description={metadata.description} preamble={preamble} />;
}
