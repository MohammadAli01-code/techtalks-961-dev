import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getGuidedLearningPath } from "@/lib/guided-projects/guided-server";
import { availableReactGuidedProjects, isActiveReactProject } from "@/lib/guided-projects/react-projects";
import MissionWorkspace from "@/components/guided-projects/MissionWorkspace";
import MissionImagePreview from "@/app/projects/personal-portfolio/levels/[levelNumber]/MissionImagePreview";

export default async function ReactMissionPage({ params }: { params: Promise<{ projectSlug: string; levelNumber: string; missionNumber: string }> }) {
  const { projectSlug, levelNumber, missionNumber } = await params;
  if (!isActiveReactProject(projectSlug)) notFound();
  const level=Number(levelNumber), number=Number(missionNumber);
  if (!Number.isSafeInteger(level) || level<1 || String(level)!==levelNumber ||
      !Number.isSafeInteger(number) || number<1 || String(number)!==missionNumber) notFound();
  const base=`/projects/${projectSlug}`;
  const href=(ln:number,mn:number)=>`${base}/levels/${ln}/missions/${mn}`;
  const supabase=await createClient();
  const {data,error}=await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect(`/login?next=${encodeURIComponent(href(level,number))}`);
  const {missions,levels}=await getGuidedLearningPath(projectSlug);
  const idx=missions.findIndex((m)=>m.level===level&&m.number===number);
  if (idx<0 || !levels[level]) notFound();
  const mission=missions[idx];
  const {data:progress,error:progressError}=await supabase.from("mission_progress")
    .select("mission_id").eq("user_id",data.claims.sub).in("mission_id",missions.map((m)=>m.id));
  if(progressError) throw new Error("Unable to load mission progress.");
  const finished=new Set((progress??[]).map((p)=>p.mission_id));
  const blocker=missions.slice(0,idx).find((m)=>!finished.has(m.id));
  if(blocker) redirect(href(blocker.level,blocker.number));
  const {data:taskRows,error:taskError}=await supabase.from("task_progress")
    .select("task_id").eq("user_id",data.claims.sub).in("task_id",mission.taskItems.map((t)=>t.id));
  if(taskError) throw new Error("Unable to load your task progress.");
  const previous=missions[idx-1],next=missions[idx+1];
  const config=availableReactGuidedProjects[projectSlug];
  return <MissionWorkspace
    key={`${projectSlug}-${level}-${number}`}
    projectName={config.title}
    projectSlug={projectSlug}
    totalMissions={missions.length}
    mission={mission}
    levelGoal={levels[level].goal}
    levelGiven={levels[level].given}
    roadmapHref={`${base}/levels/${level}`}
    initialCompletedTaskIds={(taskRows??[]).map((r)=>r.task_id)}
    initialMissionCompleted={finished.has(mission.id)}
    previousMission={previous?{label:`Mission ${previous.number}`,href:href(previous.level,previous.number)}:undefined}
    nextMission={next?{label:`Mission ${next.number}`,href:href(next.level,next.number),level:next.level}:undefined}
    finalAssessmentHref={`${base}/assessment`}
    showDetailedInstructions
    solutionDownloadHref={`/react-reference/${projectSlug}/mission-${String(mission.number).padStart(2,"0")}.zip`}
    imagePreview={mission.image?<MissionImagePreview src={mission.image} alt={`Expected output of mission ${mission.number}`} missionNumber={mission.number} missionTitle={mission.title}/>:undefined}
  />;
}
