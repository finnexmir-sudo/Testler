-- =====================================================================
--  944_ferdi_kesr.sql — ferdi oyrenme SINAGI: kesrler dersi (Sahib: «basla», 03.12)
--  Layihe: ortaq-qeyd kesr-ekran-layihesi.md v2, A5 v2 (Sahib tesdiqi, ilkin sinaq ucun).
--
--  Yalniz PILOT bayragindaki sagirdler gorur: app_state['ferdi'] = {"students": [...], "ders": "...",
--  "gecikme_gun": 2, "test": [...]}.  Bayraq bos / yoxdursa hec bir sagird ve hesab ucun hec ne deyismir.
--
--  Axin: ilkin yoxlama (hovuz A, 9 sual, komeksiz) -> bacariq-bacariq netice -> mesq (hovuz B, ipucu serverden,
--  dayanma: son 5 cavabdan >= 4 duz, >= 4 ferqli sual, >= 3 komeksiz duz) -> +N gun -> gecikmis yoxlama
--  (C, ikinci defe C2; 2/3 olsa 4-cu sual; gorulmemis - sual ve eyni: ailesi uzre, butun menbeler) -> A5 v2 hokmu.
--  0-1/3 -> on sert yoxlamasi (ferdi_skill.onsert: S1 -> EKOB + beraber kesr; S2/S3 -> beraber kesr + S1).
--
--  Cavablar: ferdi_session.ans (hokm buradan - jurnal xetasi hokmu pozmasin) + ortaq jurnal (943) yeni menbelerle
--  ferdi_ilk / ferdi_mesq / ferdi_gec / ferdi_onsert; komek (help) serverin oz qeydinden yazilir.
--  Ehtiyatin qorunmasi: C / C2 / P1 / P2 suallari PILOT HESABLARINDA test generatoru, gundelik paket, movzu mesqi
--  ve ders mesqi secmir.  Basqa hesablarda secim deyismir.
--  Bacariq adlari, izahlar, ipuculari: ferdi_skill / ferdi_hint - BANK faylı doldurur (bu repoya metn yazilmir).
--  CANLIDA: bu fayl, sonra 05_grants.sql.  Tekrar isledile biler.
-- =====================================================================

-- ------------------------------------------------------------ 1. cedveller
create table if not exists public.ferdi_skill (
  ders    text not null,
  bac     text not null,                 -- 'bac:' prefiksi OLMADAN (answer_log.skills kimi)
  rol     text not null check (rol in ('esas', 'onsert')),
  sira    smallint not null default 0,
  ad      text not null,
  izah    text,                           -- E3 qisa izah (null -> E3 gosterilmir)
  numune  text,                           -- E3 hell olunmus numune
  onsert  text[] not null default '{}',   -- 0-1/3 olanda yoxlanan on sert bacariqlari (sira ile)
  primary key (ders, bac)
);
alter table public.ferdi_skill enable row level security;

create table if not exists public.ferdi_hint (
  bac    text not null,
  pille  smallint not null check (pille between 1 and 3),
  metn   text not null,
  primary key (bac, pille)
);
alter table public.ferdi_hint enable row level security;

--  Bacariq veziyyeti (sagird x ders x bacariq).  phase: mesq | gozle | kecdi (esas); mesq | ok (on sert).
create table if not exists public.ferdi_progress (
  student_id  uuid not null references public.students(id) on delete cascade,
  ders        text not null,
  bac         text not null,
  phase       text not null check (phase in ('mesq', 'gozle', 'kecdi', 'ok')),
  ilk_ok      smallint,                   -- ilkin yoxlama: duz say
  ilk_n       smallint,                   -- ilkin yoxlama: sual sayi
  mesq_from   timestamptz,                -- «son 5» bu andan sayilir (mesqe her yeni giris)
  due_at      timestamptz,                -- gecikmis yoxlama vaxti (yalniz gozle)
  gec_round   smallint not null default 0,
  onsert      boolean not null default false,   -- on sert yoxlamasi tovsiye olunur
  result      text,                       -- son hokm (kodu): ilk, mesq_ok, kecdi_3, kecdi_4, yeniden, aydin_deyil, cetin, sual_yox, onsert_ok, onsert_bosluq
  detail      jsonb,
  updated_at  timestamptz not null default now(),
  primary key (student_id, ders, bac)
);
alter table public.ferdi_progress enable row level security;

--  Oturum: yarimciq yoxlama / mesq yenilemede itmir.  qids / qbac - sira; ans - yekun cavablar; hint - cari sualda
--  gosterilen ipucu pillesi (cavabin help deyeri BURADAN yazilir).
create table if not exists public.ferdi_session (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.students(id) on delete cascade,
  ders         text not null,
  kind         text not null check (kind in ('ilk', 'mesq', 'gec', 'onsert')),
  bac          text,                       -- mesq: bacariq; onsert: esas bacariq
  qids         uuid[] not null default '{}',
  qbac         text[] not null default '{}',
  params       jsonb not null default '{}',   -- movqe (0-dan) -> sablon deyerleri
  idx          int not null default 0,         -- cavablanan say = cari movqe
  hint         smallint not null default 0,
  ans          jsonb not null default '[]',
  result       jsonb,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create index if not exists ferdi_session_st on public.ferdi_session (student_id, ders, started_at);
alter table public.ferdi_session enable row level security;

--  Ortaq jurnal: yeni menbeler
alter table public.answer_log drop constraint if exists answer_log_src_check;
alter table public.answer_log add constraint answer_log_src_check
  check (src in ('test', 'diag', 'gundelik', 'tekrar', 'mesq', 'ders_mesq', 'sehv',
                 'ferdi_ilk', 'ferdi_mesq', 'ferdi_gec', 'ferdi_onsert'));

-- ------------------------------------------------------------ 2. bayraq ve ehtiyat
insert into public.app_state (key, val)
values ('ferdi', jsonb_build_object('students', '[]'::jsonb, 'ders', 'riy-5-adi-kesrler-mexrecleri-muxtelif',
                                    'gecikme_gun', 2, 'test', '[]'::jsonb))
on conflict (key) do nothing;

create or replace function app.ferdi_cfg()
returns jsonb language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select coalesce((select val from public.app_state where key = 'ferdi'), '{}'::jsonb)
$$;

--  Sagird pilotdadirmi -> dersin slug-i (yoxsa null)
create or replace function app.ferdi_ders(p_student uuid)
returns text language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select c->>'ders' from (select app.ferdi_cfg() c) x
   where p_student is not null and (c->'students') ? p_student::text
     and exists (select 1 from public.ferdi_skill k where k.ders = c->>'ders' and k.rol = 'esas')
$$;

--  Hesabda pilot sagird varmi -> ehtiyat nisanlari (yoxsa bos massiv).  Secim sorgulari «q.tags && ...» yazir:
--  bos massivle && hec neyi kesmir, qiymeti de yoxdur.
create or replace function app.ferdi_ehtiyat(p_account uuid)
returns text[] language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select case when p_account is not null and exists (
                select 1 from public.students s, jsonb_array_elements_text(c->'students') j
                 where s.account_id = p_account and s.id::text = j)
              then array['hovuz:' || (c->>'ders') || ':C', 'hovuz:' || (c->>'ders') || ':C2',
                         'hovuz:' || (c->>'ders') || ':P1', 'hovuz:' || (c->>'ders') || ':P2']
              else '{}'::text[] end
    from (select app.ferdi_cfg() c) x
$$;

--  Sualin hovuzu (A, B, C, C2, P1, P2) bu ders ucun
create or replace function app.ferdi_hovuz(p_tags text[], p_ders text)
returns text language sql immutable as $$
  select substr(t, length('hovuz:' || p_ders || ':') + 1) from unnest(p_tags) t
   where t like 'hovuz:' || p_ders || ':%' limit 1
$$;

create or replace function app.ferdi_bac(p_tags text[])
returns text[] language sql immutable as $$
  select coalesce(array_agg(substr(t, 5) order by t), '{}') from unnest(p_tags) t where t like 'bac:%'
$$;

--  Gorulmus suallar ve eyni: aileleri (jurnal - butun menbeler; + aciq oturumlarin suallari)
create or replace function app.ferdi_gorulen(p_student uuid)
returns table (q uuid, eyni text[]) language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select l.question_id, l.eyni from public.answer_log l where l.student_id = p_student
  union
  select x, coalesce((select array_agg(substr(t, 6)) from public.questions qq, unnest(qq.tags) t
                       where qq.id = x and t like 'eyni:%'), '{}')
    from public.ferdi_session s, unnest(s.qids) x
   where s.student_id = p_student and s.finished_at is null
$$;

--  Bacariq ucun gorulmemis yoxlama suallari: hovuzlar sira ile (p_pools), sablonsuz evvel, sonra cetinlik.
--  p_exclude: bu oturumda artiq secilenler (eyni ailesi de cixir).
create or replace function app.ferdi_sec(p_student uuid, p_ders text, p_bac text, p_pools text[], p_n int,
                                         p_exclude uuid[] default '{}')
returns uuid[] language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare
  v_out uuid[] := '{}';
  v_ey  text[];
  r     record;
begin
  select coalesce(array_agg(distinct e), '{}') into v_ey
    from (select unnest(g.eyni) e from app.ferdi_gorulen(p_student) g
          union all
          select substr(t, 6) from public.questions qq, unnest(qq.tags) t
           where qq.id = any(p_exclude) and t like 'eyni:%') z;
  for r in
    select q.id, coalesce((select array_agg(substr(t, 6)) from unnest(q.tags) t where t like 'eyni:%'), '{}') ey
      from public.questions q
     where q.status::text in ('published', 'mesq') and q.kind = 'single'
       and app.ferdi_hovuz(q.tags, p_ders) = any(p_pools)
       and q.tags @> array['bac:' || p_bac]
       and not (q.id = any(p_exclude))
       and not exists (select 1 from app.ferdi_gorulen(p_student) g where g.q = q.id)
     order by array_position(p_pools, app.ferdi_hovuz(q.tags, p_ders)), (q.params is not null), q.difficulty,
              q.ext_key nulls last, q.id
  loop
    exit when cardinality(v_out) >= p_n;
    continue when r.ey && v_ey;
    v_out := v_out || r.id;
    v_ey := v_ey || r.ey;
  end loop;
  return v_out;
end $$;

-- ------------------------------------------------------------ 3. vəziyyət
create or replace function app.ferdi_last5(p_student uuid, p_ders text, p_bac text, p_from timestamptz)
returns jsonb language sql stable security definer set search_path = public, extensions, pg_temp as $$
  with a as (
    select (e->>'ok')::boolean ok, coalesce((e->>'help')::int, 0) help, e->>'q' q, coalesce(e->>'p', '') p,
           (e->>'at')::timestamptz at
      from public.ferdi_session s, jsonb_array_elements(s.ans) e
     where s.student_id = p_student and s.ders = p_ders and s.kind = 'mesq' and e->>'bac' = p_bac
       and (e->>'at')::timestamptz >= coalesce(p_from, '-infinity')
     order by (e->>'at')::timestamptz desc limit 5)
  select jsonb_build_object(
           'n', count(*),
           'ok', count(*) filter (where ok),
           'komeksiz', count(*) filter (where ok and help = 0),
           'ferqli', count(distinct q || p),
           'dots', coalesce(jsonb_agg(case when ok and help = 0 then 'd' when ok then 'k' else 's' end order by at), '[]'))
    from a
$$;

create or replace function app.ferdi_state(p_student uuid)
returns jsonb language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare
  v_ders text := app.ferdi_ders(p_student);
  v_sk   jsonb;
  v_ses  jsonb;
  v_ilk  boolean;
begin
  if v_ders is null then return jsonb_build_object('on', false); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'bac', k.bac, 'ad', k.ad, 'rol', k.rol, 'izah', k.izah is not null,
           'phase', p.phase, 'due', p.due_at, 'result', p.result, 'detail', p.detail, 'onsert', coalesce(p.onsert, false),
           'ilk', case when p.ilk_n is null then null else jsonb_build_object('ok', p.ilk_ok, 'n', p.ilk_n) end,
           'gec_round', coalesce(p.gec_round, 0),
           'last5', case when p.phase = 'mesq' or p.mesq_from is not null
                         then app.ferdi_last5(p_student, v_ders, k.bac, p.mesq_from) end)
           order by k.rol, k.sira), '[]')
    into v_sk
    from public.ferdi_skill k
    left join public.ferdi_progress p on p.student_id = p_student and p.ders = k.ders and p.bac = k.bac
   where k.ders = v_ders;
  select jsonb_build_object('id', s.id, 'kind', s.kind, 'bac', s.bac, 'pos', s.idx, 'n', cardinality(s.qids))
    into v_ses
    from public.ferdi_session s
   where s.student_id = p_student and s.ders = v_ders and s.finished_at is null
   order by s.started_at desc limit 1;
  select exists (select 1 from public.ferdi_session s where s.student_id = p_student and s.ders = v_ders
                  and s.kind = 'ilk' and s.finished_at is not null) into v_ilk;
  return jsonb_build_object(
    'on', true, 'ders', v_ders,
    'ad', (select t.name from public.topics t where t.slug = v_ders limit 1),
    'ilk_bitib', v_ilk,
    'skills', v_sk, 'session', v_ses,
    'gec_hazir', exists (select 1 from public.ferdi_progress p join public.ferdi_skill k
                           on k.ders = p.ders and k.bac = p.bac and k.rol = 'esas'
                          where p.student_id = p_student and p.ders = v_ders and p.phase = 'gozle' and p.due_at <= now()),
    'due', (select min(p.due_at) from public.ferdi_progress p where p.student_id = p_student and p.ders = v_ders
             and p.phase = 'gozle'),
    'last', (select jsonb_build_object('id', s.id, 'kind', s.kind, 'bac', s.bac, 'at', s.finished_at, 'result', s.result)
               from public.ferdi_session s
              where s.student_id = p_student and s.ders = v_ders and s.finished_at is not null and s.result is not null
              order by s.finished_at desc limit 1),
    'now', now());
end $$;

-- ------------------------------------------------------------ 4. sual
--  Cari sual (cavabsiz).  Duz cavab GETMIR.  Mesqde movqe bosdursa yeni sual secilir.
create or replace function app.ferdi_mesq_sec(s public.ferdi_session)
returns table (q uuid, par jsonb) language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_pools text[];
  v_used  uuid[];
  v_q     uuid;
  v_kind  text;
  v_prm   jsonb;
  v_par   jsonb;
  v_seen  text[];
begin
  select k.rol into v_kind from public.ferdi_skill k where k.ders = s.ders and k.bac = s.bac;
  v_pools := case when v_kind = 'esas' then array['B'] else array['P1', 'P2'] end;
  --  bu bacariq mesqinde artiq verilenler (butun mesq oturumlari)
  select coalesce(array_agg((e->>'q')::uuid), '{}') into v_used
    from public.ferdi_session x, jsonb_array_elements(x.ans) e
   where x.student_id = s.student_id and x.ders = s.ders and x.kind = 'mesq' and x.bac = s.bac;
  v_used := v_used || s.qids;
  --  1) verilmemis sual (asandan cetine).  On sert mesqinde: yoxlama suallari (sablonsuz) ehtiyatdir - yalniz sablon.
  select qq.id into v_q
    from public.questions qq
   where qq.status::text in ('published', 'mesq') and qq.kind = 'single'
     and app.ferdi_hovuz(qq.tags, s.ders) = any(v_pools)
     and qq.tags @> array['bac:' || s.bac]
     and (v_kind = 'esas' or qq.params is not null)
     and not (qq.id = any(v_used))
   order by qq.difficulty, qq.ext_key nulls last, qq.id limit 1;
  --  2) hamisi verilibse - sablon sual yeni deyerlerle (en az verilen)
  if v_q is null then
    select qq.id into v_q
      from public.questions qq
     where qq.status::text in ('published', 'mesq') and qq.kind = 'single' and qq.params is not null
       and app.ferdi_hovuz(qq.tags, s.ders) = any(v_pools)
       and qq.tags @> array['bac:' || s.bac]
     order by (select count(*) from unnest(v_used) u where u = qq.id), qq.difficulty, qq.ext_key nulls last
     limit 1;
  end if;
  if v_q is null then return; end if;
  select qq.params into v_prm from public.questions qq where qq.id = v_q;
  if v_prm is null then
    return query select v_q, null::jsonb;
    return;
  end if;
  --  sablon: eyni sual + eyni deyerler "ferqli sual" sayilmir (son 5 qaydasi).  Bu bacarigin mesqinde
  --  bu suala verilmis deyerler (en yenisi evvel) - evvel hamisindan, alinmasa son 4-den ferqli secilir.
  select coalesce(array_agg(t order by o desc), '{}') into v_seen
    from (select (e->>'p')::jsonb::text t, extract(epoch from (e->>'at')::timestamptz)::numeric o
            from public.ferdi_session x, jsonb_array_elements(x.ans) e
           where x.student_id = s.student_id and x.ders = s.ders and x.kind = 'mesq' and x.bac = s.bac
             and x.id <> s.id and (e->>'q')::uuid = v_q and e->>'p' is not null
          union all
          select (s.params->((i - 1)::text))::text, 1e12 + i
            from generate_subscripts(s.qids, 1) i
           where s.qids[i] = v_q and s.params ? ((i - 1)::text)) z
   where t is not null;
  for i in 1..60 loop
    v_par := app.pq_seed(v_prm, v_q);
    exit when not (v_par::text = any(case when i <= 30 then v_seen else v_seen[1:4] end));
  end loop;
  return query select v_q, v_par;
end $$;

create or replace function app.ferdi_question(s public.ferdi_session)
returns jsonb language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
           'id', q.id, 'kind', q.kind, 'bac', s.qbac[s.idx + 1],
           'body', app.pq_render(q.body, s.params->(s.idx::text)),
           'media_url', q.media_url,
           'options', coalesce((
             select jsonb_agg(jsonb_build_object('id', o.id, 'body', app.pq_render(o.body, s.params->(s.idx::text)))
                              order by md5(o.id::text || s.id::text || s.idx::text))
               from public.question_options o where o.question_id = q.id), '[]'::jsonb))
    from public.questions q where q.id = s.qids[s.idx + 1]
$$;

create or replace function app.ferdi_hints(s public.ferdi_session)
returns jsonb language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(h.metn order by h.pille), '[]')
    from public.ferdi_hint h where h.bac = s.bac and h.pille <= s.hint
$$;

create or replace function app.ferdi_session_out(s public.ferdi_session)
returns jsonb language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare
  v_n   int := (select count(*) from public.ferdi_hint h where h.bac = s.bac);
  v_p   public.ferdi_progress%rowtype;
begin
  if s.kind = 'mesq' then
    select * into v_p from public.ferdi_progress p where p.student_id = s.student_id and p.ders = s.ders and p.bac = s.bac;
  end if;
  return jsonb_build_object(
    'id', s.id, 'kind', s.kind, 'bac', s.bac,
    'bac_ad', (select k.ad from public.ferdi_skill k where k.ders = s.ders and k.bac = s.bac),
    'pos', s.idx, 'n', cardinality(s.qids),
    'answered', jsonb_array_length(s.ans),
    'done', s.finished_at is not null,
    'result', s.result,
    'question', case when s.finished_at is null and s.idx < cardinality(s.qids) then app.ferdi_question(s) end,
    'hints', case when s.kind = 'mesq' then app.ferdi_hints(s) end,
    'hint_max', case when s.kind = 'mesq' then v_n end,
    'last5', case when s.kind = 'mesq' then app.ferdi_last5(s.student_id, s.ders, s.bac, v_p.mesq_from) end);
end $$;

-- ------------------------------------------------------------ 5. yekun (hokm)
create or replace function app.ferdi_gecikme()
returns interval language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select make_interval(days => greatest(coalesce((app.ferdi_cfg()->>'gecikme_gun')::int, 2), 0))
$$;

--  Oturumun cavablari bacariq uzre: n, ok, emin deyil (duz + «emin deyilem»), ilk 3-un duzu, 4-cu
create or replace function app.ferdi_say(s public.ferdi_session)
returns table (bac text, n int, ok int, emin_deyil int, ok3 int, dord boolean)
language sql stable as $$
  with a as (select e->>'bac' bac, (e->>'ok')::boolean ok, coalesce((e->>'sure')::boolean, true) sure, i
               from jsonb_array_elements(s.ans) with ordinality x(e, i)),
       r as (select a.*, row_number() over (partition by a.bac order by a.i) rn from a)
  select r.bac, count(*)::int, count(*) filter (where r.ok)::int, count(*) filter (where r.ok and not r.sure)::int,
         count(*) filter (where r.ok and r.rn <= 3)::int,
         bool_or(r.ok) filter (where r.rn = 4)
    from r group by r.bac
$$;

create or replace function app.ferdi_bitir(p_sid uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  s      public.ferdi_session%rowtype;
  r      record;
  v_res  jsonb := '[]';
  v_hk   text;
  v_out  jsonb;
  v_pre  jsonb;
begin
  select * into s from public.ferdi_session where id = p_sid for update;
  if s.finished_at is not null then return s.result; end if;
  v_pre := coalesce(s.result, '{}'::jsonb);   -- gec: basda «sual yoxdur» olanlar

  for r in select c.*, k.ad, k.sira, k.rol from app.ferdi_say(s) c
             join public.ferdi_skill k on k.ders = s.ders and k.bac = c.bac order by k.rol, k.sira loop
    if s.kind = 'ilk' then
      v_hk := case when r.ok = r.n then 'hamisi' when r.ok <= 1 then 'az' else 'qismen' end;
      insert into public.ferdi_progress as p (student_id, ders, bac, phase, ilk_ok, ilk_n, mesq_from, due_at, onsert, result, detail)
      values (s.student_id, s.ders, r.bac,
              case when r.ok = r.n then 'gozle' else 'mesq' end, r.ok, r.n,
              case when r.ok = r.n then null else now() end,
              case when r.ok = r.n then now() + app.ferdi_gecikme() end,
              r.ok <= 1 and r.n >= 3, 'ilk',
              jsonb_build_object('ok', r.ok, 'n', r.n, 'emin_deyil', r.emin_deyil))
      on conflict (student_id, ders, bac) do update
         set phase = excluded.phase, ilk_ok = excluded.ilk_ok, ilk_n = excluded.ilk_n, mesq_from = excluded.mesq_from,
             due_at = excluded.due_at, onsert = excluded.onsert, result = excluded.result, detail = excluded.detail,
             updated_at = now();
    elsif s.kind = 'gec' then
      v_hk := case when r.ok3 = 3 then 'kecdi_3'
                   when r.ok3 = 2 and r.dord then 'kecdi_4'
                   when r.ok3 = 2 and r.dord is not null then 'yeniden'
                   when r.ok3 = 2 then 'aydin_deyil'
                   else 'cetin' end;
      update public.ferdi_progress
         set phase = case when v_hk like 'kecdi%' then 'kecdi' else 'mesq' end,
             due_at = null,
             mesq_from = case when v_hk like 'kecdi%' then mesq_from else now() end,
             onsert = (v_hk = 'cetin'),
             result = v_hk,
             detail = jsonb_build_object('ok', r.ok, 'n', r.n, 'ok3', r.ok3, 'emin_deyil', r.emin_deyil, 'at', now()),
             updated_at = now()
       where student_id = s.student_id and ders = s.ders and bac = r.bac;
    elsif s.kind = 'onsert' then
      v_hk := case when r.ok = r.n then 'onsert_ok' else 'onsert_bosluq' end;
      if r.rol = 'onsert' then
        insert into public.ferdi_progress as p (student_id, ders, bac, phase, mesq_from, result, detail)
        values (s.student_id, s.ders, r.bac, case when r.ok = r.n then 'ok' else 'mesq' end,
                case when r.ok = r.n then null else now() end, v_hk, jsonb_build_object('ok', r.ok, 'n', r.n))
        on conflict (student_id, ders, bac) do update
           set phase = excluded.phase, mesq_from = coalesce(excluded.mesq_from, p.mesq_from), result = excluded.result,
               detail = excluded.detail, updated_at = now();
      elsif r.ok < r.n then
        --  esas bacariq (S1) on sert kimi yoxlandi: bosluq varsa mesqe qayidir (kecdi olani deyismir)
        update public.ferdi_progress
           set phase = case when phase = 'kecdi' then phase else 'mesq' end,
               due_at = case when phase = 'kecdi' then due_at end,
               mesq_from = case when phase = 'kecdi' then mesq_from else now() end,
               updated_at = now()
         where student_id = s.student_id and ders = s.ders and bac = r.bac;
      end if;
    end if;
    v_res := v_res || jsonb_build_object('bac', r.bac, 'ad', r.ad, 'rol', r.rol, 'ok', r.ok, 'n', r.n, 'ok3', r.ok3,
                                         'emin_deyil', r.emin_deyil, 'hokm', v_hk);
  end loop;

  if s.kind = 'onsert' then
    update public.ferdi_progress set onsert = false, updated_at = now()
     where student_id = s.student_id and ders = s.ders and bac = s.bac;
  end if;

  v_out := jsonb_build_object('kind', s.kind, 'bac', s.bac, 'skills', v_res,
                              'sual_yox', coalesce(v_pre->'sual_yox', '[]'::jsonb), 'at', now());
  --  ilkin yoxlama: duzgun cavablara baxis (A hovuzu sonra yeniden istifade olunmur)
  if s.kind = 'ilk' then
    v_out := v_out || jsonb_build_object('baxis', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'body', app.pq_render(q.body, s.params->((e.i - 1)::text)),
               'ok', (e.e->>'ok')::boolean,
               'options', (select jsonb_agg(jsonb_build_object(
                                    'body', app.pq_render(o.body, s.params->((e.i - 1)::text)),
                                    'duz', o.is_correct, 'secdi', o.id::text = e.e->>'opt') order by o.ord)
                             from public.question_options o where o.question_id = q.id))
             order by e.i), '[]')
        from jsonb_array_elements(s.ans) with ordinality e(e, i)
        join public.questions q on q.id = (e.e->>'q')::uuid));
  end if;
  update public.ferdi_session set finished_at = now(), result = v_out where id = s.id;
  return v_out;
end $$;

-- ------------------------------------------------------------ 6. RPC (sagird tokeni)
create or replace function public.rpc_ferdi_state(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_st uuid := app.session_student(p_token);
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  return app.ferdi_state(v_st);
end $$;

--  Oturum ac (ve ya aciq olani qaytar).  p_kind: ilk | mesq | gec | onsert;  p_bac: mesq / onsert ucun bacariq.
create or replace function public.rpc_ferdi_start(p_token text, p_kind text, p_bac text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_st    uuid := app.session_student(p_token);
  v_ders  text;
  s       public.ferdi_session%rowtype;
  v_q     uuid[] := '{}';
  v_b     text[] := '{}';
  v_par   jsonb := '{}';
  v_pre   jsonb := '{}';
  v_yox   jsonb := '[]';
  v_one   uuid[];
  v_pools text[];
  r       record;
  i       int;
  p       public.ferdi_progress%rowtype;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  v_ders := app.ferdi_ders(v_st);
  if v_ders is null then raise exception 'Bu bölmə sənin üçün açıq deyil.' using errcode = '42501'; end if;
  if p_kind not in ('ilk', 'mesq', 'gec', 'onsert') then raise exception 'Naməlum addım.' using errcode = '22023'; end if;

  --  eyni addimin aciq oturumu -> onu davam et
  select * into s from public.ferdi_session x
   where x.student_id = v_st and x.ders = v_ders and x.finished_at is null and x.kind = p_kind
     and (p_kind in ('ilk', 'gec') or x.bac is not distinct from p_bac)
   order by x.started_at desc limit 1;
  if s.id is not null then return app.ferdi_session_out(s); end if;
  --  yarimciq YOXLAMA varsa basqasi acilmir; yarimciq mesq baglanir (cavablari qalir)
  if exists (select 1 from public.ferdi_session x where x.student_id = v_st and x.ders = v_ders
              and x.finished_at is null and x.kind <> 'mesq') then
    raise exception 'Əvvəl başladığın yoxlamanı bitir.' using errcode = '22023';
  end if;
  update public.ferdi_session set finished_at = now()
   where student_id = v_st and ders = v_ders and finished_at is null and kind = 'mesq';

  if p_kind = 'ilk' then
    if exists (select 1 from public.ferdi_session x where x.student_id = v_st and x.ders = v_ders and x.kind = 'ilk') then
      raise exception 'İlkin yoxlama artıq edilib.' using errcode = '22023';
    end if;
    select coalesce(array_agg(q.id order by md5(v_st::text || q.id::text)), '{}'),
           coalesce(array_agg(b.bac order by md5(v_st::text || q.id::text)), '{}')
      into v_q, v_b
      from public.questions q
      join lateral (select k.bac from public.ferdi_skill k
                     where k.ders = v_ders and k.rol = 'esas' and q.tags @> array['bac:' || k.bac]
                     order by k.sira limit 1) b on true
     where q.status::text in ('published', 'mesq') and q.kind = 'single'
       and app.ferdi_hovuz(q.tags, v_ders) = 'A';

  elsif p_kind = 'mesq' then
    if not exists (select 1 from public.ferdi_skill k where k.ders = v_ders and k.bac = p_bac) then
      raise exception 'Naməlum bacarıq.' using errcode = '22023';
    end if;
    select * into p from public.ferdi_progress x where x.student_id = v_st and x.ders = v_ders and x.bac = p_bac;
    if p.student_id is null then
      if (select k.rol from public.ferdi_skill k where k.ders = v_ders and k.bac = p_bac) = 'esas' then
        raise exception 'Əvvəl ilkin yoxlamanı et.' using errcode = '22023';
      end if;
      insert into public.ferdi_progress (student_id, ders, bac, phase, mesq_from, result)
      values (v_st, v_ders, p_bac, 'mesq', now(), null);
    elsif p.phase <> 'mesq' or p.mesq_from is null then
      --  istege bagli mesq (gozle / kecdi / ok): «son 5» yeniden sayilir, tarix surusmur
      update public.ferdi_progress set mesq_from = now(), updated_at = now()
       where student_id = v_st and ders = v_ders and bac = p_bac;
    end if;

  elsif p_kind = 'gec' then
    for r in select x.*, k.sira from public.ferdi_progress x
               join public.ferdi_skill k on k.ders = x.ders and k.bac = x.bac and k.rol = 'esas'
              where x.student_id = v_st and x.ders = v_ders and x.phase = 'gozle' and x.due_at <= now()
              order by k.sira loop
      v_pools := case when r.gec_round = 0 then array['C', 'C2'] else array['C2', 'C'] end;
      v_one := app.ferdi_sec(v_st, v_ders, r.bac, v_pools, 3, v_q);
      if cardinality(v_one) < 3 then
        --  yeni yoxlama sualı yoxdur - hokm verilmir
        update public.ferdi_progress set due_at = null, result = 'sual_yox', updated_at = now()
         where student_id = v_st and ders = v_ders and bac = r.bac;
        v_yox := v_yox || to_jsonb(r.bac);
        continue;
      end if;
      update public.ferdi_progress set gec_round = gec_round + 1, updated_at = now()
       where student_id = v_st and ders = v_ders and bac = r.bac;
      v_q := v_q || v_one;
      v_b := v_b || array_fill(r.bac, array[3]);
    end loop;
    v_pre := jsonb_build_object('sual_yox', v_yox);
    if cardinality(v_q) = 0 then
      if jsonb_array_length(v_yox) > 0 then
        return jsonb_build_object('done', true, 'kind', 'gec', 'result', jsonb_build_object('kind', 'gec', 'skills', '[]'::jsonb, 'sual_yox', v_yox));
      end if;
      raise exception 'Yoxlama vaxtı hələ çatmayıb.' using errcode = '22023';
    end if;

  elsif p_kind = 'onsert' then
    select * into p from public.ferdi_progress x where x.student_id = v_st and x.ders = v_ders and x.bac = p_bac;
    if p.student_id is null then raise exception 'Naməlum bacarıq.' using errcode = '22023'; end if;
    for r in select o.b, o.k from public.ferdi_skill k, unnest(k.onsert) with ordinality o(b, k)
              where k.ders = v_ders and k.bac = p_bac
                --  ilkin yoxlamada 3/3 olan (ve ya kecdi) esas bacariq yeniden yoxlanmir
                and not exists (select 1 from public.ferdi_progress x
                                 where x.student_id = v_st and x.ders = v_ders and x.bac = o.b
                                   and (x.phase = 'kecdi' or (x.ilk_n > 0 and x.ilk_ok = x.ilk_n)))
              order by o.k loop
      v_pools := case when (select k2.rol from public.ferdi_skill k2 where k2.ders = v_ders and k2.bac = r.b) = 'esas'
                      then array['B'] else array['P1', 'P2'] end;
      v_one := app.ferdi_sec(v_st, v_ders, r.b, v_pools, 3, v_q);
      continue when cardinality(v_one) = 0;
      v_q := v_q || v_one;
      v_b := v_b || array_fill(r.b, array[cardinality(v_one)]);
    end loop;
    if cardinality(v_q) = 0 then raise exception 'Ön şərt üçün yeni sual yoxdur.' using errcode = '22023'; end if;
  end if;

  if p_kind <> 'mesq' and cardinality(v_q) = 0 then
    raise exception 'Sual tapılmadı.' using errcode = '22023';
  end if;
  --  sablon suallarin deyerleri movqe uzre
  for i in 1 .. cardinality(v_q) loop
    v_par := v_par || coalesce((select jsonb_build_object((i - 1)::text, app.pq_seed(q.params, q.id))
                                  from public.questions q where q.id = v_q[i] and q.params is not null), '{}');
  end loop;
  insert into public.ferdi_session (student_id, ders, kind, bac, qids, qbac, params, result)
  values (v_st, v_ders, p_kind, case when p_kind in ('mesq', 'onsert') then p_bac end, v_q, v_b, v_par,
          case when p_kind = 'gec' then v_pre end)
  returning * into s;
  return public.rpc_ferdi_next(p_token, s.id);
end $$;

--  Cari sual (mesqde lazim olsa yeni sual secir)
create or replace function public.rpc_ferdi_next(p_token text, p_session uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_st uuid := app.session_student(p_token);
  s    public.ferdi_session%rowtype;
  r    record;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  select * into s from public.ferdi_session where id = p_session and student_id = v_st for update;
  if s.id is null then raise exception 'Oturum tapılmadı.' using errcode = '42501'; end if;
  if s.kind = 'mesq' and s.finished_at is null and s.idx >= cardinality(s.qids) then
    select * into r from app.ferdi_mesq_sec(s) limit 1;
    if r.q is null then raise exception 'Bu bacarıq üçün məşq sualı yoxdur.' using errcode = '22023'; end if;
    update public.ferdi_session
       set qids = qids || r.q, qbac = qbac || s.bac, hint = 0,
           params = case when r.par is null then params else params || jsonb_build_object(s.idx::text, r.par) end
     where id = s.id returning * into s;
  end if;
  return app.ferdi_session_out(s);
end $$;

--  Ipucu (yalniz mesq, cavabdan EVVEL): pille serverde qeyd olunur, cavabin help-i oradan yazilir
create or replace function public.rpc_ferdi_hint(p_token text, p_session uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_st uuid := app.session_student(p_token);
  s    public.ferdi_session%rowtype;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  select * into s from public.ferdi_session where id = p_session and student_id = v_st for update;
  if s.id is null or s.kind <> 'mesq' or s.finished_at is not null or s.idx >= cardinality(s.qids) then
    raise exception 'İpucu bu addımda yoxdur.' using errcode = '22023';
  end if;
  if s.hint < (select count(*) from public.ferdi_hint h where h.bac = s.bac) then
    update public.ferdi_session set hint = hint + 1 where id = s.id returning * into s;
  end if;
  return jsonb_build_object('hints', app.ferdi_hints(s), 'hint_max',
                            (select count(*) from public.ferdi_hint h where h.bac = s.bac));
end $$;

--  Cavab.  p_option null = «Bilmirəm».  p_sure false = «əmin deyiləm» (yalniz yoxlamada; hokmu deyismir).
create or replace function public.rpc_ferdi_answer(p_token text, p_session uuid, p_question uuid,
                                                   p_option uuid default null, p_sure boolean default true)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_st   uuid := app.session_student(p_token);
  s      public.ferdi_session%rowtype;
  v_ok   boolean;
  v_bac  text;
  v_par  jsonb;
  v_sure boolean;
  v_cnt  int;
  v_okc  int;
  v_one  uuid[];
  v_rnd  smallint;
  v_l5   jsonb;
  v_ugur boolean := false;
  v_res  jsonb;
  v_ph   text;
  v_due  timestamptz;
  v_pos  int;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  select * into s from public.ferdi_session where id = p_session and student_id = v_st for update;
  if s.id is null then raise exception 'Oturum tapılmadı.' using errcode = '42501'; end if;
  if s.finished_at is not null or s.idx >= cardinality(s.qids) or s.qids[s.idx + 1] <> p_question then
    raise exception 'Bu sual artıq cavablanıb — «Növbəti» bas.' using errcode = '22023';
  end if;
  if p_option is not null and not exists (select 1 from public.question_options o
                                           where o.id = p_option and o.question_id = p_question) then
    raise exception 'Cavab seçilməyib.' using errcode = '22023';
  end if;
  v_pos := s.idx;
  v_bac := s.qbac[v_pos + 1];
  v_par := s.params->(v_pos::text);
  v_ok  := p_option is not null and coalesce((select o.is_correct from public.question_options o where o.id = p_option), false);
  v_sure := case when s.kind = 'mesq' then null else coalesce(p_sure, true) end;

  update public.ferdi_session
     set ans = ans || jsonb_build_object('q', p_question, 'bac', v_bac, 'ok', v_ok, 'opt', p_option,
                                         'help', s.hint, 'sure', v_sure, 'p', coalesce(v_par::text, ''), 'at', clock_timestamp()),
         idx = idx + 1, hint = 0
   where id = s.id returning * into s;

  --  ortaq jurnal (943): kömək serverin qeydindən; «Bilmirəm» -> ok null
  perform app.answer_log_write(v_st, p_question, 'ferdi_' || s.kind, s.id::text || '|' || v_pos::text,
            case when p_option is null then null else v_ok end,
            (s.ans->-1->>'help')::smallint, null, v_sure, v_par, v_bac);

  --  gecikmis yoxlama: bacariqda 3 cavabdan 2-si duzdurse -> derhal 4-cu (gorulmemis, C sonra C2)
  if s.kind = 'gec' then
    select count(*), count(*) filter (where (e->>'ok')::boolean) into v_cnt, v_okc
      from jsonb_array_elements(s.ans) e where e->>'bac' = v_bac;
    if v_cnt = 3 and v_okc = 2 then
      select gec_round into v_rnd from public.ferdi_progress where student_id = v_st and ders = s.ders and bac = v_bac;
      v_one := app.ferdi_sec(v_st, s.ders, v_bac,
                             case when coalesce(v_rnd, 1) <= 1 then array['C', 'C2'] else array['C2', 'C'] end, 1, s.qids);
      if cardinality(v_one) = 1 then
        --  movqe s.idx-e daxil edilir; sonrakı sablon deyerleri bir movqe surusur
        update public.ferdi_session
           set qids = qids[1:s.idx] || v_one || qids[s.idx + 1:],
               qbac = qbac[1:s.idx] || array[v_bac] || qbac[s.idx + 1:],
               params = coalesce((select jsonb_object_agg(case when k::int >= s.idx then (k::int + 1)::text else k end, v)
                                    from jsonb_each(params) x(k, v)), '{}')
                        || coalesce((select jsonb_build_object(s.idx::text, app.pq_seed(q.params, q.id))
                                       from public.questions q where q.id = v_one[1] and q.params is not null), '{}')
         where id = s.id returning * into s;
      end if;
    end if;
  end if;

  if s.kind = 'mesq' then
    select p.mesq_from, p.phase into v_due, v_ph from public.ferdi_progress p
     where p.student_id = v_st and p.ders = s.ders and p.bac = s.bac;
    v_l5 := app.ferdi_last5(v_st, s.ders, s.bac, v_due);
    v_ugur := (v_l5->>'n')::int = 5 and (v_l5->>'ok')::int >= 4 and (v_l5->>'ferqli')::int >= 4
              and (v_l5->>'komeksiz')::int >= 3;
    if v_ugur then
      v_due := null;
      if v_ph = 'mesq' then
        update public.ferdi_progress
           set phase = case when (select k.rol from public.ferdi_skill k where k.ders = s.ders and k.bac = s.bac) = 'esas'
                            then 'gozle' else 'ok' end,
               due_at = case when (select k.rol from public.ferdi_skill k where k.ders = s.ders and k.bac = s.bac) = 'esas'
                             then now() + app.ferdi_gecikme() end,
               onsert = false, result = 'mesq_ok', mesq_from = null,
               detail = jsonb_build_object('last5', v_l5, 'at', now()), updated_at = now()
         where student_id = v_st and ders = s.ders and bac = s.bac
         returning due_at into v_due;
      else
        update public.ferdi_progress set mesq_from = null, updated_at = now()
         where student_id = v_st and ders = s.ders and bac = s.bac;
        select due_at into v_due from public.ferdi_progress where student_id = v_st and ders = s.ders and bac = s.bac;
      end if;
      v_res := jsonb_build_object('kind', 'mesq', 'bac', s.bac, 'ugur', true, 'due', v_due, 'last5', v_l5, 'at', now());
      update public.ferdi_session set finished_at = now(), result = v_res where id = s.id;
    end if;
    return jsonb_build_object(
      'correct', v_ok,
      'duz', (select coalesce(jsonb_agg(o.id), '[]') from public.question_options o
               where o.question_id = p_question and o.is_correct),
      'explanation', app.pq_render(coalesce((select q.explanation from public.questions q where q.id = p_question), ''), v_par),
      'last5', v_l5, 'ugur', v_ugur, 'due', v_due, 'answered', jsonb_array_length(s.ans));
  end if;

  --  yoxlama: duz / sehv GOSTERILMIR
  if s.idx >= cardinality(s.qids) then
    return jsonb_build_object('saved', true, 'done', true, 'result', app.ferdi_bitir(s.id));
  end if;
  return jsonb_build_object('saved', true, 'done', false, 'pos', s.idx, 'n', cardinality(s.qids));
end $$;

--  Bitmis oturumun neticesi (yeniden aciranda)
create or replace function public.rpc_ferdi_result(p_token text, p_session uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_st uuid := app.session_student(p_token);
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  return (select s.result from public.ferdi_session s where s.id = p_session and s.student_id = v_st);
end $$;

--  E3: qisa izah (bacariq basina)
create or replace function public.rpc_ferdi_izah(p_token text, p_bac text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_st uuid := app.session_student(p_token); v_d text;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  v_d := app.ferdi_ders(v_st);
  return (select jsonb_build_object('bac', k.bac, 'ad', k.ad, 'izah', k.izah, 'numune', k.numune)
            from public.ferdi_skill k where k.ders = v_d and k.bac = p_bac);
end $$;

-- ------------------------------------------------------------ 7. valideyn kartı
create or replace function public.rpc_parent_ferdi(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_st uuid := app.session_parent(p_token); v jsonb;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  v := app.ferdi_state(v_st);
  if not (v->>'on')::boolean then return v; end if;
  --  valideyne oturum ve sual getmir; yalniz bacariq xulasesi
  return jsonb_build_object('on', true, 'ad', v->'ad', 'ilk_bitib', v->'ilk_bitib', 'due', v->'due',
           'gec_hazir', v->'gec_hazir',
           'skills', (select coalesce(jsonb_agg(x - 'last5' - 'izah' - 'detail'
                                                || jsonb_build_object('n', x->'detail'->'n', 'ok', x->'detail'->'ok',
                                                                      'ok3', x->'detail'->'ok3'))
                                      filter (where x->>'rol' = 'esas'), '[]')
                        from jsonb_array_elements(v->'skills') x));
end $$;

-- ------------------------------------------------------------ 8. sinaq: vaxti irelilet (YALNIZ test siyahisi)
--  Sahib SQL Editor-da: select app.ferdi_test_vaxt('<sagird id>');  Canli umumi qayda deyismir:
--  yalniz app_state['ferdi'].test siyahisindaki sagirdlerin gozleyen tarixi indiye cekilir.
create or replace function app.ferdi_test_vaxt(p_student uuid)
returns int language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_n int;
begin
  if not ((app.ferdi_cfg()->'test') ? p_student::text) then
    raise exception 'Bu sagird test siyahisinda deyil.' using errcode = '42501';
  end if;
  update public.ferdi_progress set due_at = now() - interval '1 second', updated_at = now()
   where student_id = p_student and phase = 'gozle' and due_at is not null;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- ------------------------------------------------------------ 9. huquq
revoke all on function public.rpc_ferdi_state(text) from public;
revoke all on function public.rpc_ferdi_start(text, text, text) from public;
revoke all on function public.rpc_ferdi_next(text, uuid) from public;
revoke all on function public.rpc_ferdi_hint(text, uuid) from public;
revoke all on function public.rpc_ferdi_answer(text, uuid, uuid, uuid, boolean) from public;
revoke all on function public.rpc_ferdi_result(text, uuid) from public;
revoke all on function public.rpc_ferdi_izah(text, text) from public;
revoke all on function public.rpc_parent_ferdi(text) from public;
grant execute on function public.rpc_ferdi_state(text) to anon, authenticated;
grant execute on function public.rpc_ferdi_start(text, text, text) to anon, authenticated;
grant execute on function public.rpc_ferdi_next(text, uuid) to anon, authenticated;
grant execute on function public.rpc_ferdi_hint(text, uuid) to anon, authenticated;
grant execute on function public.rpc_ferdi_answer(text, uuid, uuid, uuid, boolean) to anon, authenticated;
grant execute on function public.rpc_ferdi_result(text, uuid) to anon, authenticated;
grant execute on function public.rpc_ferdi_izah(text, text) to anon, authenticated;
grant execute on function public.rpc_parent_ferdi(text) to anon, authenticated;
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p
            where p.pronamespace = 'app'::regnamespace and p.proname like 'ferdi\_%' loop
    execute format('revoke all on function %s from public', f);
  end loop;
end $$;

-- ------------------------------------------------------------ 10. ehtiyatin qorunmasi (secim yollari)
--  ---- app.generate_pick (942/929 + 944 ehtiyat filtri)
CREATE OR REPLACE FUNCTION app.generate_pick(p_rule jsonb, p_account uuid)
 RETURNS uuid[]
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_want   int  := least(greatest(coalesce((p_rule->>'count')::int, 10), 1), 100);
  v_pool   text := coalesce(p_rule->>'pool', 'all');
  v_paid   boolean := app.has_active_subscription(p_account);
  v_out    uuid[] := '{}';
  v_bodies text[] := '{}';
  v_ans    text[] := '{}';
  v_ansmax int;
  r        record;
  v_dup    boolean;
  i        int;
  --  SEHV CUTLESDIRME: qayda "class" veribse, hemin qrupun sehv
  --  cavablandigi suallarin metnleri yigilir; hovuzda onlara QELIBCE
  --  benzeyen suallar movzu daxilinde one kecir.  Muellim gorur ki,
  --  sistem uşagin buraxdigi sehvleri teqib edir.
  v_class  uuid   := nullif(p_rule->>'class', '')::uuid;
  v_wrongs text[] := null;
  --  223: ISLENMIS SUALLAR.  Qayda «exclude» veribse, hemin suallar
  --  ATILMIR - sadece NOVBEDE GERI QALIR.  Sert yox, meyildir:
  --  hovuz dar olanda (fesilde derse 6.6 sual dusur) sert suzgec
  --  «kifayet sual yoxdur» xetasi verirdi; meyil ise teze sualı one
  --  cekir, catmayanda kohnesini goturur.  Test hemise yigilir.
  v_excl   uuid[] := (select array_agg(x::uuid)
                        from jsonb_array_elements_text(
                               coalesce(p_rule->'exclude', '[]'::jsonb)) x);
  --  937: SEVIYYE REJIMI.  'harder' - movzu daxilinde evvel 3, sonra 2, sonra 1;
  --  'easier' - eksine; 'mixed' (ve ya yoxdur) - indiki balans.  Filtr DEYIL, siralamadir:
  --  hovuzda sual varsa test hemise yigilir.  Eyni seviyye daxilinde qaydalar eynidir
  --  (sehve benzeyen one, verilmis arxaya, tesaduf); tekrar suzgecleri (>= 0.95, eyni cavab) dovrdedir.
  v_mode   int := case p_rule->>'level_mode' when 'harder' then -1 when 'easier' then 1 else 0 end;
begin
  --  Platformanin hovuzu abune telebidir; oz suallarin her zaman acıq
  if v_pool in ('platform','all') and not v_paid then
    v_pool := 'mine';
  end if;

  if v_class is not null then
    if not exists (select 1 from public.classes c
                    where c.id = v_class and c.account_id = p_account) then
      raise exception 'Bu qrup sizin deyil.' using errcode = '42501';
    end if;
    select array_agg(w.b) into v_wrongs from (
      --  Cavab aninda saxlanan SURET esasdir - sual sonradan deyisse de
      --  sagirdin gorduyu metn qalir
      select distinct app.norm_body(coalesce(nullif(aa.question_body, ''), q.body)) b
        from public.attempt_answers aa
        join public.attempts a   on a.id = aa.attempt_id and a.status = 'submitted'
        join public.students st  on st.id = a.student_id and st.class_id = v_class
        left join public.questions q on q.id = aa.question_id
       where aa.is_correct = false
       limit 300) w;
  end if;

  --  Eyni cavab en coxu bu qeder tekrarlana biler (20 sualda 3)
  v_ansmax := greatest(2, ceil(v_want / 7.0)::int);

  for r in
    --  Movzular arasinda BERABER: her movzudan novbe ile goturulur,
    --  eks halda tesaduf 20 sualin 19-unu bir movzudan gotura biler.
    select z.id, z.body, z.answer
      from (
        select m.id, m.body, m.answer,
               --  Movzu daxilinde sehve benzeyenler ONE kecir; balans
               --  yene movzular arasindadir (rn_topic novbesi qalir)
               --  223: «isk» rem-den SONRA gelir - tekrar testinde
               --  sagirdin sehv etdiyi sual one cixmalidir, hetta
               --  evvel verilmis olsa da.  Tezelik ikinci meyardir.
               row_number() over (partition by m.topic_id
                                  order by v_mode * (100 - m.hk), m.rem desc, m.isk, random()) as rn_topic,
               random() as rnd, m.rem, m.isk
        from (
        select q.id, q.body, q.topic_id, q.difficulty,
               --  938: gozlenen duz faizi - n >= 30 real p, yoxsa etiketin zolaq ortasi
               app.qhard_p(q.difficulty, qs.n, qs.p) as hk,
               --  223: bu sual bu qrupa artiq verilibmi
               (v_excl is not null and q.id = any(v_excl)) as isk,
               coalesce((select string_agg(lower(btrim(o.body)), '|' order by o.body)
                           from public.question_options o
                          where o.question_id = q.id and o.is_correct), '') as answer,
               (v_wrongs is not null and exists (
                  select 1 from unnest(v_wrongs) w
                   where similarity(app.norm_body(q.body), w) >= app.rem_similarity()
                )) as rem
          from public.questions q
          left join public.question_stats qs on qs.question_id = q.id
          join public.subjects s on s.id = q.subject_id
          left join public.levels l on l.id = q.level_id
         where q.status = 'published'
           --  944: pilot hesabda kesr yoxlama ehtiyati (C/C2/P) secilmir; basqa hesabda massiv bosdur
           and not (q.tags && (select app.ferdi_ehtiyat(p_account)))
           and (case v_pool
                  when 'mine'     then q.account_id = p_account
                  when 'platform' then q.owner_type = 'platform'
                  else q.account_id = p_account or q.owner_type = 'platform' end)
           and (p_rule->>'subject' is null or s.slug = p_rule->>'subject')
           --  929: sinif suzgeci - 'levels' MASSIVI (103) ve ya 'level' tek deyeri.
           --  223 bu bloku kohne tek-'level' setri ile evez etmisdi: iki sinif
           --  secilende qaydada 'level' olmur, sual BUTUN siniflerden gelirdi.
           and (case
                  when jsonb_typeof(p_rule->'levels') = 'array'
                       and p_rule->'levels' <> '[]'::jsonb
                    then l.code in (select jsonb_array_elements_text(p_rule->'levels'))
                  when p_rule->>'level' is not null
                    then l.code = p_rule->>'level'
                  else true
                end)
           and (p_rule->'topics' is null or jsonb_array_length(p_rule->'topics') = 0
                or q.topic_id::text in (select jsonb_array_elements_text(p_rule->'topics')))
           and (p_rule->'difficulty' is null or jsonb_array_length(p_rule->'difficulty') = 0
                or q.difficulty::text in (select jsonb_array_elements_text(p_rule->'difficulty')))
           and (p_rule->>'quarter' is null or q.quarter = (p_rule->>'quarter')::int)
           and (p_rule->>'month'   is null or q.month   = (p_rule->>'month')::int)
           and (p_rule->'tags' is null or jsonb_array_length(p_rule->'tags') = 0
                or q.tags @> (select array_agg(x)
                                from jsonb_array_elements_text(p_rule->'tags') x))
           --  Sualsiz test olmaz
           and exists (select 1 from public.question_options o
                        where o.question_id = q.id and o.is_correct)
        ) m
      ) z
     order by z.rn_topic, z.rem desc, z.isk, z.rnd
  loop
    exit when array_length(v_out, 1) >= v_want;

    --  Acgoz suzgec: yerdeyismis tekrari at (>= 0.95).
    --  Bu hedd OLCULEREK secilib - asagisi qanuni suallari atirdi.
    v_dup := false;
    if array_length(v_bodies, 1) is not null then
      for i in 1 .. array_length(v_bodies, 1) loop
        if similarity(v_bodies[i], r.body) >= 0.95 then
          v_dup := true; exit;
        end if;
      end loop;
    end if;

    --  Eyni duzgun cavab hedden cox tekrarlanmasin - riyaziyyatda
    --  esl tekrar siqnali metn yox, CAVABDIR.
    if not v_dup and r.answer <> '' then
      if (select count(*) from unnest(v_ans) a where a = r.answer) >= v_ansmax then
        v_dup := true;
      end if;
    end if;

    if not v_dup then
      v_out    := v_out    || r.id;
      v_bodies := v_bodies || r.body;
      v_ans    := v_ans    || r.answer;
    end if;
  end loop;

  return v_out;
end $function$;

--  ---- app.daily_pool(uuid,uuid,uuid) (+ 944 ehtiyat filtri)
CREATE OR REPLACE FUNCTION app.daily_pool(p_topic uuid, p_level uuid, p_account uuid)
 RETURNS TABLE(id uuid, difficulty smallint, params jsonb)
 LANGUAGE sql
 STABLE
AS $function$
  select q.id, q.difficulty, q.params
    from public.questions q
   where q.topic_id = p_topic and q.status = 'published' and q.kind = 'single'
     and (q.level_id = p_level or q.level_id is null)
     and (q.owner_type = 'platform' or q.account_id = p_account)
     and not (q.tags && (select app.ferdi_ehtiyat(p_account)))   -- 944: pilot hesabda kesr ehtiyati
     and exists (select 1 from public.question_options o
                  where o.question_id = q.id and o.is_correct)
$function$;

--  ---- app.practice_pool(uuid,uuid,uuid) (+ 944 ehtiyat filtri)
CREATE OR REPLACE FUNCTION app.practice_pool(p_topic uuid, p_level uuid, p_account uuid)
 RETURNS TABLE(id uuid, difficulty smallint, params jsonb)
 LANGUAGE sql
 STABLE
AS $function$
  select q.id, q.difficulty, q.params
    from public.questions q
   where q.topic_id = p_topic and q.status = 'published'
     and (q.level_id = p_level or q.level_id is null)
     and (q.owner_type = 'platform' or q.account_id = p_account)
     and not (q.tags && (select app.ferdi_ehtiyat(p_account)))   -- 944: pilot hesabda kesr ehtiyati
$function$;

--  ---- app.mesq_pool: 944 - hesab parametri (pilot hesabda kesr ehtiyati cixir)
drop function if exists app.mesq_pool(uuid);
CREATE OR REPLACE FUNCTION app.mesq_pool(p_leaf uuid, p_account uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, difficulty smallint, ext_key text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select q.id, q.difficulty, q.ext_key
    from public.questions q
   where q.status::text = 'mesq'
     and q.tags @> array['ders:' || (select t.slug from public.topics t where t.id = p_leaf)]
     and not (q.tags && (select app.ferdi_ehtiyat(p_account)))   -- 944
   order by q.difficulty, q.ext_key nulls last, q.id
$function$;

--  ---- rpc_mesq_assign: 944 - qrupun hesabi mesq_pool-a oturulur
CREATE OR REPLACE FUNCTION public.rpc_mesq_assign(p_class_id uuid, p_topic_id uuid, p_student_id uuid DEFAULT NULL::uuid, p_due date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_q  uuid[];
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Daxil olmamısınız.' using errcode = '28000';
  end if;
  if not app.homework_class_ok(p_class_id) then
    raise exception 'Bu qrupa məşq verə bilməzsiniz.' using errcode = '42501';
  end if;
  if p_student_id is not null and not exists (
       select 1 from public.students s where s.id = p_student_id and s.class_id = p_class_id and s.is_active) then
    raise exception 'Şagird bu qrupda deyil.' using errcode = '22023';
  end if;
  if p_due is not null and p_due < (now() at time zone 'Asia/Baku')::date then
    raise exception 'Son tarix keçmiş gün ola bilməz.' using errcode = '22023';
  end if;
  select coalesce(array_agg(x.id order by x.difficulty, x.ext_key nulls last, x.id), '{}')
    into v_q from app.mesq_pool(p_topic_id, (select c.account_id from public.classes c where c.id = p_class_id)) x;
  if cardinality(v_q) = 0 then
    raise exception 'Bu dərsdə hələ məşq sualı yoxdur.' using errcode = '22023';
  end if;
  --  gunde 50-den cox yox (ev tapsirigi ile eyni qoruyucu)
  if (select count(*) from public.mesq_assignments a
       where a.class_id = p_class_id and a.created_at > now() - interval '1 day') >= 50 then
    raise exception 'Bu gün üçün kifayətdir — sabah davam edin.' using errcode = '22023';
  end if;
  insert into public.mesq_assignments (class_id, student_id, topic_id, qids, created_by, due)
  values (p_class_id, p_student_id, p_topic_id, v_q, auth.uid(), p_due)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'n', cardinality(v_q));
end $function$;
