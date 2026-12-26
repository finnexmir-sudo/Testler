-- =====================================================================
--  smoke_ferdi_cox_ders.sql : 955 - cox dersli pilot bayragi (suni melumatla; real material ile tam dovre:
--  db/test/ferdi_ders_qebul.sql, yalniz canliya beraber yerli suretde)
--    1. sagird_ders xeritesi: sagirdin oz dersi; xeritede yoxdursa kohne 'ders'; pilotda deyilse null
--    2. bacariqlari olmayan ders -> null (axin acilmir)
--    3. ferdi_ehtiyat: hesabdaki pilot sagirdlerin BUTUN derslerinin C/C2/P1/P2-si; pilotsuz hesab -> bos
--    4. ferdi_sagird_ders: students + test + sagird_ders yazir, tekrar islemek tekrar yaratmir; bacariqsiz ders -> xeta
--    5. huquq: app funksiyalari anon / authenticated ucun bagli
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;

delete from public.ferdi_session; delete from public.ferdi_progress;
delete from public.ferdi_hint where bac like 'smc-%'; delete from public.ferdi_skill where ders like 'smc-%';
delete from public.parent_sessions; delete from public.student_sessions;
delete from public.students; delete from public.classes;
delete from public.subscriptions; delete from public.account_members; delete from public.accounts;
delete from public.user_roles; delete from public.profiles; delete from auth.users;

insert into auth.users (id, email) values ('11110000-0000-0000-0000-000000000955','cox@t.az');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-000000000955','tutor','Cox ders', '11110000-0000-0000-0000-000000000955'),
  ('aaaa0000-0000-0000-0000-000000009550','tutor','Pilotsuz', '11110000-0000-0000-0000-000000000955');
insert into public.classes (id, account_id, teacher_id, kind, name, join_code) values
  ('cccc0000-0000-0000-0000-000000000955','aaaa0000-0000-0000-0000-000000000955','11110000-0000-0000-0000-000000000955','tutor_group','A','COXD0955'),
  ('cccc0000-0000-0000-0000-000000009550','aaaa0000-0000-0000-0000-000000009550','11110000-0000-0000-0000-000000000955','tutor_group','B','COXD9550');
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code) values
  ('dddd0000-0000-0000-0000-000000000951','aaaa0000-0000-0000-0000-000000000955','cccc0000-0000-0000-0000-000000000955','11110000-0000-0000-0000-000000000955','Bir','B.','COXS0951'),
  ('dddd0000-0000-0000-0000-000000000952','aaaa0000-0000-0000-0000-000000000955','cccc0000-0000-0000-0000-000000000955','11110000-0000-0000-0000-000000000955','Iki','I.','COXS0952'),
  ('dddd0000-0000-0000-0000-000000000953','aaaa0000-0000-0000-0000-000000000955','cccc0000-0000-0000-0000-000000000955','11110000-0000-0000-0000-000000000955','Uc','U.','COXS0953'),
  ('dddd0000-0000-0000-0000-000000000954','aaaa0000-0000-0000-0000-000000009550','cccc0000-0000-0000-0000-000000009550','11110000-0000-0000-0000-000000000955','Dord','D.','COXS0954');
insert into public.ferdi_skill (ders, bac, rol, sira, ad) values
  ('smc-d1', 'smc-a', 'esas', 1, 'A'), ('smc-d1', 'smc-ap', 'onsert', 2, 'AP'),
  ('smc-d2', 'smc-b', 'esas', 1, 'B'),
  ('smc-d3', 'smc-c', 'onsert', 1, 'C');     -- esas bacariq yoxdur
--  bayraq: kohne 'ders' = smc-d1; Bir - xeritesiz (smc-d1), Iki - smc-d2, Uc - smc-d3 (esassiz); Dord pilotda deyil
update public.app_state set val = jsonb_build_object('ders', 'smc-d1', 'gecikme_gun', 2,
    'students', jsonb_build_array('dddd0000-0000-0000-0000-000000000951', 'dddd0000-0000-0000-0000-000000000952',
                                  'dddd0000-0000-0000-0000-000000000953'),
    'test', '[]'::jsonb,
    'sagird_ders', jsonb_build_object('dddd0000-0000-0000-0000-000000000952', 'smc-d2',
                                      'dddd0000-0000-0000-0000-000000000953', 'smc-d3'))
 where key = 'ferdi';

do $$
begin
  assert app.ferdi_ders('dddd0000-0000-0000-0000-000000000951') = 'smc-d1', 'SEHV 1: xeritesiz sagird kohne dersde deyil';
  assert app.ferdi_ders('dddd0000-0000-0000-0000-000000000952') = 'smc-d2', 'SEHV 1: xeritedeki ders';
  assert app.ferdi_ders('dddd0000-0000-0000-0000-000000000954') is null, 'SEHV 1: pilotsuz sagird';
  raise notice 'OK  1 · sagird_ders xeritesi; xeritesiz -> kohne ders; pilotsuz -> null';
  assert app.ferdi_ders('dddd0000-0000-0000-0000-000000000953') is null, 'SEHV 2: esas bacariqsiz ders acildi';
  raise notice 'OK  2 · esas bacariqsiz ders -> null';
  assert app.ferdi_ehtiyat('aaaa0000-0000-0000-0000-000000000955')
         = array['hovuz:smc-d1:C', 'hovuz:smc-d1:C2', 'hovuz:smc-d1:P1', 'hovuz:smc-d1:P2',
                 'hovuz:smc-d2:C', 'hovuz:smc-d2:C2', 'hovuz:smc-d2:P1', 'hovuz:smc-d2:P2'],
    'SEHV 3: ehtiyat ' || app.ferdi_ehtiyat('aaaa0000-0000-0000-0000-000000000955')::text;
  assert app.ferdi_ehtiyat('aaaa0000-0000-0000-0000-000000009550') = '{}', 'SEHV 3: pilotsuz hesab';
  assert app.ferdi_ehtiyat(null) = '{}', 'SEHV 3: null hesab';
  raise notice 'OK  3 · ehtiyat iki dersin C/C2/P1/P2-si; pilotsuz hesab bos';
end $$;

do $$
declare v jsonb; e text;
begin
  perform app.ferdi_sagird_ders('dddd0000-0000-0000-0000-000000000954', 'smc-d2');
  perform app.ferdi_sagird_ders('dddd0000-0000-0000-0000-000000000954', 'smc-d2');
  select val into v from public.app_state where key = 'ferdi';
  assert (v->'students') ? 'dddd0000-0000-0000-0000-000000000954' and (v->'test') ? 'dddd0000-0000-0000-0000-000000000954'
     and v->'sagird_ders'->>'dddd0000-0000-0000-0000-000000000954' = 'smc-d2'
     and (select count(*) from jsonb_array_elements_text(v->'students') x where x = 'dddd0000-0000-0000-0000-000000000954') = 1,
    'SEHV 4: ferdi_sagird_ders ' || v::text;
  assert app.ferdi_ders('dddd0000-0000-0000-0000-000000000954') = 'smc-d2', 'SEHV 4: yazilan ders';
  assert v->>'ders' = 'smc-d1', 'SEHV 4: kohne ders deyisdi';
  begin
    perform app.ferdi_sagird_ders('dddd0000-0000-0000-0000-000000000951', 'smc-d3');
    raise exception 'SEHV 4: esassiz derse yazildi';
  exception when raise_exception then
    get stacked diagnostics e = message_text;
    if position('955' in e) = 0 then raise; end if;
  end;
  raise notice 'OK  4 · ferdi_sagird_ders: students + test + xerite, tekrarsiz; esassiz ders redd';
  assert not has_function_privilege('anon', 'app.ferdi_sagird_ders(uuid,text)', 'execute')
     and not has_function_privilege('authenticated', 'app.ferdi_sagird_ders(uuid,text)', 'execute')
     and not has_function_privilege('anon', 'app.ferdi_ders(uuid)', 'execute')
     and not has_function_privilege('authenticated', 'app.ferdi_ehtiyat(uuid)', 'execute'), 'SEHV 5: huquq aciqdir';
  raise notice 'OK  5 · app funksiyalari anon / authenticated ucun bagli';
end $$;

--  bayragi kohne hala qaytar (diger dəstlər öz bayragini yazir, amma iz qalmasin)
update public.app_state set val = jsonb_build_object('ders', 'riy-5-adi-kesrler-mexrecleri-muxtelif', 'gecikme_gun', 2,
    'students', '[]'::jsonb, 'test', '[]'::jsonb) where key = 'ferdi';
delete from public.ferdi_skill where ders like 'smc-%';
