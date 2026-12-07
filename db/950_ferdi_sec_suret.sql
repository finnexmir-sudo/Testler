--  950: ferdi kesr sinagi - yoxlama sualinin seciminde suret (canli timeout, 07.12).  949-dan SONRA islenir.
--  Musteri kodu ve qayda deyismir - yalniz eyni neticenin daha tez hesablanmasi.
--
--  Canli: ehtiyat bos olanda (949 sinagi) ilk «Yoxla» «Server gec cavab verdi» verdi, tekrar ise kecdi.
--  Sebeb: app.ferdi_sec gorulen suallari (app.ferdi_gorulen) HER namized sual ucun yeniden hesablayirdi, 949-un
--  test hissesi ise her defe butun suallar cedvelini metn muqayisesi ile oxuyurdu.
--  1. ferdi_gorulen: test hissesi uuid massivi ile (PK indeksi), test siyahisinda olmayan sagird ucun hec oxunmur.
--  2. ferdi_sec: gorulen suallar bir defe massive yigilir.

create or replace function app.ferdi_gorulen(p_student uuid)
returns table (q uuid, eyni text[]) language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select l.question_id, l.eyni from public.answer_log l where l.student_id = p_student
  union
  select x, coalesce((select array_agg(substr(t, 6)) from public.questions qq, unnest(qq.tags) t
                       where qq.id = x and t like 'eyni:%'), '{}')
    from public.ferdi_session s, unnest(s.qids) x
   where s.student_id = p_student and s.finished_at is null
  union
  --  949: yalniz test siyahisi - ehtiyat tukenmesi sinagi (950: PK ile)
  select qq.id, coalesce((select array_agg(substr(t, 6)) from unnest(qq.tags) t where t like 'eyni:%'), '{}')
    from public.questions qq
   where qq.id = any (array(select e::uuid from jsonb_array_elements_text(
                                case when (app.ferdi_cfg()->'test') ? p_student::text
                                     then coalesce(app.ferdi_cfg()->'test_gizli'->p_student::text, '[]') else '[]' end) e))
$$;

create or replace function app.ferdi_sec(p_student uuid, p_ders text, p_bac text, p_pools text[], p_n int,
                                         p_exclude uuid[] default '{}')
returns uuid[] language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare
  v_out uuid[] := '{}';
  v_ey  text[];
  v_gr  uuid[];
  r     record;
begin
  --  950: gorulen suallar BIR DEFE (evvel her namized setir ucun yeniden hesablanirdi - canlida timeout)
  select coalesce(array_agg(g.q), '{}') into v_gr from app.ferdi_gorulen(p_student) g;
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
       and not (q.id = any(v_gr))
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

--  Yoxlama (SQL Editor yalniz SON sorgunun neticesini gosterir)
select coalesce(s.display_name, '-') as sagird,
       app.ferdi_state(s.id)->'next'->>'kind' as novbeti,
       pg_get_functiondef('app.ferdi_sec(uuid,text,text,text[],integer,uuid[])'::regprocedure) like '%v_gr%'
       and pg_get_functiondef('app.ferdi_gorulen(uuid)'::regprocedure) like '%e::uuid%' as hazir_950
  from public.students s join public.accounts a on a.id = s.account_id
 where a.name = 'Fərdi sınaq (test)' and not a.is_demo
 order by s.full_name;
