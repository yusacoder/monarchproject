begin;
create table public.email_templates(status text primary key,subject text not null,body text not null);
insert into public.email_templates values
('İnceleniyor','Başvurunuz inceleniyor','Merhaba [Kullanıcı Adı],\nBaşvurunuz [Yetkili Adı] tarafından incelemeye alınmıştır. Değerlendirme tamamlandığında size dönüş yapılacaktır.\nMonarch Dublaj Yönetimi'),
('Onaylandı','Başvurunuz onaylandı','Merhaba [Kullanıcı Adı],\nBaşvurunuz onaylandı! Rolünüzü almak için https://monarch.eternalproduction.net/discord adresinden yetkililerle iletişime geçin.\nMonarch Dublaj Yönetimi'),
('Reddedildi','Başvuru sonucu','Merhaba [Kullanıcı Adı],\nŞu an için başvurunuza olumlu dönüş sağlayamıyoruz. İlginiz için teşekkür ederiz.\nMonarch Dublaj Yönetimi');
create table public.email_logs(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, subject text not null, body text not null, sent_at timestamptz, attempts integer default 0, last_error text, created_at timestamptz default now());
alter table public.email_templates enable row level security;
alter table public.email_logs enable row level security;
create policy template_manage on public.email_templates for all using(public.allowed('owner')) with check(public.allowed('owner'));
create policy email_log_read on public.email_logs for select using(public.allowed('owner'));
create function public.queue_application_email() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.email_templates%rowtype; recipient text; reviewer_name text;
begin
if new.status is distinct from old.status then
 select * into t from public.email_templates where status=new.status;
 if found then
 select display_name into recipient from public.profiles where id=new.user_id;
 select display_name into reviewer_name from public.profiles where id=auth.uid();
 insert into public.email_logs(user_id,subject,body) values(new.user_id,t.subject,replace(replace(t.body,'[Kullanıcı Adı]',coalesce(recipient,'Üye')),'[Yetkili Adı]',coalesce(reviewer_name,'Yetkili')));
 end if;
end if;
return new;
end$$;
create trigger queue_application_email after update on public.applications for each row execute function public.queue_application_email();
commit;
