--  949: ferdi kesr sinagi - «ehtiyat tukenmesi -> yeni material -> yoxlamanin berpasi» CANLI sinaq yolu (Sahib, 07.12).
--  948-den SONRA islenir.  YALNIZ app_state['ferdi'].test siyahisindaki suni sagirdlere aiddir (ferdi_test_vaxt kimi).
--  Musteri kodu deyismir.
--
--  Tarixce SILINMIR: cavab jurnali, oturumlar, ferdi_progress toxunulmur, bank suali elave olunmur / deyismir.
--  Sinaq ucun bacarigin hele gorulmemis yoxlama suallari (C/C2) test sagirdi ucun «gorulmus sayilir» siyahisina
--  yazilir (app_state['ferdi'].test_gizli) -> gecikmis yoxlama «Yeni yoxlama suali yoxdur» olur.  Siyahi silinende
--  hemin suallar yeniden gorulmemisdir - bu «bank yeni material elave etdi» halini temsil edir: yoxlama 948-in
--  qaydasi ile ozu acilir.  Umumi qayda deyismir; siyahi bos / yoxdursa hec bir sagird ucun hec ne deyismir.
--
--  Istifade (SQL Editor, Sinaq B. ucun):
--    1) select app.ferdi_test_gizle(<id>, '<bacariq>');  2) select app.ferdi_test_vaxt(<id>);  -> GPT: Yoxla
--    3) select app.ferdi_test_ac(<id>);  -> GPT: Yoxla (yeni suallar)

--  gorulen suallar: cavab jurnali + aciq oturum + (YALNIZ test sagirdi) sinaq ucun gizledilenler
create or replace function app.ferdi_gorulen(p_student uuid)
returns table (q uuid, eyni text[]) language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select l.question_id, l.eyni from public.answer_log l where l.student_id = p_student
  union
  select x, coalesce((select array_agg(substr(t, 6)) from public.questions qq, unnest(qq.tags) t
                       where qq.id = x and t like 'eyni:%'), '{}')
    from public.ferdi_session s, unnest(s.qids) x
   where s.student_id = p_student and s.finished_at is null
  union
  --  949: yalniz test siyahisi - ehtiyat tukenmesi sinagi
  select qq.id, coalesce((select array_agg(substr(t, 6)) from unnest(qq.tags) t where t like 'eyni:%'), '{}')
    from public.questions qq
   where (app.ferdi_cfg()->'test') ? p_student::text
     and qq.id::text in (select jsonb_array_elements_text(coalesce(app.ferdi_cfg()->'test_gizli'->p_student::text, '[]')))
$$;

--  Test sagirdi ucun bacarigin hele gorulmemis C/C2 yoxlama suallarini «gorulmus» say (ehtiyat tukenir).  Qaytarir: say.
create or replace function app.ferdi_test_gizle(p_student uuid, p_bac text)
returns int language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_ders text := app.ferdi_ders(p_student); v_ids jsonb;
begin
  if not ((app.ferdi_cfg()->'test') ? p_student::text) then
    raise exception 'Bu sagird test siyahisinda deyil.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.ferdi_skill k where k.ders = v_ders and k.bac = p_bac and k.rol = 'esas') then
    raise exception 'Naməlum bacarıq.' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(q.id::text), '[]') into v_ids
    from public.questions q
   where q.status::text in ('published', 'mesq') and q.kind = 'single'
     and q.tags @> array['bac:' || p_bac]
     and app.ferdi_hovuz(q.tags, v_ders) in ('C', 'C2')
     and not exists (select 1 from app.ferdi_gorulen(p_student) g where g.q = q.id);
  update public.app_state a
     set val = a.val || jsonb_build_object('test_gizli', coalesce(a.val->'test_gizli', '{}')
                 || jsonb_build_object(p_student::text,
                      (select coalesce(jsonb_agg(distinct e), '[]')
                         from jsonb_array_elements_text(coalesce(a.val->'test_gizli'->p_student::text, '[]') || v_ids) e)))
   where a.key = 'ferdi';
  return jsonb_array_length(v_ids);
end $$;

--  «Yeni material»: test sagirdinin gizledilmis suallarini geri qaytar.  Qaytarir: say.
create or replace function app.ferdi_test_ac(p_student uuid)
returns int language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_n int;
begin
  if not ((app.ferdi_cfg()->'test') ? p_student::text) then
    raise exception 'Bu sagird test siyahisinda deyil.' using errcode = '42501';
  end if;
  select coalesce(jsonb_array_length(a.val->'test_gizli'->p_student::text), 0) into v_n
    from public.app_state a where a.key = 'ferdi';
  update public.app_state a set val = a.val || jsonb_build_object('test_gizli', coalesce(a.val->'test_gizli', '{}') - p_student::text)
   where a.key = 'ferdi';
  return coalesce(v_n, 0);
end $$;

revoke all on function app.ferdi_test_gizle(uuid, text) from public;
revoke all on function app.ferdi_test_ac(uuid) from public;

--  Yoxlama (SQL Editor yalniz SON sorgunun neticesini gosterir): 949 yerindedir, pilot sagirdlerin veziyyeti deyismeyib.
select coalesce(s.display_name, '-') as sagird,
       app.ferdi_state(s.id)->'next'->>'kind' as novbeti,
       coalesce(jsonb_array_length(app.ferdi_cfg()->'test_gizli'->s.id::text), 0) as gizli_sual,
       to_regprocedure('app.ferdi_test_gizle(uuid,text)') is not null
       and to_regprocedure('app.ferdi_test_ac(uuid)') is not null
       and pg_get_functiondef('app.ferdi_gorulen(uuid)'::regprocedure) like '%test_gizli%' as hazir_949
  from public.students s join public.accounts a on a.id = s.account_id
 where a.name = 'Fərdi sınaq (test)' and not a.is_demo
 order by s.full_name;
