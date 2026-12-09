-- Keep the stored final Todo List solution in sync with the checkpoint ZIP.
-- This updates only tutorial content and preserves all learner progress.
update public.missions as m
set final_answer = replace(m.final_answer, $old$  const todayFocus = tasks.filter((t) => !t.done && t.due <= dayKey(0)).sort((a, b) => a.priority.localeCompare(b.priority)).slice(0, 3);$old$, $new$  const priorityRank: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
  const todayFocus = tasks.filter((t) => !t.done && t.due <= dayKey(0))
    .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || a.due.localeCompare(b.due))
    .slice(0, 3);$new$)
from public.levels as l
join public.projects as p on p.id = l.project_id
where m.level_id = l.id
  and p.slug = 'todo-list'
  and m.mission_number = 14
  and strpos(m.final_answer, $old$  const todayFocus = tasks.filter((t) => !t.done && t.due <= dayKey(0)).sort((a, b) => a.priority.localeCompare(b.priority)).slice(0, 3);$old$) > 0;
