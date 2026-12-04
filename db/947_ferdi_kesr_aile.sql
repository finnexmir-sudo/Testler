--  947: ferdi kesr sinagi - «ferqli sual» qaydasi (a) (Sahib, 04.12) + bank 1614/1615 mesq materiali.
--  946-dan SONRA islenir.
--
--  1. «Son 5»-de ferqli sual = AILE: eyni: qrupu ve ya tek sual.  Sablon sual yeni reqemlerle EYNI sual sayilir
--     (evvel sual + deyerler idi).  A5: son 5 cavabda >= 4 duz, >= 4 ferqli aile, >= 3 komeksiz.
--  2. Mesq hovuzu: esas bacariq - B; on sert (P) - P1/P2-nin status 'mesq' suallari (sablon ve adi).  P-nin published
--     suallari on sert YOXLAMASI ucun ehtiyatdir (ferdi_sec yalniz onlari secir).
--  3. Mesq secimi aile novbesi ile: evvel hec verilmemis aile, sonra son 4 cavabda olmayan, az verilen; hovuz qurtaranda
--     dovre tekrarlanir (mesq ucun eyni sualin qayitmasi normaldir - son 5 qaydasi ferqliliyi ozu olcur).
--     Hovuzda 4-den az aile varsa ugur mumkun deyil - butun aileler verilende mesq «sual_yox» ile baglanir (946).
--  4. «Mesq suali qalmayib» bayragi hovuzda >= 4 aile olanda kecilmir ve mesq baslayanda silinir - kohne pilot hesabi
--     (Sinaq B.) yeni materialla oz-ozune davam edir, sifirlama lazim deyil.
--  Bank: 1614 -> 1615 (canlida, 04.12) - S1 9, P1 7, P2 7 aile.

--  mesq hovuzunun aile sayi
create or replace function app.ferdi_mesq_aile(p_ders text, p_bac text)
returns int language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select count(distinct coalesce((select min(t) from unnest(q.tags) t where t like 'eyni:%'), q.id::text))::int
    from public.questions q
    join public.ferdi_skill k on k.ders = p_ders and k.bac = p_bac
   where q.kind = 'single' and q.tags @> array['bac:' || p_bac]
     and case when k.rol = 'esas'
              then q.status::text in ('published', 'mesq') and q.tags @> array['hovuz:' || p_ders || ':B']
              else q.status::text = 'mesq' and q.tags && array['hovuz:' || p_ders || ':P1', 'hovuz:' || p_ders || ':P2'] end
$$;
revoke all on function app.ferdi_mesq_aile(text, text) from public;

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
       and q.tags && (select array_agg('hovuz:' || p_ders || ':' || x) from unnest(p_pools) x)
       --  947: P hovuzunda yoxlama yalniz published (ehtiyat); status mesq olan P suallari mesq ucundur (bank 1614/1615)
       and (q.status::text = 'published' or app.ferdi_hovuz(q.tags, p_ders) not in ('P1', 'P2'))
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


--  947 (1): son 5 - ferqli = aile (eyni: qrupu ve ya tek sual); sablonun yeni reqemleri ayri sayilmir
create or replace function app.ferdi_last5(p_student uuid, p_ders text, p_bac text, p_from timestamptz)
returns jsonb language sql stable security definer set search_path = public, extensions, pg_temp as $$
  with a as (
    select (e->>'ok')::boolean ok, coalesce((e->>'help')::int, 0) help,
           coalesce((select min(t) from public.questions qq, unnest(qq.tags) t
                      where qq.id = (e->>'q')::uuid and t like 'eyni:%'), e->>'q') q,
           (e->>'at')::timestamptz at
      from public.ferdi_session s, jsonb_array_elements(s.ans) e
     where s.student_id = p_student and s.ders = p_ders and s.kind = 'mesq' and e->>'bac' = p_bac
       and (e->>'at')::timestamptz >= coalesce(p_from, '-infinity')
     order by (e->>'at')::timestamptz desc limit 5)
  select jsonb_build_object(
           'n', count(*),
           'ok', count(*) filter (where ok),
           'komeksiz', count(*) filter (where ok and help = 0),
           'ferqli', count(distinct q),
           'dots', coalesce(jsonb_agg(case when ok and help = 0 then 'd' when ok then 'k' else 's' end order by at), '[]'))
    from a
$$;

create or replace function app.ferdi_mesq_sec(s public.ferdi_session)
returns table (q uuid, par jsonb) language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_esas  boolean;
  v_from  timestamptz;
  v_q     uuid;
  v_prm   jsonb;
  v_par   jsonb;
  v_seen  text[];
begin
  select k.rol = 'esas' into v_esas from public.ferdi_skill k where k.ders = s.ders and k.bac = s.bac;
  select p.mesq_from into v_from from public.ferdi_progress p
   where p.student_id = s.student_id and p.ders = s.ders and p.bac = s.bac;
  with h as (     -- mesq hovuzu (947, 2-ci bend) + aile
    select qq.id, qq.difficulty, qq.ext_key,
           coalesce((select min(t) from unnest(qq.tags) t where t like 'eyni:%'), qq.id::text) aile
      from public.questions qq
     where qq.kind = 'single' and qq.tags @> array['bac:' || s.bac]
       and case when v_esas
                then qq.status::text in ('published', 'mesq') and qq.tags @> array['hovuz:' || s.ders || ':B']
                else qq.status::text = 'mesq'
                     and qq.tags && array['hovuz:' || s.ders || ':P1', 'hovuz:' || s.ders || ':P2'] end),
  va as (         -- bu bacarigin mesqinde verilmis suallar (butun oturumlar, cari daxil) + aile
    select h.aile, (e->>'q')::uuid q, (e->>'at')::timestamptz at
      from public.ferdi_session x, jsonb_array_elements(x.ans) e, h
     where x.student_id = s.student_id and x.ders = s.ders and x.kind = 'mesq' and x.bac = s.bac
       and h.id = (e->>'q')::uuid),
  son4 as (select va.aile from va order by va.at desc limit 4),
  dovr as (select distinct va.aile from va where va.at >= coalesce(v_from, '-infinity'))
  select h.id into v_q
    from h
   --  4-den az aile: ugur mumkun deyil - bu dovrde hamisi verilibse sual yox (rpc_ferdi_next «sual_yox»)
   where (select count(distinct h2.aile) from h h2) >= 4
      or exists (select 1 from h h2 where h2.aile not in (select d.aile from dovr d))
   order by (h.aile in (select a.aile from son4 a)),
            (select count(*) from va where va.aile = h.aile),
            (select count(*) from va where va.q = h.id),
            h.difficulty, h.ext_key nulls last, h.id
   limit 1;
  if v_q is null then return; end if;
  select qq.params into v_prm from public.questions qq where qq.id = v_q;
  if v_prm is null then
    return query select v_q, null::jsonb;
    return;
  end if;
  --  sablon: yeni deyerler secilir ki eyni misal tekrar gorunmesin (947-den son 5-de sablon yene BIR aile sayilir).
  --  Bu bacarigin mesqinde bu suala verilmis deyerler (en yenisi evvel) - evvel hamisindan, alinmasa son 4-den ferqli.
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

create or replace function app.ferdi_state(p_student uuid)
returns jsonb language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare
  v_ders text := app.ferdi_ders(p_student);
  v_sk   jsonb;
  v_ses  jsonb;
  v_ilk  boolean;
  v_gec  boolean;
  v_nx   jsonb;
  v_k    jsonb;
begin
  if v_ders is null then return jsonb_build_object('on', false); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'bac', k.bac, 'ad', k.ad, 'rol', k.rol, 'izah', k.izah is not null,
           'phase', p.phase, 'due', p.due_at, 'result', p.result, 'detail', p.detail, 'onsert', coalesce(p.onsert, false),
           'ilk', case when p.ilk_n is null then null else jsonb_build_object('ok', p.ilk_ok, 'n', p.ilk_n) end,
           'gec_round', coalesce(p.gec_round, 0),
           'onsert_qalan', case when k.rol = 'esas' and coalesce(p.onsert, false)
                                then to_jsonb(app.ferdi_onsert_qalan(p_student, v_ders, k.bac)) end,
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
  v_gec := exists (select 1 from public.ferdi_progress p join public.ferdi_skill k
                     on k.ders = p.ders and k.bac = p.bac and k.rol = 'esas'
                    where p.student_id = p_student and p.ders = v_ders and p.phase = 'gozle' and p.due_at <= now());
  --  946: NOVBETI ADDIM - tek menbe (sagird duymesi ve valideyn karti bunu oxuyur).
  --  Sira: aciq oturum > ilkin > gecikmis > on sert mesqi (P) > on sertde bosluq cixan esas bacariq (S1) >
  --  on sert yoxlamasini baslatmis esas bacariq >
  --  yoxlanacaq on serti qalan esas bacariq > qalan esas bacariqlar SIRA ile (S1 -> S2 -> S3):
  --  bayraq + yoxlanmamis on sert varsa on sert yoxlamasi, yoxsa hemin bacarigin mesqi.
  if v_ses is not null then
    v_nx := jsonb_build_object('kind', v_ses->>'kind', 'bac', v_ses->'bac', 'davam', true);
  elsif not v_ilk then
    v_nx := jsonb_build_object('kind', 'ilk');
  elsif v_gec then
    v_nx := jsonb_build_object('kind', 'gec');
  else
    select x into v_k from jsonb_array_elements(v_sk) with ordinality e(x, i)
     where x->>'rol' = 'onsert' and x->>'phase' = 'mesq' and (x->>'result' is distinct from 'mesq_sual_yox' or app.ferdi_mesq_aile(v_ders, x->>'bac') >= 4)
     order by i limit 1;
    if v_k is not null then
      v_nx := jsonb_build_object('kind', 'mesq', 'bac', v_k->'bac');
    else
      --  on sert yoxlamasinda BOSLUQ cixan esas bacariq birinci (S2-nin on sertinde S1 -> «evvel onu mesq edek»),
      --  sonra on sert yoxlamasini BU dovrde baslatmis esas bacariq (S3 -> P2 mesqi -> yene S3, S2 yox),
      --  sonra yoxlanacaq on serti qalan bacariq (ilkin neticeden sonra «evvel on serti yoxlayaq»), sonra SIRA
      select x into v_k from jsonb_array_elements(v_sk) with ordinality e(x, i)
       where x->>'rol' = 'esas' and x->>'phase' = 'mesq' and (x->>'result' is distinct from 'mesq_sual_yox' or app.ferdi_mesq_aile(v_ders, x->>'bac') >= 4)
       order by exists (select 1 from public.ferdi_session s
                          join public.ferdi_progress p on p.student_id = s.student_id and p.ders = s.ders and p.bac = x->>'bac'
                         where s.student_id = p_student and s.ders = v_ders and s.kind = 'onsert' and s.finished_at is not null
                           and s.result->'skills' @> jsonb_build_array(jsonb_build_object('bac', x->>'bac', 'hokm', 'onsert_bosluq'))
                           and s.finished_at >= coalesce(p.mesq_from, '-infinity')) desc,
                exists (select 1 from public.ferdi_session s
                          join public.ferdi_progress p on p.student_id = s.student_id and p.ders = s.ders and p.bac = s.bac
                         where s.student_id = p_student and s.ders = v_ders and s.kind = 'onsert'
                           and s.bac = x->>'bac' and s.finished_at >= coalesce(p.mesq_from, '-infinity')) desc,
                coalesce((x->>'onsert')::boolean and jsonb_array_length(coalesce(x->'onsert_qalan', '[]')) > 0, false) desc,
                i
       limit 1;
      if v_k is not null then
        v_nx := jsonb_build_object('kind', case when (v_k->>'onsert')::boolean
                                                  and jsonb_array_length(coalesce(v_k->'onsert_qalan', '[]')) > 0
                                                then 'onsert' else 'mesq' end,
                                   'bac', v_k->'bac');
      end if;
    end if;
  end if;
  if v_nx ? 'bac' and v_nx->>'bac' is not null then
    select v_nx || jsonb_build_object('ad', x->'ad', 'rol', x->'rol') into v_nx
      from jsonb_array_elements(v_sk) x where x->>'bac' = v_nx->>'bac';
  end if;
  return jsonb_build_object(
    'on', true, 'next', v_nx, 'ders', v_ders,
    'ad', (select t.name from public.topics t where t.slug = v_ders limit 1),
    'ilk_bitib', v_ilk,
    'skills', v_sk, 'session', v_ses,
    'gec_hazir', v_gec,
    'due', (select min(p.due_at) from public.ferdi_progress p where p.student_id = p_student and p.ders = v_ders
             and p.phase = 'gozle'),
    'last', (select jsonb_build_object('id', s.id, 'kind', s.kind, 'bac', s.bac, 'at', s.finished_at, 'result', s.result)
               from public.ferdi_session s
              where s.student_id = p_student and s.ders = v_ders and s.finished_at is not null and s.result is not null
              order by s.finished_at desc limit 1),
    'now', now());
end $$;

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
       and q.tags @> array['hovuz:' || v_ders || ':A'];   -- 946: indeks (GIN tags); evvel butun bank oxunurdu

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
    --  946: esas bacarigin mesqine kecdi (novbeti addim ve ya «Birbasa mesqe kec») - on sert tovsiyesi baglanir
    update public.ferdi_progress set onsert = false, updated_at = now()
     where student_id = v_st and ders = v_ders and bac = p_bac and onsert;
    --  947: «mesq suali qalmayib» bayragi - yeni material gelibse mesq yeniden baslayir, bayraq silinir
    update public.ferdi_progress set result = null, updated_at = now()
     where student_id = v_st and ders = v_ders and bac = p_bac and result = 'mesq_sual_yox'
       and app.ferdi_mesq_aile(v_ders, p_bac) >= 4;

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
    --  946: yalniz hele yoxlanmamis on sertler (app.ferdi_onsert_qalan)
    for r in select o.b, o.k from unnest(app.ferdi_onsert_qalan(v_st, v_ders, p_bac)) with ordinality o(b, k)
              order by o.k loop
      v_pools := case when (select k2.rol from public.ferdi_skill k2 where k2.ders = v_ders and k2.bac = r.b) = 'esas'
                      then array['B'] else array['P1', 'P2'] end;
      v_one := app.ferdi_sec(v_st, v_ders, r.b, v_pools, 3, v_q);
      continue when cardinality(v_one) = 0;
      v_q := v_q || v_one;
      v_b := v_b || array_fill(r.b, array[cardinality(v_one)]);
    end loop;
    if cardinality(v_q) = 0 then
      --  946: yoxlanacaq on sert / sual qalmayib - usaq ilismesin: tovsiye baglanir, novbeti addim esas mesqdir
      update public.ferdi_progress set onsert = false, updated_at = now()
       where student_id = v_st and ders = v_ders and bac = p_bac;
      return jsonb_build_object('done', true, 'kind', 'onsert', 'result', jsonb_build_object(
               'kind', 'onsert', 'bac', p_bac, 'skills', '[]'::jsonb,
               'sual_yox', to_jsonb(app.ferdi_onsert_qalan(v_st, v_ders, p_bac)), 'at', now()));
    end if;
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

--  Yoxlama (SQL Editor yalniz SON sorgunun neticesini gosterir): 947 yerindedir + mesq hovuzunun aile sayi
--  (bank 1614/1615 ile: S1 9, P1 7, P2 7, S2 12, S3 8 - hamisi >= 4) + pilot sagirdlerin novbeti addimi.  Kod gosterilmir.
select coalesce(s.display_name, '-') as sagird,
       app.ferdi_state(s.id)->'next'->>'kind' as novbeti,
       app.ferdi_state(s.id)->'next'->>'ad' as bacariq,
       (select string_agg(k.bac || ' ' || app.ferdi_mesq_aile(k.ders, k.bac), ', ' order by k.rol, k.sira)
          from public.ferdi_skill k join public.app_state a on a.key = 'ferdi' and k.ders = a.val->>'ders') as mesq_aile,
       to_regprocedure('app.ferdi_mesq_aile(text,text)') is not null
       and pg_get_functiondef('app.ferdi_last5(uuid,text,text,timestamptz)'::regprocedure) like '%count(distinct q)%'
       and (select bool_and(app.ferdi_mesq_aile(k.ders, k.bac) >= 4)
              from public.ferdi_skill k join public.app_state a on a.key = 'ferdi' and k.ders = a.val->>'ders') as hazir_947
  from public.students s join public.accounts a on a.id = s.account_id
 where a.name = 'Fərdi sınaq (test)' and not a.is_demo
 order by s.full_name;
