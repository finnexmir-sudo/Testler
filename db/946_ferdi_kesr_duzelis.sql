--  946: ferdi kesr sinagi - canli sinagin (GPT, 04.12) duzelisleri.  944-den SONRA islenir; 944 canlida oldugu kimi qalir.
--
--  1. On sertden sonra esas mesqe qayidis.  Novbeti addim artiq bir yerde - app.ferdi_state 'next' - hesablanir:
--     aciq oturum > ilkin > gecikmis > on sert mesqi (P) > on sertde bosluq cixan esas bacariq (S1) >
--     on sert yoxlamasini BU dovrde baslatmis esas bacariq > yoxlanacaq on serti qalan esas bacariq >
--     qalan esas bacariqlar SIRA ile (S1 -> S2 -> S3).  Evvel musteri «on sert bayragi olanlar evvel»
--     siralayirdi: S1-in on serti bitende S2-nin on sertine kecirdi, S1 mesqine yox.
--  2. On sert yoxlamasi yalniz HELE YOXLANMAMIS hisseleri yoxlayir (app.ferdi_onsert_qalan): bu dovrde (esas bacarigin
--     mesq_from-undan sonra) yoxlanmis / mesq olunmus P tekrar yoxlanmir; gozle / kecdi / ilkin 3/3 esas bacariq da.
--     Yoxlanacaq hisse ve ya sual qalmayibsa - xeta YOX: tovsiye baglanir, novbeti addim esas mesqdir.
--  3. Esas bacarigin mesqine kecende on sert tovsiyesi baglanir («Birbasa mesqe kec» de daxil).
--  4. Valideyn karti novbeti addimi ozu hesablamir - eyni 'next'-i alir (rpc_parent_ferdi).
--  5. Ilkin yoxlama sual secimi indeksle (hovuz nisani, GIN tags): evvel butun bank (54 min) her setirde funksiya ile
--     oxunurdu - canlida «statement timeout» (GPT, ilk acilis).  Eyni suzgec ferdi_sec / ferdi_mesq_sec-de.
--  6. Mesq suali qurtaranda xeta YOX (canli bankda S1 mesq hovuzu 2 sualdir): mesq «sual_yox» neticesi ile baglanir,
--     bacariq novbeti addimda kecilir (result = mesq_sual_yox) - usaq «mesq suali yoxdur» xetasinda qalmir.
--  7. «Son 5»-de ferqli sual: eyni: ailesi BIR sual sayilir (A5 qaydasi, ortaq-plan); sablon yeni deyerle - ayri (qerar gozlenir).

create or replace function app.ferdi_onsert_qalan(p_student uuid, p_ders text, p_bac text)
returns text[] language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select coalesce(array_agg(o.b order by o.n), '{}')
    from public.ferdi_skill k
    cross join unnest(k.onsert) with ordinality o(b, n)
    left join public.ferdi_progress m on m.student_id = p_student and m.ders = p_ders and m.bac = p_bac
   where k.ders = p_ders and k.bac = p_bac
     and not exists (
       select 1 from public.ferdi_progress x
         join public.ferdi_skill k2 on k2.ders = x.ders and k2.bac = x.bac
        where x.student_id = p_student and x.ders = p_ders and x.bac = o.b
          and case when k2.rol = 'esas'
                   then x.phase in ('kecdi', 'gozle') or (x.ilk_n > 0 and x.ilk_ok = x.ilk_n)
                   else x.updated_at >= coalesce(m.mesq_from, '-infinity') end)
$$;
revoke all on function app.ferdi_onsert_qalan(uuid, text, text) from public;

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
     and qq.tags && (select array_agg('hovuz:' || s.ders || ':' || x) from unnest(v_pools) x)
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
       and qq.tags && (select array_agg('hovuz:' || s.ders || ':' || x) from unnest(v_pools) x)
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
     where x->>'rol' = 'onsert' and x->>'phase' = 'mesq' and x->>'result' is distinct from 'mesq_sual_yox'
     order by i limit 1;
    if v_k is not null then
      v_nx := jsonb_build_object('kind', 'mesq', 'bac', v_k->'bac');
    else
      --  on sert yoxlamasinda BOSLUQ cixan esas bacariq birinci (S2-nin on sertinde S1 -> «evvel onu mesq edek»),
      --  sonra on sert yoxlamasini BU dovrde baslatmis esas bacariq (S3 -> P2 mesqi -> yene S3, S2 yox),
      --  sonra yoxlanacaq on serti qalan bacariq (ilkin neticeden sonra «evvel on serti yoxlayaq»), sonra SIRA
      select x into v_k from jsonb_array_elements(v_sk) with ordinality e(x, i)
       where x->>'rol' = 'esas' and x->>'phase' = 'mesq' and x->>'result' is distinct from 'mesq_sual_yox'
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

create or replace function public.rpc_parent_ferdi(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_st uuid := app.session_parent(p_token); v jsonb;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  v := app.ferdi_state(v_st);
  if not (v->>'on')::boolean then return v; end if;
  --  valideyne oturum ve sual getmir; yalniz bacariq xulasesi
  return jsonb_build_object('on', true, 'ad', v->'ad', 'ilk_bitib', v->'ilk_bitib', 'due', v->'due',
           'gec_hazir', v->'gec_hazir', 'next', v->'next',
           'skills', (select coalesce(jsonb_agg(x - 'last5' - 'izah' - 'detail'
                                                || jsonb_build_object('n', x->'detail'->'n', 'ok', x->'detail'->'ok',
                                                                      'ok3', x->'detail'->'ok3'))
                                      filter (where x->>'rol' = 'esas'), '[]')
                        from jsonb_array_elements(v->'skills') x));
end $$;

--  946 (6): mesqde sual qurtaranda xeta yox - netice + novbeti addim
create or replace function public.rpc_ferdi_next(p_token text, p_session uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_st  uuid := app.session_student(p_token);
  s     public.ferdi_session%rowtype;
  r     record;
  v_res jsonb;
begin
  if v_st is null then raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000'; end if;
  select * into s from public.ferdi_session where id = p_session and student_id = v_st for update;
  if s.id is null then raise exception 'Oturum tapılmadı.' using errcode = '42501'; end if;
  if s.kind = 'mesq' and s.finished_at is null and s.idx >= cardinality(s.qids) then
    select * into r from app.ferdi_mesq_sec(s) limit 1;
    if r.q is null then
      v_res := jsonb_build_object('kind', 'mesq', 'bac', s.bac, 'ugur', false, 'sual_yox', true,
                 'last5', app.ferdi_last5(v_st, s.ders, s.bac,
                            (select p.mesq_from from public.ferdi_progress p
                              where p.student_id = v_st and p.ders = s.ders and p.bac = s.bac)),
                 'at', now());
      update public.ferdi_session set finished_at = now(), result = v_res where id = s.id;
      update public.ferdi_progress set result = 'mesq_sual_yox', updated_at = now()
       where student_id = v_st and ders = s.ders and bac = s.bac and phase = 'mesq';
      return jsonb_build_object('done', true, 'kind', 'mesq', 'id', s.id, 'result', v_res);
    end if;
    update public.ferdi_session
       set qids = qids || r.q, qbac = qbac || s.bac, hint = 0,
           params = case when r.par is null then params else params || jsonb_build_object(s.idx::text, r.par) end
     where id = s.id returning * into s;
  end if;
  return app.ferdi_session_out(s);
end $$;

--  946 (7): «son 5» - eyni: ailesi bir sual (A5).  Sablon: sual + deyerler (yeni deyer ayri sayilir).
create or replace function app.ferdi_last5(p_student uuid, p_ders text, p_bac text, p_from timestamptz)
returns jsonb language sql stable security definer set search_path = public, extensions, pg_temp as $$
  with a as (
    select (e->>'ok')::boolean ok, coalesce((e->>'help')::int, 0) help,
           coalesce((select min(t) from public.questions qq, unnest(qq.tags) t
                      where qq.id = (e->>'q')::uuid and t like 'eyni:%'), e->>'q') q,
           coalesce(e->>'p', '') p,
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

--  Yoxlama (SQL Editor yalniz SON sorgunun neticesini gosterir): 946 yerindedir + pilot sagirdlerin novbeti addimi.
--  Kod / token gosterilmir.  Yerli bazada pilot hesabi yoxdursa netice bosdur.
select s.display_name as sagird,
       app.ferdi_state(s.id)->'next'->>'kind' as novbeti,
       app.ferdi_state(s.id)->'next'->>'ad' as bacariq,
       to_regprocedure('app.ferdi_onsert_qalan(uuid,text,text)') is not null
       and pg_get_functiondef('public.rpc_ferdi_start(text,text,text)'::regprocedure) like '%ferdi_onsert_qalan%'
       and pg_get_functiondef('public.rpc_parent_ferdi(text)'::regprocedure) like '%''next''%'
       and has_function_privilege('anon', 'public.rpc_ferdi_start(text,text,text)', 'execute') as hazir_946
  from public.students s join public.accounts a on a.id = s.account_id
 where a.name = 'Fərdi sınaq (test)' and not a.is_demo
 order by s.full_name;
