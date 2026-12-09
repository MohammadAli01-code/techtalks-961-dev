/**
 * Runs the actual PostgreSQL migrations in an isolated, disposable PGlite DB.
 * Supabase Auth is represented only by the auth.users table and auth.uid()
 * claim shim. No external database, credentials or network are used.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir, access } from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const alice = '00000000-0000-4000-8000-000000000001';
const bob = '00000000-0000-4000-8000-000000000002';
let passes = 0;
async function check(name, fn) {
  await fn();
  passes++;
  console.log('PASS', name);
}
const q = async (sql, args = []) => (await db.query(sql, args)).rows;
const value = async (sql, args = []) => Object.values((await q(sql, args))[0])[0];
async function asUser(id) {
  await db.exec('reset role');
  await q("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  await db.exec('set role authenticated');
}
async function admin() { await db.exec('reset role'); }
const denied = (sql, args = []) => assert.rejects(() => q(sql, args));
const expected = {
  'personal-portfolio': 14, 'quiz-application': 11, 'ecommerce-frontend': 15,
  'counter-app': 12, 'todo-list': 14, 'expense-tracker': 17
};
try {
  await db.exec(`create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;`);
  for (const file of (await readdir('supabase/migrations')).filter(f => f.endsWith('.sql')).sort()) {
    await check('Migration: ' + file, async () =>
      db.exec(await readFile('supabase/migrations/' + file, 'utf8')));
  }
  await db.exec(`insert into auth.users values ('${alice}','{"full_name":"Alice QA"}'), ('${bob}','{"full_name":"Bob QA"}')`);
  const audit = await db.exec(await readFile('supabase/qa/sprint3_read_only_integrity.sql','utf8'));
  await check('All six content audits, question options and column-level permissions', async () => {
    assert.equal(audit[0].rows.length, 6);
    assert.ok(audit[0].rows.every(r => r.audit_status === 'PASS'));
    assert.equal(audit[1].rows.length, 0);
    assert.equal(audit[2].rows.length, 0);
    assert.ok(audit[3].rows.every(r => r.rls_enabled));
    assert.deepEqual(Object.values(audit[4].rows[0]), [false,true,false]);
  });
  await check('All referenced mission images exist', async () => {
    const images = await q('select expected_image_path from missions where expected_image_path is not null');
    for (const row of images) {
      assert.ok(row.expected_image_path.startsWith('/'));
      await access('public' + row.expected_image_path);
    }
  });
  await check('Todo final solution uses explicit priority ordering', async () => {
    const solution = await value("select m.final_answer from missions m join levels l on l.id=m.level_id join projects p on p.id=l.project_id where p.slug='todo-list' and m.mission_number=14");
    assert.ok(solution.includes('High: 0, Medium: 1, Low: 2'));
    assert.ok(solution.includes('priorityRank[a.priority] - priorityRank[b.priority]'));
    assert.ok(!solution.includes('a.priority.localeCompare(b.priority)'));
  });
  await asUser(alice);
  await check('Profile creation, update, and cross-user isolation', async () => {
    assert.equal(await value('select display_name from profiles'),'Alice QA');
    assert.equal((await q('update profiles set display_name=$1 where id=$2 returning id',['Alice Updated',alice])).length,1);
    assert.equal((await q('update profiles set display_name=$1 where id=$2 returning id',['Intruder',bob])).length,0);
    await denied('update profiles set display_name=$1 where id=$2',['x',alice]);
    await denied('update profiles set display_name=$1 where id=$2',['x'.repeat(81),alice]);
  });
  await admin();
  const projects = await q('select id,slug from projects order by slug');
  for (const project of projects.filter(p => p.slug in expected)) {
    const {id, slug} = project;
    await admin();
    const missions = await q('select m.id from missions m join levels l on m.level_id=l.id where l.project_id=$1 order by l.level_number,m.mission_number',[id]);
    const assessment = await value('select id from assessments where project_id=$1',[id]);
    const answers = (await q('select o.id,q.id as question_id,o.is_correct from assessment_options o join assessment_questions q on q.id=o.question_id where q.assessment_id=$1 order by q.question_number,o.option_number',[assessment]));
    const correct = answers.filter(a=>a.is_correct).map(a=>a.id);
    const incorrect = answers.filter(a=>!a.is_correct).filter((a,i,arr)=>arr.findIndex(b=>b.question_id===a.question_id)===i).map(a=>a.id);
    const tasks = new Map();
    for (const m of missions) tasks.set(m.id,(await q('select id from mission_tasks where mission_id=$1',[m.id])).map(t=>t.id));
    const submit = (ids) => slug === 'personal-portfolio'
      ? q('select * from submit_portfolio_assessment($1::bigint[])',[ids])
      : q('select * from submit_guided_assessment($1,$2::bigint[])',[slug,ids]);
    await asUser(alice);
    await check(slug + ': mission count, locked assessment, enrollment & progression guards', async () => {
      assert.equal(missions.length,expected[slug]);
      await denied('insert into task_progress(user_id,task_id) values($1,$2)',[alice,tasks.get(missions[0].id)[0]]);
      await denied('insert into mission_progress(user_id,mission_id) values($1,$2)',[alice,missions[0].id]);
      await denied('insert into project_enrollments(user_id,project_id) values($1,$2)',[bob,id]);
      await q('insert into project_enrollments(user_id,project_id) values($1,$2)',[alice,id]);
      await denied('insert into project_enrollments(user_id,project_id) values($1,$2)',[alice,id]);
      await denied('insert into task_progress(user_id,task_id) values($1,$2)',[alice,tasks.get(missions[1].id)[0]]);
      await denied('insert into mission_progress(user_id,mission_id) values($1,$2)',[alice,missions[1].id]);
      assert.equal(await value('select count(*)::int from assessment_questions where assessment_id=$1',[assessment]),0);
      await assert.rejects(()=>submit(correct));
      await denied('insert into assessment_progress(user_id,assessment_id,correct_answers,total_questions) values($1,$2,3,3)',[alice,assessment]);
    });
    await check(slug + ': complete every mission sequentially; duplicate and uncheck protection', async () => {
      for (const m of missions) {
        const ids = tasks.get(m.id);
        assert.ok(ids.length);
        await denied('insert into mission_progress(user_id,mission_id) values($1,$2)',[alice,m.id]);
        for (const t of ids) await q('insert into task_progress(user_id,task_id) values($1,$2)',[alice,t]);
        await denied('insert into task_progress(user_id,task_id) values($1,$2)',[alice,ids[0]]);
        await q('insert into mission_progress(user_id,mission_id) values($1,$2)',[alice,m.id]);
        await denied('insert into mission_progress(user_id,mission_id) values($1,$2)',[alice,m.id]);
        await denied('delete from task_progress where task_id=$1',[ids[0]]);
      }
    });
    await check(slug + ': exactly 3 questions/12 choices; invalid, valid and repeated grading', async () => {
      assert.equal(await value('select count(*)::int from assessment_questions where assessment_id=$1',[assessment]),3);
      assert.equal((await q('select o.id,o.option_text from assessment_options o join assessment_questions q on q.id=o.question_id where q.assessment_id=$1',[assessment])).length,12);
      await denied('select is_correct from assessment_options');
      await assert.rejects(()=>submit(correct.slice(0,2)));
      await assert.rejects(()=>submit([correct[0],correct[0],correct[1]]));
      const [result] = await submit(correct);
      assert.deepEqual(result,{correct_answers:3,total_questions:3,already_completed:false});
      const [retry] = await submit(incorrect);
      assert.deepEqual(retry,{correct_answers:3,total_questions:3,already_completed:true});
    });
    await check(slug + ': separate learner cannot see progress; original learner retains 100%', async () => {
      await asUser(bob);
      assert.equal(await value('select count(*)::int from mission_progress'),0);
      assert.equal(await value('select count(*)::int from assessment_progress'),0);
      assert.equal(await value('select count(*)::int from assessment_questions where assessment_id=$1',[assessment]),0);
      await assert.rejects(()=>submit(correct));
      await asUser(alice);
      assert.equal(await value('select count(*)::int from mission_progress where mission_id=any($1::bigint[])',[missions.map(m=>m.id)]),missions.length);
      assert.equal(await value('select correct_answers from assessment_progress where assessment_id=$1',[assessment]),3);
    });
  }
  await admin();
  await check('Completed test journeys have zero integrity anomalies', async () => {
    const [integrity] = await db.exec(await readFile('supabase/qa/sprint4_progress_integrity.sql','utf8'));
    assert.ok(integrity.rows.every(row => Number(row.affected) === 0));
  });
  await check('Anonymous role cannot read private progress or invoke grading', async () => {
    await db.exec("select set_config('request.jwt.claim.sub','',false); set role anon");
    await denied('select * from profiles');
    await denied('select * from mission_progress');
    await denied("select * from submit_guided_assessment('counter-app',array[1,2,3]::bigint[])");
  });
  console.log('Database checks:', passes, 'passed');
} finally { await db.close(); }
