import {createBrowserClient} from '@supabase/ssr';
export const configured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export function db(){if(!configured) throw new Error('Supabase yapılandırılmadı. README dosyasındaki adımları izleyin.');return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);}
