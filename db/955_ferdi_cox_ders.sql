-- =====================================================================
--  955 : FERDI OYRENME - COX DERSLI PILOT BAYRAGI  (2026-12-26, bank 26.12 qeydi, GPT 26.12)
--
--  PROBLEM
--  Pilot bayragi app_state['ferdi'].ders YALNIZ bir dersi taniyirdi (kesrler).  Bank uc numune dersi
--  canliya verdi (1631-1653): az-5-soz-qurulusu-ahenk, ing-5-school-present-he-she, inf-5-alqoritm-nece-teqdim.
--  Ferdi axin bunlar ucun acilmirdi.
--
--  HELL - geriye uygun:
--    * bayraqda yeni acar 'sagird_ders' = {"<student id>": "<ders slug>", ...}.  Sagird bu xeritede varsa
--      onun dersi odur; yoxdursa kohne 'ders' (kesrler pilotu DEYISMIR).
--    * app.ferdi_ders(sagird) - sagirdin oz dersi (ferdi_skill-de esas bacariq olmalidir).  Butun ferdi RPC-ler
--      (state, start, answer, next, hint, izah, valideyn karti) bu funksiyadan oxuyur - onlar DEYISMIR.
--    * app.ferdi_ehtiyat(hesab) - hesabdaki pilot sagirdlerin BUTUN derslerinin C / C2 / P1 / P2 ehtiyati
--      (evvel yalniz 'ders'-in).  Basqa hesablarda bos massiv - secim deyismir.
--    * app.ferdi_sagird_ders(sagird, ders) - pilot sagirdi derse yazir (students + test + sagird_ders).
--    * Pilot hesab «Fərdi sınaq (test)» (945) varsa: her yeni ders ucun ayrica 5-ci sinif qrupu + bir suni sagird
--      («Sınaq Az», «Sınaq İng», «Sınaq İnf»), pilotda ve test siyahisinda.  Giris kodlari ISLENENDE tesadufi
--      yaradilir - bu faylda ve repoda YOXDUR, sonda SQL Editor-da gosterilir (ortaq fayla yazilmir).
--      Hesab yoxdursa bu hisse kecilir (yerli baza).
--  Sondurmek (bir sagird): update public.app_state set val = jsonb_set(val, '{sagird_ders}', (val->'sagird_ders') - '<id>') where key = 'ferdi';
--
--  ON SERT: 944-950 (ferdi muherriki), 945 (pilot hesab - istege bagli), bank 1631-1653 + canli_son_fayl.
--  Tekrar isledile biler.   Supabase: temp / begin yoxdur.
-- =====================================================================

--  Sagird pilotdadirmi -> onun dersinin slug-i (yoxsa null).  955: 'sagird_ders' xeritesi ustundur.
CREATE OR REPLACE FUNCTION app.ferdi_ders(p_student uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select d from (select app.ferdi_cfg() c) x,
         lateral (select coalesce(x.c->'sagird_ders'->>p_student::text, x.c->>'ders') d) y
   where p_student is not null and (x.c->'students') ? p_student::text
     and exists (select 1 from public.ferdi_skill k where k.ders = y.d and k.rol = 'esas')
$function$;

--  Hesabda pilot sagird varmi -> HER birinin dersinin ehtiyat nisanlari (yoxsa bos massiv).
CREATE OR REPLACE FUNCTION app.ferdi_ehtiyat(p_account uuid)
 RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select coalesce(array_agg(distinct 'hovuz:' || d.ders || ':' || h.h order by 'hovuz:' || d.ders || ':' || h.h), '{}'::text[])
    from (select distinct app.ferdi_ders(s.id) as ders
            from public.students s, (select app.ferdi_cfg() c) x, jsonb_array_elements_text(x.c->'students') j
           where p_account is not null and s.account_id = p_account and s.id::text = j) d,
         (values ('C'), ('C2'), ('P1'), ('P2')) h(h)
   where d.ders is not null
$function$;

--  Pilot sagirdi derse yaz: students + test siyahisi + sagird_ders.  Yalniz sahib / SQL Editor (anon, authenticated yox).
CREATE OR REPLACE FUNCTION app.ferdi_sagird_ders(p_student uuid, p_ders text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  if not exists (select 1 from public.ferdi_skill where ders = p_ders and rol = 'esas') then
    raise exception '955: % dersinin bacariqlari (ferdi_skill) yoxdur', p_ders;
  end if;
  if not exists (select 1 from public.students where id = p_student) then
    raise exception '955: sagird tapilmadi';
  end if;
  update public.app_state a
     set val = a.val
       || jsonb_build_object('students', (select coalesce(jsonb_agg(distinct e), '[]') from jsonb_array_elements(
                                            coalesce(a.val->'students', '[]') || jsonb_build_array(p_student::text)) e))
       || jsonb_build_object('test', (select coalesce(jsonb_agg(distinct e), '[]') from jsonb_array_elements(
                                        coalesce(a.val->'test', '[]') || jsonb_build_array(p_student::text)) e))
       || jsonb_build_object('sagird_ders', coalesce(a.val->'sagird_ders', '{}') || jsonb_build_object(p_student::text, p_ders))
   where a.key = 'ferdi';
end $function$;

revoke all on function app.ferdi_ders(uuid) from public, anon, authenticated;
revoke all on function app.ferdi_ehtiyat(uuid) from public, anon, authenticated;
revoke all on function app.ferdi_sagird_ders(uuid, text) from public, anon, authenticated;

--  Pilot hesabda uc yeni ders ucun suni sagirdler (945-in hesabi varsa)
do $$
declare
  v_acc uuid; v_owner uuid; v_cls uuid; v_lvl uuid; v_code text; v_st uuid; r record;
begin
  select a.id, a.owner_id into v_acc, v_owner from public.accounts a where a.name = 'Fərdi sınaq (test)' and not a.is_demo limit 1;
  if v_acc is null then
    raise notice '955: pilot hesab «Fərdi sınaq (test)» yoxdur - suni sagirdler yaradilmadi (funksiyalar yenilendi)';
    return;
  end if;
  update public.accounts
     set subjects = (select array_agg(distinct x) from unnest(coalesce(subjects, '{}') || array['riyaziyyat', 'az-dili', 'ingilis-dili', 'informatika']) x)
   where id = v_acc;
  select l.id into v_lvl from public.levels l where l.code = '5' order by l.sort limit 1;
  for r in select * from (values
      ('az-5-soz-qurulusu-ahenk',     'Az dili 5 — ahəng sınağı',        'Sınaq Az',  'Sınaq Az'),
      ('ing-5-school-present-he-she', 'İngilis 5 — he/she sınağı',       'Sınaq İng', 'Sınaq İng'),
      ('inf-5-alqoritm-nece-teqdim',  'İnformatika 5 — alqoritm sınağı', 'Sınaq İnf', 'Sınaq İnf')) x(ders, qrup, fn, dn) loop
    if not exists (select 1 from public.ferdi_skill where ders = r.ders and rol = 'esas') then
      raise notice '955: % - bacariqlar yoxdur, kecildi (bank 1631-1653 islenmeyib?)', r.ders;
      continue;
    end if;
    select c.id into v_cls from public.classes c where c.account_id = v_acc and c.name = r.qrup limit 1;
    if v_cls is null then
      loop
        v_code := app.gen_login_code(8);
        exit when not exists (select 1 from public.classes where join_code = v_code);
      end loop;
      insert into public.classes (account_id, teacher_id, kind, level_id, name, join_code)
      values (v_acc, v_owner, 'tutor_group', v_lvl, r.qrup, v_code) returning id into v_cls;
    end if;
    select s.id into v_st from public.students s where s.account_id = v_acc and s.full_name = r.fn limit 1;
    if v_st is null then
      loop
        v_code := app.gen_login_code(8);
        exit when not exists (select 1 from public.students where login_code = v_code);
      end loop;
      insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code)
      values (v_acc, v_cls, v_owner, r.fn, r.dn, v_code, app.parent_code_new()) returning id into v_st;
    end if;
    perform app.ferdi_sagird_ders(v_st, r.ders);
  end loop;
end $$;

--  Netice (SQL Editor yalniz SON sorgunu gosterir): yeni suni sagirdler, kodlar, dersi, hazirliq.
--  hazir_955 = funksiyalar yenilenib + kesrler pilotu kohne dersde qalir + 3 dersin her birinde 3 esas bacariq.
with y as (
  select position('sagird_ders' in pg_get_functiondef('app.ferdi_ders(uuid)'::regprocedure)) > 0
     and position('array_agg' in pg_get_functiondef('app.ferdi_ehtiyat(uuid)'::regprocedure)) > 0
     and to_regprocedure('app.ferdi_sagird_ders(uuid,text)') is not null
     and (select count(*) from public.ferdi_skill where rol = 'esas'
           and ders in ('az-5-soz-qurulusu-ahenk', 'ing-5-school-present-he-she', 'inf-5-alqoritm-nece-teqdim')) = 9 as ok
)
select coalesce(s.display_name, '—') as sagird, s.login_code as sagird_kodu, s.parent_code as valideyn_kodu,
       app.ferdi_ders(s.id) as ders, (select ok from y) as hazir_955
  from (select 1) d
  left join public.accounts a on a.name = 'Fərdi sınaq (test)' and not a.is_demo
  left join public.students s on s.account_id = a.id and s.full_name in ('Sınaq Az', 'Sınaq İng', 'Sınaq İnf')
 order by s.full_name;
