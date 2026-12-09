/**
 * Production-mode Chromium regression with a local disposable SQL fixture.
 * Build with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=qa-local-test-key before running.
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { startFixture } from './qa-local-backend.mjs';

const base='http://127.0.0.1:3100';
const email='learner@example.test', password='QA-test-password-123';
const fixture=await startFixture();
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3100','-H','127.0.0.1'],{
  env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:54321',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'qa-local-test-key'},
  stdio:['ignore','pipe','pipe'],
});
app.stdout.on('data',x=>process.stdout.write(x));
app.stderr.on('data',x=>process.stderr.write(x));
let browser;
let activePage;
let passes=0;
const evidence=process.env.QA_EVIDENCE_DIR??'qa-evidence';
await mkdir(evidence,{recursive:true});
async function check(name, fn) {
  await fn();passes++;console.log('PASS',name);
}
async function waitFor(predicate, message) {
  for(let i=0;i<100;i++){if(await predicate()) return;await new Promise(r=>setTimeout(r,100));}
  throw new Error(message);
}
try {
  await waitFor(async()=>{try{return (await fetch(base+'/api/supabase-health')).ok;}catch{return false;}},'Application did not start');
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage();
  activePage=page;
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const goto=async(path)=>{const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.ok(response&&response.status()<400, 'Route failed '+path+': '+response?.status());};
  const screenshot=async(name)=>page.screenshot({path:evidence+'/'+name+'.png',fullPage:false});
  const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'Horizontal overflow at '+page.url());
  await check('Production startup, health route and desktop homepage',async()=>{
    await goto('/');await page.getByRole('button',{name:'Start Building',exact:true}).waitFor();
    assert.equal(await page.locator('main').count(),1);
    await overflow();await screenshot('01-home-dark');
  });
  await check('Theme toggle persists across refresh',async()=>{
    await page.getByRole('button',{name:'Switch to light mode'}).click();
    await waitFor(()=>page.evaluate(()=>document.documentElement.classList.contains('light')),'Light theme not applied');
    await page.reload();await waitFor(()=>page.evaluate(()=>document.documentElement.classList.contains('light')),'Theme did not persist');
    await screenshot('02-home-light');
  });
  await check('Shared login modal accessible, closes on Escape and restores focus',async()=>{
    const start=page.getByRole('button',{name:'Start Building',exact:true});
    await start.click();
    const dialog=page.getByRole('dialog');await dialog.waitFor();
    await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
    assert.equal(await start.evaluate(n=>n===document.activeElement),true);
  });
  await check('Guest routes redirect to login, invalid confirmation reports error',async()=>{
    for(const path of ['/projects','/account','/projects/counter-app','/projects/counter-app/levels/1/missions/1','/projects/personal-portfolio/assessment']){
      await goto(path);await page.waitForURL('**/login?*');assert.equal(new URL(page.url()).pathname,'/login');
    }
    await goto('/auth/confirm');await page.getByRole('alert').filter({hasText:'confirmation link'}).waitFor();
  });
  await check('Registration validation and successful authenticated redirect',async()=>{
    await goto('/register?next=%2Faccount');
    await page.getByRole('button',{name:'Create Account'}).click();
    await page.getByText('Full name is required.').waitFor();
    await page.getByLabel('Full Name').fill('QA Learner');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await page.getByLabel('Confirm Password',{exact:true}).fill('invalid');
    await page.getByRole('button',{name:'Create Account'}).click();
    await page.getByText('Passwords do not match.').waitFor();
    await page.getByLabel('Confirm Password',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Create Account'}).click();
    await page.waitForURL('**/account');
    await page.getByText('Welcome back,',{exact:false}).waitFor();
  });
  await check('Profile edit and refresh persistence',async()=>{
    await page.getByRole('button',{name:'Edit Profile'}).click();
    await page.getByLabel('Full Name').fill('Quality Learner');
    await page.getByRole('button',{name:'Save Changes'}).click();
    await page.getByText('Your profile has been updated successfully.').waitFor();
    await page.reload();
    await page.getByText('Quality Learner',{exact:true}).waitFor();
    await screenshot('03-account-empty');
  });
  const slugs=['counter-app','todo-list','expense-tracker','personal-portfolio','quiz-application','ecommerce-frontend'];
  await check('Catalog contains six working project links; difficulty filter works',async()=>{
    await goto('/projects');
    for(const slug of slugs) assert.ok(await page.locator('a[href="/projects/'+slug+'"]').count());
    await page.getByRole('button',{name:/^Easy\s+2$/}).click();
    await waitFor(async()=>await page.getByRole('link',{name:'View Project'}).count()===2,'Expected 2 easy projects');
    await page.getByRole('button',{name:'Reset Filters'}).click();
    await waitFor(async()=>await page.getByRole('link',{name:'View Project'}).count()===6,'Expected 6 projects');
    await screenshot('04-catalog');
  });
  await check('All six project overviews render and enrollment guard blocks mission URL',async()=>{
    for(const slug of slugs){
      await goto('/projects/'+slug);
      await page.getByRole('button',{name:/Start Project/}).first().waitFor();
      await overflow();
    }
    await goto('/projects/counter-app/levels/1/missions/1');
    await page.waitForURL('**/projects/counter-app#enrollment');
    assert.equal(new URL(page.url()).pathname,'/projects/counter-app');
  });
  // The mentor's five-mission sequence is exercised, then the actual project
  // requires all 12 missions before assessment, so continue through all 12.
  const slug='counter-app', project='/projects/'+slug;
  await check('Enroll, first mission available, future mission and assessment locked',async()=>{
    await goto(project);await page.getByRole('button',{name:/Start Project/}).first().click();
    await page.waitForURL('**/levels/1/missions/1');
    await goto(project+'/assessment');
    assert.equal(await page.locator('input[type=radio]').count(),0);
    await goto(project+'/levels/5/missions/12');
    await page.waitForURL('**/levels/1/missions/1');
    assert.ok(page.url().endsWith('/levels/1/missions/1'));
  });
  const missionRows=(await fixture.db.query("select m.mission_number,l.level_number from missions m join levels l on l.id=m.level_id join projects p on p.id=l.project_id where p.slug=$1 order by l.level_number,m.mission_number",[slug])).rows;
  for(const [index,m] of missionRows.entries()){
    await check('Counter App: complete mission '+m.mission_number+' via browser',async()=>{
      // Open exact server-backed route, then perform real server actions via UI.
      await goto(project+'/levels/'+m.level_number+'/missions/'+m.mission_number);
      const task=page.getByRole('checkbox',{name:/^Mark task \d+ done$/});
      await task.first().waitFor();
      const complete=page.getByRole('button',{name:/^Complete (?:&|final)/});
      assert.equal(await complete.isEnabled(),false);
      while(await task.count()){
        const before=await task.count();
        await task.first().locator('..').click();
        await waitFor(async()=>await task.count()<before,'Task save timed out');
      }
      await complete.click();
      const dialog=page.getByRole('dialog');await dialog.getByRole('checkbox').check();
      await dialog.getByRole('button',{name:/Save &|Finish mission/}).click();
      const next=missionRows[index+1];
      await page.waitForURL(next?'**/levels/'+next.level_number+'/missions/'+next.mission_number:'**/assessment');
      if(index===4) {
        await goto('/account');
        const progress=page.getByRole('progressbar',{name:'Counter App mission completion'});
        await progress.waitFor();
        assert.equal(await progress.getAttribute('aria-valuenow'),'42');
        await screenshot('05-five-missions');
      }
    });
  }
  await check('Assessment requires all three answers; confirmed score saved',async()=>{
    await goto(project+'/assessment');
    const radios=page.locator('input[type=radio]');
    assert.equal(await radios.count(),12);
    const submit=page.getByRole('button',{name:/Submit Assessment/});
    assert.equal(await submit.isEnabled(),false);
    for(const index of [0,4,8]) await radios.nth(index).check();
    await submit.click();
    await page.getByRole('button',{name:'Confirm & Submit'}).click();
    await page.getByRole('group',{name:'Your assessment results'}).waitFor();
    await screenshot('06-assessment-result');
  });
  await check('Dashboard reaches 100%; refresh and logout/login preserve saved assessment',async()=>{
    await goto('/account');
    const progress=page.getByRole('progressbar',{name:'Counter App mission completion'});
    await progress.waitFor();
    assert.equal(await progress.getAttribute('aria-valuenow'),'100');
    await screenshot('07-dashboard-complete');
    await page.getByRole('button',{name:'Logout'}).click();
    await page.waitForURL(base+'/');
    await goto('/login?next=%2Faccount');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Password',{exact:true}).fill('wrong-password');
    await page.getByRole('button',{name:'Log In',exact:true}).click();
    await page.getByText('Invalid email or password.').waitFor();
    await page.getByLabel('Password',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Log In',exact:true}).click();
    await page.waitForURL('**/account');
    await progress.waitFor();
    assert.equal(await progress.getAttribute('aria-valuenow'),'100');
    await page.getByText('Quality Learner',{exact:true}).waitFor();
    await goto(project+'/assessment');await page.getByRole('group',{name:'Your assessment results'}).waitFor();
  });
  await check('Mobile homepage, catalog, project, mission, assessment, account: no horizontal overflow',async()=>{
    await page.setViewportSize({width:390,height:844});
    for(const path of ['/','/projects',project,project+'/levels/1/missions/1',project+'/assessment','/account']){
      await goto(path);
      await page.locator('main h1').first().waitFor();
      await page.waitForFunction(()=>document.documentElement.classList.contains('light'));
      if(path==='/account') {
        const progress=page.getByRole('progressbar',{name:'Counter App mission completion'});
        await progress.waitFor();
        assert.equal(await progress.getAttribute('aria-valuenow'),'100');
      }
      await overflow();
    }
    await screenshot('08-mobile-account');
    await goto('/');await page.getByRole('button',{name:'Toggle navigation menu'}).click();
    await page.getByRole('link',{name:'Account',exact:true}).waitFor();
    await screenshot('09-mobile-navigation');
  });
  await check('Privacy notice and password reset links work on mobile',async()=>{
    await goto('/register');
    await page.locator('main').getByRole('link',{name:'Privacy notice'}).click();
    await page.getByRole('heading',{name:'Privacy notice'}).waitFor();
    await overflow();
    await goto('/login');
    await page.getByRole('link',{name:'Forgot password?'}).click();
    await page.getByRole('heading',{name:'Reset your password'}).waitFor();
    await overflow();
  });
  await check('Ordinary sessions and invalid recovery tokens cannot open reset form',async()=>{
    await goto('/reset-password');
    await page.waitForURL('**/forgot-password?error=recovery_failed');
    await goto('/auth/confirm?type=recovery&token_hash=expired&next=//example.invalid');
    await page.waitForURL('**/forgot-password?error=recovery_failed');
    await page.getByRole('alert').filter({hasText:'invalid or expired'}).waitFor();
  });
  await check('Recovery request, single-use link, validation, new password and retained progress',async()=>{
    await page.setViewportSize({width:1280,height:900});
    await goto('/forgot-password');
    await page.getByLabel('Email Address').fill('unknown@example.test');
    await page.getByRole('button',{name:'Send reset link'}).click();
    await page.getByRole('status').filter({hasText:'If an account exists'}).waitFor();
    assert.equal(fixture.recoveryLinks.has('unknown@example.test'),false);
    await page.getByLabel('Email Address').fill(email);
    await page.getByRole('button',{name:'Send reset link'}).click();
    await waitFor(()=>fixture.recoveryLinks.has(email),'Recovery request not received');
    const link='/auth/confirm?type=recovery&token_hash='+fixture.recoveryLinks.get(email);
    await goto(link);
    await page.waitForURL('**/reset-password');
    await page.getByRole('heading',{name:'Choose a new password'}).waitFor();
    const newPassword='QA-new-password-456';
    await page.getByLabel('New password',{exact:true}).fill(newPassword);
    await page.getByLabel('Confirm new password',{exact:true}).fill('mismatched-password');
    await page.getByRole('button',{name:'Update password'}).click();
    await page.getByText('Passwords do not match.').waitFor();
    await page.getByLabel('New password',{exact:true}).fill(newPassword);
    await page.getByLabel('Confirm new password',{exact:true}).fill(newPassword);
    await page.getByRole('button',{name:'Update password'}).click();
    await page.waitForURL('**/login?password=updated');
    await page.getByText('Password updated. Log in with your new password.').waitFor();
    await goto(link);
    await page.waitForURL('**/forgot-password?error=recovery_failed');
    await goto('/login?next=%2Faccount');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Log In',exact:true}).click();
    await page.getByText('Invalid email or password.').waitFor();
    await page.getByLabel('Password',{exact:true}).fill(newPassword);
    await page.getByRole('button',{name:'Log In',exact:true}).click();
    await page.waitForURL('**/account');
    const progress=page.getByRole('progressbar',{name:'Counter App mission completion'});
    await progress.waitFor();
    assert.equal(await progress.getAttribute('aria-valuenow'),'100');
    const response=await page.reload();
    assert.match(response.headers()['cache-control'],/no-store/);
  });
  await check('No uncaught browser exceptions',async()=>assert.deepEqual(errors,[]));
  console.log('Browser checks:',passes,'passed');
} catch(error) {
  await activePage?.screenshot({path:evidence+'/failure.png'}).catch(()=>{});
  console.error('FAIL',error.message);
  throw error;
} finally {
  await browser?.close();app.kill();await fixture.close();
}
