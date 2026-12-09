/**
 * TEST ONLY. Minimal HTTP adapter around a disposable PostgreSQL (PGlite)
 * database, for browser regression tests without a remote Supabase project.
 * It implements only the Auth/PostgREST operations exercised by this app;
 * it is NOT a Supabase replacement and must never be deployed.
 */
import { PGlite } from '@electric-sql/pglite';
import { createServer } from 'node:http';
import { randomUUID, randomBytes, createHmac } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

export async function startFixture(port = 54321) {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated;
    grant execute on function auth.uid() to anon,authenticated;`);
  for (const file of (await readdir('supabase/migrations')).filter(f => f.endsWith('.sql')).sort())
    await db.exec(await readFile('supabase/migrations/' + file, 'utf8'));
  const accounts = new Map();
  const tokens = new Map();
  const recoveryLinks = new Map();
  const secret = randomBytes(32);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  function session(user) {
    const exp = Math.floor(Date.now()/1000) + 3600;
    const base = encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:user.id,role:'authenticated',aud:'authenticated',session_id:randomUUID(),exp,iat:exp-3600,email:user.email});
    const token = base+'.'+createHmac('sha256',secret).update(base).digest('base64url');
    tokens.set(token,user);
    return {access_token:token,refresh_token:randomUUID(),token_type:'bearer',expires_in:3600,expires_at:exp,user};
  }
  const tables = new Set(['profiles','technologies','projects','levels','missions','mission_tasks','project_enrollments','task_progress','mission_progress','assessments','assessment_questions','assessment_options','assessment_progress']);
  const ident = name => {
    if (!/^[a-z_]+[a-z_0-9]*$/.test(name)) throw new Error('Unsupported identifier');
    return '"'+name+'"';
  };
  // Serialize each transaction so role and auth claim are isolated between requests.
  let queue = Promise.resolve();
  const server = createServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers','*');
    res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS,HEAD');
    res.setHeader('Content-Type','application/json');
    res.setHeader('x-supabase-api-version','2024-01-01');
    res.setHeader('Access-Control-Expose-Headers','x-supabase-api-version');
    const send = (status, body) => {res.statusCode=status;res.end(body === undefined ? '' : JSON.stringify(body));};
    if(req.method==='OPTIONS') return send(204);
    const url = new URL(req.url,'http://127.0.0.1');
    let raw=''; for await (const chunk of req) raw+=chunk;
    let body; try { body=raw ? JSON.parse(raw):{}; } catch { return send(400,{message:'Invalid JSON'}); }
    const user=tokens.get(req.headers.authorization?.replace(/^Bearer /,''));
    const action = async () => {
      try {
        if(url.pathname==='/auth/v1/health') return send(200,{status:'ok'});
        if(url.pathname==='/auth/v1/signup') {
          if(accounts.has(body.email)) return send(400,{code:'user_already_exists',message:'Already registered'});
          const id=randomUUID(), now=new Date().toISOString();
          const created={id,email:body.email,aud:'authenticated',role:'authenticated',created_at:now,updated_at:now,email_confirmed_at:now,app_metadata:{provider:'email',providers:['email']},user_metadata:body.data??{}};
          await db.query('insert into auth.users values($1,$2)',[id,JSON.stringify(created.user_metadata)]);
          accounts.set(body.email,{user:created,password:body.password});
          return send(200,session(created));
        }
        if(url.pathname==='/auth/v1/token') {
          const account=accounts.get(body.email);
          if(!account || account.password!==body.password) return send(400,{code:'invalid_credentials',message:'Invalid credentials'});
          return send(200,session(account.user));
        }
        if(url.pathname==='/auth/v1/recover') {
          const account=accounts.get(body.email);
          if(account) recoveryLinks.set(body.email, randomUUID());
          return send(200,{});
        }
        if(url.pathname==='/auth/v1/verify' && body.type==='recovery') {
          const match=[...recoveryLinks].find(([,token])=>token===body.token_hash);
          if(!match) return send(403,{code:'otp_expired',message:'Expired token'});
          recoveryLinks.delete(match[0]);
          return send(200,session(accounts.get(match[0]).user));
        }
        if(url.pathname==='/auth/v1/user') {
          if(!user) return send(401,{code:'bad_jwt',message:'No session'});
          if(req.method==='PUT' && body.password) accounts.get(user.email).password=body.password;
          return send(200,user);
        }
        if(url.pathname==='/auth/v1/logout') {
          tokens.delete(req.headers.authorization?.replace(/^Bearer /,''));
          return send(204);
        }
        if(!url.pathname.startsWith('/rest/v1/')) return send(404,{message:'Fixture endpoint not implemented'});
        const path=url.pathname.slice('/rest/v1/'.length);
        await db.exec('begin');
        try {
          await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user?.id??'']);
          await db.exec('set local role '+(user?'authenticated':'anon'));
          let sql, params=[];
          const param = value => {params.push(value);return '$'+params.length;};
          if(path.startsWith('rpc/')) {
            const rpc=path.slice(4);
            if(rpc==='submit_guided_assessment') sql='select * from submit_guided_assessment('+param(body.p_project_slug)+','+param(body.p_option_ids)+'::bigint[])';
            else if(rpc==='submit_portfolio_assessment') sql='select * from submit_portfolio_assessment('+param(body.p_option_ids)+'::bigint[])';
            else throw new Error('Unknown RPC');
          } else {
            if(!tables.has(path)) throw new Error('Unknown table');
            const table=ident(path);
            const fields=(url.searchParams.get('select')??'*').split(',').map(c=>c.trim()).map(c=>c==='*'?'*':ident(c)).join(',');
            const where = [];
            for (const [k,v] of url.searchParams) {
              if(['select','order','limit','offset'].includes(k)) continue;
              if(v.startsWith('eq.')) where.push(ident(k)+'='+param(v.slice(3)));
              else if(v.startsWith('in.(')) {
                const vals=v.slice(4,-1).split(',').filter(Boolean);
                where.push(vals.length ? ident(k)+' in ('+vals.map(param).join(',')+')' : 'false');
              } else throw new Error('Unsupported filter '+k+':'+v);
            }
            const condition=where.length?' where '+where.join(' and '):'';
            const returns=req.headers.prefer?.includes('return=representation');
            if(req.method==='GET'||req.method==='HEAD') {
              const sort=url.searchParams.get('order');
              sql='select '+fields+' from '+table+condition;
              if(sort) sql+=' order by '+sort.split(',').map(v=>{const [col,dir]=v.split('.');return ident(col)+(dir==='desc'?' desc':' asc');}).join(',');
              if(url.searchParams.has('limit')) sql+=' limit '+param(Number(url.searchParams.get('limit')));
            } else if(req.method==='POST') {
              if(Array.isArray(body)) throw new Error('Batch fixture insert unsupported');
              sql='insert into '+table+'('+Object.keys(body).map(ident).join(',')+') values('+Object.values(body).map(param).join(',')+')'+(returns?' returning '+fields:'');
            } else if(req.method==='PATCH') {
              sql='update '+table+' set '+Object.entries(body).map(([k,v])=>ident(k)+'='+param(v)).join(',')+condition+(returns?' returning '+fields:'');
            } else if(req.method==='DELETE') sql='delete from '+table+condition+(returns?' returning '+fields:'');
            else throw new Error('Unsupported HTTP method');
          }
          const result=await db.query(sql,params);
          await db.exec('commit');
          if(req.headers.accept?.includes('vnd.pgrst.object')) {
            return result.rows.length===1 ? send(200,result.rows[0]) : send(406,{code:'PGRST116',message:'JSON object requested',details:'The result contains '+result.rows.length+' rows'});
          }
          if(['POST','PATCH','DELETE'].includes(req.method)&&!path.startsWith('rpc/')&&!req.headers.prefer?.includes('return=representation')) return send(204);
          return send(200,result.rows);
        } catch(err) {
          await db.exec('rollback');
          return send(400,{code:err.code??'FIXTURE',message:err.message,details:err.detail??null,hint:null});
        }
      } catch(err) { return send(500,{message:err.message}); }
    };
    queue=queue.then(action,action);
    await queue;
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  return {db,recoveryLinks,close:async()=>{await new Promise(r=>server.close(r));await db.close();}};
}
