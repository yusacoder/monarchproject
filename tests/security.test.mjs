import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../supabase/migrations/001_core.sql',import.meta.url),'utf8')+readFileSync(new URL('../supabase/migrations/002_hardening.sql',import.meta.url),'utf8');
test('RLS, owner protection and MFA controls are present in migration source',()=>{assert.match(sql,/enable row level security/);assert.match(sql,/aal2/);assert.match(sql,/not owner/);assert.match(sql,/not public.is_staff\(user_id\)/);});
test('registration and application guards',()=>{assert.match(sql,/citext unique/);assert.match(sql,/verified_user\(\)/);assert.match(sql,/validate_application before insert/);});
test('no writable admin role in public profiles',()=>{assert.doesNotMatch(sql,/grant update\([^)]*owner/);assert.match(sql,/grant update\(username,display_name,bio,avatar,banner\)/);});
