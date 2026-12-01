import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isActiveReactProject } from "@/lib/guided-projects/react-projects";
import { requireProjectEnrollment } from "@/lib/guided-projects/enrollment";

export default async function ReactAssessmentLayout({ children, params }: { children: ReactNode; params: Promise<{ projectSlug: string }> }) {
  const { projectSlug } = await params;
  if (!isActiveReactProject(projectSlug)) notFound();
  await requireProjectEnrollment(projectSlug);
  return children;
}
