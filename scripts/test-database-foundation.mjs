/* Disposable PostgreSQL (WASM) checks: no network, cloud writes or credentials.
 * --generate updates deterministic training seed and Database TS types.
 * Auth's users table is a minimal FK fixture, NOT a Supabase Auth emulator.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { SEED_MODULES } from '../server/seed/trainingModules.mjs';

const generate = process.argv.includes('--generate');
const seedPath = 'supabase/migrations/20261024000200_training.sql';
const seed = '-- Generated from server/seed/trainingModules.mjs; no demo users, prospects or credentials.\n' +
  SEED_MODULES.map(m => `insert into public.training_modules (id, day_number, phase, sort_order, requires_note, title, summary, content) values (${[
    m.id, m.dayNumber, m.phase, m.order, m.requiresNote, m.title, m.summary, m.content,
  ].map(v => typeof v === 'string' ? "'" + v.replaceAll("'", "''") + "'" : String(v)).join(', ')});`).join('\n') + '\n';
if (generate) await fs.writeFile(seedPath, seed);
else assert.equal(await fs.readFile(seedPath, 'utf8'), seed, 'Training seed drift: run db:generate');

const db = new PGlite();
let assertions = 0;
async function check(sql, predicate, message) {
  const result = await db.query(sql);
  assert.ok(predicate(result.rows), message); assertions++;
  return result.rows;
}
async function denied(sql, code, message) {
  await assert.rejects(() => db.exec(sql), error => error.code === code, message); assertions++;
}
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    grant usage on schema public to anon, authenticated, service_role;`);
  for (const name of (await fs.readdir('supabase/migrations')).filter(n => n.endsWith('.sql')).sort()) {
    await db.exec(await fs.readFile('supabase/migrations/' + name, 'utf8'));
  }
  const expected = ['orders','leads','deals','applications','codes','staff_profiles','targets','sales','additions',
    'training_modules','training_progress','gifts','pipeline_runs','sentinel','assistant_leads',
    'research_requests','stripe_events','rate_limits','job_queue','audit_log'].sort();
  const tables = (await db.query(`select relname from pg_class join pg_namespace n on n.oid = relnamespace
    where n.nspname='public' and relkind='r' order by relname`)).rows.map(r => r.relname);
  assert.deepEqual(tables, expected); assertions++;
  await check(`select relname from pg_class join pg_namespace n on n.oid=relnamespace
    where n.nspname='public' and relkind='r' and not relrowsecurity`, r => r.length === 0, 'Every table needs RLS');
  await check(`select * from information_schema.table_privileges where table_schema='public'
    and grantee in ('anon','authenticated','PUBLIC')`, r => r.length === 0, 'Browser/public table grants');
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`);
    for (const table of tables) {
      await denied(`select * from public.${table}`, '42501', `${role} read ${table}`);
      await denied(`insert into public.${table} default values`, '42501', `${role} write ${table}`);
    }
    await db.exec('reset role');
  }
  // Defense in depth: a mistakenly restored SELECT grant must still reveal no rows.
  await db.exec('grant select on public.training_modules to authenticated; set role authenticated');
  await check('select * from public.training_modules', r => r.length === 0, 'RLS still denies an accidental browser grant');
  await db.exec('reset role; revoke select on public.training_modules from authenticated');
  await check(`select c.table_name,c.column_name from information_schema.columns c where c.table_schema='public'
    and c.column_name like '%_cents' and c.domain_name is distinct from 'money_cents'`, r => r.length === 0, 'Money columns use constrained integer cents');
  await check(`select c.table_name,c.column_name from information_schema.columns c where c.table_schema='public'
    and c.column_name like '%_at' and c.data_type <> 'timestamp with time zone'`, r => r.length === 0, 'Timestamp columns are timezone-aware');
  await check(`select count(*)::int as n from public.training_modules`, r => r[0].n === SEED_MODULES.length, 'All curriculum seeds');
  await check(`select count(*)::int as n from public.staff_profiles`, r => r[0].n === 0, 'No bootstrap/demo accounts');
  for (const table of tables.filter(t => t !== 'training_modules')) {
    await check(`select count(*)::int as n from public.${table}`, r => r[0].n === 0, `No demo/live rows in ${table}`);
  }
  const uid = '11111111-1111-4111-8111-111111111111';
  await db.exec(`insert into auth.users values ('${uid}');
    insert into public.staff_profiles (id, username, name, role) values ('${uid}', 'fixture_rep', 'Synthetic Rep', 'rep');`);
  await denied(`insert into public.staff_profiles (id, username, name, role) values
    ('22222222-2222-4222-8222-222222222222', 'no_auth', 'No Auth', 'rep')`, '23503', 'Auth FK required');
  await denied(`update public.staff_profiles set role='owner'`, '23514', 'Single canonical role vocabulary');
  await db.exec('set role service_role');
  const order = `insert into public.orders (id, kind, template_id, template_name, pages, amount_cents, build_amount_cents, form)
    values ('test-order','customer','fixture','Fixture',5,39900,39900,'{}')`;
  await db.exec(order);
  await denied(`update public.orders set amount_cents=-1`, '23514', 'Negative cents');
  await denied(`update public.orders set amount_cents=9007199254740992`, '23514', 'Unsafe JS money');
  await denied(`update public.orders set plan='membership'`, '23514', 'Membership remains disabled');
  await denied(`update public.orders set payment_status='delivered'`, '23514', 'Separate fulfillment state');
  await db.exec(`update public.orders set stripe_checkout_session_id='cs_fixture';`);
  await denied(order.replaceAll('test-order','test-duplicate').replace("form)", "form, stripe_checkout_session_id)").replace("39900,'{}')", "39900,'{}','cs_fixture')"), '23505', 'Checkout session uniqueness');
  await db.exec(`insert into public.stripe_events(id,event_type,order_id) values ('evt_fixture','checkout.session.completed','test-order')`);
  await denied(`insert into public.stripe_events(id,event_type) values ('evt_fixture','duplicate')`, '23505', 'Event primary key');
  await denied(`insert into public.applications(code,name,email,market,language,work_authorization)
    values ('FM-APP-0123456789ABCDEF0123456789ABCDEF','Fixture','fixture@example.invalid','north-america','en',false)`, '23514', 'Work eligibility');
  await db.exec(`insert into public.applications(code,name,email,market,language,work_authorization)
    values ('FM-APP-0123456789ABCDEF0123456789ABCDEF','Fixture','fixture@example.invalid','north-america','en',true)`);
  await check(`select status from public.applications`, r => r[0].status === 'pending', 'No automatic approval');
  await db.exec(`insert into public.training_progress(user_id,module_id) values ('${uid}','d01')`);
  await denied(`insert into public.training_progress(user_id,module_id) values ('${uid}','d01')`, '23505', 'Unique module progress');
  await db.exec(`insert into public.audit_log(actor_id,action,resource_type,resource_id) values ('${uid}','fixture','order','test-order')`);
  for (const sql of ['update public.audit_log set action=\'changed\'', 'delete from public.audit_log', 'truncate public.audit_log']) {
    await denied(sql, '42501', 'Service cannot mutate audit log');
  }
  await db.exec('reset role');
  await denied('delete from public.audit_log', '42501', 'Append-only trigger even under table owner');
  await denied('truncate public.audit_log', '42501', 'Append-only truncate trigger');
  await denied(`insert into public.rate_limits values ('fixture','hash',now(),1,now()-interval '1 second')`, '23514', 'Invalid limiter window');
  await denied(`insert into public.job_queue(kind,idempotency_key,status) values ('fixture','bad-lease','leased')`, '23514', 'Lease requires token + expiry');
  await db.exec(`insert into public.job_queue(kind,idempotency_key) values ('fixture','once')`);
  await denied(`insert into public.job_queue(kind,idempotency_key) values ('fixture','once')`, '23505', 'Job deduplication');
  await denied(`update public.job_queue set attempts=4,max_attempts=3`, '23514', 'Bounded retry count');

  // Generate client/server types from the applied SQL catalog, not a parallel schema.
  const columns = (await db.query(`select c.table_name,c.column_name,c.is_nullable,c.column_default,
    c.data_type,c.udt_name,c.domain_name from information_schema.columns c
    where c.table_schema='public' order by c.table_name,c.ordinal_position`)).rows;
  const type = c => {
    const base = c.domain_name === 'money_cents' ? 'number' :
      ['int2','int4','int8','numeric','float4','float8'].includes(c.udt_name) ? 'number' :
      c.udt_name === 'bool' ? 'boolean' : ['json','jsonb'].includes(c.udt_name) ? 'Json' : 'string';
    return base + (c.is_nullable === 'YES' ? ' | null' : '');
  };
  const relations = (await db.query(`select f.conname, child.relname as child_table, parent.relname as parent_table,
    array(select a.attname::text from unnest(f.conkey) with ordinality k(num,ord)
      join pg_attribute a on a.attrelid=f.conrelid and a.attnum=k.num order by k.ord) as columns,
    array(select a.attname::text from unnest(f.confkey) with ordinality k(num,ord)
      join pg_attribute a on a.attrelid=f.confrelid and a.attnum=k.num order by k.ord) as referenced_columns,
    exists(select 1 from pg_constraint u where u.conrelid=f.conrelid and u.contype in ('p','u') and u.conkey=f.conkey) as one_to_one
    from pg_constraint f join pg_class child on child.oid=f.conrelid
    join pg_class parent on parent.oid=f.confrelid join pg_namespace n on n.oid=child.relnamespace
    where f.contype='f' and n.nspname='public' order by child.relname,f.conname`)).rows;
  let ts = '// Generated by npm run db:generate from applied migrations. Do not edit.\n' +
    'export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];\n\n' +
    'export interface Database {\n  public: {\n    Tables: {\n';
  for (const table of tables) {
    const cols = columns.filter(c => c.table_name === table);
    ts += `      ${table}: {\n`;
    for (const shape of ['Row','Insert','Update']) {
      ts += `        ${shape}: {\n`;
      for (const c of cols) {
        const optional = shape === 'Update' || (shape === 'Insert' && (c.is_nullable === 'YES' || c.column_default !== null));
        ts += `          ${c.column_name}${optional ? '?' : ''}: ${type(c)};\n`;
      }
      ts += '        };\n';
    }
    ts += '        Relationships: [\n';
    for (const rel of relations.filter(r => r.child_table === table)) {
      ts += `          { foreignKeyName: ${JSON.stringify(rel.conname)}; columns: ${JSON.stringify(rel.columns)}; isOneToOne: ${rel.one_to_one}; referencedRelation: ${JSON.stringify(rel.parent_table)}; referencedColumns: ${JSON.stringify(rel.referenced_columns)} },\n`;
    }
    ts += '        ];\n      };\n';
  }
  ts += '    };\n    Views: { [_ in never]: never };\n    Functions: { [_ in never]: never };\n    Enums: { [_ in never]: never };\n    CompositeTypes: { [_ in never]: never };\n  };\n}\n';
  if (generate) await fs.writeFile('src/lib/database.types.ts', ts);
  else assert.equal(await fs.readFile('src/lib/database.types.ts','utf8'), ts, 'Database types drift: run db:generate');
  console.log(`PASS WP1: ${assertions} assertions; ${tables.length} RLS tables; ${SEED_MODULES.length} training modules; catalog-generated types match.`);
} finally { await db.close(); }
