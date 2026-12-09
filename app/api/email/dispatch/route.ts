import {createClient} from '@supabase/supabase-js';
import {timingSafeEqual} from 'node:crypto';
import {NextResponse} from 'next/server';
export const runtime='nodejs';
export async function GET(req:Request){const secret=process.env.CRON_SECRET,provided=req.headers.get('authorization')||'',expected='Bearer '+secret;if(!secret||Buffer.byteLength(provided)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(provided),Buffer.from(expected)))return NextResponse.json({error:'Yetkisiz'},{status:401});
const {NEXT_PUBLIC_SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,RESEND_API_KEY:resend,EMAIL_FROM:from}=process.env;
if(!url||!key||!resend||!from)return NextResponse.json({error:'E-posta sistemi yapılandırılmadı'},{status:503});
const s=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await s.from('email_logs').select('*').is('sent_at',null).lt('attempts',5).order('created_at').limit(20);if(error)return NextResponse.json({error:'Kuyruk okunamadı'},{status:500});let sent=0;
for(const row of data||[]){try{const {data:{user}}=await s.auth.admin.getUserById(row.user_id);if(!user?.email)throw Error('Alıcı bulunamadı');const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+resend,'Content-Type':'application/json','Idempotency-Key':row.id},body:JSON.stringify({from,to:[user.email],subject:row.subject,text:row.body})});if(!r.ok)throw Error('E-posta servisi HTTP '+r.status);await s.from('email_logs').update({sent_at:new Date().toISOString(),last_error:null,attempts:row.attempts+1}).eq('id',row.id);sent++;}catch(e){await s.from('email_logs').update({attempts:row.attempts+1,last_error:e instanceof Error?e.message:'Gönderim hatası'}).eq('id',row.id);}}
return NextResponse.json({sent});}
