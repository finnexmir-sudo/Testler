-- =====================================================================
--  ferdi_paket_qebul.sql : ferdi ders PAKETININ mexaniki qebulu - istenilen ders ucun (kod sessiyasi, 2026-12-28)
--
--  Isledilme:
--    psql -d <baza> -f db/test/ferdi_paket_qebul.sql                        -- ferdi_skill-de esas bacariq olan BUTUN dersler
--    psql -d <baza> -v ders=az-5-soz-qurulusu-ahenk -f db/test/ferdi_paket_qebul.sql   -- bir ders
--    psql -d <baza> -v ders='a,b,c' -f ...                                   -- bir nece ders (vergulle)
--
--  Baza: canliya beraber yerli suret (db/run.sh + run.sh-de olmayan bank fayllari) - 944-956 muherriki ve bankin
--  hovuz:/bac:/eyni: nisanlari, ferdi_skill / ferdi_hint setirleri.  945 LAZIM DEYIL: alet oz muveqqeti hesabini,
--  qrupunu ve her ders ucun bir suni sagirdi ozu yaradir (app.ferdi_sagird_ders ile pilota yazir).
--  HAMISI BIR TRANZAKSIYADADIR VE SONDA ROLLBACK OLUNUR - baza deyismir, alet tekrar isledile biler.
--  CANLIDA ISLETMEYIN (rollback olsa da, canli bazada yazi kilidleri ve app_state toxunulur).
--
--  Her ders ucun iki hisse:
--   PAKET (statik, sual cedveli ve ferdi_* setirleri uzre):
--     K1  ferdi_skill: 1-3 esas bacariq (sira 1..N, bosluqsuz), ad / izah / numune bos deyil
--         (01.01: bacariq sayi derse gore - muherrik ve ekranlar N-den asilidir, hokm hedleri deyismir)
--     K2  on sertler: esas.onsert-deki her kod bu dersin ferdi_skill-indedir; on sert setrinin adi var
--     K3  ipucu: dersin her bacariginda ferdi_hint pille 1 ve 2 (bos deyil), en coxu 3
--     K4  hovuz nisani: bu dersin hovuz:<ders>:X nisani sualda bir dene, X in (A,B,C,C2,P1,P2)
--     K5  hovuz sualinin bac: nisani bu dersin bacariqlarindandir (yoxsa muherrik onu hec vaxt secmir - QEYD, olu material)
--     K6  hovuz suali secile bilir: kind single, status published / mesq (secilmeyenler QEYD)
--     K7  hovuz suali: >= 2 variant, duz variant tam 1, izah (explanation) bos deyil
--     K8  A: her esas bacariqda tam 3 sual (ilkin yoxlama butun A-ni verir: 3 x N sual), 3 ferqli aile
--     K9  B (mesq): her esas bacariqda aile >= 4 (muherrik: «son 5»-de 4 ferqli aile - azdirsa ugur mumkun deyil);
--         standart (B >= 7 aile) - QEYD
--     K10 C + C2 (gecikmis): her esas bacariqda aile >= 3 (bir raund); standart C >= 3, C2 >= 5 aile - QEYD
--     K11 on sert: her on sert bacariginda P yoxlama (published) >= 1 ve P mesq (status mesq) aile >= 4;
--         standart P yoxlama >= 3, P mesq >= 7 aile - QEYD.  Esas bacariq on sertdirse onun B-si isleyir (K9).
--     K12 aile tecridi: bir eyni: ailesi B, C, C2-den yalniz birinde; A ile C / C2 kesismir
--     K13 ipucu cavabi acmir (QEYD): bacarigin ipucu metninde o bacarigin sualinin duz varianti (>= 4 herf) yoxdur
--     K14 ortaq ipucu (QEYD): ferdi_hint acari yalniz bac-dir - bacariq basqa dersde de varsa ipucu ortaqdir
--   DOVRE (suni sagird, real RPC-ler):
--     D1  state: on, sagirdin dersi, N esas bacariq
--     D2  ilkin: 3 x N sual, hamisi hovuz:A;  s1 3/3, s2 2/3, s3 0/3 (Bilmirəm; olan bacariqlar) -> s1 gozle, s2 mesq, s3 mesq (+on sert, varsa)
--     D3  on sert yoxlamasi: P1/P2 published (esas on sert - onun B-si), C / C2 yox
--     D4  mesq: esas - yalniz bu dersin B-si ve bacarigin oz suali; on sert - P1/P2 status mesq; dayanma qaydasi ile bitdi
--     D5  ipucu (mesqde): 2 pille gelir, hint_max = ferdi_hint sayi
--     D6  izah: rpc_ferdi_izah her esas bacariqda ad + izah + numune qaytarir
--     D7  mesqden sonra N esas bacariq gozle
--     D8  gecikmis: C / C2-den, evvel gorulmemis (sual ve aile); hamisi duz -> N bacariq kecdi
--     D9  valideyn karti: dersin adi, N bacariq kecdi, novbeti addim yoxdur
--     D10 jurnal: sagirdin ferdi_* cavablarinin hamisi oz dersinin hovuz suallari
--     D11 ehtiyat: hesabin ferdi_ehtiyat-i bu dersin C/C2/P1/P2-sini tutur; bu suallar pilot hesabda
--         practice_pool / daily_pool / mesq_pool-a dusmur (pilotsuz hesabda dusur - yoxlama bos deyil);
--         generate_pick filtri yerindedir
--     D12 on sert mesqi (ikinci suni sagird): ilkin hamisi Bilmirəm -> on sert yoxlamasi hamisi sehv -> on sert
--         bacariginin mesqi: suallar yalniz P1/P2 status mesq, bacarigin oz suali, dayanma qaydasi ile bitdi
--  Netice: her setir OK / XETA / QEYD.  QEYD standart tovsiyesidir (muherrik isleyir), XETA - paket muherrikle islemir.
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;
\if :{?ders}
\else
\set ders ''
\endif

begin;

create temp table netice (ders text, n text, hal text, ad text, info text) on commit drop;
create temp table arg (v text) on commit drop;
insert into arg values (:'ders');

create or replace function pg_temp.duz(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and o.is_correct limit 1 $$;
create or replace function pg_temp.sehv(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and not o.is_correct order by o.ord limit 1 $$;
create or replace function pg_temp.has(p_q uuid, p_tag text) returns boolean language sql as $$
  select exists (select 1 from public.questions q where q.id = p_q and q.tags @> array[p_tag]) $$;
create or replace function pg_temp.yaz(p_d text, p_n text, p_ok boolean, p_ad text, p_info text, p_qeyd boolean default false)
returns void language sql as $$
  insert into netice values (p_d, p_n, case when coalesce(p_ok, false) then 'OK' when p_qeyd then 'QEYD' else 'XETA' end, p_ad, p_info) $$;

--  bu dersin hovuz suallari: hovuz, aile (eyni: yoxdursa sualin ozu), bacariq (dersin bacariqlarindan: esas sira ile, sonra on sert).
--  Her ders ucun BIR DEFE yigilir (pg_temp.hq_yig) - sonra yoxlamalar cedvelden oxuyur.
create temp table hqt (ders text, id uuid, hv text, aile text, bac text, sec boolean, status text, params jsonb) on commit drop;
create or replace function pg_temp.hq_yig(p_ders text) returns void language sql as $$
  insert into hqt
  select p_ders, q.id, app.ferdi_hovuz(q.tags, p_ders),
         coalesce((select min(t) from unnest(q.tags) t where t like 'eyni:%'), q.id::text),
         (select k.bac from public.ferdi_skill k where k.ders = p_ders and q.tags @> array['bac:' || k.bac]
           order by (k.rol = 'esas') desc, k.sira, k.bac limit 1),
         q.kind = 'single' and q.status::text in ('published', 'mesq'), q.status::text, q.params
    from public.questions q
   where exists (select 1 from unnest(q.tags) t where t like 'hovuz:' || p_ders || ':%')
$$;
create or replace function pg_temp.hq(p_ders text)
returns table (id uuid, hv text, aile text, bac text, sec boolean, status text, params jsonb)
language sql stable as $$ select id, hv, aile, bac, sec, status, params from hqt where ders = p_ders $$;

-- --------------------------------------------------------------------- PAKET (statik)
create or replace function pg_temp.paket(d text) returns void language plpgsql as $$
declare
  r record; v_n int; v_info text; v_ok boolean;
begin
  perform pg_temp.hq_yig(d);
  --  K1
  select count(*), string_agg(bac, ' ' order by sira) into v_n, v_info from public.ferdi_skill where ders = d and rol = 'esas';
  perform pg_temp.yaz(d, 'K1', v_n between 1 and 3
      and (select array_agg(sira::int order by sira) = array(select generate_series(1, v_n)) from public.ferdi_skill where ders = d and rol = 'esas')
      and not exists (select 1 from public.ferdi_skill where ders = d and rol = 'esas'
                       and (coalesce(btrim(ad), '') = '' or coalesce(btrim(izah), '') = '' or coalesce(btrim(numune), '') = '')),
    'ferdi_skill: 1-3 esas (sira 1..N), ad/izah/numune dolu', v_n || ' esas: ' || coalesce(v_info, '-'));

  --  K2
  select string_agg(distinct o, ' ') into v_info
    from public.ferdi_skill k, unnest(k.onsert) o
   where k.ders = d and k.rol = 'esas' and not exists (select 1 from public.ferdi_skill x where x.ders = d and x.bac = o);
  perform pg_temp.yaz(d, 'K2', v_info is null
      and not exists (select 1 from public.ferdi_skill where ders = d and rol = 'onsert' and coalesce(btrim(ad), '') = ''),
    'on sert kodlari dersde var, adi dolu',
    coalesce('olmayan: ' || v_info,
             (select 'on sert: ' || coalesce(string_agg(bac, ' ' order by sira), '-') from public.ferdi_skill where ders = d and rol = 'onsert')));
  select string_agg(bac, ' ') into v_info from public.ferdi_skill k
   where k.ders = d and k.rol = 'onsert'
     and not exists (select 1 from public.ferdi_skill e where e.ders = d and e.rol = 'esas' and k.bac = any(e.onsert));
  perform pg_temp.yaz(d, 'K2b', v_info is null, 'her on sert bacariq bir esasin onsert siyahisindadir', coalesce('istifadesiz: ' || v_info, ''), true);

  --  K3
  select string_agg(k.bac || '=' || coalesce(h.n, 0), ' ') into v_info
    from public.ferdi_skill k
    left join (select bac, count(*) n, bool_and(coalesce(btrim(metn), '') <> '') dolu,
                      bool_or(pille = 1) p1, bool_or(pille = 2) p2 from public.ferdi_hint group by bac) h on h.bac = k.bac
   where k.ders = d and not (coalesce(h.p1 and h.p2 and h.dolu and h.n <= 3, false));
  perform pg_temp.yaz(d, 'K3', v_info is null, 'her bacariqda ipucu pille 1 + 2 (dolu, <= 3)', coalesce('catmir: ' || v_info,
    (select count(*) || ' bacariq' from public.ferdi_skill where ders = d)));

  --  K4
  select count(*) into v_n from public.questions q
   where exists (select 1 from unnest(q.tags) t where t like 'hovuz:' || d || ':%')
     and ((select count(*) from unnest(q.tags) t where t like 'hovuz:' || d || ':%') <> 1
          or app.ferdi_hovuz(q.tags, d) not in ('A', 'B', 'C', 'C2', 'P1', 'P2'));
  perform pg_temp.yaz(d, 'K4', v_n = 0, 'hovuz nisani: sualda bir dene, A/B/C/C2/P1/P2',
    v_n || ' pozuntu / ' || (select count(*) from pg_temp.hq(d)) || ' sual');

  --  K5
  select count(*), string_agg(distinct hv, ',') into v_n, v_info from pg_temp.hq(d) where bac is null;
  perform pg_temp.yaz(d, 'K5', v_n = 0, 'hovuz sualinin bac: nisani dersin bacariqlarindandir (yoxsa sual hec vaxt verilmir - olu material)',
    v_n || ' sual bacariqsiz' || coalesce(' (' || v_info || '): ' || (select string_agg(coalesce(q.ext_key, q.id::text), ' ' order by q.ext_key)
                                                                       from pg_temp.hq(d) h join public.questions q on q.id = h.id where h.bac is null), ''), true);

  --  K6 (QEYD: secilmeyen sual saylara girmir)
  select count(*), string_agg(distinct status, ',') into v_n, v_info from pg_temp.hq(d) where not sec;
  perform pg_temp.yaz(d, 'K6', v_n = 0, 'hovuz suali secile bilir (single, published/mesq)', v_n || ' secilmir' || coalesce(' (' || v_info || ')', ''), true);

  --  K7
  select count(*) into v_n from pg_temp.hq(d) h join public.questions q on q.id = h.id
   where h.sec and ((select count(*) from public.question_options o where o.question_id = q.id) < 2
                    or (select count(*) from public.question_options o where o.question_id = q.id and o.is_correct) <> 1
                    or coalesce(btrim(q.explanation), '') = '');
  perform pg_temp.yaz(d, 'K7', v_n = 0, 'hovuz suali: >= 2 variant, 1 duz, izah dolu', v_n || ' pozuntu');

  --  K8-K10: esas bacariqlar
  for r in select k.bac, k.sira,
                  (select count(*) from pg_temp.hq(d) h where h.sec and h.hv = 'A' and h.bac = k.bac) a_n,
                  (select count(distinct h.aile) from pg_temp.hq(d) h where h.sec and h.hv = 'A' and h.bac = k.bac) a_a,
                  app.ferdi_mesq_aile(d, k.bac) b_a,
                  (select count(distinct h.aile) from pg_temp.hq(d) h join public.questions q on q.id = h.id
                    where h.sec and h.hv = 'C' and q.tags @> array['bac:' || k.bac]) c_a,
                  (select count(distinct h.aile) from pg_temp.hq(d) h join public.questions q on q.id = h.id
                    where h.sec and h.hv = 'C2' and q.tags @> array['bac:' || k.bac]) c2_a,
                  (select count(distinct h.aile) from pg_temp.hq(d) h join public.questions q on q.id = h.id
                    where h.sec and h.hv in ('C', 'C2') and q.tags @> array['bac:' || k.bac]) cc_a
             from public.ferdi_skill k where k.ders = d and k.rol = 'esas' order by k.sira loop
    perform pg_temp.yaz(d, 'K8.' || r.sira, r.a_n = 3 and r.a_a = 3, 'A ' || r.bac || ': tam 3 sual, 3 aile', r.a_n || ' sual, ' || r.a_a || ' aile');
    perform pg_temp.yaz(d, 'K9.' || r.sira, r.b_a >= 4, 'B ' || r.bac || ': >= 4 aile (muherrik)', r.b_a || ' aile');
    perform pg_temp.yaz(d, 'K9s.' || r.sira, r.b_a >= 7, 'B ' || r.bac || ': >= 7 aile (standart)', r.b_a || ' aile', true);
    perform pg_temp.yaz(d, 'K10.' || r.sira, r.cc_a >= 3, 'C+C2 ' || r.bac || ': >= 3 aile (muherrik, bir raund)', r.cc_a || ' aile');
    perform pg_temp.yaz(d, 'K10s.' || r.sira, r.c_a >= 3 and r.c2_a >= 5, 'C ' || r.bac || ' >= 3, C2 >= 5 aile (standart)',
      'C ' || r.c_a || ', C2 ' || r.c2_a, true);
  end loop;

  --  K11: on sert bacariqlari (rol onsert)
  for r in select k.bac, k.sira,
                  (select count(*) from pg_temp.hq(d) h join public.questions q on q.id = h.id
                    where h.sec and h.status = 'published' and h.hv in ('P1', 'P2') and q.tags @> array['bac:' || k.bac]) py,
                  app.ferdi_mesq_aile(d, k.bac) pm
             from public.ferdi_skill k where k.ders = d and k.rol = 'onsert' order by k.sira, k.bac loop
    perform pg_temp.yaz(d, 'K11.' || r.bac, r.py >= 1 and r.pm >= 4, 'on sert ' || r.bac || ': P yoxlama >= 1, P mesq >= 4 aile (muherrik)',
      'yoxlama ' || r.py || ', mesq ' || r.pm || ' aile');
    perform pg_temp.yaz(d, 'K11s.' || r.bac, r.py >= 3 and r.pm >= 7, 'on sert ' || r.bac || ': P yoxlama >= 3, P mesq >= 7 aile (standart)',
      'yoxlama ' || r.py || ', mesq ' || r.pm || ' aile', true);
  end loop;

  --  K12
  select string_agg(aile || '[' || hv || ']', ' ') into v_info from (
    select aile, string_agg(distinct hv, '+' order by hv) hv from pg_temp.hq(d) where hv in ('A', 'B', 'C', 'C2')
     group by aile
    having count(distinct hv) filter (where hv in ('B', 'C', 'C2')) > 1
        or (bool_or(hv = 'A') and bool_or(hv in ('C', 'C2')))) z;
  perform pg_temp.yaz(d, 'K12', v_info is null, 'aile tecridi: B/C/C2-den birinde, A ile C/C2 kesismir', coalesce(v_info,
    (select count(distinct aile) || ' aile' from pg_temp.hq(d))));

  --  K13 (QEYD)
  select count(*), string_agg(distinct k.bac, ' ') into v_n, v_info
    from public.ferdi_skill k
    join public.ferdi_hint fh on fh.bac = k.bac
    join pg_temp.hq(d) h on h.bac = k.bac and h.params is null
    join public.question_options o on o.question_id = h.id and o.is_correct and length(btrim(o.body)) >= 4
   where k.ders = d and position(lower(btrim(o.body)) in lower(fh.metn)) > 0;
  perform pg_temp.yaz(d, 'K13', v_n = 0, 'ipucu sualin duz variantini yazmir', v_n || ' tesaduf' || coalesce(' (' || v_info || ')', ''), true);

  --  K14 (QEYD)
  select string_agg(distinct k.bac || '~' || x.ders, ' ') into v_info
    from public.ferdi_skill k join public.ferdi_skill x on x.bac = k.bac and x.ders <> k.ders where k.ders = d;
  perform pg_temp.yaz(d, 'K14', v_info is null, 'ipucu basqa dersle ortaq deyil (ferdi_hint acari bac)', coalesce(v_info, ''), true);
end $$;

-- --------------------------------------------------------------------- DOVRE (suni sagird)
--  bir oturumu sona qeder isle: p_mode 'duz' (hamisi duz) ve ya 'ilk' (s1 duz, s2 2/3, s3 Bilmirəm);
--  'hec' (hamisi Bilmirəm), 'sehv' (hamisi sehv);  p_ipucu: ilk sualda ipucunu iki defe iste (yalniz mesq)
create or replace function pg_temp.isle(p_tok text, p_kind text, p_bac text, p_mode text, p_s jsonb, p_ipucu boolean default false)
returns jsonb language plpgsql as $$
declare r jsonb; sid uuid; q uuid; b text; c jsonb := '{}'; i int; qs uuid[] := '{}'; opt uuid; h jsonb := null;
begin
  r := public.rpc_ferdi_start(p_tok, p_kind, p_bac);
  sid := (r->>'id')::uuid;
  for i in 1 .. 80 loop
    exit when r->'question' is null or r->'question' = 'null'::jsonb;
    q := (r->'question'->>'id')::uuid; b := coalesce(r->'question'->>'bac', r->>'bac', p_bac, '?');
    qs := qs || q;
    c := c || jsonb_build_object(b, coalesce((c->>b)::int, 0) + 1);
    if p_ipucu and i = 1 then
      perform public.rpc_ferdi_hint(p_tok, sid);
      h := public.rpc_ferdi_hint(p_tok, sid);
    end if;
    if p_mode = 'hec' then
      opt := null;
    elsif p_mode = 'sehv' then
      opt := pg_temp.sehv(q);
    elsif p_mode = 'ilk' then
      opt := case when b = p_s->>0 then pg_temp.duz(q)
                  when b = p_s->>1 then case when (c->>b)::int <= 2 then pg_temp.duz(q) else pg_temp.sehv(q) end
                  else null end;
    else
      opt := pg_temp.duz(q);
    end if;
    r := public.rpc_ferdi_answer(p_tok, sid, q, opt, true);
    exit when r->>'done' = 'true' or r->>'ugur' = 'true';
    r := public.rpc_ferdi_next(p_tok, sid);
  end loop;
  return jsonb_build_object('r', r, 'qs', to_jsonb(qs), 'sid', sid, 'hint', h);
end $$;

create or replace function pg_temp.dovre(d text, p_acc uuid, p_owner uuid, p_alt uuid) returns void language plpgsql as $$
declare
  v_st uuid; v_cls uuid; v_code text; v_pcode text; tok text; ptok text; v_name text; v_lvl uuid;
  st jsonb; x jsonb; s jsonb; v_s1 text; v_s2 text; v_s3 text; ok boolean; nx jsonb; k int; v_ipucu boolean := true;
  v_rol text; v_n int; v_info text; v_ne int;
begin
  select t.name, t.level_id into v_name, v_lvl from public.topics t where t.slug = d order by t.id limit 1;
  loop v_code := app.gen_login_code(8); exit when not exists (select 1 from public.classes where join_code = v_code); end loop;
  insert into public.classes (account_id, teacher_id, kind, level_id, name, join_code)
  values (p_acc, p_owner, 'tutor_group', v_lvl, 'Qəbul ' || d, v_code) returning id into v_cls;
  loop v_code := app.gen_login_code(8); exit when not exists (select 1 from public.students where login_code = v_code); end loop;
  insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code)
  values (p_acc, v_cls, p_owner, 'Qəbul Sınaq', 'Qəbul S.', v_code, app.parent_code_new())
  returning id, parent_code into v_st, v_pcode;
  perform app.ferdi_sagird_ders(v_st, d);

  tok := public.rpc_student_login(v_code)->>'token';
  select jsonb_agg(bac order by sira) into s from public.ferdi_skill where ders = d and rol = 'esas';
  v_s1 := s->>0; v_s2 := s->>1; v_s3 := s->>2; v_ne := jsonb_array_length(s);

  --  D1
  st := public.rpc_ferdi_state(tok);
  perform pg_temp.yaz(d, 'D1', st->>'on' = 'true' and st->>'ders' = d and v_ne between 1 and 3,
    'state: on, sagirdin dersi, ' || v_ne || ' esas bacariq', coalesce(st->>'ders', 'null'));

  --  D2
  x := pg_temp.isle(tok, 'ilk', null, 'ilk', s);
  perform pg_temp.yaz(d, 'D2', jsonb_array_length(x->'qs') = 3 * v_ne
      and (select bool_and(pg_temp.has(e::uuid, 'hovuz:' || d || ':A')) from jsonb_array_elements_text(x->'qs') e),
    'ilkin: ' || 3 * v_ne || ' sual (3 x ' || v_ne || '), hamisi hovuz:A', jsonb_array_length(x->'qs') || ' sual');
  perform pg_temp.yaz(d, 'D2b',
    (select phase = 'gozle' from public.ferdi_progress where student_id = v_st and ders = d and bac = v_s1)
    and (v_s2 is null or (select phase = 'mesq' and not onsert from public.ferdi_progress where student_id = v_st and ders = d and bac = v_s2))
    and (v_s3 is null or (select phase = 'mesq' and onsert = (select cardinality(onsert) > 0 from public.ferdi_skill where ders = d and bac = v_s3)
           from public.ferdi_progress where student_id = v_st and ders = d and bac = v_s3)),
    'ilkin -> s1 gozle, s2 mesq, s3 mesq (+on sert)',
    (select string_agg(bac || '=' || phase || case when onsert then '+on' else '' end, ' ' order by bac)
       from public.ferdi_progress where student_id = v_st and ders = d));

  --  D3-D5: novbeti addimlari server desin (state.next), gec-e qeder
  for k in 1 .. 12 loop
    nx := public.rpc_ferdi_state(tok)->'next';
    exit when nx is null or nx = 'null'::jsonb or nx->>'kind' is null or nx->>'kind' = 'gec';
    v_rol := (select rol from public.ferdi_skill where ders = d and bac = nx->>'bac');
    x := pg_temp.isle(tok, nx->>'kind', nx->>'bac', 'duz', s, v_ipucu and nx->>'kind' = 'mesq');
    if nx->>'kind' = 'onsert' then
      ok := jsonb_array_length(x->'qs') > 0
        and (select bool_and(
                 ((pg_temp.has(e::uuid, 'hovuz:' || d || ':P1') or pg_temp.has(e::uuid, 'hovuz:' || d || ':P2'))
                   and (select status::text = 'published' from public.questions where id = e::uuid))
                 or (pg_temp.has(e::uuid, 'hovuz:' || d || ':B')
                     and exists (select 1 from public.ferdi_skill kk, public.questions qq
                                  where qq.id = e::uuid and kk.ders = d and kk.rol = 'esas' and qq.tags @> array['bac:' || kk.bac])))
               from jsonb_array_elements_text(x->'qs') e);
      perform pg_temp.yaz(d, 'D3.' || k, ok, 'on sert yoxlamasi ' || coalesce(nx->>'bac', '') || ': P1/P2 published (esas on sert - B), C/C2 yox',
        jsonb_array_length(x->'qs') || ' sual');
    else
      ok := (x->'r'->>'done' = 'true' or x->'r'->>'ugur' = 'true')
        and (select bool_and(pg_temp.has(e::uuid, 'bac:' || (nx->>'bac'))
                             and case when v_rol = 'esas' then pg_temp.has(e::uuid, 'hovuz:' || d || ':B')
                                      else (pg_temp.has(e::uuid, 'hovuz:' || d || ':P1') or pg_temp.has(e::uuid, 'hovuz:' || d || ':P2'))
                                           and (select status::text = 'mesq' from public.questions where id = e::uuid) end)
               from jsonb_array_elements_text(x->'qs') e);
      perform pg_temp.yaz(d, 'D4.' || k, ok, 'mesq ' || coalesce(nx->>'bac', '') || ' (' || coalesce(v_rol, '?')
        || '): yalniz ' || case when v_rol = 'esas' then 'B' else 'P mesq' end || ', bacarigin oz suali, dayanma qaydasi ile bitdi',
        jsonb_array_length(x->'qs') || ' sual, ' || coalesce(x->'r'->'result'->>'result', x->'r'->>'result', case when x->'r'->>'ugur' = 'true' then 'ugur' end, '?'));
      if v_ipucu and nx->>'kind' = 'mesq' then
        v_ipucu := false;
        perform pg_temp.yaz(d, 'D5', jsonb_array_length(x->'hint'->'hints') = 2
            and (x->'hint'->>'hint_max')::int = (select count(*) from public.ferdi_hint where bac = nx->>'bac')
            and (select bool_and(coalesce(btrim(e #>> '{}'), '') <> '') from jsonb_array_elements(x->'hint'->'hints') e),
          'ipucu mesqde: 2 pille gelir, hint_max = ferdi_hint sayi', coalesce(x->'hint'->>'hint_max', 'null') || ' pille');
      end if;
    end if;
  end loop;

  --  D6
  select count(*) into v_n from public.ferdi_skill k where k.ders = d and k.rol = 'esas'
     and (select coalesce(btrim(z->>'ad'), '') <> '' and coalesce(btrim(z->>'izah'), '') <> '' and coalesce(btrim(z->>'numune'), '') <> ''
            from (select public.rpc_ferdi_izah(tok, k.bac) z) y);
  perform pg_temp.yaz(d, 'D6', v_n = v_ne, 'izah: rpc_ferdi_izah butun esas bacariqlarda ad + izah + numune', v_n || '/' || v_ne);

  --  D7
  perform pg_temp.yaz(d, 'D7',
    (select count(*) = v_ne from public.ferdi_progress p join public.ferdi_skill kk on kk.ders = p.ders and kk.bac = p.bac and kk.rol = 'esas'
      where p.student_id = v_st and p.ders = d and p.phase = 'gozle'),
    'mesqden sonra ' || v_ne || ' esas bacariq gozle',
    (select string_agg(bac || '=' || phase || coalesce('/' || result, ''), ' ' order by bac) from public.ferdi_progress where student_id = v_st and ders = d));

  --  D8
  perform app.ferdi_test_vaxt(v_st);
  x := pg_temp.isle(tok, 'gec', null, 'duz', s);
  perform pg_temp.yaz(d, 'D8',
    jsonb_array_length(x->'qs') >= 3 * v_ne
    and (select bool_and(pg_temp.has(e::uuid, 'hovuz:' || d || ':C') or pg_temp.has(e::uuid, 'hovuz:' || d || ':C2'))
           from jsonb_array_elements_text(x->'qs') e)
    and not exists (select 1 from jsonb_array_elements_text(x->'qs') e
                     where exists (select 1 from public.answer_log l where l.student_id = v_st and l.question_id = e::uuid
                                     and l.src <> 'ferdi_gec'))
    and not exists (select 1 from jsonb_array_elements_text(x->'qs') e, public.questions qq, unnest(qq.tags) t
                     where qq.id = e::uuid and t like 'eyni:%'
                       and exists (select 1 from public.answer_log l where l.student_id = v_st and l.src <> 'ferdi_gec'
                                     and substr(t, 6) = any(l.eyni)))
    and (select count(*) = v_ne from public.ferdi_progress p join public.ferdi_skill kk on kk.ders = p.ders and kk.bac = p.bac and kk.rol = 'esas'
          where p.student_id = v_st and p.ders = d and p.phase = 'kecdi'),
    'gecikmis: C/C2, gorulmemis sual ve aile; ' || v_ne || ' bacariq kecdi',
    jsonb_array_length(x->'qs') || ' sual; ' ||
    (select string_agg(bac || '=' || phase, ' ' order by bac) from public.ferdi_progress where student_id = v_st and ders = d));

  --  D9
  ptok := public.rpc_parent_login(v_pcode)->>'token';
  st := public.rpc_parent_ferdi(ptok);
  perform pg_temp.yaz(d, 'D9', st->>'on' = 'true' and st->>'ad' = v_name and jsonb_array_length(st->'skills') = v_ne
      and (select bool_and(e->>'phase' = 'kecdi') from jsonb_array_elements(st->'skills') e)
      and (st->'next' is null or st->'next' = 'null'::jsonb),
    'valideyn karti: dersin adi, ' || v_ne || ' bacariq kecdi, novbeti addim yoxdur', coalesce(st->>'ad', '?'));

  --  D10
  perform pg_temp.yaz(d, 'D10',
    not exists (select 1 from public.answer_log l join public.questions qq on qq.id = l.question_id
                 where l.student_id = v_st and l.src like 'ferdi_%'
                   and not exists (select 1 from unnest(qq.tags) t where t like 'hovuz:' || d || ':%')),
    'jurnal: ferdi_* cavablarinin hamisi oz dersinin hovuz suallari',
    (select count(*)::text from public.answer_log where student_id = v_st and src like 'ferdi_%'));

  --  D11: ehtiyat
  perform pg_temp.yaz(d, 'D11a', app.ferdi_ehtiyat(p_acc) @> array['hovuz:' || d || ':C', 'hovuz:' || d || ':C2',
                                                                   'hovuz:' || d || ':P1', 'hovuz:' || d || ':P2'],
    'ehtiyat: hesabin ferdi_ehtiyat-i dersin C/C2/P1/P2-sini tutur', cardinality(app.ferdi_ehtiyat(p_acc)) || ' nisan');
  --  pilot hesabda secim yollarina dusen ehtiyat suali (0 olmalidir) / pilotsuz hesabda dusen (> 0 - yoxlama bos deyil)
  select count(*) filter (where pil), count(*) filter (where alt), string_agg(distinct yol, ',') filter (where pil)
    into v_n, k, v_info
    from (
      select 'practice' yol, q.id = any(array(select p.id from app.practice_pool(q.topic_id, q.level_id, p_acc) p)) pil,
             q.id = any(array(select p.id from app.practice_pool(q.topic_id, q.level_id, p_alt) p)) alt
        from public.questions q where q.tags && app.ferdi_ehtiyat(p_acc) and app.ferdi_hovuz(q.tags, d) in ('C', 'C2', 'P1', 'P2')
      union all
      select 'daily', q.id = any(array(select p.id from app.daily_pool(q.topic_id, q.level_id, p_acc) p)),
             q.id = any(array(select p.id from app.daily_pool(q.topic_id, q.level_id, p_alt) p))
        from public.questions q where app.ferdi_hovuz(q.tags, d) in ('C', 'C2', 'P1', 'P2')
      union all
      select 'mesq', q.id = any(array(select p.id from app.mesq_pool(t.id, p_acc) p)),
             q.id = any(array(select p.id from app.mesq_pool(t.id, p_alt) p))
        from public.questions q
        join public.topics t on q.tags @> array['ders:' || t.slug]
       where app.ferdi_hovuz(q.tags, d) in ('C', 'C2', 'P1', 'P2') and q.status::text = 'mesq') z;
  perform pg_temp.yaz(d, 'D11b', v_n = 0 and k > 0,
    'ehtiyat pilot hesabda practice/daily/mesq_pool-a dusmur (pilotsuz hesabda dusur)',
    'pilot: ' || v_n || coalesce(' (' || v_info || ')', '') || ', pilotsuz: ' || k);
end $$;

--  D12: on sert mesqi yolu (ikinci sagird): ilkin hamisi Bilmirəm -> on sert yoxlamasi sehv -> P mesq
create or replace function pg_temp.dovre_p(d text, p_acc uuid, p_owner uuid) returns void language plpgsql as $$
declare
  v_st uuid; v_code text; tok text; s jsonb; x jsonb; nx jsonb; k int; v_rol text; ok boolean; v_yol text := '';
begin
  --  01.01: hec bir esas bacariqda on sert yoxdursa bu yol tetbiq olunmur (xeta deyil - QEYD)
  if not exists (select 1 from public.ferdi_skill where ders = d and rol = 'esas' and cardinality(onsert) > 0) then
    perform pg_temp.yaz(d, 'D12', false, 'on sert mesqi yolu: dersde on serti olan esas bacariq yoxdur (tetbiq olunmur)', '-', true);
    return;
  end if;
  loop v_code := app.gen_login_code(8); exit when not exists (select 1 from public.students where login_code = v_code); end loop;
  insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code)
  values (p_acc, (select id from public.classes where account_id = p_acc and name = 'Qəbul ' || d), p_owner,
          'Qəbul Sınaq P', 'Qəbul P.', v_code, app.parent_code_new())
  returning id into v_st;
  perform app.ferdi_sagird_ders(v_st, d);
  tok := public.rpc_student_login(v_code)->>'token';
  select jsonb_agg(bac order by sira) into s from public.ferdi_skill where ders = d and rol = 'esas';
  x := pg_temp.isle(tok, 'ilk', null, 'hec', s);
  for k in 1 .. 8 loop
    nx := public.rpc_ferdi_state(tok)->'next';
    exit when nx is null or nx = 'null'::jsonb or nx->>'kind' is null or nx->>'kind' = 'gec';
    v_rol := (select rol from public.ferdi_skill where ders = d and bac = nx->>'bac');
    v_yol := v_yol || (nx->>'kind') || ':' || coalesce(nx->>'bac', '') || ' ';
    if nx->>'kind' = 'onsert' then
      x := pg_temp.isle(tok, 'onsert', nx->>'bac', 'sehv', s);
    elsif nx->>'kind' = 'mesq' and v_rol = 'onsert' then
      x := pg_temp.isle(tok, 'mesq', nx->>'bac', 'duz', s);
      ok := jsonb_array_length(x->'qs') > 0 and x->'r'->>'ugur' = 'true'
        and (select bool_and(pg_temp.has(e::uuid, 'bac:' || (nx->>'bac'))
                             and (pg_temp.has(e::uuid, 'hovuz:' || d || ':P1') or pg_temp.has(e::uuid, 'hovuz:' || d || ':P2'))
                             and (select status::text = 'mesq' from public.questions where id = e::uuid))
               from jsonb_array_elements_text(x->'qs') e);
      perform pg_temp.yaz(d, 'D12', ok, 'on sert mesqi ' || (nx->>'bac') || ': yalniz P1/P2 status mesq, oz bacarigi, ugurla bitdi',
        jsonb_array_length(x->'qs') || ' sual; yol: ' || v_yol);
      return;
    else
      exit;
    end if;
  end loop;
  perform pg_temp.yaz(d, 'D12', false, 'on sert mesqi yolu acilmadi (ilkin hamisi Bilmirəm, on sert sehv)', 'yol: ' || v_yol);
end $$;

-- --------------------------------------------------------------------- isledilme
do $$
declare
  v_owner uuid := gen_random_uuid(); v_acc uuid; v_alt uuid; d text;
begin
  if to_regprocedure('app.ferdi_sagird_ders(uuid,text)') is null then
    raise exception 'ferdi_paket_qebul: 955 (app.ferdi_sagird_ders) yoxdur';
  end if;
  insert into auth.users (id, email) values (v_owner, 'ferdi-qebul-' || v_owner || '@t.az');
  insert into public.accounts (type, name, owner_id, is_demo) values ('tutor', 'Fərdi qəbul (pilotsuz)', v_owner, false)
  returning id into v_alt;
  for d in
    select distinct k.ders from public.ferdi_skill k
     where k.rol = 'esas'
       and ((select v from arg) = '' or k.ders = any(string_to_array(replace((select v from arg), ' ', ''), ',')))
     order by 1
  loop
    --  her ders ucun ayrica muveqqeti hesab (hesabda sagird limiti var)
    insert into public.accounts (type, name, owner_id, is_demo, subjects)
    values ('tutor', 'Fərdi qəbul: ' || d, v_owner, false, array['riyaziyyat', 'az-dili', 'ingilis-dili', 'informatika'])
    returning id into v_acc;
    perform pg_temp.paket(d);
    perform pg_temp.dovre(d, v_acc, v_owner, v_alt);
    perform pg_temp.dovre_p(d, v_acc, v_owner);
  end loop;
  --  istenen, amma ferdi_skill-de esas bacariqi olmayan ders
  insert into netice
  select x, 'K0', 'XETA', 'ders ferdi_skill-de yoxdur (bank metn fayli islenmeyib?)', null
    from unnest(string_to_array(replace((select v from arg), ' ', ''), ',')) x
   where x <> '' and not exists (select 1 from public.ferdi_skill k where k.ders = x and k.rol = 'esas');
end $$;

--  generate_pick ve diger secim yollarinda ehtiyat filtri yerindedir (strukturdur - davranisi D11b olcur)
insert into netice
select 'umumi', 'G1', case when bool_and(position('ferdi_ehtiyat' in pg_get_functiondef(p.oid)) > 0) and count(*) = 4 then 'OK' else 'XETA' end,
       'ehtiyat filtri: generate_pick, daily_pool, practice_pool, mesq_pool', string_agg(p.proname, ' ' order by p.proname)
  from pg_proc p where p.pronamespace = 'app'::regnamespace and p.proname in ('generate_pick', 'daily_pool', 'practice_pool', 'mesq_pool');

select ders, n, hal, ad, info from netice
 order by ders = 'umumi', ders, left(n, 1) <> 'K', (regexp_match(n, '[0-9]+'))[1]::int nulls first, n;
select ders,
       count(*) filter (where hal = 'XETA') as xeta, count(*) filter (where hal = 'QEYD') as qeyd, count(*) filter (where hal = 'OK') as ok
  from netice group by ders order by ders;
select case when count(*) filter (where hal = 'XETA') = 0 then 'HAMISI KECDI (QEYD: ' || count(*) filter (where hal = 'QEYD') || ')'
            else count(*) filter (where hal = 'XETA') || ' XETA' end as netice from netice;

rollback;
