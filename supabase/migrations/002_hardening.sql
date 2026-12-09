begin;
-- Security-definer helpers deliberately query private tables without RLS recursion.
create function public.is_staff(u uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.staff where user_id=u)$$;
drop policy sanctions_write on public.sanctions;
create policy sanctions_write on public.sanctions for all using(public.allowed('users.suspend') and not public.is_staff(user_id)) with check(public.allowed('users.suspend') and not public.is_staff(user_id));
create function public.verified_user() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null)$$;
create function public.validate_application() returns trigger language plpgsql security definer set search_path='' as $$
declare question record; answer jsonb;
begin
 if not public.verified_user() then raise exception 'E-posta doğrulaması zorunlu'; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
 if exists(select 1 from public.applications where user_id=new.user_id and created_at>now()-interval '5 minutes') then raise exception 'Yeni başvuru için 5 dakika bekleyin'; end if;
 if jsonb_typeof(new.answers)<>'array' or octet_length(new.answers::text)>30000 then raise exception 'Geçersiz cevaplar'; end if;
 for question in select * from public.application_questions where category_id is null or category_id=new.category_id loop
  select j into answer from jsonb_array_elements(new.answers) j where j->>'question'=question.id::text limit 1;
  if question.required and coalesce(answer->>'value','')='' then raise exception 'Zorunlu soru eksik'; end if;
 end loop;
 -- Store canonical labels alongside answers to keep old submissions readable.
 select coalesce(jsonb_agg(jsonb_build_object('question',q.id,'label',q.label,'value',j->'value')),'[]'::jsonb) into new.answers
 from public.application_questions q join jsonb_array_elements(new.answers) j on j->>'question'=q.id::text where q.category_id is null or q.category_id=new.category_id;
 new.created_at=now();
 return new;
end$$;
create trigger validate_application before insert on public.applications for each row execute function public.validate_application();
create function public.comment_rate_limit() returns trigger language plpgsql security definer set search_path='' as $$begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,1));
 if exists(select 1 from public.comments where user_id=new.user_id and created_at>now()-interval '10 seconds') then raise exception 'Yorum göndermek için 10 saniye bekleyin'; end if;
 new.created_at=now(); return new;
end$$;
create trigger comment_rate_limit before insert on public.comments for each row execute function public.comment_rate_limit();
create trigger audit_staff after insert or update or delete on public.staff for each row execute function public.audit_change();
create trigger audit_sanctions after insert or update or delete on public.sanctions for each row execute function public.audit_change();
create trigger audit_applications after update on public.applications for each row execute function public.audit_change();
create trigger audit_reports after update on public.reports for each row execute function public.audit_change();
drop policy hero_read on public.hero_slides;
create policy hero_read on public.hero_slides for select using((active and (project_id is null or exists(select 1 from public.projects where id=project_id and published))) or public.allowed('hero.manage'));
create index episodes_release on public.episodes(project_id,publish_at) where published;
create index comments_episode on public.comments(episode_id,created_at desc);
create index applications_user on public.applications(user_id,created_at desc);
create index notifications_user on public.notifications(user_id,created_at desc);
commit;
