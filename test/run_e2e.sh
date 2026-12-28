#!/usr/bin/env bash
# Paneli uçdan-uca yoxlayir: temiz baza + mock Supabase + Chromium.
# Lazimdir: postgres isleyir, playwright ve psycopg2-binary qurulub.
set -euo pipefail
cd "$(dirname "$0")/.."

#  index.html .min fayllari gosterir - yoxlama da onlarla getsin
./yig.sh >/dev/null

export PGHOST=${PGHOST:-/tmp} PGPORT=${PGPORT:-55432} PGUSER=${PGUSER:-postgres}
DB=${DB:-panel_e2e}
API_PORT=${API_PORT:-54321}
WEB_PORT=${WEB_PORT:-8010}

cleanup() { [ -n "${MOCK_PID:-}" ] && kill "$MOCK_PID" 2>/dev/null || true
            [ -n "${WEB_PID:-}"  ] && kill "$WEB_PID"  2>/dev/null || true; }
trap cleanup EXIT

echo "1/4  temiz baza: $DB"
dropdb --if-exists "$DB" >/dev/null 2>&1 || true
createdb "$DB"
( cd db && ./run.sh "$DB" --local ) 2>&1 | grep -vi notice || true

echo "2/4  mock supabase :$API_PORT"
MOCK_DSN="host=$PGHOST port=$PGPORT user=$PGUSER dbname=$DB" \
  python3 test/mock_supabase.py "$API_PORT" >/dev/null 2>&1 &
MOCK_PID=$!

echo "3/4  statik server :$WEB_PORT"
python3 -m http.server "$WEB_PORT" >/dev/null 2>&1 &
WEB_PID=$!
sleep 2

echo "4/4  brauzer yoxlamasi"
python3 test/e2e_panel.py
echo
echo "5/6  sagird tetbiqi"
python3 test/e2e_student.py
echo
echo "6/7  tapsiriq axini"
python3 test/e2e_assign.py
echo
echo "7/8  sual banki"
python3 test/e2e_bank.py
echo
echo "8/9  generator"
python3 test/e2e_gen.py
echo
echo "9/9  paket ve admin"
python3 test/e2e_mail_sehvi.py
python3 test/e2e_paket.py
echo
echo "10/11 bildirisler ve 2FA"
python3 test/e2e_bildiris.py
echo
echo "11/12 ders plani"
python3 test/e2e_plan.py
echo
echo "12/13 parol berpasi"
python3 test/e2e_parol.py
echo
echo "13/14 tedris fennleri"
python3 test/e2e_fenn.py
echo
echo "14/22 valideyn girisi"
python3 test/e2e_valideyn.py
echo
echo "15/22 diaqnostika"
python3 test/e2e_diaq.py
echo
echo "16/22 bize yaz"
python3 test/e2e_bize.py
echo
echo "17/22 bu gunun dersi"
python3 test/e2e_bugun.py
echo
echo "18/22 cavab terzi"
python3 test/e2e_inam.py
echo
echo "19/22 sehv defteri + gundelik tekrar"
python3 test/e2e_defter.py
python3 test/e2e_defter_bos.py
python3 test/e2e_gunluk.py
echo
echo "20/22 davamiyyet"
python3 test/e2e_davamiyyet.py
echo
echo "21/22 valideyn iki usaq"
python3 test/e2e_valideyn_iki.py
echo
echo "22/22 ferdi plan"
python3 test/e2e_ferdi_plan.py
echo
echo "23/23 sablon suallar"
python3 test/e2e_parametrik.py
echo
echo "24/24 adaptiv mesq"
python3 test/e2e_adaptiv.py
echo
echo "25/25 sual keyfiyyeti"
python3 test/e2e_keyfiyyet.py
echo
echo "26/26 kurikulum paketi"
python3 test/e2e_kurikulum.py
echo
echo "27/27 numune hesab"
python3 test/e2e_numune.py
python3 test/e2e_demo_bitmis.py
echo
echo "28/28 jeton onceden yenilenir"
python3 test/e2e_jeton.py
echo
echo "29/29 qrupun cedveli"
python3 test/e2e_cedvel.py
echo
echo "30/30 paylasim karti"
python3 test/e2e_paylasim.py
echo
echo "31/31 poct linkinden qayidis"
python3 test/e2e_tesdiq.py
echo
echo "32/32 sualin sekli"
python3 test/e2e_sekil.py
echo
echo "33/33 metnle ev tapsirigi"
python3 test/e2e_ev.py
echo
echo "34/38 vaxtli test"
python3 test/e2e_vaxt.py
echo
echo "35/38 oz testini sil / adini deyis"
python3 test/e2e_testsil.py
echo
echo "36/38 tovsiye kodu - kim kimi getirdi"
python3 test/e2e_tovsiye.py
echo
#  CLAUDE.md «TEHVILDEN EVVEL - MEXANIKI SIYAHI» 1-ci bendi: setirin
#  vedi ile apardigi yer uyusmalidir.  Bu, href-i OXUMUR - basir.
echo "37/44 kecid auditi - her setir ved etdiyi yere aparir"
python3 test/e2e_kecid.py
echo
#  Istifadeci: «geri niye getmir? iki sehife arasinda qalib» - duymedeki
#  «Geri» ile BRAUZERIN geri duymesi bir-birine dolasmamalidir.
echo "38/44 geri auditi - duyme ve brauzer dovr yaratmir"
python3 test/e2e_geri.py
echo
#  Qizbest muellim: «Bezi movzularda testler yoxdur» - 3480 plan
#  setrinin 2846-sinda «test yig» yoxdur (suallar fesil hovuzundandir).
#  Duyme olmayanda setir SEBEBI yazmalidir, bos qalmamalidir.
echo "39/44 plan setri - duyme yoxdursa sebeb yazilir"
python3 test/e2e_plan_gozle.py
echo
#  Qizbest muellimin reyi MEHZ bu ekrandan gelib (feedback.page).
#  Kohne metn «bu sinif materiallari elave olunmayib» deyirdi ve sinfi
#  deyismeyi teklif edirdi - ikisi de yanlis.  Bank doludur, hazir
#  platforma testi ise hec vaxt olmayib; duz cixis generatordur.
echo "40/44 tapsiriq ekrani - bos siyahi duz yere yonlendirir"
python3 test/e2e_tapsiriq_bos.py
echo
#  Istifadeci: «bildiris ikonunda 1, 2 yazilmalidirki size mektub var».
#  Zeng evvel yalniz sagird siqnallarini sayirdi - admin mesaji gelende
#  susurdu.  Hem kohne, hem YENI gorunusde yoxlanilir.
echo "41/44 zeng nisani - admin mesaji sayilir, zeng onu gosterir"
python3 test/e2e_zeng_say.py
echo
#  Istifadeci: «yalniz bir fenn secimi var, secmiyende ama basqa
#  fenlerin suallari da cixir».  EKRAN NE GOSTERIRSE, HOVUZ O OLMALIDIR.
echo "42/44 generator fenni - siyahi ile hovuz uyusur"
python3 test/e2e_gen_fenn.py
echo
#  db/222: bank suallara «ders:<slug>» nisani yazir.  Nisanli sual
#  app.ders_min()-e catanda plan testi DERSDEN, catmayanda FESILDEN
#  yigilir.  Bu gun butun dersler hedddən asagidir - yani fayl hele
#  HEC NE deyismir; test onu bank dolanda qoruyur.
echo "43/44 ders testi - nisan yetende dersden, yetmeyende fesilden"
python3 test/e2e_ders_testi.py
echo
#  Istifadeci: «butonlar yan yana qatisiq nedir bele?»  Bir setirde 9
#  element, bes gorunusde idi.  Indi dord zolaq: esas / cap / sakit /
#  tehlukeli.  «Sil» esas duymelerin yaninda durmamalidir.
echo "44/44 test sehifesi - duymeler dord zolaqda, iyerarxiya var"
python3 test/e2e_test_duymeleri.py
echo
#  944: ferdi oyrenme sinagi (kesrler) - ilkin yoxlama, on sert, mesq,
#  gecikmis yoxlama, valideyn karti.  Pilot bayragi test sonunda sifirlanir.
echo "45/45 ferdi oyrenme sinagi - kesrler (E0-E8 + valideyn)"
python3 test/e2e_ferdi_kesr.py
echo
#  951 (GPT 08.12): tapsiriq neticeleri bir yerden; verilmis test secimde qalir + siyahi sinfe gore
echo "46/48 tapsiriq neticeleri (#/ar) - alicilar, ilk cehd, cehd secimi, hedefli"
python3 test/e2e_tapsiriq_netice.py
echo
echo "47/48 Test ver secimi - Bu qrupa verilib, baglı bolmeler, axtaris butun siniflerde"
python3 test/e2e_test_ver_secim.py
echo
#  UX-05 / UX-06 (GPT 08.12 ikinci yoxlama): kohne sinif/movzu dasinmir, vereqde qrup sessiz secilmir
echo "48/48 UX-05/06 - qrupdan Test yig, vereqde qrup secimi"
python3 test/e2e_ux0506.py
python3 test/e2e_ux0709.py
python3 test/e2e_ux1012.py
python3 test/e2e_ux1612.py
echo
#  K-12 / K-13 (28.12, Kod B): toxunma sahesi >= 44 px (muellim/sagird/valideyn, 390 + 1280), mobil alt menyu
echo "K-12/K-13 toxunma sahesi + alt menyu"
python3 test/e2e_k12_k13.py
