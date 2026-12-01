import { notFound } from "next/navigation";
import { getGuidedAssessment } from "@/lib/guided-projects/guided-assessment-server";
import MatchingAssessmentQuiz from "@/components/guided-projects/MatchingAssessmentQuiz";
import { availableReactGuidedProjects, isActiveReactProject } from "@/lib/guided-projects/react-projects";

export default async function ReactAssessmentPage({params}:{params:Promise<{projectSlug:string}>}) {
  const {projectSlug}=await params;
  if (!isActiveReactProject(projectSlug)) notFound();
  const config=availableReactGuidedProjects[projectSlug];
  const assessment=await getGuidedAssessment(projectSlug);
  return <MatchingAssessmentQuiz
    slug={projectSlug}
    projectName={config.title}
    description={`Finish the ${config.title} learning journey by answering three practical questions about React and the concepts you used while building the app.`}
    assessment={{
      assessmentTitle:assessment.assessmentTitle,
      questions:assessment.questions,
      isUnlocked:assessment.isUnlocked,
      isCompleted:assessment.isCompleted,
      completedAt:assessment.completedAt,
      completedMissions:assessment.completedMissions,
      totalMissions:assessment.totalMissions,
    }}
    savedScore={assessment.savedScore}
  />;
}
