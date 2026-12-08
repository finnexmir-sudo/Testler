-- =====================================================================
--  952 : DEQIQ CETINLIK BOLGUSU - «4 asan + 2 orta + 1 çətin»  (2026-12-08, GPT 08.12 4-cu bend)
--
--  PROBLEM
--  Test yig-da yalniz «Qarışıq / Daha asan / Daha çətin» var (937, siralama).  Muellim
--  «asan 4, orta 2, cetin 1» deye bilmirdi.
--
--  HELL - qaydaya istege bagli 'split' = {"easy":4,"mid":2,"hard":1}:
--    * cemi = asan + orta + cetin; 'count' evezine o islenir (app.gen_want), en coxu 100;
--    * cetin = difficulty 3, orta = 2, asan = qalan (937-nin 'mix'-i ile EYNI tərif;
--      'cetin-namized' nisani cetin sayilmir - bank 08.12 tovsiyesi);
--    * her seviyyeden TAM o qeder sual; catmirsa bos yer basqa seviyye ile DOLDURULMUR -
--      rpc_generate_preview 'short' qaytarir ([{band, ad, want, found}]), rpc_generate_test
--      testi yigmir ve catmayani adla deyir.  Nisbet sessiz deyismir.
--    * movzular arasi balans qalir: novbe movzu VE seviyye uzre (her movzu her seviyyeden pay verir);
--      seviyye daxilinde qaydalar eynidir (sehve benzeyen one, verilmis arxaya, tesaduf,
--      >= 0.95 tekrar suzgeci, eyni cavab limiti).
--    * 'split' olmayan qaydalar (sade rejim, paket, kohne testlerin «Yenidən yığ»-i) DEYISMIR.
--    * saxlanan testin gen_rule-unda 'split' qalir - «Yenidən yığ» eyni bolgu ile yigir.
--
--  Funksiya govdeleri canli versiyadan (944 generate_pick, 937 RPC-ler) HERFEN, yalniz
--  952 setirleri elave olunub.   ON SERT: 937, 938, 944.
--  Tekrar isledile biler.   Supabase: temp / begin yoxdur.
-- =====================================================================

--  Bolgunun bir seviyyesi: tam eded 0..100; reqem deyilse 0
CREATE OR REPLACE FUNCTION app.gen_split_n(p_split jsonb, p_key text)
 RETURNS int LANGUAGE sql IMMUTABLE
AS $function$
  select least(greatest(coalesce(
           case when jsonb_typeof(p_split->p_key) = 'number'
                then floor((p_split->>p_key)::numeric)::int end, 0), 0), 100)
$function$;

--  Istenilen sual sayi: bolgu varsa onun cemi (0 ve ya > 100 ola biler - RPC redd edir), yoxsa 'count'
CREATE OR REPLACE FUNCTION app.gen_want(p_rule jsonb)
 RETURNS int LANGUAGE sql IMMUTABLE
AS $function$
  --  bolgude cem 100-u kece biler (her seviyye <= 100) - RPC onda redd edir, kesib nisbeti deyismir
  select case when jsonb_typeof(p_rule->'split') = 'object'
              then app.gen_split_n(p_rule->'split', 'easy')
                 + app.gen_split_n(p_rule->'split', 'mid')
                 + app.gen_split_n(p_rule->'split', 'hard')
              else least(greatest(coalesce((p_rule->>'count')::int, 10), 1), 100) end
$function$;

--  Bolgunun catmayan seviyyeleri: [{band, ad, want, found}] - hamisi tutursa (ve ya bolgu yoxdursa) []
CREATE OR REPLACE FUNCTION app.gen_short(p_rule jsonb, p_ids uuid[])
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('band', b.k, 'ad', b.ad, 'want', b.w, 'found', b.f)
                            order by b.o), '[]'::jsonb)
    from (select v.k, v.ad, v.o, app.gen_split_n(p_rule->'split', v.k) as w,
                 (select count(*) from public.questions q
                   where q.id = any(coalesce(p_ids, '{}'))
                     and case v.k when 'hard' then q.difficulty = 3
                                  when 'mid'  then q.difficulty = 2
                                  else q.difficulty not in (2, 3) end)::int as f
            from (values ('easy', 'asan', 1), ('mid', 'orta', 2), ('hard', 'çətin', 3)) v(k, ad, o)
           where jsonb_typeof(p_rule->'split') = 'object') b
   where b.f < b.w
$function$;

CREATE OR REPLACE FUNCTION app.generate_pick(p_rule jsonb, p_account uuid)
 RETURNS uuid[]
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_want   int  := app.gen_want(p_rule);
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
  --  952: DEQIQ BOLGU.  Qayda 'split' = {"easy":4,"mid":2,"hard":1} verirse her seviyyeden
  --  TAM o qeder sual secilir (cetin = difficulty 3, orta = 2, asan = qalan - 'mix' ile eyni).
  --  Say 'count'-u evez edir (app.gen_want), 'level_mode' nezere alinmir.  Bir seviyyede sual
  --  catmirsa o seviyyeden tapilani qaytarir - bos yer BASQA seviyye ile DOLDURULMUR
  --  (nisbet sessiz deyismir; RPC catmayani adla deyir).
  v_split  jsonb := case when jsonb_typeof(p_rule->'split') = 'object' then p_rule->'split' end;
  v_qe int := 0; v_qm int := 0; v_qh int := 0;
  v_ne int := 0; v_nm int := 0; v_nh int := 0;
begin
  --  Platformanin hovuzu abune telebidir; oz suallarin her zaman acıq
  if v_pool in ('platform','all') and not v_paid then
    v_pool := 'mine';
  end if;

  if v_split is not null then
    v_qe := app.gen_split_n(v_split, 'easy');
    v_qm := app.gen_split_n(v_split, 'mid');
    v_qh := app.gen_split_n(v_split, 'hard');
    v_mode := 0;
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
    select z.id, z.body, z.answer, z.band
      from (
        select m.id, m.body, m.answer, m.band,
               --  Movzu daxilinde sehve benzeyenler ONE kecir; balans
               --  yene movzular arasindadir (rn_topic novbesi qalir)
               --  223: «isk» rem-den SONRA gelir - tekrar testinde
               --  sagirdin sehv etdiyi sual one cixmalidir, hetta
               --  evvel verilmis olsa da.  Tezelik ikinci meyardir.
               --  952: deqiq bolgude novbe movzu VE seviyye uzre - her movzu her seviyyeden pay verir
               row_number() over (partition by m.topic_id, case when v_split is not null then m.band end
                                  order by v_mode * (100 - m.hk), m.rem desc, m.isk, random()) as rn_topic,
               random() as rnd, m.rem, m.isk
        from (
        select q.id, q.body, q.topic_id, q.difficulty,
               case q.difficulty when 3 then 'h' when 2 then 'm' else 'e' end as band,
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
    --  952: bu seviyyenin kvotasi dolubsa sual kecilir
    if v_split is not null and (case r.band when 'h' then v_nh >= v_qh
                                            when 'm' then v_nm >= v_qm
                                            else v_ne >= v_qe end) then
      continue;
    end if;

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
      if r.band = 'h' then v_nh := v_nh + 1; elsif r.band = 'm' then v_nm := v_nm + 1; else v_ne := v_ne + 1; end if;
    end if;
  end loop;

  return v_out;
end $function$;

CREATE OR REPLACE FUNCTION public.rpc_generate_preview(p_rule jsonb, p_account uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_acc  uuid := app.pick_account(p_account);
  v_ids  uuid[];
  v_want int := app.gen_want(p_rule);
begin
  v_ids := app.generate_pick(p_rule, v_acc);
  return jsonb_build_object(
    'want',  v_want,
    'found', coalesce(array_length(v_ids, 1), 0),
    --  952: bolgu tutmursa (bir seviyye catmir ve ya cem 1..100 xaricindedir) «kifayet» DEYIL
    'enough', coalesce(array_length(v_ids, 1), 0) >= v_want and v_want between 1 and 100
              and app.gen_short(p_rule, v_ids) = '[]'::jsonb,
    --  937: secilen suallarin terkibi - panel «Testdə: X çətin, Y orta, Z asan» yazir
    'mix',   (select jsonb_build_object(
                      'hard', count(*) filter (where q.difficulty = 3),
                      'mid',  count(*) filter (where q.difficulty = 2),
                      'easy', count(*) filter (where q.difficulty not in (2, 3)))
                 from public.questions q where q.id = any(v_ids)),
    --  952: deqiq bolgu catmirsa hansi seviyyeden neçe istenib / tapilib
    'short', app.gen_short(p_rule, v_ids),
    'paid',  app.has_active_subscription(v_acc));
end $function$;

CREATE OR REPLACE FUNCTION public.rpc_generate_test(p_rule jsonb, p_title text, p_test_id uuid DEFAULT NULL::uuid, p_account uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_acc   uuid := app.pick_account(p_account);
  v_want  int  := app.gen_want(p_rule);
  v_pool  text := coalesce(p_rule->>'pool', 'all');
  v_ids   uuid[];
  v_test  uuid := p_test_id;
  v_prog  uuid;
  v_subj  uuid;
  v_lev   uuid;
  v_done  int;
  i       int;
begin
  if v_pool in ('platform','all') and not app.has_active_subscription(v_acc) then
    raise exception 'Platformanin sual bankindan test yigmaq abune paketine daxildir. Oz suallarinizdan yiga bilersiniz.'
      using errcode = '42501';
  end if;

  -- ---- yeniden yigmaq: islenmis test DEYISMIR
  if v_test is not null then
    if not app.can_manage_test(v_test) then
      raise exception 'Bu test sizin deyil.' using errcode = '42501';
    end if;
    select count(*) into v_done from public.attempts
     where test_id = v_test and status = 'submitted';
    if v_done > 0 then
      raise exception 'Bu testi % sagird artiq isleyib - yenilemek olmaz. Yeni variant yaradin.',
        v_done using errcode = '42501';
    end if;
  end if;

  -- ---- suallari sec
  if v_want < 1 then
    raise exception 'Bölgüdə ən azı bir sual olsun.' using errcode = '22023';
  end if;
  if v_want > 100 then
    raise exception 'Testdə ən çoxu 100 sual ola bilər (bölgünün cəmi %).', v_want using errcode = '22023';
  end if;
  v_ids := app.generate_pick(p_rule, v_acc);
  --  952: deqiq bolgu tutmursa test YIGILMIR - catmayan seviyye adla deyilir, nisbet deyismir
  if app.gen_short(p_rule, v_ids) <> '[]'::jsonb then
    raise exception 'Dəqiq bölgü tutmur: %. Nisbət özbaşına dəyişdirilmir — bu səviyyənin sayını azaldın və ya mövzunu genişləndirin.',
      (select string_agg(x->>'ad' || ' — ' || (x->>'want') || ' istənilir, ' || (x->>'found') || ' tapıldı', '; ')
         from jsonb_array_elements(app.gen_short(p_rule, v_ids)) x)
      using errcode = '22023';
  end if;
  if coalesce(array_length(v_ids, 1), 0) < v_want then
    raise exception 'Bu suzgecle yalniz % ferqli sual tapildi (% istenilir). Suzgeci genislendirin ve ya sual sayini azaldin.',
      coalesce(array_length(v_ids, 1), 0), v_want using errcode = '22023';
  end if;

  -- ---- fenn / sinif
  select id into v_subj from public.subjects where slug = p_rule->>'subject';
  if v_subj is null then
    select q.subject_id into v_subj from public.questions q where q.id = v_ids[1];
  end if;
  --  Testin OZ sinfi: bir nece sinif secilibse EN YUXARISI.
  --  Sebeb: 8+7 testi 8-ci sinif testidir (7 tekrardir), ona gore
  --  rpc_available_tests onu 8-ci sinif qrupuna gostermelidir.
  select l.id into v_lev from public.levels l
   where l.code = coalesce(
           (select x from jsonb_array_elements_text(p_rule->'levels') x
             where x ~ '^[0-9]+$' order by x::int desc limit 1),
           p_rule->>'level')
   order by l.sort limit 1;
  select p.id into v_prog from public.programs p where p.slug = 'ibtidai';

  -- ---- test
  if v_test is null then
    insert into public.tests
      (owner_type, owner_id, program_id, subject_id, level_id, title,
       status, gen_rule, shuffle_questions, shuffle_options)
    values ('educator', v_uid, v_prog, v_subj, v_lev,
            coalesce(nullif(btrim(p_title), ''), 'Avtomatik test'),
            'published', p_rule, true, true)
    returning id into v_test;
  else
    update public.tests
       set title = coalesce(nullif(btrim(p_title), ''), title),
           subject_id = v_subj, level_id = v_lev, gen_rule = p_rule
     where id = v_test;
    delete from public.test_questions where test_id = v_test;
  end if;

  for i in 1 .. array_length(v_ids, 1) loop
    insert into public.test_questions (test_id, question_id, ord)
    values (v_test, v_ids[i], i);
  end loop;

  return jsonb_build_object('test_id', v_test, 'count', array_length(v_ids, 1),
                            'regenerated', p_test_id is not null,
                            --  937: terkib (vereq de ozu sayir - bu, yalniz cavabda)
                            'mix', (select jsonb_build_object(
                      'hard', count(*) filter (where q.difficulty = 3),
                      'mid',  count(*) filter (where q.difficulty = 2),
                      'easy', count(*) filter (where q.difficulty not in (2, 3)))
                 from public.questions q where q.id = any(v_ids)));
end $function$;

revoke all on function app.gen_split_n(jsonb, text) from public, anon, authenticated;
revoke all on function app.gen_want(jsonb) from public, anon, authenticated;
revoke all on function app.gen_short(jsonb, uuid[]) from public, anon, authenticated;
revoke all on function app.generate_pick(jsonb, uuid) from public, anon, authenticated;
revoke all on function public.rpc_generate_preview(jsonb, uuid) from public, anon;
grant execute on function public.rpc_generate_preview(jsonb, uuid) to authenticated;
revoke all on function public.rpc_generate_test(jsonb, text, uuid, uuid) from public, anon;
grant execute on function public.rpc_generate_test(jsonb, text, uuid, uuid) to authenticated;

--  Hazirliq yoxlamasi - Supabase SQL Editor-da son setir: hazir_952 = t
select (position('v_split' in pg_get_functiondef('app.generate_pick(jsonb,uuid)'::regprocedure)) > 0
    and position('ferdi_ehtiyat' in pg_get_functiondef('app.generate_pick(jsonb,uuid)'::regprocedure)) > 0
    and position('qhard_p' in pg_get_functiondef('app.generate_pick(jsonb,uuid)'::regprocedure)) > 0
    and position('gen_short' in pg_get_functiondef('public.rpc_generate_preview(jsonb,uuid)'::regprocedure)) > 0
    and position('gen_short' in pg_get_functiondef('public.rpc_generate_test(jsonb,text,uuid,uuid)'::regprocedure)) > 0
    and app.gen_want('{"split":{"easy":4,"mid":2,"hard":1}}') = 7
    and app.gen_want('{"count":12}') = 12
    and app.gen_want('{"split":{"easy":60,"mid":60,"hard":0}}') = 120
    and not has_function_privilege('anon', 'public.rpc_generate_preview(jsonb,uuid)', 'execute')) as hazir_952;
