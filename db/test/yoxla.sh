#!/usr/bin/env bash
# Butun SQL smoke testlerini isledir.
#
# NIYE HER DEFE BAZANI YENIDEN QURURUQ:
#   smoke_educator.sql muellim panelini yoxlayarken testleri ve suallari
#   silir.  Ondan sonra isleyen suite platforma testlerini tapa bilmir
#   ve "Test tapilmadi" verir - kod dogru olsa bele.  Suite-ler bir-birine
#   qarismasin deye her biri TEMIZ bazada isleyir.
#
#   ./test/yoxla.sh          -> tehsil_t bazasinda
#   ./test/yoxla.sh mybaza
set -uo pipefail
cd "$(dirname "$0")/.."
DB="${1:-tehsil_t}"
SUITES=(smoke.sql smoke_educator.sql smoke_reports.sql smoke_assign.sql smoke_siqnal.sql smoke_paket.sql smoke_bildiris.sql smoke_plani.sql
        smoke_fenn.sql smoke_hesabat.sql smoke_ferdi.sql smoke_katalog.sql smoke_seviyye.sql smoke_plan_alt.sql smoke_qoruyucu.sql smoke_dayandir.sql smoke_cox_sinif.sql smoke_siyahi_variant.sql smoke_valideyn.sql smoke_asagi_sinif.sql smoke_huquq.sql smoke_sagird_zenginlesdirme.sql smoke_diaqnostika.sql smoke_bize_yaz.sql smoke_teyinat_ikili.sql smoke_qisa_ad.sql smoke_admin_giris.sql smoke_bu_gun.sql smoke_cavab_terzi.sql smoke_sehv_defteri.sql smoke_davamiyyet.sql smoke_ferdi_plan.sql smoke_parametrik.sql smoke_adaptiv.sql smoke_keyfiyyet.sql smoke_kurikulum.sql smoke_numune.sql smoke_mesq_limit.sql smoke_hediyye.sql smoke_ziyaret.sql smoke_liderler.sql smoke_sessiya.sql smoke_qiymet.sql smoke_bank.sql smoke_bank_rpc.sql smoke_generator.sql smoke_cedvel.sql smoke_baza.sql smoke_suret.sql smoke_valideyn_susma.sql smoke_numune_dolu.sql smoke_sual_sekli.sql smoke_oz_ziyaret.sql smoke_ev_tapsirigi.sql smoke_vaxtli_test.sql smoke_test_sil.sql smoke_icmal_hefte.sql smoke_huni.sql smoke_bu_gun_kart.sql smoke_sehv_bagla.sql smoke_gunluk_5.sql smoke_giren_saygaci.sql smoke_ders_testi.sql smoke_ders_sablon.sql smoke_pq_cehd.sql smoke_plan_kecilen.sql smoke_islenmis_sual.sql smoke_hazir_test.sql smoke_zeif_movzu.sql smoke_gedisat.sql smoke_hedefli.sql smoke_mesq.sql smoke_test_seviyyesi.sql smoke_stats_p.sql smoke_sual_sekli_muellim.sql smoke_variant_qarisdir.sql smoke_reyler_sayqaclar.sql smoke_gostericiler.sql smoke_cavab_jurnali.sql smoke_ferdi_kesr.sql smoke_ferdi_cox_ders.sql smoke_sehv_gizli.sql smoke_tapsiriq_netice.sql smoke_deqiq_bolgu.sql smoke_duzgun_variant.sql)
umumi=0; xeta=0
for s in "${SUITES[@]}"; do
  dropdb --if-exists "$DB" >/dev/null 2>&1
  createdb "$DB"
  ./run.sh "$DB" --local >/dev/null 2>&1
  printf "  %-24s" "$s"
  if psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "test/$s" >/tmp/yoxla.out 2>&1; then
    n=$(grep -cE '^OK' /tmp/yoxla.out)
    umumi=$((umumi + n)); echo "$n OK"
  else
    xeta=$((xeta + 1)); echo "XETA"; tail -8 /tmp/yoxla.out
  fi
done
dropdb --if-exists "$DB" >/dev/null 2>&1
echo
if [ "$xeta" -gt 0 ]; then echo "$xeta suite XETA verdi"; exit 1; fi
echo "cemi $umumi yoxlama - hamisi kecdi"
