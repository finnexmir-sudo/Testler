--  945: ferdi oyrenme sinagi (kesrler) - DAVAMLI SUNI PILOT HESABI.
--
--  Ne edir:
--    * "Fərdi sınaq (test)" adli ayrica hesab + 5-ci sinif qrupu + 2 suni sagird (heqiqi ad / sexsi melumat yoxdur).
--    * Hesab admin istifadecisine baglidir, amma account_members-e yazilmir - adminin oz panelinde gorunmur.
--    * is_demo = false - numune temizleyicisi (demo_gc, 24 saat) silmir.
--    * Iki sagird pilot bayragina yazilir: app_state['ferdi'].students ve .test (vaxti ireli cekmek yalniz bunlara).
--    * Giris kodlari ISLENENDE tesadufi yaradilir - bu faylda ve repoda YOXDUR.  Sonda SQL Editor-da gosterilir;
--      Sahib onlari GPT-ye ayrica verir (ortaq fayla yazilmir).
--  Tekrar islemek olar: hesab adi ile tapilir, yeniden yaradilmir, kodlar deyismir.
--  Sira: 944 -> 05_grants -> bank 1613 -> BU FAYL.
--  Sondurmek: update public.app_state set val = val || '{"students": [], "test": []}' where key = 'ferdi';

do $$
declare
  v_ders  text;
  v_owner uuid;
  v_acc   uuid;
  v_cls   uuid;
  v_lvl   uuid;
  v_code  text;
  v_ids   jsonb;
  r       record;
begin
  if to_regclass('public.ferdi_session') is null then
    raise exception '945: evvel 944_ferdi_kesr.sql islenmelidir';
  end if;
  select val->>'ders' into v_ders from public.app_state where key = 'ferdi';
  if v_ders is null or not exists (select 1 from public.ferdi_skill where ders = v_ders and rol = 'esas') then
    raise exception '945: evvel bank 1613 (bacariq metnleri) islenmelidir';
  end if;

  select a.id into v_acc from public.accounts a where a.name = 'Fərdi sınaq (test)' and not a.is_demo limit 1;
  if v_acc is null then
    select ur.user_id into v_owner from public.user_roles ur where ur.role = 'admin' order by ur.user_id limit 1;
    if v_owner is null then raise exception '945: admin istifadecisi tapilmadi'; end if;
    insert into public.accounts (type, name, owner_id, is_demo, subjects)
    values ('tutor', 'Fərdi sınaq (test)', v_owner, false, array['riyaziyyat'])
    returning id into v_acc;
  else
    select owner_id into v_owner from public.accounts where id = v_acc;
  end if;

  select c.id into v_cls from public.classes c where c.account_id = v_acc order by c.created_at limit 1;
  if v_cls is null then
    select l.id into v_lvl from public.levels l where l.code = '5' order by l.sort limit 1;
    loop
      v_code := app.gen_login_code(8);
      exit when not exists (select 1 from public.classes where join_code = v_code);
    end loop;
    insert into public.classes (account_id, teacher_id, kind, level_id, name, join_code)
    values (v_acc, v_owner, 'tutor_group', v_lvl, 'Kəsrlər sınağı', v_code)
    returning id into v_cls;
  end if;

  for r in select * from (values ('Sınaq Bir', 'Sınaq B.'), ('Sınaq İki', 'Sınaq İ.')) x(fn, dn) loop
    if not exists (select 1 from public.students where account_id = v_acc and full_name = r.fn) then
      loop
        v_code := app.gen_login_code(8);
        exit when not exists (select 1 from public.students where login_code = v_code);
      end loop;
      insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code)
      values (v_acc, v_cls, v_owner, r.fn, r.dn, v_code, app.parent_code_new());
    end if;
  end loop;

  select coalesce(jsonb_agg(to_jsonb(s.id::text) order by s.full_name), '[]') into v_ids
    from public.students s where s.account_id = v_acc and s.is_active;

  --  bayraqdaki diger id-ler saxlanir, bu hesabin sagirdleri elave olunur (tekrarsiz)
  update public.app_state a
     set val = a.val
       || jsonb_build_object('students', (select coalesce(jsonb_agg(distinct e), '[]') from jsonb_array_elements(
                                            coalesce(a.val->'students', '[]') || v_ids) e))
       || jsonb_build_object('test', (select coalesce(jsonb_agg(distinct e), '[]') from jsonb_array_elements(
                                        coalesce(a.val->'test', '[]') || v_ids) e))
   where a.key = 'ferdi';
  raise notice '945: hesab hazir, pilot sagird sayi %', jsonb_array_length(v_ids);
end $$;

--  GPT ucun giris (yalniz SQL Editor neticesinde gorunur; hec yere yazilmir) + yoxlama.
--  SQL Editor yalniz SON sorgunun neticesini gosterir - ona gore yoxlama da bu setirlerdedir:
--  "hazir" = 944 funksiyalari + anon huququ (05_grants) + 1613 (5 bacariq, >= 10 ipucu) + ehtiyat qorunmasi + pilotda.
with y as (
  select to_regprocedure('public.rpc_ferdi_state(text)') is not null
     and to_regprocedure('public.rpc_parent_ferdi(text)') is not null
     and has_function_privilege('anon', 'public.rpc_ferdi_state(text)', 'execute')
     and has_function_privilege('anon', 'public.rpc_parent_ferdi(text)', 'execute')
     and (select count(*) from public.ferdi_skill k, public.app_state s
           where s.key = 'ferdi' and k.ders = s.val->>'ders') = 5
     and (select count(*) from public.ferdi_hint h join public.ferdi_skill k on k.bac = h.bac
            join public.app_state s on s.key = 'ferdi' and k.ders = s.val->>'ders') >= 10
     and (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'app' and p.proname in ('generate_pick', 'daily_pool', 'practice_pool', 'mesq_pool')
             and pg_get_functiondef(p.oid) like '%ferdi_ehtiyat%') >= 4 as ok
)
select s.display_name as sagird, s.login_code as sagird_kodu, s.parent_code as valideyn_kodu,
       s.id = any (select (jsonb_array_elements_text(val->'students'))::uuid from public.app_state where key = 'ferdi') as pilotda,
       (select ok from y) as hazir
  from public.students s join public.accounts a on a.id = s.account_id
 where a.name = 'Fərdi sınaq (test)' and not a.is_demo
 order by s.full_name;
