import { LabSection } from "@/components/LabSection";
import { Projects } from "@/components/showcase/Projects";
import { getProjectsContent } from "@/lib/projects";
import { readShowcase } from "@/lib/showcase";

export const dynamic = "force-dynamic";
export const metadata = {
    title: "Projects — Physical Lab",
    description: "We build training boards and study the security of chips, firmware, and wireless devices.",
};

export default function ProjectsPage() {
    const { preamble, records } = readShowcase(getProjectsContent());
    if (records.length) return <Projects records={records} preamble={preamble} />;
    return <LabSection title="Projects" description={metadata.description} preamble={preamble} />;
}
