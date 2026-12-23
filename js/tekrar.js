// Ders Tekrarı / Ödev: öğrenci haftanın devresini sanal breadboard'a kendisi kurar, hazır kodu yükler,
// sistem devreyi elektriksel olarak çözer: çalışıyorsa LED yanar, değilse hatanın yerini söyler.
// Öğrenci bilgisi hiçbir yere gönderilmez: yalnız bu tarayıcıda durur; bitince öğretmene tamamlama kodu verilir.
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const oku = (k, v) => { try { const x = localStorage.getItem(k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } };
  const yazK = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const toast = (t) => { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };

  // ---------- geometri ----------
  const W = 1000, H = 790, P = 28, NC = 30;
  const X = (c) => 92 + (c - 1) * P;
  const SAT = { a: 404, b: 432, c: 460, d: 488, e: 516, f: 572, g: 600, h: 628, i: 656, j: 684 };
  const RAY = { "ust-": 338, "ust+": 364, "alt-": 722, "alt+": 748 }; // üst + hat = 5V, alt − hat = GND (alışkanlık; hepsi kullanılabilir)
  const UST = "abcde", ALT = "fghij";
  // Arduino Uno pinleri (USB solda; dijital üstte, güç ve analog altta)
  const PIN = {};
  [["SCL", "SCL"], ["SDA", "SDA"], ["AREF", "AREF"], ["GND", "GND3"], ["13", "D13"], ["12", "D12"], ["~11", "D11"], ["~10", "D10"], ["~9", "D9"], ["8", "D8"]]
    .forEach(([e, id], i) => { PIN[id] = { x: 172 + i * 22, y: 46, e, ust: true }; });
  [["7", "D7"], ["~6", "D6"], ["~5", "D5"], ["4", "D4"], ["~3", "D3"], ["2", "D2"], ["TX→1", "D1"], ["RX←0", "D0"]]
    .forEach(([e, id], i) => { PIN[id] = { x: 408 + i * 22, y: 46, e, ust: true }; });
  [["IOREF", "IOREF"], ["RESET", "RESET"], ["3.3V", "3V3"], ["5V", "5V"], ["GND", "GND1"], ["GND", "GND2"], ["VIN", "VIN"]]
    .forEach(([e, id], i) => { PIN[id] = { x: 252 + i * 22, y: 274, e, ust: false }; });
  ["A0", "A1", "A2", "A3", "A4", "A5"].forEach((e, i) => { PIN[e] = { x: 420 + i * 22, y: 274, e, ust: false }; });
  const pinAd = (id) => { const p = PIN[id]; if (!p) return id; if (/^GND/.test(id)) return "GND"; if (/^D\d/.test(id)) return id.slice(1) + " numaralı pin"; return p.e; };

  function xy(p) { // nokta kimliği → koordinat
    if (p.startsWith("U:")) { const q = PIN[p.slice(2)]; return [q.x, q.y]; }
    const m = p.match(/^(ust[-+]|alt[-+])(\d+)$/); if (m) return [X(+m[2]), RAY[m[1]]];
    return [X(+p.slice(1)), SAT[p[0]]];
  }
  const delikAd = (p) => p.startsWith("U:") ? "Arduino " + pinAd(p.slice(2)) : /^(ust|alt)/.test(p) ? (p.startsWith("ust") ? "üst " : "alt ") + (p[3] === "+" ? "+ hat" : "− hat") : p;
  const uzak = (a, b) => { const [x1, y1] = xy(a), [x2, y2] = xy(b); return Math.hypot(x1 - x2, y1 - y2) / P; };

  // ---------- haftalar: malzeme, görev, kontrol kuralları ----------
  const TEKRAR = {
    8: {
      ad: "Butonla LED yak", hedef: "Butona basınca LED yansın, bırakınca sönsün.",
      malzeme: { buton: 1, led: 1, r220: 1, r10k: 1 },
      gorev: ["Butonu breadboard'un ortasındaki oluğun ÜSTÜNE tak.", "LED'i ve 220Ω direnci tak; LED'in uzun bacağı (+) dirence, direnç Arduino'nun 12 numaralı pinine gitsin.", "Butonun bir tarafı 5V'a, çapraz bacağı Arduino'nun 2 numaralı pinine gitsin; aynı taraftan 10kΩ direnç GND'ye inşin.", "Arduino 5V'u + hatta, GND'yi − hatta bağla.", "⚡ Kodu yükle'ye bas, sonra butona basarak dene."],
      kontrol: kontrol8,
      calis: (G) => { const d2 = G.oku("D2"); G.yaz("D12", d2); G.seri(d2 === null ? (Math.random() < .5 ? 1 : 0) : d2); },
      dene: "Şimdi butona (BAS) basılı tut: LED yanıyor mu? Bırakınca sönüyor mu?", basari: "Butona basınca LED yandı, bırakınca söndü.", seriNot: "Kod 2. pini okuyup buraya yazar: basılıysa 1, değilse 0."
    },
    9: {
      ad: "Gece lambası (LDR)", hedef: "Ortam kararınca LED kendiliğinden yansın, aydınlıkta sönsün.",
      malzeme: { ldr: 1, r10k: 1, led: 1, r220: 1 },
      gorev: ["LDR'yi (ışık sensörü) breadboard'a tak: iki bacağı iki farklı sütuna gelsin.", "LDR'nin bir bacağının sütunu 5V'a (+ hat), öbür bacağının sütunu Arduino'nun A0 pinine gitsin.", "A0'a giden sütundan 10kΩ direnç GND'ye (− hat) insin. (LDR ve 10kΩ birlikte gerilim bölücü olur.)", "LED'i ve 220Ω direnci tak: LED'in uzun bacağı (+) direnç üzerinden 12 numaralı pine, kısa bacağı (−) GND'ye.", "Arduino 5V'u + hatta, GND'yi − hatta bağla.", "⚡ Kodu yükle'ye bas, sonra ☀️ ortam ışığını azaltıp artırarak dene."],
      kontrol: kontrol9, isik: true,
      calis: (G) => { const v = G.analog("A0"); G.yaz("D12", v < 300 ? 1 : 0); G.seri("Isik: " + v); },
      tamam: (S, yanik) => { if (S.isik < 30 && yanik) S.g1 = true; if (S.isik > 70 && !yanik) S.g2 = true; return S.g1 && S.g2; },
      dene: "Şimdi ☀️ Ortam ışığı sürgüsünü sola çek (oda kararsın): LED yanıyor mu? Sağa çekince sönüyor mu?", basari: "Oda kararınca LED yandı, aydınlanınca söndü. Gece lamban çalışıyor!", seriNot: "Kod A0'dan ışığı okur (0–1023) ve yazar: aydınlıkta büyük, karanlıkta küçük. 300'ün altı karanlık sayılır."
    },
    12: {
      ad: "Akıllı yaya geçidi (3 LED + mesafe sensörü)", v: 1, hedef: "Normalde YEŞİL yansın. Elini sensöre 5 cm yaklaştırınca SARI 3 saniye, sonra KIRMIZI 10 saniye yansın, sonra yine YEŞİL.",
      malzeme: { ledK: 1, ledS: 1, ledY: 1, r220: 3, hc: 1 },
      gorev: ["Mesafe sensörünü breadboard'un en üst sırasına (a) tak. Bacakları soldan sağa: VCC, Trig, Echo, GND.", "Sensörün VCC sütununu 5V'a (+ hat), GND sütununu GND'ye (− hat) bağla.", "Trig sütununu Arduino'nun 7 numaralı pinine, Echo sütununu 8 numaralı pinine bağla.", "Kırmızı, sarı ve yeşil LED'i tak. Her LED'in uzun bacağı (+) bir 220Ω direnç üzerinden pinine gitsin: kırmızı → 12, sarı → 11, yeşil → 10. Kısa bacaklar (−) GND'ye.", "Arduino 5V'u + hatta, GND'yi − hatta bağla.", "⚡ Kodu yükle'ye bas, sonra ✋ elini sensöre 5 cm'den fazla yaklaştır ve ışıkları izle."],
      kontrol: kontrol12, mesafe: true,
      calis: (G) => {
        const S_ = G.durum, cm = G.mesafe(), t = Date.now();
        if (!S_.faz) { S_.faz = "yesil"; S_.t0 = t; }
        if (S_.faz === "yesil") { if (S_.elBekle && cm > 5) S_.elBekle = false; if (!S_.elBekle && cm <= 5) { S_.faz = "sari"; S_.t0 = t; G.hemen("SARI: hazirlan"); } }
        else if (S_.faz === "sari" && t - S_.t0 >= 3000) { S_.faz = "kirmizi"; S_.t0 = t; G.hemen("KIRMIZI: yaya geciyor"); }
        else if (S_.faz === "kirmizi" && t - S_.t0 >= 10000) { S_.faz = "yesil"; S_.t0 = t; S_.elBekle = cm <= 5; S_.tur = true; G.hemen("YESIL: araclar gecebilir"); }
        G.yaz("D12", S_.faz === "kirmizi" ? 1 : 0); G.yaz("D11", S_.faz === "sari" ? 1 : 0); G.yaz("D10", S_.faz === "yesil" ? 1 : 0);
        G.seri("Mesafe: " + cm + " cm");
      },
      tamam: (S_) => !!S_.tur,
      dene: "Lamba yeşil mi? Şimdi ✋ elini sensöre yaklaştır (5 cm ya da daha yakın): sarı 3 sn, kırmızı 10 sn yanıp yeşile dönüyor mu?", basari: "Elin yaklaşınca sarı, sonra kırmızı yandı ve lamba yeşile döndü. Akıllı yaya geçidin çalışıyor!", seriNot: "Kod sensörden mesafeyi ölçüp yazar (cm). Yankı gelmezse 999 yazar: sensör bağlantısını kontrol et."
    },
    13: {
      ad: "Park sensörü (mesafe sensörü + buzzer modülü)", hedef: "Elin sensöre yaklaştıkça buzzer daha sık bip yapsın; 5 cm'den yakında sürekli ötsün ve LED yansın; 50 cm'den uzakta sussun.",
      malzeme: { hc: 1, bzm: 1, led: 1, r220: 1 },
      gorev: ["Mesafe sensörünü breadboard'un en üst sırasına (a) tak. Bacakları soldan sağa: VCC, Trig, Echo, GND.", "Sensörün VCC sütununu 5V'a (+ hat), GND sütununu GND'ye (− hat) bağla. Trig → 7 numaralı pin, Echo → 8 numaralı pin.", "3 bacaklı buzzer modülünü en üst sıraya tak. Bacakları soldan sağa: S, +, −.", "Buzzer modülünün S bacağını 6 numaralı pine, ortadaki + bacağını 5V'a (+ hat), − bacağını GND'ye (− hat) bağla. Modülde direnç gerekmez.", "LED'i ve 220Ω direnci tak: LED'in uzun bacağı (+) direnç üzerinden 12 numaralı pine, kısa bacağı (−) GND'ye.", "Arduino 5V'u + hatta, GND'yi − hatta bağla.", "⚡ Kodu yükle'ye bas. Sonra ✋ elini uzaktan yaklaştır: önce sessiz, sonra bip bip, en yakında sürekli ses!"],
      kontrol: kontrol13, mesafe: true, buzzer: true, mesafeMax: 80, mesafeDugme: [[3, "✋ 3 cm"], [25, "25 cm"], [70, "70 cm"]],
      calis: (G) => {
        const S_ = G.durum, cm = G.mesafe(), t = Date.now();
        let ses = false, led = 0;
        if (cm > 50) { S_.durum13 = "uzak"; }
        else if (cm <= 5) { ses = true; led = 1; S_.durum13 = "yakin"; }
        else { const bekle = Math.round(60 + (cm - 5) * (600 - 60) / 45); if (!S_.bipT || t - S_.bipT > 80 + bekle) S_.bipT = t; ses = t - S_.bipT < 80; S_.durum13 = "bip"; }
        G.yaz("D6", ses ? 1 : 0); G.yaz("D12", led);
        G.seri("Mesafe: " + cm + " cm");
      },
      tamam: (S_) => { if (S_.durum13) (S_.gor13 = S_.gor13 || {})[S_.durum13] = true; return !!(S_.gor13 && S_.gor13.uzak && S_.gor13.bip && S_.gor13.yakin); },
      dene: "✋ Elini önce 50 cm'den uzağa koy (ses yok), sonra yaklaştır (bip bip sıklaşıyor), en son 5 cm'den yakına getir (sürekli ses + LED).", basari: "Uzakta sustu, yaklaşınca bip sıklaştı, en yakında sürekli öttü ve LED yandı. Park sensörün çalışıyor!", seriNot: "Kod sensörden mesafeyi ölçüp yazar (cm). Yankı gelmezse 999 yazar: sensör bağlantısını kontrol et."
    },
    14: {
      ad: "Dijital termometre (DHT11 sıcaklık sensörü)", hedef: "Sensör sıcaklığı 2 saniyede bir ölçüp Seri Monitöre yazsın. Sıcaklık 26°C'yi geçince LED yansın, 26°C ya da altında sönsün.",
      malzeme: { dht: 1, led: 1, r220: 1 },
      gorev: ["DHT11 sıcaklık sensörünü breadboard'un en üst sırasına (a) tak. Bacakları soldan sağa: + (VCC), DATA, − (GND).", "Sensörün + bacağının sütununu 5V'a (+ hat), − bacağının sütununu GND'ye (− hat) bağla.", "DATA bacağının sütununu Arduino'nun 3 numaralı pinine bağla.", "LED'i ve 220Ω direnci tak: LED'in uzun bacağı (+) direnç üzerinden 12 numaralı pine, kısa bacağı (−) GND'ye.", "Arduino 5V'u + hatta, GND'yi − hatta bağla.", "⚡ Kodu yükle'ye bas. Sonra 🌡️ oda sıcaklığı sürgüsüyle odayı ısıt ve soğut; Seri Monitörü ve LED'i izle."],
      kontrol: kontrol14, sicaklik: true,
      calis: (G) => {
        const S_ = G.durum, t = Date.now();
        if (!S_.dhtT || t - S_.dhtT >= 2000) { S_.dhtT = t; const o = G.dht();   // DHT11 en fazla 2 saniyede bir ölçer
          if (o == null) { S_.olcum = null; G.hemen("Sensor okunamadi! Kablolari kontrol et."); }
          else { S_.olcum = o; G.hemen("Sicaklik: " + o.t.toFixed(2) + " C   Nem: %" + o.n.toFixed(2)); } }
        G.yaz("D12", S_.olcum && S_.olcum.t > 26 ? 1 : 0);
      },
      tamam: (S_, yanik) => { const o = S_.olcum; if (o) { const g = S_.gor14 = S_.gor14 || {}; if (o.t > 26 && yanik) g.sicak = true; if (o.t <= 26 && !yanik) g.serin = true; } return !!(S_.gor14 && S_.gor14.sicak && S_.gor14.serin); },
      dene: "🌡️ Önce sıcaklığı 26°C'nin altında tut (LED sönük), sonra sürgüyü 26°C'nin üstüne çek: 2 saniye içinde Seri Monitörde yeni sıcaklık yazıp LED yanıyor mu?", basari: "Serinken LED sönüktü, 26°C'yi geçince yandı. Dijital termometren çalışıyor!", seriNot: "Kod DHT11'den sıcaklığı (°C) ve nemi (%) 2 saniyede bir okur ve yazar. \"Sensor okunamadi\" yazıyorsa sensörün kablolarını kontrol et."
    }
  };

  // ---------- durum ----------
  // SUNUCU: sayfa Google Apps Script üzerinden açıldıysa sonuçlar öğretmenin Google tablosuna yazılır
  const SUNUCU = !!(window.google && google.script && google.script.run);
  const sunucu = (fn, ...a) => new Promise((ok, red) => { if (!SUNUCU) return red(new Error("sunucu yok")); google.script.run.withSuccessHandler(ok).withFailureHandler(red)[fn](...a); });
  const q = new URLSearchParams(location.search), HN = +window.TEKRAR_H || +q.get("h") || 0, HD = TEKRAR[HN];
  let ogr = oku("tekrar.ogrenci", null);
  let KAYIT = "tekrar.devre." + HN + "." + (ogr ? ogr.kod || ogr.ad : "");
  const kayitGonder = (olay, ek = {}) => { if (SUNUCU && ogr && ogr.kod) sunucu("kayit", Object.assign({ kod: ogr.kod, hafta: HN, olay, deneme: S.yuklendi, ipucu: S.ipucu }, ek)).catch(() => {}); };
  let S = { el: oku(KAYIT, []), mod: "kablo", renk: "kirmizi", bekle: null, sec: null, basili: false, calisiyor: false, yuklendi: 0, ipucu: 0, vurgu: [], led: {}, bitti: false, isik: 80, mesafe: 40, sicaklik: 22 };
  const RENKLER = { kirmizi: "#e03131", siyah: "#2b2b2b", turuncu: "#fd7e14", sari: "#fcc419", yesil: "#2f9e44", mavi: "#1c7ed6", mor: "#7048e8", beyaz: "#f1f3f5" };
  const kaydet = () => yazK(KAYIT, S.el);

  // ---------- elektrik: noktaları birleştir (union-find) ----------
  function ag(basili) {
    const ust = {}; const bul = (a) => { while (ust[a] && ust[a] !== a) a = ust[a]; return a; };
    const bir = (a, b) => { a = bul(a); b = bul(b); if (a !== b) ust[a] = b; };
    const dugum = (p) => p.startsWith("U:GND") ? "U:GND" : p;
    for (let c = 1; c <= NC; c++) { for (let i = 1; i < 5; i++) { bir(UST[i] + c, UST[0] + c); bir(ALT[i] + c, ALT[0] + c); }
      Object.keys(RAY).forEach((r) => bir(r + c, r + 1)); }
    S.el.forEach((e) => {
      if (e.t === "kablo") bir(dugum(e.a), dugum(e.b));
      if (e.t === "buton") { bir("d" + e.c, "g" + e.c); bir("d" + (e.c + 2), "g" + (e.c + 2)); if (basili) bir("d" + e.c, "d" + (e.c + 2)); }
    });
    return { kok: (p) => bul(dugum(p)), ayni: (a, b) => bul(dugum(a)) === bul(dugum(b)) };
  }
  const elemanlar = (t) => S.el.filter((e) => e.t === t);
  const direncler = (deg) => S.el.filter((e) => e.t === "r" && (!deg || e.deg === deg));
  // net A ile net B arasında (doğrudan ya da tek bir direnç üzerinden) yol var mı? döner: null | {r: direnç ya da null}
  function yol(N, a, b) {
    if (N.kok(a) === N.kok(b)) return { r: null };
    for (const r of direncler()) { const ka = N.kok(r.a), kb = N.kok(r.b);
      if ((ka === N.kok(a) && kb === N.kok(b)) || (kb === N.kok(a) && ka === N.kok(b))) return { r }; }
    return null;
  }
  // bir netin Arduino'da hangi pinlere dokunduğu
  const pinleri = (N, p) => Object.keys(PIN).filter((id) => N.ayni("U:" + id, p) && !/^GND/.test(id)).map((id) => id);
  const kartaDokunuyor = (N, pin) => { const k = N.kok("U:" + pin); for (let c = 1; c <= NC; c++) { for (const r of [...UST, ...ALT]) if (N.kok(r + c) === k) return true; for (const r of Object.keys(RAY)) if (N.kok(r + c) === k) return true; } return false; };

  // ---------- 8. hafta kontrolü: hata listesi (öncelik sırasıyla) ----------
  function kontrol8() {
    const H_ = [], N = ag(false), Nb = ag(true);
    const ekle = (m, v = []) => H_.push({ m, v });
    if (N.ayni("U:5V", "U:GND")) { ekle("⚠️ KISA DEVRE: 5V ile GND birbirine bağlı! Gerçek devrede Arduino zarar görür. Kırmızı (5V) ve siyah (GND) kablolarını kontrol et.", kabloIdx((e) => N.ayni(e.a, "U:5V"))); return H_; }
    if (Nb.ayni("U:5V", "U:GND")) { ekle("⚠️ Butona basınca KISA DEVRE oluyor: butonun bir tarafı 5V'a, öbür tarafı doğrudan GND'ye bağlı. GND'ye giden yol 10kΩ dirençten geçmeli.", butonIdx()); return H_; }
    if (!kartaDokunuyor(N, "5V")) ekle("Arduino'nun 5V pini breadboard'a bağlı değil. 5V'tan + (kırmızı çizgili) hatta bir kablo tak.", ["U:5V"]);
    if (!kartaDokunuyor(N, "GND1") && !kartaDokunuyor(N, "GND2") && !kartaDokunuyor(N, "GND3")) ekle("Arduino'nun GND pini breadboard'a bağlı değil. GND'den − (mavi çizgili) hatta bir kablo tak.", ["U:GND1"]);
    const B = elemanlar("buton")[0], L = elemanlar("led")[0];
    const eksik = [];
    if (!B) eksik.push("buton"); if (!L) eksik.push("LED"); if (!direncler("220Ω").length) eksik.push("220Ω direnç"); if (!direncler("10kΩ").length) eksik.push("10kΩ direnç");
    if (eksik.length) ekle(`Malzeme kutusunda takılmamış parça var: ${eksik.join(", ")}.`);
    if (B) {
      const s1 = "d" + B.c, s2 = "d" + (B.c + 2);
      const t5 = N.ayni(s1, "U:5V") ? s1 : N.ayni(s2, "U:5V") ? s2 : null, td = N.ayni(s1, "U:D2") ? s1 : N.ayni(s2, "U:D2") ? s2 : null;
      if (t5 && td && t5 === td) ekle("5V ile 2 numaralı pin butonun AYNI tarafında: butona basmasan da pin hep 1 olur. Kabloları butonun ÇAPRAZ bacaklarına bağla (bir taraf 5V, öbür taraf 2. pin).", [s1, s2]);
      else {
        if (!t5) ekle("Butonun hiçbir tarafı 5V'a bağlı değil. Butonun bir bacağının sütunundan + hatta kablo tak.", ["d" + B.c, "d" + (B.c + 2)]);
        if (!td) { const obur = t5 === s1 ? s2 : s1, yanlis = pinleri(N, obur).filter((x) => /^D\d/.test(x) || /^A\d/.test(x));
          ekle(yanlis.length ? `Butonun öbür tarafı Arduino'nun ${pinAd(yanlis[0])}ine gidiyor; 2 numaralı pine gitmeli. (Karttaki pin yazılarına dikkat: 2, "TX→1" ve "RX←0"ın hemen yanında.)` : "Butonun öbür tarafı (5V'un çaprazı) Arduino'nun 2 numaralı pinine bağlı değil.", [obur, "U:D2"]); }
      }
      if (td) { const ac = yol(N, "U:D2", "U:GND");
        if (!ac) ekle("2 numaralı pin boşta kalıyor: butona basılmayınca pin GND'yi görmeli. 2. pinin bağlı olduğu sütundan 10kΩ direnci − hatta tak.", ["U:D2"]);
        else if (ac.r && ac.r.deg !== "10kΩ") ekle("2. pin ile GND arasındaki direnç 10kΩ olmalı (kahverengi-siyah-turuncu). Şu an 220Ω takılı.", [S.el.indexOf(ac.r)]);
        else if (!ac.r) ekle("2 numaralı pin doğrudan GND'ye bağlı: butona basınca kısa devre olur. Arada 10kΩ direnç olmalı.", ["U:D2"]); }
    }
    ledKontrol(N, ekle, L);
    return H_;
  }
  function ledKontrol(N, ekle, L, pin = "D12", on = "") {
    const pn = pin.slice(1);
    if (L) {
      const li = S.el.indexOf(L);
      if (N.ayni(L.a, L.k)) ekle(`${on}LED'in iki bacağı aynı sütunda (ya da aynı hatta): bacaklar içeriden birleşiyor, LED yanmaz. Bacakları yan yana iki farklı sütuna tak.`, [li]);
      else {
        const ileri = yol(N, "U:" + pin, L.a) && yol(N, L.k, "U:GND"), ters = yol(N, "U:" + pin, L.k) && yol(N, L.a, "U:GND");
        if (ters && !ileri) ekle(`${on}LED ters takılmış: uzun bacak (+) ${pn}. pin tarafına, kısa bacak (−) GND'ye gelmeli. LED'i silip doğru yönde yeniden tak.`, [li]);
        else {
          const y1 = yol(N, "U:" + pin, L.a), y2 = yol(N, L.k, "U:GND");
          if (!y2) ekle(`${on}LED'in kısa bacağı (−) GND'ye bağlı değil. Kısa bacağın sütunundan − hatta kablo tak.`, [L.k]);
          if (!y1) { const yanlis = pinleri(N, L.a).concat(direncler().filter((r) => N.ayni(r.a, L.a) || N.ayni(r.b, L.a)).flatMap((r) => pinleri(N, N.ayni(r.a, L.a) ? r.b : r.a))).filter((x) => /^D\d|^A\d/.test(x));
            ekle(yanlis.length ? `${on}LED tarafı Arduino'nun ${pinAd(yanlis[0])}ine gidiyor; ${pn} numaralı pine gitmeli.` : `${on}LED'in uzun bacağı (+) 220Ω direnç üzerinden Arduino'nun ${pn} numaralı pinine bağlı değil.`, [L.a, "U:" + pin]); }
          if (y1 && y2 && !y1.r && !y2.r) ekle(`${on}LED'e direnç takılmamış! Sanal devrede yanar ama gerçek LED bozulabilir. 220Ω direnci LED ile ${pn}. pin arasına koy.`, [li]);
          const rr = (y1 && y1.r) || (y2 && y2.r); if (rr && rr.deg !== "220Ω") ekle("LED'in direnci 220Ω olmalı (kırmızı-kırmızı-kahverengi). 10kΩ ile LED çok sönük yanar.", [S.el.indexOf(rr)]);
        }
      }
    }
  }

  // ---------- 9. hafta kontrolü: LDR gerilim bölücü + LED ----------
  function kontrol9() {
    const H_ = [], N = ag(false);
    const ekle = (m, v = []) => H_.push({ m, v });
    if (N.ayni("U:5V", "U:GND")) { ekle("⚠️ KISA DEVRE: 5V ile GND birbirine bağlı! Gerçek devrede Arduino zarar görür. Kırmızı (5V) ve siyah (GND) kablolarını kontrol et.", kabloIdx((e) => N.ayni(e.a, "U:5V"))); return H_; }
    if (!kartaDokunuyor(N, "5V")) ekle("Arduino'nun 5V pini breadboard'a bağlı değil. 5V'tan + (kırmızı çizgili) hatta bir kablo tak.", ["U:5V"]);
    if (!kartaDokunuyor(N, "GND1") && !kartaDokunuyor(N, "GND2") && !kartaDokunuyor(N, "GND3")) ekle("Arduino'nun GND pini breadboard'a bağlı değil. GND'den − (mavi çizgili) hatta bir kablo tak.", ["U:GND1"]);
    const D = elemanlar("ldr")[0], L = elemanlar("led")[0], eksik = [];
    if (!D) eksik.push("LDR"); if (!L) eksik.push("LED"); if (!direncler("220Ω").length) eksik.push("220Ω direnç"); if (!direncler("10kΩ").length) eksik.push("10kΩ direnç");
    if (eksik.length) ekle(`Malzeme kutusunda takılmamış parça var: ${eksik.join(", ")}.`);
    if (D) {
      const di = S.el.indexOf(D);
      if (N.ayni(D.a, D.b)) ekle("LDR'nin iki bacağı aynı sütunda (ya da aynı hatta): bacaklar içeriden birleşiyor, LDR devre dışı kalıyor. Bacakları iki farklı sütuna tak.", [di]);
      else {
        const a5 = N.ayni(D.a, "U:5V") ? D.a : N.ayni(D.b, "U:5V") ? D.b : null, aG = N.ayni(D.a, "U:GND") ? D.a : N.ayni(D.b, "U:GND") ? D.b : null;
        const aA = N.ayni(D.a, "U:A0") ? D.a : N.ayni(D.b, "U:A0") ? D.b : null, ters = aA && aG && !a5;
        if (!aA) { const obur = a5 === D.a ? D.b : D.a, yanlis = pinleri(N, obur).filter((x) => /^D\d|^A\d/.test(x));
          ekle(yanlis.length ? `LDR'nin bir bacağı Arduino'nun ${/^A/.test(yanlis[0]) ? yanlis[0] + " pinine" : pinAd(yanlis[0]) + "ine"} gidiyor; A0 pinine gitmeli (kartın altında, analog pinlerin ilki).` : "LDR'nin bir bacağının sütunu Arduino'nun A0 pinine bağlı değil. O sütundan A0'a kablo tak (kartın altında, analog pinler).", [obur, "U:A0"]); }
        if (ters) ekle("LDR ile 10kΩ direnç YER DEĞİŞTİRMİŞ: LDR GND'ye, 10kΩ 5V'a bağlı. Böyle olunca LED aydınlıkta yanar, karanlıkta söner. LDR 5V tarafında, 10kΩ GND tarafında olmalı.", [di]);
        else if (aG && !aA) ekle("LDR'nin bir bacağı GND'ye (− hat) bağlandı, bu YANLIŞ YER: LDR 5V ile A0 arasında durur. GND'ye giden parça 10kΩ dirençtir. Bu kabloyu 5V'a (+ hatta) taşı.", [aG]);
        else if (aA && !a5) ekle("LDR'nin öbür bacağı 5V'a bağlı değil. LDR'nin A0'a gitmeyen bacağının sütunundan + hatta kablo tak.", [aA === D.a ? D.b : D.a]);
        if (aA && !ters) { const g = yol(N, "U:A0", "U:GND");
          if (N.ayni("U:A0", "U:5V")) ekle("A0 doğrudan 5V'a bağlı: LDR arada değil, hep 1023 okunur.", ["U:A0"]);
          else if (!g) ekle("A0 pini GND'ye 10kΩ direnç üzerinden bağlı değil. A0'ın sütunundan 10kΩ direnci − hatta tak; yoksa A0 boşta kalır, okunan değer rastgele zıplar.", ["U:A0"]);
          else if (!g.r) ekle("A0 doğrudan GND'ye bağlı: hep 0 okunur, LED hiç sönmez. Arada 10kΩ direnç olmalı.", ["U:A0"]);
          else if (g.r.deg !== "10kΩ") ekle("A0 ile GND arasındaki direnç 10kΩ olmalı (kahverengi-siyah-turuncu). Şu an 220Ω takılı.", [S.el.indexOf(g.r)]); }
      }
    }
    direncler("10kΩ").forEach((r) => { if (N.ayni(r.a, "U:5V") || N.ayni(r.b, "U:5V")) ekle("10kΩ direnç 5V'a (+ hatta) bağlandı, bu YANLIŞ YER: 10kΩ direnç A0 ile GND (− hat) arasında olmalı. 5V'a LDR bağlanır.", [S.el.indexOf(r)]); });
    ledKontrol(N, ekle, L);
    return H_;
  }
  // ---------- 12. hafta kontrolü: 3 LED (12/11/10) + HC-SR04 (Trig 7, Echo 8) ----------
  const hcBac = (e) => [0, 1, 2, 3].map((i) => "a" + (e.c + i)); // VCC, Trig, Echo, GND
  const LED3 = [["kirmizi", "D12", "Kırmızı "], ["sari", "D11", "Sarı "], ["yesil", "D10", "Yeşil "]];
  const pinYeri = (x) => /^A/.test(x) ? x + " pinine" : pinAd(x) + "ine";
  function kontrol12() {
    const H_ = [], N = ag(false);
    const ekle = (m, v = []) => H_.push({ m, v });
    if (N.ayni("U:5V", "U:GND")) { ekle("⚠️ KISA DEVRE: 5V ile GND birbirine bağlı! Gerçek devrede Arduino zarar görür. Kırmızı (5V) ve siyah (GND) kablolarını kontrol et.", kabloIdx((e) => N.ayni(e.a, "U:5V"))); return H_; }
    if (!kartaDokunuyor(N, "5V")) ekle("Arduino'nun 5V pini breadboard'a bağlı değil. 5V'tan + (kırmızı çizgili) hatta bir kablo tak.", ["U:5V"]);
    if (!kartaDokunuyor(N, "GND1") && !kartaDokunuyor(N, "GND2") && !kartaDokunuyor(N, "GND3")) ekle("Arduino'nun GND pini breadboard'a bağlı değil. GND'den − (mavi çizgili) hatta bir kablo tak.", ["U:GND1"]);
    const Hc = elemanlar("hc")[0], eksik = [];
    LED3.forEach(([r, , on]) => { if (!S.el.some((e) => e.t === "led" && e.renk === r)) eksik.push(on.trim().toLocaleLowerCase("tr") + " LED"); });
    const nr = direncler("220Ω").length; if (nr < 3) eksik.push((3 - nr) + " tane 220Ω direnç"); if (!Hc) eksik.push("mesafe sensörü");
    if (eksik.length) ekle(`Malzeme kutusunda takılmamış parça var: ${eksik.join(", ")}.`);
    hcKontrol(N, ekle, Hc);
    LED3.forEach(([r, pin, on]) => ledKontrol(N, ekle, S.el.find((e) => e.t === "led" && e.renk === r), pin, on));
    return H_;
  }
  function hcKontrol(N, ekle, Hc) {
    if (!Hc) return;
    {
      const [v, tr, ec, g] = hcBac(Hc);
      if (N.ayni(v, "U:GND") && N.ayni(g, "U:5V")) ekle("Mesafe sensörünün VCC ve GND kabloları YER DEĞİŞTİRMİŞ: VCC (en soldaki bacak) 5V'a, GND (en sağdaki bacak) GND'ye gitmeli. Gerçek sensör böyle bozulabilir.", [v, g]);
      else {
        if (!N.ayni(v, "U:5V")) ekle(N.ayni(v, "U:GND") ? "Sensörün VCC bacağı GND'ye bağlandı, bu YANLIŞ YER: VCC 5V'a (+ hat) gitmeli." : "Mesafe sensörünün VCC bacağı (en soldaki) 5V'a bağlı değil. VCC'nin sütunundan + hatta kablo tak.", [v]);
        if (!N.ayni(g, "U:GND")) ekle(N.ayni(g, "U:5V") ? "Sensörün GND bacağı 5V'a bağlandı, bu YANLIŞ YER: GND − hatta gitmeli." : "Mesafe sensörünün GND bacağı (en sağdaki) GND'ye bağlı değil. GND'nin sütunundan − hatta kablo tak.", [g]);
      }
      if (N.ayni(tr, "U:D8") && N.ayni(ec, "U:D7")) ekle("Trig ile Echo kabloları YER DEĞİŞTİRMİŞ: Trig 7 numaralı pine, Echo 8 numaralı pine gitmeli.", [tr, ec]);
      else [[tr, "D7", "Trig"], [ec, "D8", "Echo"]].forEach(([b, pin, ad]) => { if (N.ayni(b, "U:" + pin)) return;
        const y = pinleri(N, b).filter((x) => /^D\d|^A\d/.test(x));
        ekle(N.ayni(b, "U:5V") || N.ayni(b, "U:GND") ? `Sensörün ${ad} bacağı ${N.ayni(b, "U:5V") ? "5V'a" : "GND'ye"} bağlandı, bu YANLIŞ YER: ${ad} ${pin.slice(1)} numaralı pine gitmeli.` : y.length ? `Sensörün ${ad} bacağı Arduino'nun ${pinYeri(y[0])} gidiyor; ${pin.slice(1)} numaralı pine gitmeli.` : `Sensörün ${ad} bacağı Arduino'nun ${pin.slice(1)} numaralı pinine bağlı değil. ${ad} sütunundan ${pin.slice(1)}. pine kablo tak.`, [b, "U:" + pin]); });
    }
  }
  // ---------- 13. hafta: park sensörü (HC-SR04 + 3 bacaklı buzzer modülü D6 + LED D12) ----------
  const bzBac = (e) => [0, 1, 2].map((i) => "a" + (e.c + i)); // S, +, −
  function bzKontrol(N, ekle, Bz) {
    if (!Bz) return;
    const [sg, ar, ey] = bzBac(Bz);
    if (N.ayni(ar, "U:GND") && N.ayni(ey, "U:5V")) ekle("Buzzer modülünün + ve − kabloları YER DEĞİŞTİRMİŞ: ortadaki + bacağı 5V'a, − bacağı GND'ye gitmeli.", [ar, ey]);
    else {
      if (!N.ayni(ar, "U:5V")) ekle(N.ayni(ar, "U:GND") ? "Buzzer modülünün + bacağı (ortadaki) GND'ye bağlandı, bu YANLIŞ YER: + bacağı 5V'a (+ hat) gitmeli." : "Buzzer modülünün + bacağı (ortadaki) 5V'a bağlı değil. O sütundan + hatta kablo tak.", [ar]);
      if (!N.ayni(ey, "U:GND")) ekle(N.ayni(ey, "U:5V") ? "Buzzer modülünün − bacağı 5V'a bağlandı, bu YANLIŞ YER: − bacağı GND'ye (− hat) gitmeli." : "Buzzer modülünün − bacağı (en sağdaki) GND'ye bağlı değil. O sütundan − hatta kablo tak.", [ey]);
    }
    if (!N.ayni(sg, "U:D6")) { const y = pinleri(N, sg).filter((x) => /^D\d|^A\d/.test(x));
      ekle(N.ayni(sg, "U:5V") || N.ayni(sg, "U:GND") ? `Buzzer modülünün S bacağı ${N.ayni(sg, "U:5V") ? "5V'a" : "GND'ye"} bağlandı, bu YANLIŞ YER: S bacağı 6 numaralı pine gitmeli.` : y.length ? `Buzzer modülünün S bacağı Arduino'nun ${pinYeri(y[0])} gidiyor; 6 numaralı pine gitmeli.` : "Buzzer modülünün S bacağı (en soldaki) Arduino'nun 6 numaralı pinine bağlı değil. S sütunundan 6. pine kablo tak.", [sg, "U:D6"]); }
  }
  function kontrol13() {
    const H_ = [], N = ag(false);
    const ekle = (m, v = []) => H_.push({ m, v });
    if (N.ayni("U:5V", "U:GND")) { ekle("⚠️ KISA DEVRE: 5V ile GND birbirine bağlı! Gerçek devrede Arduino zarar görür. Kırmızı (5V) ve siyah (GND) kablolarını kontrol et.", kabloIdx((e) => N.ayni(e.a, "U:5V"))); return H_; }
    if (!kartaDokunuyor(N, "5V")) ekle("Arduino'nun 5V pini breadboard'a bağlı değil. 5V'tan + (kırmızı çizgili) hatta bir kablo tak.", ["U:5V"]);
    if (!kartaDokunuyor(N, "GND1") && !kartaDokunuyor(N, "GND2") && !kartaDokunuyor(N, "GND3")) ekle("Arduino'nun GND pini breadboard'a bağlı değil. GND'den − (mavi çizgili) hatta bir kablo tak.", ["U:GND1"]);
    const Hc = elemanlar("hc")[0], Bz = elemanlar("bzm")[0], L = elemanlar("led")[0], eksik = [];
    if (!Hc) eksik.push("mesafe sensörü"); if (!Bz) eksik.push("buzzer modülü"); if (!L) eksik.push("LED"); if (!direncler("220Ω").length) eksik.push("220Ω direnç");
    if (eksik.length) ekle(`Malzeme kutusunda takılmamış parça var: ${eksik.join(", ")}.`);
    hcKontrol(N, ekle, Hc); bzKontrol(N, ekle, Bz); ledKontrol(N, ekle, L);
    return H_;
  }
  // ---------- 14. hafta: dijital termometre (DHT11 modülü: + / DATA → D3 / −, LED D12) ----------
  const dhtBac = (e) => [0, 1, 2].map((i) => "a" + (e.c + i)); // +, DATA, −
  function dhtKontrol(N, ekle, D) {
    if (!D) return;
    const [ar, dt, ey] = dhtBac(D);
    if (N.ayni(ar, "U:GND") && N.ayni(ey, "U:5V")) ekle("Sıcaklık sensörünün + ve − kabloları YER DEĞİŞTİRMİŞ: + bacağı (en soldaki) 5V'a, − bacağı (en sağdaki) GND'ye gitmeli. Gerçek sensör böyle ısınıp bozulabilir.", [ar, ey]);
    else {
      if (!N.ayni(ar, "U:5V")) ekle(N.ayni(ar, "U:GND") ? "Sıcaklık sensörünün + bacağı GND'ye bağlandı, bu YANLIŞ YER: + bacağı 5V'a (+ hat) gitmeli." : "Sıcaklık sensörünün + bacağı (en soldaki) 5V'a bağlı değil. O sütundan + hatta kablo tak.", [ar]);
      if (!N.ayni(ey, "U:GND")) ekle(N.ayni(ey, "U:5V") ? "Sıcaklık sensörünün − bacağı 5V'a bağlandı, bu YANLIŞ YER: − bacağı GND'ye (− hat) gitmeli." : "Sıcaklık sensörünün − bacağı (en sağdaki) GND'ye bağlı değil. O sütundan − hatta kablo tak.", [ey]);
    }
    if (!N.ayni(dt, "U:D3")) { const y = pinleri(N, dt).filter((x) => /^D\d|^A\d/.test(x));
      ekle(N.ayni(dt, "U:5V") || N.ayni(dt, "U:GND") ? `Sıcaklık sensörünün DATA bacağı ${N.ayni(dt, "U:5V") ? "5V'a" : "GND'ye"} bağlandı, bu YANLIŞ YER: DATA 3 numaralı pine gitmeli.` : y.length ? `Sıcaklık sensörünün DATA bacağı Arduino'nun ${pinYeri(y[0])} gidiyor; 3 numaralı pine gitmeli.` : "Sıcaklık sensörünün DATA bacağı (ortadaki) Arduino'nun 3 numaralı pinine bağlı değil. DATA sütunundan 3. pine kablo tak.", [dt, "U:D3"]); }
  }
  function kontrol14() {
    const H_ = [], N = ag(false);
    const ekle = (m, v = []) => H_.push({ m, v });
    if (N.ayni("U:5V", "U:GND")) { ekle("⚠️ KISA DEVRE: 5V ile GND birbirine bağlı! Gerçek devrede Arduino zarar görür. Kırmızı (5V) ve siyah (GND) kablolarını kontrol et.", kabloIdx((e) => N.ayni(e.a, "U:5V"))); return H_; }
    if (!kartaDokunuyor(N, "5V")) ekle("Arduino'nun 5V pini breadboard'a bağlı değil. 5V'tan + (kırmızı çizgili) hatta bir kablo tak.", ["U:5V"]);
    if (!kartaDokunuyor(N, "GND1") && !kartaDokunuyor(N, "GND2") && !kartaDokunuyor(N, "GND3")) ekle("Arduino'nun GND pini breadboard'a bağlı değil. GND'den − (mavi çizgili) hatta bir kablo tak.", ["U:GND1"]);
    const D = elemanlar("dht")[0], L = elemanlar("led")[0], eksik = [];
    if (!D) eksik.push("sıcaklık sensörü (DHT11)"); if (!L) eksik.push("LED"); if (!direncler("220Ω").length) eksik.push("220Ω direnç");
    if (eksik.length) ekle(`Malzeme kutusunda takılmamış parça var: ${eksik.join(", ")}.`);
    dhtKontrol(N, ekle, D); ledKontrol(N, ekle, L);
    return H_;
  }
  function dhtOku() { // sensör doğru bağlıysa {t, n}, değilse null (okunamadı)
    const D = elemanlar("dht")[0]; if (!D) return null;
    const N = ag(false), [ar, dt, ey] = dhtBac(D);
    if (!(N.ayni(ar, "U:5V") && N.ayni(ey, "U:GND") && N.ayni(dt, "U:D3"))) return null;
    return { t: S.sicaklik, n: Math.round(55 - (S.sicaklik - 20) * .8 + (Math.random() * 2 - 1)) };
  }
  const buzzerOtuyor = (cik) => { const Bz = elemanlar("bzm")[0]; if (!Bz) return false; const N = ag(false), [sg, ar, ey] = bzBac(Bz);
    return N.ayni(ar, "U:5V") && N.ayni(ey, "U:GND") && N.ayni(sg, "U:D6") && cik.D6 === 1; };
  // gerçek bip sesi (Web Audio): "Kodu yükle" dokunuşuyla açılır
  let SES = null;
  function sesAc() { try { if (!SES) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ac = new C(), o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = 2300; g.gain.value = 0; o.connect(g); g.connect(ac.destination); o.start(); SES = { ac, g }; } if (SES.ac.state === "suspended") SES.ac.resume(); } catch (e) { SES = null; } }
  function sesYap(acik) { if (!SES) return; const v = acik && S.sesAcik !== false ? .06 : 0; if (SES.v !== v) { SES.g.gain.setTargetAtTime(v, SES.ac.currentTime, .005); SES.v = v; } }
  function mesafeOku() { // sensör doğru bağlıysa sürgüdeki mesafe, değilse yankı yok (999)
    const Hc = elemanlar("hc")[0]; if (!Hc) return 999;
    const N = ag(false), [v, tr, ec, g] = hcBac(Hc);
    return N.ayni(v, "U:5V") && N.ayni(g, "U:GND") && N.ayni(tr, "U:D7") && N.ayni(ec, "U:D8") ? S.mesafe : 999;
  }
  // analog pinin değeri: 5V ile GND arasındaki iki parçanın (LDR / direnç) bölücüsünden
  function analogOku(pin) {
    const N = ag(false), P_ = "U:" + pin, k = N.kok(P_);
    if (N.ayni(P_, "U:5V")) return 1023; if (N.ayni(P_, "U:GND")) return 0;
    const rLdr = 1000 * Math.pow(100, 1 - S.isik / 100);
    const parca = S.el.filter((e) => e.t === "r" || e.t === "ldr"), ohm = (e) => e.t === "ldr" ? rLdr : e.deg === "10kΩ" ? 10000 : 220;
    const bul = (hedef) => { const kh = N.kok(hedef); for (const e of parca) { const ka = N.kok(e.a), kb = N.kok(e.b); if ((ka === k && kb === kh) || (kb === k && ka === kh)) return ohm(e); } return null; };
    const ust = bul("U:5V"), alt = bul("U:GND");
    if (ust == null && alt == null) return Math.floor(300 + Math.random() * 400);
    if (ust == null) return Math.floor(Math.random() * 30); if (alt == null) return 1000 + Math.floor(Math.random() * 23);
    return Math.max(0, Math.min(1023, Math.round(1023 * alt / (ust + alt) + (Math.random() * 6 - 3))));
  }
  const kabloIdx = (f) => S.el.map((e, i) => e.t === "kablo" && f(e) ? i : -1).filter((i) => i >= 0);
  const butonIdx = () => S.el.map((e, i) => e.t === "buton" ? i : -1).filter((i) => i >= 0);

  // ---------- benzetim: kod çalışır, pin seviyeleri devreden okunur ----------
  function pinOku(pin) { // 1, 0 ya da null (boşta, kararsız)
    const N = ag(S.basili);
    if (N.ayni("U:" + pin, "U:5V")) return 1;
    const g = yol(N, "U:" + pin, "U:GND"); if (g) return 0;
    if (yol(N, "U:" + pin, "U:5V")) return 1;
    return null;
  }
  function ledler(cikis) { // çıkış pinleri: {D12: 1}
    const N = ag(S.basili), yanan = {};
    elemanlar("led").forEach((L) => { const i = S.el.indexOf(L); if (N.ayni(L.a, L.k)) return;
      const yuksek = Object.keys(cikis).filter((p) => cikis[p] === 1).some((p) => yol(N, "U:" + p, L.a)) || yol(N, "U:5V", L.a);
      yanan[i] = !!(yuksek && yol(N, L.k, "U:GND")); });
    return yanan;
  }
  let dongu = null, seriSay = 0;
  function calistir() {
    const cik = {};
    const G = { oku: pinOku, analog: analogOku, mesafe: mesafeOku, dht: dhtOku, durum: S, hemen: (t) => seriYaz(String(t)), yaz: (p, v) => { cik[p] = v === null ? (Math.random() < .5 ? 1 : 0) : v; }, seri: (v) => { if (++seriSay % (HD.mesafe ? 12 : 4) === 0) seriYaz(String(v)); } };
    HD.calis(G);
    S.led = ledler(cik);
    if (HD.buzzer) { S.otuyor = buzzerOtuyor(cik); sesYap(S.otuyor); }
    ciz();
    if (HD.isik) { const v = analogOku("A0"); $("#isikDeger").textContent = `A0 = ${v} → ${v < 300 ? "karanlık: LED yanmalı" : "aydınlık: LED sönük kalmalı"}`; }
    if (HD.sicaklik) { const o = S.olcum, g = S.gor14 || {};
      $("#sicDeger").innerHTML = `Sensörün son ölçümü: <b>${o ? o.t.toFixed(1) + " °C · nem %" + o.n : S.dhtT ? "okunamadı (bağlantıyı kontrol et)" : "-"}</b> · LED: <b>${o && o.t > 26 ? "💡 yanmalı (26°C'nin üstü)" : "sönük kalmalı"}</b><br><small>Denediklerin: ${g.serin ? "✅" : "⬜"} serin (LED sönük) · ${g.sicak ? "✅" : "⬜"} sıcak (LED yanık)</small>`; }
    if (HD.buzzer) { const cm = mesafeOku(), D = { uzak: "🔇 susuyor (50 cm'den uzak)", bip: "🔔 bip bip (yaklaştıkça sıklaşır)", yakin: "🔊 sürekli ötüyor + LED (5 cm'den yakın)" }, g = S.gor13 || {};
      $("#mesafeDeger").innerHTML = `Sensör: <b>${cm === 999 ? "yankı yok (bağlantıyı kontrol et)" : cm + " cm"}</b> · Kod: <b>${D[S.durum13] || "-"}</b><br><small>Denediklerin: ${g.uzak ? "✅" : "⬜"} uzak · ${g.bip ? "✅" : "⬜"} bip bip · ${g.yakin ? "✅" : "⬜"} çok yakın</small>`; }
    else if (HD.mesafe) { const cm = mesafeOku(), kal = S.faz === "sari" ? 3 - (Date.now() - S.t0) / 1000 : S.faz === "kirmizi" ? 10 - (Date.now() - S.t0) / 1000 : 0, AD = { yesil: "🟢 YEŞİL", sari: "🟡 SARI", kirmizi: "🔴 KIRMIZI" };
      $("#mesafeDeger").innerHTML = `Sensör: <b>${cm === 999 ? "yankı yok (bağlantıyı kontrol et)" : cm + " cm"}</b> · Kodun yaktığı: <b>${AD[S.faz] || "-"}</b>${kal > 0 ? ` (${Math.ceil(kal)} sn kaldı)` : ""}${S.faz === "yesil" && S.elBekle ? " · elini çekince yeni yaya beklenir" : ""}`; }
    const yanik = Object.values(S.led).some(Boolean);
    if (HD.tamam) { if (S.hatasiz && !S.bitti && HD.tamam(S, yanik)) { S.bitti = true; bitir(); } return; }
    if (S.hatasiz && S.basili && yanik) S.gordu = true;
    if (S.hatasiz && S.gordu && !S.basili && !yanik && !S.bitti) { S.bitti = true; bitir(); }
  }
  function seriYaz(t) { const s = $("#seri"); s.textContent = (s.textContent + t + "\n").split("\n").slice(-40).join("\n"); s.scrollTop = 1e9; }

  // ---------- çizim ----------
  function ciz() {
    let s = `<rect width="${W}" height="${H}" fill="#fbfcfd"/>`;
    // Arduino
    s += `<rect x="40" y="20" width="560" height="280" rx="16" fill="#0f8a8d" stroke="#0b6b6d" stroke-width="3"/><rect x="8" y="70" width="70" height="66" rx="5" fill="#ced4da" stroke="#868e96" stroke-width="2"/><text x="43" y="108" text-anchor="middle" font-size="13" font-weight="700" fill="#495057">USB</text>`
      + `<rect x="12" y="200" width="56" height="62" rx="6" fill="#212529"/><text x="330" y="170" text-anchor="middle" font-size="40" font-weight="800" fill="#5fc4c6" opacity=".8">ARDUINO</text><text x="470" y="206" text-anchor="middle" font-size="26" font-weight="800" fill="#5fc4c6" opacity=".8">UNO</text>`
      + `<rect x="160" y="34" width="228" height="24" rx="3" fill="#1b1b1b"/><rect x="396" y="34" width="184" height="24" rx="3" fill="#1b1b1b"/><rect x="240" y="262" width="164" height="24" rx="3" fill="#1b1b1b"/><rect x="408" y="262" width="142" height="24" rx="3" fill="#1b1b1b"/>`;
    Object.entries(PIN).forEach(([id, p]) => { const dolu = S.el.some((e) => e.a === "U:" + id || e.b === "U:" + id);
      s += `<rect x="${p.x - 5}" y="${p.y - 5}" width="10" height="10" fill="${dolu ? "#fcc419" : "#555"}"/>`
        + `<text transform="translate(${p.x + 4},${p.ust ? 66 : 254}) rotate(-90)" text-anchor="${p.ust ? "end" : "start"}" font-size="${/^D[0-9]$|^D1[0-3]$/.test(id) ? 13 : 11}" font-weight="800" fill="#fff">${esc(p.e)}</text>`; });
    // malzeme kutusu
    s += kutu();
    // breadboard
    s += `<rect x="40" y="316" width="${X(NC) - 40 + 52}" height="456" rx="14" fill="#f1f3f5" stroke="#ced4da" stroke-width="2.5"/><rect x="40" y="${SAT.e + 16}" width="${X(NC) - 40 + 52}" height="24" fill="#dee2e6"/>`;
    [["ust-", "#1c7ed6", "−"], ["ust+", "#e03131", "+"], ["alt-", "#1c7ed6", "−"], ["alt+", "#e03131", "+"]].forEach(([r, c, i]) => { const y = RAY[r], ic = r === "ust+" || r === "alt-";
      s += `<line x1="${X(1) - 10}" y1="${y + (r.startsWith("ust") ? (r === "ust-" ? -13 : 13) : (r === "alt-" ? -13 : 13))}" x2="${X(NC) + 10}" y2="${y + (r.startsWith("ust") ? (r === "ust-" ? -13 : 13) : (r === "alt-" ? -13 : 13))}" stroke="${c}" stroke-width="2.5"/>`
        + `<text x="58" y="${y + 6}" text-anchor="middle" font-size="20" font-weight="800" fill="${c}">${i}</text>`; });
    s += `<text x="${X(NC) + 30}" y="${RAY["ust+"] + 5}" font-size="11" font-weight="700" fill="#e03131" text-anchor="middle">5V</text><text x="${X(NC) + 30}" y="${RAY["alt-"] + 5}" font-size="11" font-weight="700" fill="#1c7ed6" text-anchor="middle">GND</text>`;
    for (let c = 1; c <= NC; c++) { if (c === 1 || c % 5 === 0) s += `<text x="${X(c)}" y="${SAT.a - 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#495057">${c}</text><text x="${X(c)}" y="${SAT.j + 24}" text-anchor="middle" font-size="12" font-weight="700" fill="#495057">${c}</text>`; }
    Object.entries(SAT).forEach(([r, y]) => { s += `<text x="66" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="#495057">${r}</text>`; });
    const noktalar = [];
    for (let c = 1; c <= NC; c++) { Object.keys(SAT).forEach((r) => noktalar.push(r + c)); Object.keys(RAY).forEach((r) => noktalar.push(r + c)); }
    noktalar.forEach((p) => { const [x, y] = xy(p); s += `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="2" fill="#868e96"/>`; });
    // elemanlar
    S.el.forEach((e, i) => { s += `<g data-e="${i}" class="${S.vurgu.includes(i) ? "vurgu-hata" : ""}">${elemanCiz(e, i)}</g>`; });
    // ortam ışığı: oda kararınca sahne gölgelenir
    if (HD.isik && S.calisiyor && S.isik < 100) s += `<rect width="${W}" height="${H}" fill="#0b1026" opacity="${((100 - S.isik) / 100 * .55).toFixed(2)}" pointer-events="none"/><text x="${W - 20}" y="${H - 16}" text-anchor="end" font-size="40" pointer-events="none">${S.isik < 30 ? "🌙" : S.isik < 70 ? "⛅" : "☀️"}</text>`;
    // bekleyen ilk uç
    if (S.bekle) { const [x, y] = xy(S.bekle); s += `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#f08c00" stroke-width="4"/>`; }
    // hata vurguları (nokta)
    S.vurgu.filter((v) => typeof v === "string").forEach((p) => { const [x, y] = xy(p); s += `<circle class="vurgu-hata" cx="${x}" cy="${y}" r="16" fill="none" stroke="#d6336c" stroke-width="5"/>`; });
    // dokunma hedefleri (en üstte, görünmez)
    noktalar.concat(Object.keys(PIN).map((id) => "U:" + id)).forEach((p) => { const [x, y] = xy(p); s += `<circle data-p="${p}" cx="${x}" cy="${y}" r="${p.startsWith("U:") ? 10 : 13}" fill="transparent"/>`; });
    // buton kapağı benzetimde basılabilir: hedeflerin üstünde
    if (S.calisiyor) S.el.forEach((e, i) => { if (e.t === "buton") { const [x1, y1] = xy("d" + e.c), [x2, y2] = xy("g" + (e.c + 2)); s += `<circle data-bas="${i}" cx="${(x1 + x2) / 2}" cy="${(y1 + y2) / 2}" r="34" fill="transparent" style="cursor:pointer"/>`; } });
    $("#sahne").innerHTML = s;
  }
  function kutu() {
    const M = HD.malzeme, renkSay = (r) => S.el.filter((e) => e.t === "led" && e.renk === r).length;
    const takili = { buton: elemanlar("buton").length, ldr: elemanlar("ldr").length, led: elemanlar("led").length, ledK: renkSay("kirmizi"), ledS: renkSay("sari"), ledY: renkSay("yesil"), hc: elemanlar("hc").length, bzm: elemanlar("bzm").length, dht: elemanlar("dht").length, r220: direncler("220Ω").length, r10k: direncler("10kΩ").length };
    const kalan = {}; Object.keys(M).forEach((id) => { kalan[id] = M[id] - (takili[id] || 0); });
    let s = `<rect x="630" y="20" width="350" height="280" rx="14" fill="#fff" stroke="#ced4da" stroke-width="2"/><text x="805" y="46" text-anchor="middle" font-size="16" font-weight="800" fill="#212529">Malzeme kutusu · dokun, sonra tak</text>`;
    const sira = Object.keys(M), kucuk = sira.length > 4, w = kucuk ? 104 : 160;
    const YER = kucuk ? [[642, 60], [754, 60], [866, 60], [642, 178], [754, 178], [866, 178]] : [[645, 60], [812, 60], [645, 178], [812, 178]], yer = (id) => YER[sira.indexOf(id)];
    const kart = (id, ad, cizim) => { if (!M[id]) return ""; const [x, y] = yer(id), n = kalan[id], sec = S.mod === id, cx = x + w / 2, cy = y + 44;
      return `<g data-k="${id}" style="cursor:${n > 0 ? "pointer" : "default"}" opacity="${n > 0 ? 1 : .35}"><rect x="${x}" y="${y}" width="${w}" height="104" rx="10" fill="${sec ? "#e6fcf5" : "#f8f9fa"}" stroke="${sec ? "#0b7a55" : "#dee2e6"}" stroke-width="${sec ? 3 : 1.5}"/>${kucuk ? `<g transform="translate(${cx},${cy}) scale(.72) translate(${-cx},${-cy})">${cizim(cx, cy)}</g>` : cizim(cx, cy)}<text x="${cx}" y="${y + 94}" text-anchor="middle" font-size="${kucuk ? 11.5 : 13}" font-weight="700" fill="#212529">${ad} ${n > 0 ? "×" + n : "✓"}</text></g>`; };
    const ledSimge = (renk) => (x, y) => `<path d="M${x - 16} ${y + 6} V${y - 10} a16 16 0 0 1 32 0 V${y + 6} Z" fill="${renk}"/><line x1="${x - 7}" y1="${y + 6}" x2="${x - 7}" y2="${y + 34}" stroke="#adb5bd" stroke-width="3"/><line x1="${x + 7}" y1="${y + 6}" x2="${x + 7}" y2="${y + 24}" stroke="#adb5bd" stroke-width="3"/><text x="${x - 22}" y="${y + 30}" font-size="12" font-weight="800" fill="#c92a2a">+</text>`;
    s += kart("ldr", "LDR (ışık sensörü)", (x, y) => `<circle cx="${x}" cy="${y - 6}" r="20" fill="#f4e3b5" stroke="#8a6d3b" stroke-width="2"/><path d="M${x - 13} ${y - 13} h7 v7 h7 v7 h7" fill="none" stroke="#c0392b" stroke-width="2.6"/><line x1="${x - 7}" y1="${y + 14}" x2="${x - 7}" y2="${y + 34}" stroke="#adb5bd" stroke-width="3"/><line x1="${x + 7}" y1="${y + 14}" x2="${x + 7}" y2="${y + 34}" stroke="#adb5bd" stroke-width="3"/>`);
    s += kart("buton", "Buton (4 bacak)", (x, y) => `<rect x="${x - 26}" y="${y - 26}" width="52" height="52" rx="5" fill="#343a40"/><circle cx="${x}" cy="${y}" r="15" fill="#212529"/>` + [[-22, -30], [22, -30], [-22, 30], [22, 30]].map(([a, b]) => `<rect x="${x + a - 3}" y="${y + b - 5}" width="6" height="10" fill="#adb5bd"/>`).join(""));
    s += kart("led", "Kırmızı LED", ledSimge("#e03131"));
    s += kart("ledK", "Kırmızı LED", ledSimge(LRENK.kirmizi.ac)) + kart("ledS", "Sarı LED", ledSimge(LRENK.sari.ac)) + kart("ledY", "Yeşil LED", ledSimge(LRENK.yesil.ac));
    s += kart("hc", "Mesafe sensörü", (x, y) => `<rect x="${x - 52}" y="${y - 26}" width="104" height="46" rx="5" fill="#1971c2" stroke="#0b4f8a" stroke-width="2"/><circle cx="${x - 26}" cy="${y - 3}" r="17" fill="#dee2e6" stroke="#495057" stroke-width="3"/><circle cx="${x + 26}" cy="${y - 3}" r="17" fill="#dee2e6" stroke="#495057" stroke-width="3"/>` + [-21, -7, 7, 21].map((a) => `<line x1="${x + a}" y1="${y + 20}" x2="${x + a}" y2="${y + 36}" stroke="#adb5bd" stroke-width="3"/>`).join(""));
    s += kart("bzm", "Buzzer modülü", (x, y) => `<rect x="${x - 38}" y="${y - 30}" width="76" height="58" rx="5" fill="#1b1b1b"/><circle cx="${x}" cy="${y - 4}" r="26" fill="#0b0b0b" stroke="#000" stroke-width="2"/><circle cx="${x}" cy="${y - 4}" r="17" fill="#f1f3f5"/>` + [-14, 0, 14].map((a) => `<line x1="${x + a}" y1="${y + 28}" x2="${x + a}" y2="${y + 40}" stroke="#adb5bd" stroke-width="3"/>`).join(""));
    s += kart("dht", "Sıcaklık sensörü", (x, y) => `<rect x="${x - 36}" y="${y - 32}" width="72" height="62" rx="5" fill="#2f9e44"/><rect x="${x - 22}" y="${y - 30}" width="44" height="50" rx="4" fill="#74c0fc" stroke="#1971c2" stroke-width="2"/>` + [0, 1, 2, 3].map((i) => `<line x1="${x - 17}" y1="${y - 22 + i * 11}" x2="${x + 17}" y2="${y - 22 + i * 11}" stroke="#1971c2" stroke-width="2"/>`).join("") + [-14, 0, 14].map((a) => `<line x1="${x + a}" y1="${y + 30}" x2="${x + a}" y2="${y + 40}" stroke="#adb5bd" stroke-width="3"/>`).join(""));
    s += kart("r220", "220Ω direnç", (x, y) => dirSimge(x, y, "220Ω"));
    s += kart("r10k", "10kΩ direnç", (x, y) => dirSimge(x, y, "10kΩ"));
    return s;
  }
  const LRENK = { kirmizi: { ac: "#e03131", yan: "#ff3b3b", son: "#c92a2a", ha: "#ff8787", hb: "#ffc9c9", yazi: "#c92a2a" }, sari: { ac: "#fab005", yan: "#ffe066", son: "#c99a06", ha: "#ffe066", hb: "#fff3bf", yazi: "#a87b00" }, yesil: { ac: "#2f9e44", yan: "#69db7c", son: "#2b8a3e", ha: "#8ce99a", hb: "#d3f9d8", yazi: "#2b8a3e" } };
  const BANT = { "220Ω": ["#e03131", "#e03131", "#8d5524"], "10kΩ": ["#8d5524", "#212529", "#fd7e14"] };
  const dirSimge = (x, y, d) => `<line x1="${x - 50}" y1="${y}" x2="${x + 50}" y2="${y}" stroke="#adb5bd" stroke-width="3"/><rect x="${x - 24}" y="${y - 10}" width="48" height="20" rx="8" fill="#e9d8a6" stroke="#8a6d3b" stroke-width="1.5"/>` + BANT[d].map((c, i) => `<rect x="${x - 15 + i * 10}" y="${y - 10}" width="5" height="20" fill="${c}"/>`).join("");
  function elemanCiz(e, i) {
    if (e.t === "kablo") { const [x1, y1] = xy(e.a), [x2, y2] = xy(e.b), d = Math.hypot(x2 - x1, y2 - y1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.min(60, d * .25);
      const path = `M${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`, c = RENKLER[e.renk];
      return `<path d="${path}" fill="none" stroke="#1b1b1b" stroke-width="9" stroke-linecap="round"/><path d="${path}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="5" fill="${c}" stroke="#1b1b1b" stroke-width="2"/><circle cx="${x2}" cy="${y2}" r="5" fill="${c}" stroke="#1b1b1b" stroke-width="2"/>`; }
    if (e.t === "r") { const [x1, y1] = xy(e.a), [x2, y2] = xy(e.b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9aa1a8" stroke-width="3.5"/><g transform="translate(${mx},${my}) rotate(${ang})"><rect x="-20" y="-9" width="40" height="18" rx="7" fill="#e9d8a6" stroke="#8a6d3b" stroke-width="1.5"/>${BANT[e.deg].map((c, k) => `<rect x="${-13 + k * 9}" y="-9" width="5" height="18" fill="${c}"/>`).join("")}</g><circle cx="${x1}" cy="${y1}" r="4" fill="#495057"/><circle cx="${x2}" cy="${y2}" r="4" fill="#495057"/><text x="${mx}" y="${my + 24}" text-anchor="middle" font-size="11" font-weight="700" fill="#5c3d0c">${e.deg}</text>`; }
    if (e.t === "led") { const [xa, ya] = xy(e.a), [xk, yk] = xy(e.k), mx = (xa + xk) / 2, ust = Math.min(ya, yk) - 34, yan = S.led[i], R = LRENK[e.renk] || LRENK.kirmizi;
      return (yan ? `<circle cx="${mx}" cy="${ust}" r="46" fill="${R.ha}" opacity=".45"/><circle cx="${mx}" cy="${ust}" r="30" fill="${R.hb}" opacity=".7"/>` : "")
        + `<path d="M${xa} ${ya} L${mx - 6} ${ust + 14}" stroke="#adb5bd" stroke-width="3.5"/><path d="M${xk} ${yk} L${mx + 6} ${ust + 14}" stroke="#adb5bd" stroke-width="3.5"/>`
        + `<circle cx="${mx}" cy="${ust}" r="17" fill="${yan ? R.yan : R.son}" stroke="rgba(0,0,0,.45)" stroke-width="2" opacity="${yan || !S.calisiyor ? 1 : .55}"/><circle cx="${mx - 5}" cy="${ust - 6}" r="5" fill="#fff" opacity="${yan ? .95 : .5}"/>`
        + `<circle cx="${xa}" cy="${ya}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/><circle cx="${xk}" cy="${yk}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/><text x="${xa}" y="${ya + 22}" text-anchor="middle" font-size="13" font-weight="800" fill="${R.yazi}">+</text>`; }
    if (e.t === "bzm") { const bx = bzBac(e).map((p) => xy(p)), x0 = bx[0][0] - 26, x1 = bx[2][0] + 26, y = bx[0][1], cx = (x0 + x1) / 2, on = S.calisiyor && S.otuyor;
      return `<rect x="${x0}" y="${y - 92}" width="${x1 - x0}" height="70" rx="6" fill="#1b1b1b" stroke="#000" stroke-width="2" opacity=".97"/>`
        + `<circle cx="${cx}" cy="${y - 60}" r="30" fill="#0b0b0b" stroke="${on ? "#fab005" : "#000"}" stroke-width="${on ? 4 : 2}"/><circle cx="${cx}" cy="${y - 60}" r="20" fill="#f1f3f5"/><text x="${cx}" y="${y - 57}" text-anchor="middle" font-size="7" font-weight="700" fill="#495057">BUZZER</text>`
        + (on ? [36, 46, 56].map((r) => `<path d="M${cx + r * .7} ${y - 60 - r * .7} a${r} ${r} 0 0 1 0 ${r * 1.4}" fill="none" stroke="#fab005" stroke-width="3" opacity=".9"/>`).join("") + `<text x="${cx + 34}" y="${y - 74}" font-size="20">🔊</text>` : "")
        + bx.map(([x], k) => `<line x1="${x}" y1="${y - 22}" x2="${x}" y2="${y}" stroke="#adb5bd" stroke-width="3.5"/><text x="${x}" y="${y - 26}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${["S", "+", "−"][k]}</text><circle cx="${x}" cy="${y}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/>`).join(""); }
    if (e.t === "dht") { const bx = dhtBac(e).map((p) => xy(p)), x0 = bx[0][0] - 26, x1 = bx[2][0] + 26, y = bx[0][1], cx = (x0 + x1) / 2, sic = S.sicaklik;
      return `<rect x="${x0}" y="${y - 96}" width="${x1 - x0}" height="74" rx="5" fill="#2f9e44" stroke="#1b6e2e" stroke-width="2" opacity=".97"/><rect x="${cx - 24}" y="${y - 92}" width="48" height="56" rx="4" fill="#74c0fc" stroke="#1971c2" stroke-width="2"/>`
        + [0, 1, 2, 3].map((k) => `<line x1="${cx - 18}" y1="${y - 82 + k * 12}" x2="${cx + 18}" y2="${y - 82 + k * 12}" stroke="#1971c2" stroke-width="2"/>`).join("") + `<text x="${cx}" y="${y - 30}" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">DHT11</text>`
        + bx.map(([x], k) => `<line x1="${x}" y1="${y - 22}" x2="${x}" y2="${y}" stroke="#adb5bd" stroke-width="3.5"/><text x="${x}" y="${y - 8}" text-anchor="middle" font-size="${k === 1 ? 7.5 : 11}" font-weight="800" fill="#1b6e2e" transform="translate(${k === 1 ? 0 : 0},0)">${["+", "", "−"][k]}</text><circle cx="${x}" cy="${y}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/>`).join("")
        + `<text x="${bx[1][0]}" y="${y + 20}" text-anchor="middle" font-size="9" font-weight="800" fill="#1b6e2e">DATA</text>`
        + (S.calisiyor ? `<text x="${x1 + 6}" y="${y - 52}" font-size="26">${sic > 26 ? "🔥" : sic < 15 ? "❄️" : "🌡️"}</text><text x="${x1 + 8}" y="${y - 28}" font-size="13" font-weight="800" fill="${sic > 26 ? "#e03131" : "#1971c2"}">${sic}°C</text>` : ""); }
    if (e.t === "hc") { const bx = hcBac(e).map((p) => xy(p)), x0 = bx[0][0] - 34, x1 = bx[3][0] + 34, y = bx[0][1], cx = (x0 + x1) / 2;
      return `<rect x="${x0}" y="${y - 84}" width="${x1 - x0}" height="62" rx="6" fill="#1971c2" stroke="#0b4f8a" stroke-width="2.5" opacity=".96"/>`
        + `<circle cx="${cx - 40}" cy="${y - 56}" r="22" fill="#dee2e6" stroke="#495057" stroke-width="4"/><circle cx="${cx + 40}" cy="${y - 56}" r="22" fill="#dee2e6" stroke="#495057" stroke-width="4"/><circle cx="${cx - 40}" cy="${y - 56}" r="9" fill="#868e96"/><circle cx="${cx + 40}" cy="${y - 56}" r="9" fill="#868e96"/>`
        + `<text x="${cx}" y="${y - 70}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">HC-SR04</text>`
        + bx.map(([x], k) => `<line x1="${x}" y1="${y - 22}" x2="${x}" y2="${y}" stroke="#adb5bd" stroke-width="3.5"/><text x="${x}" y="${y - 26}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff">${["VCC", "TRIG", "ECHO", "GND"][k]}</text><circle cx="${x}" cy="${y}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/>`).join("")
        + (S.calisiyor ? `<text x="${x1 + 8}" y="${y - 50}" font-size="${S.mesafe <= 5 ? 34 : 24}" opacity="${S.mesafe <= 5 ? 1 : .55}">✋</text><text x="${x1 + 10}" y="${y - 24}" font-size="12" font-weight="800" fill="#1971c2">${S.mesafe} cm</text>` : ""); }
    if (e.t === "ldr") { const [x1, y1] = xy(e.a), [x2, y2] = xy(e.b), mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 30;
      return `<path d="M${x1} ${y1} L${mx - 6} ${my + 10}" stroke="#adb5bd" stroke-width="3.5"/><path d="M${x2} ${y2} L${mx + 6} ${my + 10}" stroke="#adb5bd" stroke-width="3.5"/>`
        + `<circle cx="${mx}" cy="${my}" r="17" fill="#f4e3b5" stroke="#8a6d3b" stroke-width="2"/><path d="M${mx - 11} ${my - 6} h6 v6 h6 v6 h6" fill="none" stroke="#c0392b" stroke-width="2.4"/>`
        + `<circle cx="${x1}" cy="${y1}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/><circle cx="${x2}" cy="${y2}" r="5" fill="#ced4da" stroke="#212529" stroke-width="2"/><text x="${mx}" y="${my - 24}" text-anchor="middle" font-size="12" font-weight="800" fill="#7a5a12">LDR</text>`; }
    if (e.t === "buton") { const x0 = X(e.c) - 16, x1 = X(e.c + 2) + 16, y0 = SAT.d - 16, y1 = SAT.g + 16, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, b = S.basili && S.calisiyor;
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="6" fill="#343a40" stroke="#111" stroke-width="2"/><circle cx="${mx}" cy="${my}" r="${b ? 20 : 24}" fill="${b ? "#000" : "#212529"}" stroke="#000" stroke-width="2"/>`
        + (S.calisiyor ? `<text x="${mx}" y="${my + 5}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">BAS</text>` : "")
        + [["d", e.c], ["d", e.c + 2], ["g", e.c], ["g", e.c + 2]].map(([r, c]) => `<circle cx="${X(c)}" cy="${SAT[r]}" r="5.5" fill="#ced4da" stroke="#212529" stroke-width="2"/>`).join(""); }
    return "";
  }

  // ---------- etkileşim ----------
  const dolu = (p) => S.el.some((e) => e.a === p || e.b === p || e.k === p || (e.t === "buton" && ["d" + e.c, "d" + (e.c + 2), "g" + e.c, "g" + (e.c + 2)].includes(p)) || (e.t === "hc" && hcBac(e).includes(p)) || (e.t === "bzm" && bzBac(e).includes(p)) || (e.t === "dht" && dhtBac(e).includes(p)));
  const IPUCU = {
    kablo: "Kablo: önce bir uca (delik ya da Arduino pini), sonra öbür uca dokun.",
    buton: "Buton: oluğun üstüne oturur. Butonun sol üst bacağının gireceği sütundaki herhangi bir deliğe dokun.",
    led: "LED: önce UZUN bacağın (+) gireceği deliğe, sonra kısa bacağın (−) gireceği yandaki deliğe dokun.",
    ldr: "LDR: iki bacağının gireceği iki deliğe sırayla dokun (yan yana ya da bir delik arayla).",
    r220: "220Ω direnç: iki bacağının gireceği iki deliğe sırayla dokun.", r10k: "10kΩ direnç: iki bacağının gireceği iki deliğe sırayla dokun.",
    ledK: "Kırmızı LED: önce UZUN bacağın (+) gireceği deliğe, sonra kısa bacağın (−) gireceği yandaki deliğe dokun.", ledS: "Sarı LED: önce UZUN bacağın (+) gireceği deliğe, sonra kısa bacağın (−) gireceği yandaki deliğe dokun.", ledY: "Yeşil LED: önce UZUN bacağın (+) gireceği deliğe, sonra kısa bacağın (−) gireceği yandaki deliğe dokun.",
    hc: "Mesafe sensörü: en üst sıraya (a) takılır. VCC bacağının (en soldaki) gireceği sütundaki bir deliğe dokun; 4 bacak yan yana yerleşir.",
    bzm: "Buzzer modülü: en üst sıraya (a) takılır. S bacağının (en soldaki) gireceği sütundaki bir deliğe dokun; 3 bacak yan yana yerleşir: S, +, −.",
    dht: "Sıcaklık sensörü: en üst sıraya (a) takılır. + bacağının (en soldaki) gireceği sütundaki bir deliğe dokun; 3 bacak yan yana yerleşir: +, DATA, −.",
    sil: "Silgi: silmek istediğin kabloya ya da parçaya dokun."
  };
  function modSec(m) { if (S.calisiyor) return toast("Önce ⏹ Durdur'a bas, sonra devreyi düzenle."); S.mod = m; S.bekle = null; $("#ipucu").classList.remove("ipucu-hata"); $("#ipucu").textContent = IPUCU[m] || ""; arac(); ciz(); }
  function ekle(e) { S.el.push(e); S.vurgu = []; kaydet(); S.bekle = null; if (e.t !== "kablo") modSec("kablo"); else ciz(); sonucTemizle(); anlikDenetim(); }
  // Anlık uyarı: kesin yanlışlar (kısa devre, yanlış pin, ters LED, yer değiştiren parça, yanlış direnç…) takıldığı anda söylenir.
  // "Henüz bağlanmadı" gibi eksikler söylenmez; onlar Kodu yükle'de çıkar.
  const KESIN = /YANLIŞ YER|KISA DEVRE|AYNI tarafında|gidiyor;|Ω olmalı|doğrudan|aynı sütunda|ters takılmış|direnç takılmamış|YER DEĞİŞTİRMİŞ/;
  const kesinler = () => HD.kontrol().filter((h) => KESIN.test(h.m));
  function anlikDenetim() {
    const H_ = kesinler(), yeni = H_.filter((h) => !(S.kesin || []).includes(h.m));
    S.kesin = H_.map((h) => h.m);
    if (!yeni.length) { $("#ipucu").classList.remove("ipucu-hata"); return; }
    S.uyari = (S.uyari || 0) + 1; S.vurgu = yeni[0].v; ciz();
    const ip = $("#ipucu"); ip.classList.add("ipucu-hata");
    ip.innerHTML = `<b>⚠️ Dur, bu yanlış oldu!</b> ${esc(yeni[0].m)} <button data-geri-uyari>↶ Son yaptığımı geri al</button>`;
    ip.querySelector("[data-geri-uyari]").onclick = () => { S.el.pop(); S.vurgu = []; kaydet(); ip.classList.remove("ipucu-hata"); S.kesin = kesinler().map((h) => h.m); modSec(S.mod); sonucTemizle(); };
  }
  const uyariTazele = () => { S.kesin = kesinler().map((h) => h.m); if (!S.kesin.length) $("#ipucu").classList.remove("ipucu-hata"); };
  function nokta(p) {
    if (S.calisiyor) return;
    const m = S.mod;
    if (m === "buton") { const c = +p.replace(/\D/g, ""); if (p.startsWith("U:") || /^(ust|alt)/.test(p)) return toast("Buton breadboard'un ortasına, oluğun üstüne takılır.");
      const cc = Math.min(Math.max(c, 1), NC - 2), bac = ["d" + cc, "d" + (cc + 2), "g" + cc, "g" + (cc + 2)];
      if (bac.some(dolu)) return toast("Bu deliklerden biri dolu; başka bir sütun seç.");
      return ekle({ t: "buton", c: cc }); }
    if (m === "hc") { if (p.startsWith("U:") || !UST.includes(p[0])) return toast("Mesafe sensörünü breadboard'un üst yarısına tak (a–e sıraları); en üst sıraya (a) oturur.");
      const cc = Math.min(Math.max(+p.slice(1), 1), NC - 3), bac = [0, 1, 2, 3].map((i) => "a" + (cc + i));
      if (bac.some(dolu)) return toast("Bu deliklerden biri dolu; başka bir sütun seç.");
      return ekle({ t: "hc", c: cc }); }
    if (m === "bzm") { if (p.startsWith("U:") || !UST.includes(p[0])) return toast("Buzzer modülünü breadboard'un üst yarısına tak (a–e sıraları); en üst sıraya (a) oturur.");
      const cc = Math.min(Math.max(+p.slice(1), 1), NC - 2), bac = [0, 1, 2].map((i) => "a" + (cc + i));
      if (bac.some(dolu)) return toast("Bu deliklerden biri dolu; başka bir sütun seç.");
      return ekle({ t: "bzm", c: cc }); }
    if (m === "dht") { if (p.startsWith("U:") || !UST.includes(p[0])) return toast("Sıcaklık sensörünü breadboard'un üst yarısına tak (a–e sıraları); en üst sıraya (a) oturur.");
      const cc = Math.min(Math.max(+p.slice(1), 1), NC - 2), bac = [0, 1, 2].map((i) => "a" + (cc + i));
      if (bac.some(dolu)) return toast("Bu deliklerden biri dolu; başka bir sütun seç.");
      return ekle({ t: "dht", c: cc }); }
    if (dolu(p)) return toast("Bu delik dolu. Başka bir delik seç ya da Silgi ile oradakini çıkar.");
    if (!S.bekle) { if ((/^led/.test(m) || m === "ldr" || m === "r220" || m === "r10k") && p.startsWith("U:")) return toast("Parçalar breadboard'a takılır; Arduino'ya kabloyla bağlanır.");
      S.bekle = p; $("#ipucu").classList.remove("ipucu-hata"); $("#ipucu").textContent = /^led/.test(m) ? "Şimdi kısa bacağın (−) gireceği deliğe dokun (uzun bacağın hemen yanı)." : "Şimdi öbür uca dokun."; return ciz(); }
    const a = S.bekle; if (a === p) { S.bekle = null; return ciz(); }
    if (m === "kablo") { $("#ipucu").textContent = IPUCU.kablo; return ekle({ t: "kablo", a, b: p, renk: S.renk }); }
    if (p.startsWith("U:")) return toast("Parçalar breadboard'a takılır.");
    if (/^led/.test(m)) { if (uzak(a, p) > 2.2) return toast("LED'in bacakları kısa: iki delik yan yana olmalı."); const e = { t: "led", a, k: p }, rk = { ledK: "kirmizi", ledS: "sari", ledY: "yesil" }[m]; if (rk) e.renk = rk; return ekle(e); }
    if (m === "ldr") { if (uzak(a, p) > 3.2) return toast("LDR'nin bacakları kısa: en fazla 3 delik uzağa yetişir."); return ekle({ t: "ldr", a, b: p }); }
    if (m === "r220" || m === "r10k") { if (uzak(a, p) > 6.5) return toast("Direncin bacakları en fazla 6 delik uzağa yetişir."); return ekle({ t: "r", a, b: p, deg: m === "r220" ? "220Ω" : "10kΩ" }); }
  }
  function sahneTik(ev) {
    const t = ev.target;
    const k = t.closest("[data-k]"); if (k) { const id = k.dataset.k; return modSec(S.mod === id ? "kablo" : id); }
    if (S.mod === "sil" && !S.calisiyor) { const g = t.closest("[data-e]") || (t.dataset.p && eAt(t.dataset.p)); if (g) { const i = typeof g === "number" ? g : +g.dataset.e; S.el.splice(i, 1); S.vurgu = []; kaydet(); ciz(); sonucTemizle(); uyariTazele(); } return; }
    if (t.dataset.p) return nokta(t.dataset.p);
  }
  const eAt = (p) => { const i = S.el.findIndex((e) => e.a === p || e.b === p || e.k === p || (e.t === "buton" && ["d" + e.c, "d" + (e.c + 2), "g" + e.c, "g" + (e.c + 2)].includes(p)) || (e.t === "hc" && hcBac(e).includes(p)) || (e.t === "bzm" && bzBac(e).includes(p)) || (e.t === "dht" && dhtBac(e).includes(p))); return i >= 0 ? i : null; };

  function arac() {
    $("#araclar").innerHTML = `<button data-m="kablo" class="${S.mod === "kablo" ? "secili" : ""}">🔌 Kablo</button>`
      + Object.entries(RENKLER).map(([r, c]) => `<button class="renk ${S.renk === r ? "secili" : ""}" data-r="${r}" title="${r}" style="background:${c}"></button>`).join("")
      + `<button data-m="sil" class="${S.mod === "sil" ? "secili" : ""}">🧽 Silgi</button><button data-geri>↶ Geri al</button><button data-temiz>🗑 Hepsini sök</button>`;
  }

  // ---------- kodu yükle / çalıştır ----------
  function yukle() {
    if (S.calisiyor) return durdur();
    S.yuklendi++; yazK("tekrar.deneme." + HN + "." + (ogr.kod || ogr.ad), S.yuklendi);
    const b = $("#btnYukle"); b.disabled = true; const il = $("#yukIl"); let y = 0; $("#seri").textContent = "";
    const t = setInterval(() => { y += 9; il.style.width = Math.min(100, y) + "%"; if (y >= 100) { clearInterval(t); b.disabled = false; basla(); } }, 70);
    $("#sonuc").innerHTML = `<div>Kod Arduino'ya yükleniyor…</div>`;
  }
  function basla() {
    const H_ = HD.kontrol(); S.hatasiz = !H_.length; S.gordu = false; S.faz = null; S.tur = false; S.elBekle = false; S.gor13 = {}; S.durum13 = null; S.bipT = 0; S.gor14 = {}; S.olcum = null; S.dhtT = 0; if (HD.buzzer) sesAc();
    S.vurgu = H_.flatMap((h) => h.v);
    kayitGonder("Yükleme", { hata: H_.length, ilk: H_.length ? H_[0].m : "", uyari: S.uyari || 0 });
    if (H_.length) $("#sonuc").innerHTML = `<div class="hata"><b>❌ Devre henüz doğru değil.</b> Kod yüklendi ama devrede ${H_.length} sorun var. Yanıp sönen yerlere bak:</div>` + H_.slice(0, 3).map((h, i) => `<div class="hata">${i + 1}) ${esc(h.m)}</div>`).join("") + `<div>Düzeltmek için ⏹ Durdur'a bas.</div>`;
    else $("#sonuc").innerHTML = `<div class="iyi"><b>✓ Kod yüklendi, bağlantılar doğru görünüyor!</b> ${esc(HD.dene)}</div>`;
    S.calisiyor = true; $("#btnYukle").textContent = "⏹ Durdur ve düzenle"; ciz();
    dongu = setInterval(calistir, 60);
  }
  function durdur() { clearInterval(dongu); S.calisiyor = false; S.faz = null; S.otuyor = false; sesYap(false); S.basili = false; S.led = {}; $("#btnYukle").textContent = "⚡ Kodu yükle"; $("#yukIl").style.width = "0"; ciz(); }
  function sonucTemizle() { if (!S.calisiyor) $("#sonuc").innerHTML = ""; }

  // ---------- tamamlama kodu (öğretmen doğrular) ----------
  function ozet(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-4); }
  const normal = (s) => String(s || "").trim().toLocaleUpperCase("tr").replace(/\s+/g, " ");
  function tamamKod(ad, h, tarih, deneme, ipucu) { return `H${h}-${tarih.replace(/-/g, "").slice(2)}-${deneme}${ipucu ? "i" + ipucu : ""}-${ozet(["BLSM", normal(ad), h, tarih, deneme, ipucu].join("|"))}`; }
  function bitir() {
    const tarih = new Date().toISOString().slice(0, 10), kod = tamamKod(ogr.ad, HN, tarih, S.yuklendi, S.ipucu);
    yazK("tekrar.bitti." + HN + "." + (ogr.kod || ogr.ad), { kod, tarih });
    kayitGonder("TAMAMLADI", { tamamKod: kod });
    $("#sonuc").innerHTML = `<div class="iyi"><b>🎉 Çalıştı! ${esc(HD.basari)}</b></div><div class="belge"><div>Ders tekrarı tamamlandı</div><b>${esc(ogr.ad)} · ${esc(ogr.grup || "")} · ${HN}. hafta: ${esc(HD.ad)}</b><div class="kodu">${kod}</div><div>${S.yuklendi}. yüklemede çalıştı${S.ipucu ? ` · ${S.ipucu} kez şemaya baktı` : ""}</div><small>Bu kodu öğretmenine gönder (ekran görüntüsü de olur).</small></div>`;
  }

  // ---------- sayfalar ----------
  function girisSayfa() {
    if (SUNUCU) {
      $("#kok").innerHTML = `<div class="giris kart"><h2>${HD ? `${HN}. hafta · ${esc(HD.ad)}` : "Ders Tekrarı"}</h2><p>Devreyi sanal breadboard'a kendin kuracaksın. Kod hazır; kurunca <b>Kodu yükle</b>'ye basıp deneyeceksin.</p>
        <p><b>Adına dokun:</b></p><div id="gAdlar" class="adlar">Liste yükleniyor…</div><div id="gSoy"></div><p id="gSon"></p>
        <p style="margin-top:18px"><button id="gSinif">👥 Akıllı tahtada sınıfça yapacağız</button></p></div>`;
      $("#gSinif").onclick = () => { yazK("tekrar.ogrenci", { ad: "Sınıf", grup: "akıllı tahta" }); yenidenAc(); };
      const gir = (o) => { yazK("tekrar.ogrenci", { ad: o.ad, grup: o.sinif, kod: o.kod }); $("#gSon").textContent = "Açılıyor…";
        sunucu("kayit", { kod: o.kod, hafta: HN, olay: "Başladı", deneme: 0, ipucu: 0 }).finally(() => yenidenAc()); };
      sunucu("ogrenciListesi").then((L) => {
        $("#gAdlar").innerHTML = L.length ? L.map((o, i) => `<button data-i="${i}">${esc(o.ad)}</button>`).join("") : "Listede öğrenci yok. Öğretmenine söyle.";
        $("#gAdlar").onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const o = L[+b.dataset.i];
          $("#gAdlar").querySelectorAll("button").forEach((x) => x.classList.toggle("secili", x === b));
          if (o.soyad) return gir(o);
          $("#gSoy").innerHTML = `<label>Merhaba ${esc(o.ad)}! Soyadını yaz:<input id="gSoyad" maxlength="30" autocomplete="off"></label><button class="ana" id="gTamam">Başla</button>`;
          $("#gSoyad").focus();
          const bitti = () => { const s = $("#gSoyad").value.trim(); if (!s) return toast("Soyadını yaz."); $("#gSon").textContent = "Kaydediliyor…"; sunucu("soyadKaydet", o.kod, s).finally(() => gir(o)); };
          $("#gTamam").onclick = bitti; $("#gSoyad").addEventListener("keydown", (e) => { if (e.key === "Enter") bitti(); }); };
      }, () => ($("#gAdlar").textContent = "İnternet bağlantısı yok gibi. Sayfayı yenile."));
      return;
    }
    $("#kok").innerHTML = `<div class="giris kart"><h2>${HD ? `${HN}. hafta · ${esc(HD.ad)}` : "Ders Tekrarı"}</h2><p>Devreyi sanal breadboard'a kendin kuracaksın. Kod hazır; kurunca <b>Kodu yükle</b>'ye basıp deneyeceksin.</p>
      <p><button id="gSinif">👥 Akıllı tahtada sınıfça yapacağız</button></p>
      <label>Adın (yalnız adın)<input id="gAd" maxlength="30" autocomplete="off"></label><label>Grubun / sınıfın<input id="gGrup" maxlength="20" autocomplete="off"></label>
      <button class="ana" id="gBasla">Başla</button><p><small>Adın yalnız bu cihazda durur, hiçbir yere gönderilmez.</small></p></div>`;
    $("#gSinif").onclick = () => { yazK("tekrar.ogrenci", { ad: "Sınıf", grup: "akıllı tahta" }); yenidenAc(); };
    $("#gBasla").onclick = () => { const ad = $("#gAd").value.trim(); if (!ad) return toast("Adını yaz."); yazK("tekrar.ogrenci", { ad, grup: $("#gGrup").value.trim() }); yenidenAc(); };
  }
  function listeSayfa() {
    $("#kok").innerHTML = `<div class="giris kart"><h2>Ders Tekrarı</h2><p>Öğretmeninin gönderdiği bağlantıyı aç. Hazır olan tekrarlar:</p><div class="liste">${Object.entries(TEKRAR).map(([n, t]) => `<a href="?h=${n}">${n}. hafta · ${esc(t.ad)}</a>`).join("")}</div>
      <details style="margin-top:16px"><summary>Öğretmen: tamamlama kodunu doğrula</summary><label>Öğrencinin adı<input id="kAd"></label><label>Tamamlama kodu<input id="kKod" placeholder="H8-261126-3-ABCD"></label><button id="kBtn">Doğrula</button><p id="kSon"></p></details></div>`;
    $("#kBtn").onclick = () => { const k = $("#kKod").value.trim().toUpperCase(), m = k.match(/^H(\d+)-(\d{6})-(\d+)(?:I(\d+))?-([0-9A-Z]{4})$/);
      if (!m) return ($("#kSon").textContent = "Kod biçimi tanınmadı.");
      const tarih = `20${m[2].slice(0, 2)}-${m[2].slice(2, 4)}-${m[2].slice(4)}`, dogru = tamamKod($("#kAd").value, +m[1], tarih, +m[3], +(m[4] || 0)).toUpperCase() === k;
      $("#kSon").innerHTML = dogru ? `✅ Geçerli: ${m[1]}. hafta, ${tarih}, ${m[3]}. yüklemede çalıştı${m[4] ? `, ${m[4]} kez şemaya baktı` : ""}.` : "❌ Kod bu isimle uyuşmuyor (adı öğrencinin yazdığı gibi yazın)."; };
  }
  function anaSayfa() {
    $("#baslikHafta").textContent = ` · ${HN}. hafta: ${HD.ad}`; $("#ogrAd").innerHTML = `👤 ${esc(ogr.ad)}${ogr.grup ? " · " + esc(ogr.grup) : ""} <a href="#" id="cikis" style="color:#fff;margin-left:6px">ben değilim</a>`;
    $("#cikis").onclick = (e) => { e.preventDefault(); try { localStorage.removeItem("tekrar.ogrenci"); } catch (x) { } yenidenAc(); };
    const kod = (window.KODLAR && KODLAR[HN] && KODLAR[HN][HD.v || 0] && KODLAR[HN][HD.v || 0].kod) || "";
    S.yuklendi = oku("tekrar.deneme." + HN + "." + (ogr.kod || ogr.ad), 0);
    $("#kok").innerHTML = `<main><section class="kart"><div class="arac" id="araclar"></div><div id="ipucu"></div><svg id="sahne" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif"></svg></section>
      <aside><div class="kart"><h2>🎯 Görev</h2><p><b>${esc(HD.hedef)}</b></p><ol class="gorev">${HD.gorev.map((g) => `<li>${esc(g)}</li>`).join("")}</ol>
        <details id="sema"><summary>📐 Takıldım: bağlantı şemasını göster</summary><div id="semaIc"></div></details></div>
      <div class="kart" style="margin-top:12px"><button class="ana" id="btnYukle" style="width:100%">⚡ Kodu yükle</button><div class="ilerleme"><i id="yukIl"></i></div><div id="sonuc"></div></div>
      ${HD.isik ? `<div class="kart" style="margin-top:12px"><h2>☀️ Ortam ışığı</h2><div class="isik-satir"><button id="isik0" title="Karart">🌙</button><input type="range" id="isik" min="0" max="100" value="${S.isik}"><button id="isik1" title="Aydınlat">☀️</button></div><div id="isikDeger"><small>Kodu yükleyince A0 değeri burada görünür.</small></div></div>` : ""}
      ${HD.sicaklik ? `<div class="kart" style="margin-top:12px"><h2>🌡️ Oda sıcaklığı</h2><div class="isik-satir"><button class="sicD" data-v="18" style="font-size:16px;white-space:nowrap">❄️ 18°C</button><input type="range" id="sicaklik" min="10" max="40" value="${S.sicaklik}"><button class="sicD" data-v="32" style="font-size:16px;white-space:nowrap">🔥 32°C</button></div><div id="sicSecili" style="text-align:center;font-weight:800">Oda: ${S.sicaklik}°C</div><div id="sicDeger"><small>Kodu yükleyince sensörün ölçtüğü sıcaklık burada görünür. Sensör 2 saniyede bir ölçer, biraz bekle.</small></div></div>` : ""}
      ${HD.mesafe ? `<div class="kart" style="margin-top:12px"><h2>✋ Elinin sensöre uzaklığı</h2><div class="isik-satir">${(HD.mesafeDugme || [[3, "✋ 3 cm"]]).slice(0, 1).map(([v, t]) => `<button class="mesD" data-v="${v}" style="font-size:16px;white-space:nowrap">${t}</button>`).join("")}<input type="range" id="mesafe" min="2" max="${HD.mesafeMax || 60}" value="${S.mesafe}">${(HD.mesafeDugme || [[3], [40, "40 cm"]]).slice(1).map(([v, t]) => `<button class="mesD" data-v="${v}" style="font-size:16px;white-space:nowrap">${t}</button>`).join("")}</div>${HD.buzzer ? `<label style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="sesAcik" checked> 🔊 Buzzer sesini hoparlörden çal</label>` : ""}<div id="mesafeDeger"><small>Kodu yükleyince sensörün ölçtüğü mesafe ve lambanın durumu burada görünür.</small></div></div>` : ""}
      <div class="kart" style="margin-top:12px"><h2>Seri Monitör</h2><div id="seri"></div><small>${esc(HD.seriNot)}</small></div>
      <div class="kart" style="margin-top:12px"><details><summary>💾 Hazır kod (Arduino'ya yüklenecek)</summary><pre class="kod">${esc(kod)}</pre></details></div></aside></main>`;
    arac(); modSec("kablo"); S.kesin = kesinler().map((h) => h.m);
    $("#sahne").addEventListener("click", sahneTik);
    const bas = (v) => (ev) => { const t = ev.target.closest && ev.target.closest("[data-bas]"); if (v && !t) return; if (!S.calisiyor) return; if (v) ev.preventDefault(); if (S.basili !== v) { S.basili = v; ciz(); } };
    $("#sahne").addEventListener("pointerdown", bas(true)); window.addEventListener("pointerup", bas(false)); window.addEventListener("pointercancel", bas(false));
    $("#araclar").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.m) modSec(b.dataset.m);
      if (b.dataset.r) { S.renk = b.dataset.r; if (S.mod !== "kablo") modSec("kablo"); else arac(); }
      if (b.dataset.geri !== undefined && !S.calisiyor) { S.el.pop(); S.vurgu = []; kaydet(); ciz(); sonucTemizle(); uyariTazele(); }
      if (b.dataset.temiz !== undefined && !S.calisiyor && confirm("Bütün parçalar ve kablolar sökülsün mü?")) { S.el = []; S.vurgu = []; kaydet(); ciz(); sonucTemizle(); uyariTazele(); } });
    $("#btnYukle").onclick = yukle;
    if (HD.isik) { const ayarla = (v) => { S.isik = v; $("#isik").value = v; if (!S.calisiyor) ciz(); }; $("#isik").oninput = (e) => ayarla(+e.target.value); $("#isik0").onclick = () => ayarla(5); $("#isik1").onclick = () => ayarla(95); }
    if (HD.sicaklik) { const ayarla = (v) => { S.sicaklik = v; $("#sicaklik").value = v; $("#sicSecili").textContent = "Oda: " + v + "°C"; if (!S.calisiyor) ciz(); }; $("#sicaklik").oninput = (e) => ayarla(+e.target.value); document.querySelectorAll(".sicD").forEach((x) => { x.onclick = () => ayarla(+x.dataset.v); }); }
    if (HD.mesafe) { const ayarla = (v) => { S.mesafe = v; $("#mesafe").value = v; if (!S.calisiyor) ciz(); }; $("#mesafe").oninput = (e) => ayarla(+e.target.value); document.querySelectorAll(".mesD").forEach((x) => { x.onclick = () => ayarla(+x.dataset.v); }); if (HD.buzzer) $("#sesAcik").onchange = (e) => { S.sesAcik = e.target.checked; sesYap(S.otuyor); }; }
    $("#sema").addEventListener("toggle", () => { if ($("#sema").open) { S.ipucu++; if (window.DEVRE && DEVRE.H[HN]) $("#semaIc").innerHTML = DEVRE.svg(DEVRE.H[HN][HD.v || 0]) + DEVRE.tablo(DEVRE.H[HN][HD.v || 0], true); } });
    const b = oku("tekrar.bitti." + HN + "." + (ogr.kod || ogr.ad), null); if (b) $("#sonuc").innerHTML = `<div class="iyi">Bu tekrarı daha önce tamamladın. Kodun: <b>${esc(b.kod)}</b></div>`;
  }

  // Apps Script çerçevesinde sayfa yenilenemez (boş kalır): giriş/çıkışta durumu yeniden okuyup sayfayı yeniden çiz
  function yenidenAc() {
    ogr = oku("tekrar.ogrenci", null); KAYIT = "tekrar.devre." + HN + "." + (ogr ? ogr.kod || ogr.ad : "");
    if (S.calisiyor) durdur(); S.el = oku(KAYIT, []); S.vurgu = []; S.bitti = false; S.bekle = null;
    $("#ogrAd").innerHTML = ""; if (!ogr) girisSayfa(); else anaSayfa();
  }
  if (!HD) listeSayfa(); else if (!ogr) girisSayfa(); else anaSayfa();
  window.TEKRAR_TEST = { S, ag, analogOku, kontrol: () => HD && HD.kontrol(), ekle: (e) => { S.el.push(e); }, temizle: () => { S.el.length = 0; }, pinOku, ledler, tamamKod };
})();
