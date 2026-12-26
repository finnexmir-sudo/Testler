-- =====================================================================
--  ferdi_ders_qebul.sql : 955 - cox dersli ferdi axin, REAL bank materiali ile, butun dovre (kod sessiyasi)
--
--  YALNIZ YERLI SURETDE (canliya beraber baza + 945 + 955).  CANLIDA ISLETMEYIN: suni sagirdlere cavab yazir.
--  Her pilot sagird ucun (Sınaq Az / Sınaq İng / Sınaq İnf + kesrler «Sınaq Bir» - regressiya):
--    1. state: on, ders = sagirdin dersi, 3 esas bacariq, ad = dersin adi
--    2. ilkin: 9 sual, hamisi hovuz:<ders>:A; s1 3/3, s2 2/3, s3 0/3 (Bilmirəm) -> s1 gozle, s2 mesq, s3 mesq + on sert
--    3. on sert (s3): suallar hovuz:<ders>:P1/P2, hamisi duz -> s3 mesqe qayidir
--    4. mesq s2, s3: suallar YALNIZ bu dersin (hovuz:<ders>:B ve ya on sert mesqi), dayanma qaydasi ile bitir -> gozle
--    5. gecikmis (test vaxti): C/C2-den, mesqde gorulmemis; hamisi duz -> 3 bacariq kecdi
--    6. valideyn karti: ad, 3 bacariq kecdi, novbeti addim yoxdur
--    7. ehtiyat: hesabin ferdi_ehtiyat-i 4 dersin C/C2/P1/P2-sini qoruyur
--    8. jurnal: sagirdin ferdi_* cavablarinin hamisi oz dersinin suallaridir
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;

create or replace function pg_temp.duz(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and o.is_correct limit 1 $$;
create or replace function pg_temp.sehv(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and not o.is_correct order by o.ord limit 1 $$;
create or replace function pg_temp.has(p_q uuid, p_tag text) returns boolean language sql as $$
  select exists (select 1 from public.questions q where q.id = p_q and q.tags @> array[p_tag]) $$;
create table pg_temp.netice (sagird text, n int, ad text, ok boolean, info text);

--  bir oturumu sona qeder isle: p_mode 'duz' (hamisi duz) ve ya 'ilk' (s1 duz, s2 2/3, s3 Bilmirəm)
create or replace function pg_temp.isle(p_tok text, p_kind text, p_bac text, p_mode text, p_s jsonb)
returns jsonb language plpgsql as $$
declare r jsonb; sid uuid; q uuid; b text; c jsonb := '{}'; i int; qs uuid[] := '{}'; opt uuid;
begin
  r := public.rpc_ferdi_start(p_tok, p_kind, p_bac);
  sid := (r->>'id')::uuid;
  for i in 1 .. 60 loop
    q := (r->'question'->>'id')::uuid; b := coalesce(r->'question'->>'bac', r->>'bac', p_bac, '?');
    qs := qs || q;
    c := c || jsonb_build_object(b, coalesce((c->>b)::int, 0) + 1);
    if p_mode = 'ilk' then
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
  return jsonb_build_object('r', r, 'qs', to_jsonb(qs), 'sid', sid);
end $$;

create or replace function pg_temp.qebul(p_ad text) returns void language plpgsql as $$
declare
  v_st uuid; v_acc uuid; v_code text; v_pcode text; v_ders text; tok text; ptok text;
  st jsonb; x jsonb; s jsonb; v_s1 text; v_s2 text; v_s3 text; q text; ok boolean; nx jsonb; k int;
  v_name text;
begin
  select s.id, s.account_id, s.login_code, s.parent_code into v_st, v_acc, v_code, v_pcode
    from public.students s join public.accounts a on a.id = s.account_id
   where a.name = 'Fərdi sınaq (test)' and s.full_name = p_ad;
  v_ders := app.ferdi_ders(v_st);
  select name into v_name from public.topics where slug = v_ders;
  tok := public.rpc_student_login(v_code)->>'token';
  select jsonb_agg(bac order by sira) into s from public.ferdi_skill where ders = v_ders and rol = 'esas';
  v_s1 := s->>0; v_s2 := s->>1; v_s3 := s->>2;

  --  1. state
  st := public.rpc_ferdi_state(tok);
  insert into pg_temp.netice values (p_ad, 1, 'state: on, sagirdin dersi, 3 esas bacariq',
    st->>'on' = 'true' and st->>'ders' = v_ders and jsonb_array_length(s) = 3
      and (select count(*) from jsonb_array_elements(st->'skills') e where e->>'rol' = 'esas' or not (e ? 'rol')) >= 3,
    v_ders);

  --  2. ilkin
  x := pg_temp.isle(tok, 'ilk', null, 'ilk', s);
  insert into pg_temp.netice values (p_ad, 2, 'ilkin: 9 sual, hamisi hovuz:A (bu ders)',
    jsonb_array_length(x->'qs') = 9
      and (select bool_and(pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':A')) from jsonb_array_elements_text(x->'qs') e),
    jsonb_array_length(x->'qs')::text);
  insert into pg_temp.netice values (p_ad, 3, 'ilkin -> s1 gozle, s2 mesq, s3 mesq + on sert',
    (select phase = 'gozle' from public.ferdi_progress where student_id = v_st and ders = v_ders and bac = v_s1)
    and (select phase = 'mesq' and not onsert from public.ferdi_progress where student_id = v_st and ders = v_ders and bac = v_s2)
    and (select phase = 'mesq' and onsert from public.ferdi_progress where student_id = v_st and ders = v_ders and bac = v_s3),
    (select string_agg(bac || '=' || phase || case when onsert then '+on' else '' end, ' ') from public.ferdi_progress where student_id = v_st and ders = v_ders));

  --  3-4. novbeti addimlari server desin (state.next): on sert, mesq ... hamisi duz, gec-e qeder
  ok := true;
  for k in 1 .. 8 loop
    nx := public.rpc_ferdi_state(tok)->'next';
    exit when nx is null or nx->>'kind' is null or nx->>'kind' = 'gec';
    x := pg_temp.isle(tok, nx->>'kind', nx->>'bac', 'duz', s);
    if nx->>'kind' = 'onsert' then
      --  946: on sert bacariq ozu ESAS-dirsa (meselen ing «mübtəda» inkarin on serti) - onun B-sinden, yoxsa P1/P2-den
      ok := ok and (select bool_and(pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':P1') or pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':P2')
                                    or (pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':B')
                                        and exists (select 1 from public.ferdi_skill k, public.questions qq
                                                     where qq.id = e::text::uuid and k.ders = v_ders and k.rol = 'esas'
                                                       and qq.tags @> array['bac:' || k.bac])))
                      from jsonb_array_elements_text(x->'qs') e)
            and not (select bool_or(pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':C') or pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':C2'))
                       from jsonb_array_elements_text(x->'qs') e);
      insert into pg_temp.netice values (p_ad, 4, 'on sert yoxlamasi: P1/P2 (esas on sert - onun B-si), C/C2 yox', ok, nx->>'bac');
    else
      insert into pg_temp.netice values (p_ad, 5, 'mesq ' || coalesce(nx->>'bac', '') || ': suallar yalniz bu dersin, dayanma qaydasi ile bitdi',
        (x->'r'->>'done' = 'true' or x->'r'->>'ugur' = 'true')
          and (select bool_and(exists (select 1 from public.questions qq, unnest(qq.tags) t
                                        where qq.id = e::text::uuid and (t like 'hovuz:' || v_ders || ':%' or t like 'ders:%')))
                 from jsonb_array_elements_text(x->'qs') e)
          and not (select bool_or(pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':C') or pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':C2'))
                     from jsonb_array_elements_text(x->'qs') e),
        jsonb_array_length(x->'qs') || ' sual');
    end if;
  end loop;
  insert into pg_temp.netice values (p_ad, 6, 'mesqden sonra 3 bacariq gozle (gecikmis yoxlama gozleyir)',
    (select count(*) = 3 from public.ferdi_progress p join public.ferdi_skill k on k.ders = p.ders and k.bac = p.bac and k.rol = 'esas'
      where p.student_id = v_st and p.ders = v_ders and p.phase = 'gozle'),
    (select string_agg(bac || '=' || phase, ' ') from public.ferdi_progress where student_id = v_st and ders = v_ders));

  --  5. gecikmis
  perform app.ferdi_test_vaxt(v_st);
  x := pg_temp.isle(tok, 'gec', null, 'duz', s);
  insert into pg_temp.netice values (p_ad, 7, 'gecikmis: suallar C/C2, mesqde gorulmemis; 3 bacariq kecdi',
    (select bool_and(pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':C') or pg_temp.has(e::text::uuid, 'hovuz:' || v_ders || ':C2'))
       from jsonb_array_elements_text(x->'qs') e)
    and not exists (select 1 from jsonb_array_elements_text(x->'qs') e
                     where exists (select 1 from public.answer_log l where l.student_id = v_st and l.question_id = e::text::uuid
                                     and l.src <> 'ferdi_gec'))
    and (select count(*) = 3 from public.ferdi_progress p join public.ferdi_skill k on k.ders = p.ders and k.bac = p.bac and k.rol = 'esas'
          where p.student_id = v_st and p.ders = v_ders and p.phase = 'kecdi'),
    jsonb_array_length(x->'qs') || ' sual');

  --  6. valideyn
  ptok := public.rpc_parent_login(v_pcode)->>'token';
  st := public.rpc_parent_ferdi(ptok);
  insert into pg_temp.netice values (p_ad, 8, 'valideyn karti: dersin adi, 3 bacariq kecdi, novbeti addim yoxdur',
    st->>'on' = 'true' and st->>'ad' = v_name and jsonb_array_length(st->'skills') = 3
      and (select bool_and(e->>'phase' = 'kecdi') from jsonb_array_elements(st->'skills') e)
      and (st->'next' is null or st->'next' = 'null'::jsonb),
    coalesce(st->>'ad', '?'));

  --  8. jurnal
  insert into pg_temp.netice values (p_ad, 9, 'jurnal: ferdi_* cavablarinin hamisi oz dersinin suallari',
    not exists (select 1 from public.answer_log l join public.questions qq on qq.id = l.question_id
                 where l.student_id = v_st and l.src like 'ferdi_%'
                   and not exists (select 1 from unnest(qq.tags) t where t like 'hovuz:' || v_ders || ':%')),
    (select count(*)::text from public.answer_log where student_id = v_st and src like 'ferdi_%'));
end $$;

select pg_temp.qebul('Sınaq Az');
select pg_temp.qebul('Sınaq İng');
select pg_temp.qebul('Sınaq İnf');
select pg_temp.qebul('Sınaq Bir');

--  7. ehtiyat: hesab ucun 4 dersin C/C2/P1/P2 nisanlari
insert into pg_temp.netice
select 'hesab', 10, 'ehtiyat: 4 dersin C/C2/P1/P2 qorunur (16 nisan)',
       cardinality(app.ferdi_ehtiyat(a.id)) = 16
         and app.ferdi_ehtiyat(a.id) @> array['hovuz:az-5-soz-qurulusu-ahenk:C', 'hovuz:inf-5-alqoritm-nece-teqdim:P2',
                                              'hovuz:ing-5-school-present-he-she:C2', 'hovuz:riy-5-adi-kesrler-mexrecleri-muxtelif:C'],
       cardinality(app.ferdi_ehtiyat(a.id))::text
  from public.accounts a where a.name = 'Fərdi sınaq (test)';
insert into pg_temp.netice
select 'basqa hesab', 11, 'pilotsuz hesabda ehtiyat bos (secim deyismir)', app.ferdi_ehtiyat(a.id) = '{}', null
  from public.accounts a where a.name <> 'Fərdi sınaq (test)' limit 1;

select sagird, n, case when ok then 'OK ' else 'XETA' end as hal, ad, info from pg_temp.netice order by sagird, n;
select case when bool_and(ok) then 'HAMISI KECDI' else count(*) filter (where not ok) || ' XETA' end as netice from pg_temp.netice;
