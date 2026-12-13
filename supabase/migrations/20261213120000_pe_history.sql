create table public.pe_history (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 category text not null, template text not null, template_version text not null,
 app_version text not null, ratio text not null,
 fields jsonb not null check (jsonb_typeof(fields)='object' and octet_length(fields::text)<60000),
 prompt text not null check (length(prompt) between 1 and 60000),
 platform text, rating text check (rating in ('ok','edit','fail')),
 issue text, note text check (length(note)<=500)
);
create index pe_history_owner_time on public.pe_history(owner_id,created_at desc);
alter table public.pe_history enable row level security;
revoke all on public.pe_history from public, anon, authenticated;
grant select, delete on public.pe_history to authenticated;
grant insert (id,category,template,template_version,app_version,ratio,fields,prompt,platform) on public.pe_history to authenticated;
grant update (rating,issue,note,platform) on public.pe_history to authenticated;
create policy pe_own on public.pe_history for all to authenticated
 using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));

create function public.pe_summary()
returns table(template text,template_version text,platform text,issue text,total bigint,rated bigint,successes bigint,edits bigint,failures bigint)
language sql stable security definer set search_path = '' as $$
 select h.template,h.template_version,h.platform,h.issue,count(*),count(h.rating),
 count(*) filter(where h.rating='ok'),count(*) filter(where h.rating='edit'),count(*) filter(where h.rating='fail')
 from public.pe_history h
 where (select auth.jwt()->'app_metadata'->>'pe_admin')='true'
 group by h.template,h.template_version,h.platform,h.issue
$$;
revoke all on function public.pe_summary() from public,anon;
grant execute on function public.pe_summary() to authenticated;
