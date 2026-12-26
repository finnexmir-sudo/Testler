#!/usr/bin/env bash
# Butun SQL fayllarini duzgun sira ile isledir.
# Lokal yoxlama:  ./run.sh tehsil --local
# Supabase-de:    01..05 fayllarini SQL Editor-a bu sira ile yapisdir
#                 (test/ qovlugundakilari YOX).
set -euo pipefail
DB="${1:-tehsil}"; LOCAL="${2:-}"
#  Bank MEZMUN fayllari private bil10-bank repo-sundadir (symlink ile
#  gelir).  Fayl yoxdursa DAYANMIRIQ - xeberdarliqla atlayirig.  Sebeb:
#  2026-09-07 141-158 setirleri elave olundu, yerli qovluqda fayl yox idi,
#  set -e ile run.sh yarida kesildi, 01/05_grants islemedi ve harness
#  RLS-siz bazada "kecdi" - sessiz tehluke.
bank() {
  if [ -f "$1" ]; then psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$1"
  else echo "  !! bank fayli yoxdur, atlandi: $1  (../bil10-bank klonla, symlink qur)" >&2; fi
}
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f test/00_supabase_stub.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 01_schema.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 02_rls.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 03_rpc.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 06_educator_rpc.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 09_assignments.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 12_bank_rpc.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 13_generator.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 04_seed.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 14_movzular.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 15_movzular_ederslik.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 08_reports.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 18_siqnal.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 21_paket.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 22_esas.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 23_bildiris.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 24_admin_2fa.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 25_ders_plani.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 26_fenn.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 27_hesabat.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 28_ferdi_tapsiriq.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 29_bank_katalog.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 100_seviyye_modeli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 101_ders_plani_alt.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 102_movzu_qoruyucu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 103_cox_sinif.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 104_cavabsiz_sual.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 105_alt_movzu_duzelisleri.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 106_bank_siyahi_variantlar.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 107_valideyn.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 108_valideyn_duzelis.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 109_duzelis_nisani.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 110_valideyn_duzelis_nisani.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 111_admin_test_sayi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 112_asagi_sinif_testleri.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 113_valideyn_huquq_berpa.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 114_sagird_paneli_zenginlesdirme.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 115_sagird_kecdiyi_dersler.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 116_sagird_tam_netice.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 117_sagird_tam_netice_submit.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 118_diaqnostika.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 119_diaqnostika_qoruyucu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 120_icmal_diaqnostikasiz.sql
#  121 yer tutucu testi gizledir - yerli testler onu acıq gozleyir
[ "$LOCAL" = "--local" ] || psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 121_numune_test_gizli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 122_bize_yaz.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 123_teyinat_ikili.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 124_qisa_ad_tekrar.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 125_admin_giris.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 126_bu_gunun_dersi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 127_ad_sirasi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 128_cavab_terzi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 129_sehv_defteri.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 130_davamiyyet.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 131_ferdi_plan.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 132_parametrik_sual.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 133_adaptiv_mesq.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 134_sual_keyfiyyeti.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 135_kurikulum_paketi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 136_numune_hesab.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 137_mesq_limit.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 138_sinaq_abune.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 139_numune_admin_gizli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 140_numune_bize_yaz_gizli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 159_demo_hedd.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 160_hediyye_paket.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 161_ziyaret.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 162_ziyaret_huni.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 163_icmal_liderler.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 164_sagird_sessiya_30gun.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 165_sagird_basi_qiymet.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 166_baki_vaxti.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 167_liderler_qrup_uzre.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 168_hediyye_bir_ay.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 169_sagird_basi_hediyye.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 170_hediyye_uzun_duzelis.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 171_kohne_sinaqlar_sagird_basi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 172_odenis_baslangici.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 173_admin_ekrani.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 174_valideyn_abune.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 175_oz_girisim.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 176_qiymet_metni.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 177_cedvel.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 178_sinif_mesaji.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 179_baza_olcusu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 180_suret.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 181_suret_duzelis.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 182_valideyn_susma.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 183_numune_dolu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 184_numune_cixis.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 185_giris_ziyaret.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 186_elaqe_kliki.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 187_numune_nefer.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 188_sual_sekli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 189_oz_ziyaretim.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 190_oz_nisan_2fa.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 191_ev_tapsirigi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 192_vaxtli_test.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 193_test_sil_adi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 194_ev_tapsirigi_bildiris.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 195_ziyaret_menbe.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 196_mesq_hedd_5.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 197_demo_reset_where.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 198_numune_bize_yaz_yetim.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 199_admin_mesaj.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 200_icmal_hefte.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 201_diqqet_movzu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 202_huni.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 203_anonim_hesab.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 204_menbe_qeydiyyat.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 205_sagird_siyahi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 206_indi_saytda.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 207_keyfiyyet_kohne_setir.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 208_cavab_sagirde.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 209_gunluk_kart.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 210_sehvini_bagla.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 211_sehv_abune.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 212_gunluk_5_sual.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 213_tekrar_itelemesi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 215_giren_muellim_saygaci.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 216_teze_sagird_susmur.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 217_tovsiye_kodu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 218_neticeler_sehifesi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 219_son_cavab_sagirde.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 220_zeif_movzu_sagirdleri.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 221_cavab_da_icmalda.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 222_ders_testi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 223_islenmis_sual.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 224_vaxt_vereqde.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 225_hazir_fesil_testleri.sql
#  900+ : bank araligindan (226-899) SONRAKI nuve miqrasiyalari
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 900_netice_sekli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 901_numune_temizleyici.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 902_sehv_cavablari.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 903_ders_qapisi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 904_sagird_aktivlik.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 905_hesab_bagli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 906_cehd_vereqi_sekil.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 907_bank_axtaris_movzu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 908_movzu_axtaris.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 909_sinaq_kohne_active.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 910_push.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 911_push_yeni_test.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 912_push_xatirlatma.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 913_aile.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 914_aile_fennler.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 915_aile_xulase.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 916_aile_cari_fesil.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 917_aile_mesq.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 918_aile_afarin_xulase.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 919_aile_seansli_yoxlama.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 920_aile_usaq_sehife.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 921_aile_hedef.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 922_aile_afarin_3.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 923_aile_xeberdarliq.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 924_aile_personaj.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 925_aile_yoxlama_olcu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 926_sablon_reqem.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 926_ders_sablon_sayi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 927_pq_seed_200.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 928_plan_kecilen_test.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 929_generator_cox_sinif.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 930_sinif_adi_sekilci.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 931_zeif_movzu_bir_qayda.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 932_gedisat_bir_dustur.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 933_siqnal_sirasi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 934_hedefli_tapsiriq.sql
#  935/936: ders mesqi (pilot riy 5).  935 AYRI faylda - yeni enum deyeri eyni tranzaksiyada islenmir.
#  Bank fayli 1470 (mesq suallari) bunlardan SONRA gelir.
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 935_mesq_status.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 936_mesq.sql
#  937: test seviyyesi - Qarışıq / Daha asan / Daha çətin (generate_pick siralamasi)
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 937_test_seviyyesi.sql
#  938: «Daha çətin / asan» n >= 30 olanda real p ile; statistikanin gunluk yenilenmesi; admin etiket siyahisi
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 938_stats_p.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 939_sual_sekli_muellim.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 940_variant_qarisdir.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 941_reyler_sayqaclar.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 942_gostericiler.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 943_cavab_jurnali.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 944_ferdi_kesr.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 946_ferdi_kesr_duzelis.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 947_ferdi_kesr_aile.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 948_ferdi_kesr_gec_vaxt.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 949_ferdi_test_ehtiyat.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 950_ferdi_sec_suret.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 951_tapsiriq_neticeleri.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 952_deqiq_bolgu.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 953_duzgun_variant.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 954_izah_gizli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 955_ferdi_cox_ders.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 956_sehv_gizli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 07_seed_tests.sql
bank 16_bank_riy4.sql
bank 17_bank_sinif4.sql
bank 19_bank_riy3.sql
bank 20_bank_sinif3.sql
bank 75_bank_sinif1.sql
bank 76_bank_sinif2.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 77_movzular_orta5.sql
bank 78_bank_riy5.sql
bank 79_bank_sinif5.sql
bank 80_bank_ing.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 81_movzular_orta6.sql
bank 30_bank_riy6.sql
bank 31_bank_sinif6.sql
bank 32_bank_fenn6.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 33_movzular_orta7.sql
bank 34_bank_riy7.sql
bank 35_bank_sinif7.sql
bank 36_bank_fenn7.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 37_movzular_orta8.sql
bank 38_bank_riy8.sql
bank 39_bank_sinif8.sql
bank 40_bank_fenn8.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 41_movzular_orta9.sql
bank 42_bank_riy9.sql
bank 43_bank_sinif9.sql
bank 44_bank_fenn9.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 45_movzular_orta10.sql
bank 46_bank_riy10.sql
bank 47_bank_sinif10.sql
bank 48_bank_fenn10.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 49_movzular_orta11.sql
bank 50_bank_riy11.sql
bank 51_bank_sinif11.sql
bank 52_bank_fenn11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 53_movzular_umumi_tarix.sql
bank 54_bank_tarix_umumi.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 55_movzular_edebiyyat11.sql
bank 56_bank_edebiyyat11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 57_sinif_dubli.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 58_movzular_edebiyyat9_10.sql
bank 59_bank_edebiyyat10.sql
bank 60_bank_edebiyyat9.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 61_movzular_edebiyyat5_8.sql
bank 62_bank_edebiyyat5.sql
bank 63_bank_edebiyyat6.sql
bank 64_bank_edebiyyat7.sql
bank 65_bank_edebiyyat8.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 66_movzular_umumi_tarix6_8.sql
bank 67_bank_tarix_umumi6_8.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 68_movzular_umumi_tarix10.sql
bank 69_bank_tarix_umumi10.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 70_movzular_umumi_tarix7.sql
bank 71_bank_tarix_umumi7.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 72_bos_fennler.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 73_buraxilis_proqrami.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 74_alt_movzular_riy8.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 82_alt_movzular_riy5_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 83_alt_movzular_riy1_4.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 84_alt_movzular_hb1_4.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 85_alt_movzular_inf1_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 86_alt_movzular_fizika6_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 87_alt_movzular_kimya7_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 88_alt_movzular_biologiya6_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 98_cografiya11_enerji_erzaq_duzelis.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 90_alt_movzular_cografiya6_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 91_alt_movzular_edebiyyat5_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 92_alt_movzular_tarix5_8_9_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 93_alt_movzular_utarix6.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 94_umumi_tarix_8_9_11_restruktur.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 95_alt_movzular_utarix7.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 96_alt_movzular_utarix8_9_11.sql
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 97_alt_movzular_utarix10.sql
bank 99_bank_ingilis8_788.sql
# 89, digerlerinden ferqli olaraq, BURADA (99-dan sonra) islenir - 8-ci
# sinif alt-movzulari 99-un yaratdigi/adini deyisdiyi movzulara baglanir
# (94-den sonra 96-nin islenmesi ile eyni sebeb).
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 89_alt_movzular_ingilis6_11.sql
bank 118_bank_umumi_tarix_bosluqlar.sql
bank 112_bank_cetin_birlesme.sql
# 141-158: bank sessiyasinin movzu-uygunsuzluq/bosluq duzelisleri
# (2026-09-07 nomre razilasmasi, CLAUDE.md "db/ fayl nomreleri").
bank 141_bank_cografiya6_dunya_ictimai.sql
bank 142_bank_bio11_insan_muhit_duzelis.sql
bank 143_bank_tarix11_mustemleke_cenub.sql
bank 144_bank_inf11_komputer_veb_duzelis.sql
bank 145_bank_kim11_aldehid_izomer.sql
bank 146_bank_fiz7_skalyar_vektorial.sql
bank 147_bank_hey4_dini_deyerler.sql
bank 148_bank_utarix8_qafqaz_medeniyyet.sql
bank 149_bank_inf4_kompyuter_duzelis.sql
bank 150_bank_inf3_alqoritm_obyekt.sql
bank 151_bank_inf3_metn_duzelis.sql
bank 152_bank_inf8_kompyuter_tetbiqi_duzelis.sql
bank 153_bank_inf8_internet_sebeke.sql
bank 154_bank_inf11_sistemler_bosluqlar.sql
bank 155_bank_inf3_informasiya_bosluqlar.sql
bank 156_bank_inf3_kompyuter_is_masasi_qovluq.sql
bank 157_bank_inf10_informasiya_miqdari.sql
bank 158_bank_inf11_modellesdirme_bosluqlar.sql
# 200-299: bank sessiyasinin YENI nomre araligi (2026-09-08 razilasmasi) -
# 141-158 bitib, kod sessiyasi ile toqqusma olmasin deye ayrica diapazon
# verildi (kod fayllari 199-a qeder).
bank 201_bank_cog8_hidrosfer_biosfer.sql
bank 202_bank_hey4_alt_movzu_temizlik.sql
bank 203_bank_tarix_cetin_norma.sql
bank 204_bank_riy1_cetin_norma.sql
bank 205_bank_riy5_10_cetin_norma.sql
bank 206_bank_informatika1_4_cetin_norma.sql
bank 207_bank_informatika5_8_cetin_norma.sql
bank 208_bank_informatika9_11_cetin_norma.sql
bank 209_bank_azdili1_cetin_norma.sql
bank 210_bank_azdili2_cetin_norma.sql
bank 211_bank_azdili3_cetin_norma.sql
bank 212_bank_azdili4_cetin_norma.sql
bank 213_bank_azdili5_cetin_norma.sql
bank 214_bank_azdili6_cetin_norma.sql
bank 215_bank_azdili7_cetin_norma.sql
bank 216_bank_azdili8_cetin_norma.sql
bank 217_bank_azdili9_cetin_norma.sql
bank 218_bank_azdili10_cetin_norma.sql
bank 219_bank_azdili11_cetin_norma.sql
bank 220_bank_ingilis1_cetin_norma.sql
bank 221_bank_ingilis2_cetin_norma.sql
bank 222_bank_ingilis3_cetin_norma.sql
bank 223_bank_ingilis4_cetin_norma.sql
bank 224_bank_ingilis5_cetin_norma.sql
bank 225_bank_ingilis6_cetin_norma.sql
bank 226_bank_ingilis7_cetin_norma.sql
bank 227_bank_ingilis8_cetin_norma.sql
bank 228_bank_ingilis9_cetin_norma.sql
bank 229_bank_ingilis10_cetin_norma.sql
bank 230_bank_ingilis11_cetin_norma.sql
bank 231_bank_riy2_4_cetin_norma.sql
bank 232_bank_cografiya_cetin_norma.sql
bank 233_bank_biologiya_cetin_norma.sql
bank 234_bank_fizika_cetin_norma.sql
bank 235_bank_kimya_cetin_norma.sql
bank 236_movzular_zefer_ortaq_turk.sql
bank 237_bank_zefer_tarixi.sql
bank 238_bank_ortaq_turk_tarixi.sql
bank 239_bank_sekil_bosluq_duzelis.sql
bank 240_bank_sekil_pilot_riy10_triq.sql
bank 241_bank_sekil_fiz7_dovre.sql
bank 242_bank_riy_movzu_zenginlesdirme.sql
bank 243_bank_inf_derinlik_metn.sql
bank 244_bank_inf_plan_partiya1.sql
bank 245_bank_inf_plan_partiya3_kod.sql
bank 246_bank_inf_plan_partiya2_ibtidai.sql
bank 247_bank_inf_plan_partiya2_orta.sql
bank 248_bank_inf_plan_partiya4_sekil.sql
bank 249_bank_inf_dublikat_yeniden.sql
bank 250_bank_riy_qusur_duzelis.sql
bank 251_bank_riy_sablon_pilot.sql
bank 252_bank_riy_plan_partiya1_hesablama.sql
bank 253_bank_riy_plan_partiya2_tehlil.sql
bank 254_bank_cixma_termin_duzelis.sql
bank 255_bank_riy_plan_partiya3_sinif9.sql
bank 256_bank_riy_plan_partiya4_sinif8.sql
bank 257_bank_riy_plan_partiya5_sinif7.sql
bank 258_bank_riy_plan_partiya6_sinif6.sql
bank 259_bank_riy_plan_partiya7_sinif5.sql
bank 260_bank_riy3_cixma16_sablon_berpa.sql
bank 261_bank_riy_plan_partiya8_sinif4.sql
bank 262_bank_riy_plan_partiya9_sinif3.sql
bank 263_bank_riy_plan_partiya10_sinif2.sql
bank 264_bank_riy_plan_partiya11_sinif1.sql
bank 265_bank_riy8_ders_nisan.sql
bank 266_bank_riy8_ders_kvadrat_kok.sql
bank 267_bank_riy8_ders_pifaqor.sql
bank 268_bank_riy8_ders_kvadrat_tenlik.sql
bank 269_bank_riy8_ders_dordbucaqlilar.sql
bank 270_bank_riy8_ders_rasional_ifade.sql
bank 271_bank_riy8_ders_sahe.sql
bank 272_bank_riy8_ders_rasional_tenlik.sql
bank 273_bank_riy8_ders_oxsarliq.sql
bank 274_bank_riy8_ders_berabersizlik.sql
bank 275_bank_riy8_ders_triqonometrik.sql
bank 276_bank_riy8_ders_ehtimal.sql
bank 277_bank_riy5_ders_nisan.sql
bank 278_bank_riy5_ders_natural.sql
bank 279_bank_riy5_ders_adi_kesrler.sql
bank 280_bank_riy5_ders_onluq_kesrler.sql
bank 281_bank_riy5_ders_faiz.sql
bank 282_bank_riy5_ders_ifade_tenlik.sql
bank 283_bank_riy5_ders_mustevi.sql
bank 284_bank_riy5_ders_feza.sql
bank 285_bank_riy5_ders_statistika.sql
bank 286_bank_riy6_ders_nisan.sql
bank 287_bank_riy6_ders_natural.sql
bank 288_bank_riy6_ders_nisbet.sql
bank 289_bank_riy6_ders_tam.sql
bank 290_bank_riy6_ders_koordinat.sql
bank 291_bank_riy6_ders_coxluqlar.sql
bank 292_bank_riy6_ders_ifade.sql
bank 293_bank_riy6_ders_ucbucaqlar.sql
bank 294_bank_riy6_ders_sahe.sql
bank 295_bank_riy6_ders_statistika.sql
bank 296_bank_riy9_ders_nisan.sql
bank 297_bank_riy9_ders_kok.sql
bank 298_bank_riy9_ders_cevre.sql
bank 299_bank_riy9_ders_funksiya.sql
bank 300_bank_riy9_ders_cevre_tenliyi.sql
bank 301_bank_riy9_ders_tenlikler.sql
bank 302_bank_riy9_ders_coxbucaqli.sql
bank 303_bank_riy9_ders_berabersizlik.sql
bank 304_bank_riy9_ders_vektorlar.sql
bank 305_bank_riy9_ders_silsile.sql
bank 306_bank_riy9_ders_ehtimal.sql
bank 307_bank_riy9_ders_funksiya_pilot.sql
bank 308_bank_riy9_ders_funksiya_qrafik.sql
bank 309_bank_riy7_ders_statistika.sql
bank 310_bank_riy7_ders_rasional.sql
bank 311_bank_riy7_ders_paralellik.sql
bank 312_bank_riy7_ders_coxhedliler.sql
bank 313_bank_riy7_ders_ucbucaqlar.sql
bank 314_bank_riy7_ders_muxteser.sql
bank 315_bank_riy7_ders_funksiya.sql
bank 316_bank_riy7_ders_tenlikler_sistemi.sql
bank 317_bank_riy7_ders_konqruyentlik.sql
bank 318_bank_riy7_ders_situasiya.sql
bank 319_bank_riy7_ders_nisan.sql
bank 320_bank_riy7_paralellik_duzelis.sql
bank 321_bank_riy7_coxhedliler_duzelis.sql
bank 322_bank_riy7_ucbucaqlar_arxiv.sql
bank 323_bank_riy7_muxteser_arxiv.sql
bank 324_bank_riy7_funksiya_duzelis.sql
bank 325_bank_riy7_tenlikler_sistemi_duzelis.sql
bank 326_bank_riy7_konqruyentlik_duzelis.sql
bank 327_bank_riy7_situasiya_duzelis.sql
bank 328_bank_riy7_cetinlik.sql
bank 329_bank_riy7_kohne_qusurlar.sql
bank 330_bank_riy10_ders_triq_ifade.sql
bank 340_bank_riy10_ders_nisan.sql
bank 341_bank_riy10_triq_ifade_duzelis.sql
bank 342_bank_riy10_triq_ifade_cetinlik.sql
bank 336_bank_riy10_ders_triq_tenlik.sql
bank 343_bank_riy10_triq_tenlik_ders_nisan.sql
bank 344_bank_riy10_triq_tenlik_duzelis.sql
bank 345_bank_riy10_triq_tenlik_cetinlik.sql
bank 333_bank_riy10_ders_sinus_kosinus.sql
bank 360_bank_riy10_sinus_kosinus_nisan.sql
bank 361_bank_riy10_sinus_kosinus_duzelis.sql
bank 338_bank_riy10_ders_ustlu_loqarifm_a.sql
bank 331_bank_riy10_ders_funksiya_a.sql
bank 381_bank_riy10_ders_funksiya_b.sql
bank 350_bank_riy10_funksiya_ders_nisan.sql
bank 351_bank_riy10_funksiya_duzelis.sql
bank 352_bank_riy10_funksiya_cetinlik.sql
bank 334_bank_riy10_ders_triq_qrafik.sql
bank 353_bank_riy10_triq_qrafik_ders_nisan.sql
bank 354_bank_riy10_triq_qrafik_duzelis.sql
bank 355_bank_riy10_triq_qrafik_cetinlik.sql
bank 380_bank_riy10_ders_ustlu_loqarifm_b.sql
bank 346_bank_riy10_ustlu_loqarifm_ders_nisan.sql
bank 347_bank_riy10_ustlu_loqarifm_duzelis.sql
bank 348_bank_riy10_ustlu_loqarifm_cetinlik.sql
bank 339_bank_riy10_ders_statistika.sql
bank 362_bank_riy10_statistika_nisan.sql
bank 363_bank_riy10_statistika_duzelis.sql
bank 337_bank_riy10_ders_hecm.sql
bank 364_bank_riy10_hecm_nisan.sql
bank 365_bank_riy10_hecm_duzelis.sql
bank 335_bank_riy10_ders_coxuzlu.sql
bank 366_bank_riy10_coxuzlu_nisan.sql
bank 367_bank_riy10_coxuzlu_duzelis.sql
bank 332_bank_riy10_ders_feza.sql
bank 368_bank_riy10_feza_nisan.sql
bank 369_bank_riy10_feza_duzelis.sql
bank 370_bank_riy10_ders_dar370.sql
bank 371_bank_riy10_ders_dar371.sql
bank 372_bank_riy10_ders_dar372.sql
bank 390_bank_riy7_ders_tamamlama.sql
bank 391_bank_riy9_ders_tamamlama.sql
bank 1000_bank_riy1_ders_elamet_ededler10.sql
bank 1001_bank_riy1_ders_muqayise.sql
bank 1002_bank_riy1_ders_toplama10.sql
bank 1100_bank_riy11_ders_coxhedli.sql
bank 1120_bank_riy11_ders_nisan.sql
bank 1121_bank_riy11_coxhedli_duzelis.sql
bank 400_bank_inf10_ders_sebeke.sql
bank 401_bank_inf11_ders_modellesdirme.sql
bank 402_bank_inf11_ders_modellesdirme_a.sql
bank 403_bank_inf10_ders_sebeke_a.sql
bank 404_bank_inf10_ders_informasiya.sql
bank 405_bank_inf9_ders_kodlasdirma.sql
bank 406_bank_inf9_kodlasdirma_arxiv.sql
bank 407_bank_inf_ders_nisan.sql
bank 408_bank_inf_kohne_duzelis.sql
bank 409_bank_inf9_ders_texnologiya.sql
bank 410_bank_inf9_texnologiya_nisan.sql
bank 411_bank_inf9_texnologiya_duzelis.sql
bank 412_bank_inf9_ders_proqramlasdirma.sql
bank 413_bank_inf9_proqramlasdirma_nisan.sql
bank 414_bank_inf9_proqramlasdirma_duzelis.sql
bank 850_izah_sablon_temizle.sql
bank 425_bank_inf4_ders_alqoritm.sql
bank 426_bank_inf_alqoritm4.sql
bank 427_bank_inf_alqoritm4_duzelis.sql
bank 428_bank_inf4_ders_mentiq.sql
bank 429_bank_inf_mentiq4.sql
bank 430_bank_inf_mentiq4_duzelis.sql
bank 431_bank_inf4_ders_informasiya.sql
bank 432_bank_inf_informasiya4.sql
bank 433_bank_inf_informasiya4_duzelis.sql
bank 650_movzular_az4.sql
bank 651_bank_az4_ders_frazeologiya.sql
bank 652_bank_az4_ders_mecaz_leksika.sql
bank 653_bank_az4_ders_orfoqrafiya.sql
bank 655_bank_az4_ders_frazeologiya_2.sql
bank 656_bank_az4_ders_mecaz_leksika_2.sql
bank 657_bank_az4_ders_orfoqrafiya_2.sql
bank 665_bank_az4_ders_isim_sifet_zerf.sql
bank 666_bank_az4_ders_evezlik.sql
bank 667_bank_az4_ders_feil.sql
bank 668_bank_az4_ders_komekci.sql
bank 669_bank_az4_ders_metn.sql
bank 670_bank_az4_ders_sual_evezlik_2.sql
bank 671_bank_az4_ders_zerf_2.sql
bank 672_bank_az4_ders_feil_2.sql
bank 673_bank_az4_ders_komekci_2.sql
bank 674_bank_az4_ders_metn_2.sql
bank 680_bank_az4_ders_cumle.sql
bank 681_bank_az4_ders_durgu.sql
bank 682_bank_az4_ders_yazi.sql
bank 685_bank_az4_ders_cumle_2.sql
bank 686_bank_az4_ders_durgu_2.sql
bank 687_bank_az4_ders_yazi_2.sql
bank 688_bank_az4_ders_insa_2.sql
bank 689_bank_az4_ders_cetin.sql
bank 663_bank_az4_ders_sifet_asan.sql
bank 675_bank_az4_ders_hallanma.sql
bank 690_bank_az4_ders_asan_payi.sql
bank 660_bank_az4_ders_nisan.sql
bank 661_bank_az4_kohne_duzelis.sql
bank 662_bank_az4_kohne_cetinlik.sql
# Supabase-in default huquqlarini tekrarlayiriq ki, revoke-larin
# hequiqeten isledigini yoxlaya bilek
[ "$LOCAL" = "--local" ] && psql -v ON_ERROR_STOP=1 -q -d "$DB" -f test/01_grants.sql
#  160: yerli test bazasinda hediyye paket SONDURULUR - e2e/smoke-lerin pulsuz
#  hedd (0 / 5) yoxlamalari pozulmasin; smoke_hediyye ve e2e_panel ozu acir.
[ "$LOCAL" = "--local" ] && psql -v ON_ERROR_STOP=1 -q -d "$DB" -c "update public.app_state set val = val || jsonb_build_object('on', false) where key = 'hediyye'"
#  905: yerli test bazasinda «hesab baglidir» SONDURULUR - qalan testlerin abunesiz hesablari islemeye
#  davam etsin; smoke_hesab_bagli / e2e_hesab_bagli ozu acir ve geri qoyur.
[ "$LOCAL" = "--local" ] && psql -v ON_ERROR_STOP=1 -q -d "$DB" -c "update public.app_state set val = jsonb_build_object('on', false) where key = 'hesab_bagli'"
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 05_grants.sql
# --- 2026-11-11 (rehber, bil10-bank/plan/kod_run_sh_bank.txt): canlida isledilmis, run.sh-de olmayan 227 bank fayli,
#     CANLI SIRASI ile - sonraki fayl evvelkinin deyisdirdiyi suallari yoxlayir, sira deyismir.
#     1250/1251 (Az dili 7 movzu agaci) qesden yoxdur - yeni suallarla birlikde gelecek.
# --- informatika
bank 415_bank_inf9_ders_cedvel.sql
bank 416_bank_inf9_cedvel_kohne.sql
bank 417_bank_inf9_ders_komputer.sql
bank 418_bank_inf9_komputer_kohne.sql
bank 419_bank_inf9_ders_tamamlama.sql
bank 420_bank_inf9_sablon_arxiv.sql
bank 421_bank_inf123_kohne_generator.sql
bank 422_bank_inf_kohne_generator_qaliq.sql
bank 434_bank_inf4_ders_kompyuter.sql
bank 435_bank_inf4_kompyuter_kohne.sql
bank 436_bank_inf4_sablon_qaliq.sql
bank 437_bank_inf4_qrafik_ders.sql
bank 438_bank_inf4_qrafik_kohne.sql
bank 1150_bank_inf10_ders_baza.sql
bank 1151_bank_inf10_baza_kohne.sql
bank 1153_bank_inf10_ders_model.sql
bank 1154_bank_inf10_model_kohne.sql
bank 1156_bank_inf10_ders_veb.sql
bank 1157_bank_inf10_veb_kohne.sql
bank 1158_bank_inf10_sablon_arxiv.sql
bank 1160_bank_inf11_sistemler.sql
bank 1161_bank_inf11_sistemler_kohne.sql
bank 1163_bank_inf11_ders_komputer_veb.sql
bank 1164_bank_inf11_komputer_veb_kohne.sql
bank 1166_bank_inf11_ders_sebeke_baza.sql
bank 1167_bank_inf11_sebeke_baza_kohne.sql
bank 1170_bank_inf5_ders.sql
bank 1171_bank_inf5_kohne.sql
bank 1173_bank_inf5_kompyuter_ders.sql
bank 1174_bank_inf5_kompyuter_kohne.sql
bank 1176_bank_inf5_tetbiqi.sql
bank 1177_bank_inf5_tetbiqi_kohne.sql
bank 1179_bank_inf5_alqoritm_ders.sql
bank 1180_bank_inf5_alqoritm_kohne.sql
bank 1190_bank_inf6_ders.sql
bank 1191_bank_inf6_kohne.sql
bank 1193_bank_inf6_proqram_teminati.sql
bank 1194_bank_inf6_proqram_teminati_kohne.sql
bank 1196_bank_inf6_proqramlasdirma_ders.sql
bank 1197_bank_inf6_proqramlasdirma_kohne.sql
bank 1199_bank_inf6_internet_ders.sql
bank 1200_bank_inf6_internet_kohne.sql
bank 1210_bank_inf7_ders_informasiya_internet.sql
bank 1211_bank_inf7_kohne.sql
bank 1212_bank_inf7_internet_226_arxiv.sql
bank 1213_bank_inf7_kompyuter_ders.sql
bank 1214_bank_inf7_kompyuter_kohne.sql
bank 1216_bank_inf7_proqramlasdirma_ders.sql
bank 1217_bank_inf7_proqramlasdirma_kohne.sql
bank 1219_bank_inf7_tetbiqi.sql
bank 1220_bank_inf7_tetbiqi_kohne.sql
bank 1230_bank_inf8_ders_informasiya_internet.sql
bank 1231_bank_inf8_kohne.sql
bank 1233_bank_inf8_multimedia_kompyuter.sql
bank 1234_bank_inf8_multimedia_kompyuter_kohne.sql
bank 1236_bank_inf8_proqramlasdirma_ders.sql
bank 1237_bank_inf8_proqramlasdirma_kohne.sql
bank 1239_bank_inf8_tetbiqi.sql
bank 1240_bank_inf8_tetbiqi_kohne.sql
bank 1270_bank_inf1_ders_a.sql
bank 1271_bank_inf1_kohne.sql
bank 1273_bank_inf1_ders_ardicilliq_imkanlar.sql
bank 1274_bank_inf1_ardicilliq_imkanlar_kohne.sql
bank 1276_bank_inf2_ders.sql
bank 1277_bank_inf2_kohne.sql
bank 1279_bank_inf2_alqoritm_proqramlar.sql
bank 1280_bank_inf2_alqoritm_proqramlar_kohne.sql
bank 1282_bank_inf3_ders.sql
bank 1283_bank_inf3_kohne.sql
bank 1285_bank_inf3_ders.sql
bank 1286_bank_inf3_kohne.sql
bank 1288_bank_inf13_cetinlik.sql
bank 1289_bank_inf13_cetin.sql
bank 1290_bank_inf46_cetinlik.sql
bank 1291_bank_inf46_cetin.sql
bank 1292_bank_inf79_cetinlik.sql
bank 1293_bank_inf79_cetin.sql
bank 1294_bank_inf1011_cetinlik.sql
bank 1295_bank_inf1011_cetin.sql
bank 1296_bank_inf_cetin3a.sql
bank 1297_bank_inf79_cetin3.sql
bank 1298_bank_inf_ikimenali.sql
# --- Az dili / ingilis
bank 695_bank_az123_kohne_generator.sql
bank 696_bank_az56_kohne_generator.sql
bank 697_bank_az8_11_kohne_generator.sql
bank 700_bank_ing1_kohne_duzelis.sql
bank 701_bank_ing2_kohne_duzelis.sql
bank 702_bank_ing3_kohne_duzelis.sql
bank 703_bank_ing4_kohne_duzelis.sql
bank 704_bank_ing5_kohne_duzelis.sql
bank 705_bank_ing6_kohne_duzelis.sql
bank 706_bank_ing7_kohne_duzelis.sql
bank 707_bank_ing8_kohne_duzelis.sql
bank 708_bank_ing9_kohne_duzelis.sql
bank 709_bank_ing10_kohne_duzelis.sql
bank 710_bank_ing11_kohne_duzelis.sql
bank 711_bank_ing8_latin_yazilis.sql
bank 1260_bank_az7_kohne_generator.sql
# --- riy 11
bank 1101_bank_riy11_ders_feza_vektor.sql
bank 1102_bank_riy11_ders_limit.sql
bank 1103_bank_riy11_ders_firlanma.sql
bank 1104_bank_riy11_ders_toreme.sql
bank 1105_bank_riy11_ders_firlanma_hecm.sql
bank 1106_bank_riy11_ders_arasdirma.sql
bank 1107_bank_riy11_ders_inteqral.sql
bank 1108_bank_riy11_ders_statistika.sql
bank 1109_bank_riy11_ders_tenlikler.sql
bank 1122_bank_riy11_ders_nisan.sql
bank 1123_bank_riy11_feza_vektor_duzelis.sql
bank 1124_bank_riy11_ders_nisan.sql
bank 1125_bank_riy11_limit_duzelis.sql
bank 1126_bank_riy11_ders_nisan.sql
bank 1127_bank_riy11_firlanma_duzelis.sql
bank 1128_bank_riy11_toreme_nisan.sql
bank 1129_bank_riy11_toreme_duzelis.sql
bank 1130_bank_riy11_ders_nisan.sql
bank 1131_bank_riy11_firlanma_hecm_duzelis.sql
bank 1132_bank_riy11_arasdirma_nisan.sql
bank 1133_bank_riy11_arasdirma_duzelis.sql
bank 1134_bank_riy11_ders_nisan.sql
bank 1135_bank_riy11_inteqral_duzelis.sql
bank 1136_bank_riy11_ders_nisan.sql
bank 1137_bank_riy11_statistika_duzelis.sql
bank 1138_bank_riy11_ders_nisan.sql
bank 1139_bank_riy11_tenlikler_duzelis.sql
bank 1140_bank_riy11_firlanma_tecili.sql
# --- riy 7/10/11
bank 1354_bank_riy7_cetinlik.sql
bank 1355_bank_riy7_cetin.sql
bank 1356_bank_riy10_cetinlik.sql
bank 1357_bank_riy10_cetin.sql
bank 1360_bank_riy10_cetin3.sql
bank 1358_bank_riy11_cetinlik.sql
bank 1359_bank_riy11_cetin.sql
bank 1361_bank_riy11_cetin3.sql
bank 1362_bank_riy11_sablon_cetinlik.sql
bank 1364_bank_riy71011_ikimenali.sql
# --- riy 5/6/8/9
bank 396_bank_riy5_cetinlik.sql
bank 397_bank_riy6_cetinlik.sql
bank 398_bank_riy8_cetinlik.sql
bank 399_bank_riy9_cetinlik.sql
bank 382_bank_riy5_cetin.sql
bank 383_bank_riy6_cetin.sql
bank 384_bank_riy8_cetin.sql
bank 385_bank_riy9_cetin.sql
bank 386_bank_riy5_cetin2.sql
bank 387_bank_riy6_cetin2.sql
bank 388_bank_riy8_cetin2.sql
bank 389_bank_riy9_cetin2.sql
bank 1350_bank_riy5_cetin3.sql
bank 1351_bank_riy6_cetin3.sql
bank 1352_bank_riy8_cetin3.sql
bank 1353_bank_riy9_cetin3.sql
bank 1363_bank_riy5689_ikimenali.sql
# --- riy 1
bank 1003_bank_riy1_ders_cixma10.sql
bank 1004_bank_riy1_ders_ededler20.sql
bank 1005_bank_riy1_ders_fiqurlar.sql
bank 1006_bank_riy1_ders_toplama20.sql
bank 1007_bank_riy1_ders_cixma20.sql
bank 1008_bank_riy1_ders_ededler100.sql
bank 1009_bank_riy1_ders_olcme_melumat.sql
bank 1300_bank_riy1_ders_nisan.sql
bank 1301_bank_riy1_kohne_duzelis_1a.sql
bank 1302_bank_riy1_ders_nisan.sql
bank 1303_bank_riy1_kohne_duzelis_1b.sql
bank 1304_bank_riy1_ders_nisan.sql
bank 1305_bank_riy1_kohne_duzelis_1c.sql
bank 1322_bank_riy1_cetinlik.sql
bank 1344_bank_riy1_ikimenali.sql
# --- riy 3
bank 1010_bank_riy3_ders_ededler1000.sql
bank 1011_bank_riy3_ders_toplama.sql
bank 1306_bank_riy3_ders_nisan.sql
bank 1307_bank_riy3_kohne_duzelis_3a.sql
bank 1012_bank_riy3_ders_cixma.sql
bank 1013_bank_riy3_ders_vurma_bolme.sql
bank 1308_bank_riy3_ders_nisan.sql
bank 1309_bank_riy3_kohne_duzelis_3b.sql
bank 1014_bank_riy3_ders_ifade_tenlik.sql
bank 1015_bank_riy3_ders_fiqurlar.sql
bank 1016_bank_riy3_ders_vurma_bolme_2.sql
bank 1310_bank_riy3_ders_nisan.sql
bank 1311_bank_riy3_kohne_duzelis_3c.sql
bank 1017_bank_riy3_ders_kesr_ededler10000.sql
bank 1018_bank_riy3_ders_olcme.sql
bank 1019_bank_riy3_ders_melumat.sql
bank 1312_bank_riy3_ders_nisan.sql
bank 1313_bank_riy3_kohne_duzelis_3d.sql
bank 1323_bank_riy3_olcme_kocen_nisan.sql
# --- riy 4
bank 1020_bank_riy4_ders_coxreqemli.sql
bank 1021_bank_riy4_ders_toplama_cixma.sql
bank 1022_bank_riy4_ders_vurma_bolme.sql
bank 1314_bank_riy4_ders_nisan.sql
bank 1315_bank_riy4_kohne_duzelis_4a.sql
bank 1023_bank_riy4_ders_ifade_tenlik.sql
bank 1024_bank_riy4_ders_vurma_bolme_2.sql
bank 1026_bank_riy4_ders_kesr.sql
bank 1316_bank_riy4_ders_nisan.sql
bank 1317_bank_riy4_kohne_duzelis_4b.sql
bank 1025_bank_riy4_ders_fiqurlar.sql
bank 1027_bank_riy4_ders_onluq_kesr_pullar.sql
bank 1318_bank_riy4_ders_nisan.sql
bank 1319_bank_riy4_kohne_duzelis_4c.sql
bank 1028_bank_riy4_ders_olcme.sql
bank 1029_bank_riy4_ders_melumat.sql
bank 1320_bank_riy4_ders_nisan.sql
bank 1321_bank_riy4_kohne_duzelis_4d.sql
# --- riy 2
bank 1330_movzular_riy2.sql
bank 1331_bank_riy2_ders_nisan.sql
bank 1333_bank_riy2_ders_ededler_100.sql
bank 1334_bank_riy2_ders_toplama_100.sql
bank 1335_bank_riy2_ders_cixma_100.sql
bank 1324_bank_riy2_kohne_duzelis_2a.sql
bank 1325_bank_riy2_kohne_duzelis_2b.sql
bank 1336_bank_riy2_ders_vurma.sql
bank 1337_bank_riy2_ders_fiqurlar.sql
bank 1338_bank_riy2_ders_toplama_onluq.sql
bank 1339_bank_riy2_toplama_cixma.sql
bank 1340_bank_riy2_vurma_cedveli.sql
bank 1326_bank_riy2_kohne_2c.sql
bank 1332_bank_riy2_bolme_kocurme.sql
bank 1341_bank_riy2_ders_ededler_500.sql
bank 1342_bank_riy2_ders_olcu.sql
bank 1343_bank_riy2_ders_melumat.sql
bank 1327_bank_riy2_kohne_duzelis_2d.sql
# --- riy 2/3/4 son
bank 1328_bank_riy234_mesele_cetinlik.sql
bank 1345_bank_riy2_ikimenali.sql
bank 1346_bank_riy3_ikimenali.sql
bank 1347_bank_riy4_ikimenali.sql

# Statistika toplanir.  Teze qurulmus bazada planlayicinin hec bir
# statistikasi olmur ve TAM BASQA plan secir: olcduk, rpc_bank_facets
# 620 ms cekirdi, "analyze"den sonra 20 ms.  Yeni surat olcen her kes
# (biz de daxil) bu tələyə dusurdu.  251 ms cekir - pulsuzdur.
psql -v ON_ERROR_STOP=1 -q -d "$DB" -c "analyze;"
