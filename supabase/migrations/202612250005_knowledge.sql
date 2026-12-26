create extension if not exists vector with schema extensions;

create table public.knowledge_documents (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users on delete cascade,
 title text not null check (length(title) between 1 and 120),
 doc_hash text not null check (doc_hash ~ '^[a-f0-9]{64}$'),
 model text not null check (model='minilm-l6-v2-q8-751bff37'),
 chunk_count int not null check (chunk_count between 1 and 60),
 created_at timestamptz not null default now(),
 unique(user_id,doc_hash), unique(id,user_id)
);
create table public.knowledge_chunks (
 id uuid primary key default gen_random_uuid(),
 document_id uuid not null,
 user_id uuid not null,
 chunk_index int not null check(chunk_index between 1 and 60),
 content text not null check(length(content) between 1 and 800),
 embedding extensions.vector(384) not null,
 foreign key(document_id,user_id) references public.knowledge_documents(id,user_id) on delete cascade,
 unique(document_id,chunk_index)
);
create index knowledge_owner on public.knowledge_chunks(user_id);
alter table public.knowledge_documents enable row level security;
alter table public.knowledge_chunks enable row level security;
revoke all on public.knowledge_documents, public.knowledge_chunks from anon, authenticated, public;
grant select,delete on public.knowledge_documents to authenticated;
grant select on public.knowledge_chunks to authenticated;
grant select,insert on public.knowledge_documents, public.knowledge_chunks to service_role;
create policy own_library on public.knowledge_documents for select to authenticated using(user_id=(select auth.uid()));
create policy remove_own on public.knowledge_documents for delete to authenticated using(user_id=(select auth.uid()));
create policy own_passages on public.knowledge_chunks for select to authenticated using(user_id=(select auth.uid()));

create function public.index_knowledge(p_owner uuid,p_title text,p_hash text,p_model text,p_chunks jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare doc uuid;
begin
 insert into public.knowledge_documents(user_id,title,doc_hash,model,chunk_count)
 values(p_owner,p_title,p_hash,p_model,jsonb_array_length(p_chunks)) returning id into doc;
 insert into public.knowledge_chunks(document_id,user_id,chunk_index,content,embedding)
 select doc,p_owner,idx,c->>'content',(c->>'embedding')::extensions.vector(384)
 from jsonb_array_elements(p_chunks) with ordinality as a(c,idx);
 return doc;
end $$;
revoke all on function public.index_knowledge(uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.index_knowledge(uuid,text,text,text,jsonb) to service_role;

create function public.match_knowledge_chunks(query_embedding extensions.vector(384),p_model text)
returns table(id uuid,document_id uuid,title text,chunk_index int,content text,similarity float8)
language sql stable security invoker set search_path='' as $$
 select c.id,d.id,d.title,c.chunk_index,c.content,
  1-(c.embedding operator(extensions.<=>) query_embedding)
 from public.knowledge_chunks c join public.knowledge_documents d on c.document_id=d.id and c.user_id=d.user_id
 where c.user_id=(select auth.uid()) and d.model=p_model
 order by c.embedding operator(extensions.<=>) query_embedding,c.id limit 4
$$;
revoke all on function public.match_knowledge_chunks(extensions.vector,text) from public,anon;
grant execute on function public.match_knowledge_chunks(extensions.vector,text) to authenticated;
