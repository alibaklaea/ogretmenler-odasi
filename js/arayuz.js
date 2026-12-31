/* Arayüz kabuğu: simgeler, konu resimleri, yan menü, alt menü (telefon) ve açık/koyu tema.
   index.html, uygulama.html ve tekrar.html ortak kullanır; sayfa içeriğini js/masa.js çizer. */
window.ARAYUZ = (function () {
  "use strict";

  // ---------- çizgi simgeler (24 × 24) ----------
  const TAKVIM = '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/>';
  const CIZGI = {
    plan: '<path d="M2.5 11.5L12 3l9.5 8.5M5 9.5V20.5h14V9.5M9.7 20.5v-6h4.6v6"/>',
    takvim: TAKVIM + '<path d="M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h.01"/>',
    ay: TAKVIM,
    yildiz: '<path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.6l6.5-.9z"/>',
    katman: '<path d="M12 3l9.5 4.8L12 12.6 2.5 7.8zM2.5 12.2L12 17l9.5-4.8M2.5 16.4L12 21.2l9.5-4.8"/>',
    kulup: '<path d="M8.5 20.5h9M9.5 17.5h7c.5-5 1.5-6 1.5-9a6 6 0 0 0-6-5.5L11 1.5 9.5 4C7.5 5.5 5.5 9 5 11.5l1.5 2 3-1.5 2-.5c0 2.5-2 3.5-2 6zM11 7h.01"/>',
    pano: '<rect x="2.5" y="3.5" width="19" height="17" rx="2.5"/><path d="M6.5 8h5v5h-5zM14.5 8h3M14.5 11.5h3M6.5 16.5h11"/>',
    belge: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8zM14 2.5V8h5.5M8.5 13h7M8.5 17h5"/>',
    kalem: '<path d="M3 21l1.2-5L16.5 3.7a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L8 19.8zM14.5 5.7l3.8 3.8M12.5 21H21"/>',
    dokun: '<path d="M9 12.5V5a1.8 1.8 0 0 1 3.6 0v6l5.2 1.2a2.5 2.5 0 0 1 1.9 2.8l-.7 4a3 3 0 0 1-3 2.5h-3.5a4 4 0 0 1-3-1.4L5 15.5a1.7 1.7 0 0 1 2.5-2.2L9 14.5M5.8 7a5 5 0 0 1 10 0"/>',
    palet: '<path d="M12 2.5a9.5 9.5 0 1 0 0 19c1.7 0 2.3-1.2 1.9-2.5-.6-1.9.4-3.5 2.6-3.5h2c1.9 0 3-1.3 3-3.5C21.5 6.7 17.3 2.5 12 2.5zM7 12.5h.01M8.5 8h.01M13 6.5h.01M17 9.5h.01"/>',
    ekran: '<rect x="2.5" y="3.5" width="19" height="13.5" rx="2"/><path d="M12 17v3.5M8 20.5h8"/>',
    yardim: '<circle cx="12" cy="12" r="9.7"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4.2 2.6c-1 .5-1.4 1.1-1.4 2.1M12 17.3h.01"/>',
    kaynak: '<path d="M12 6.5C10 4.7 6.5 4 2.5 4.5v14c4-.5 7.5.2 9.5 2 2-1.8 5.5-2.5 9.5-2v-14c-4-.5-7.5.2-9.5 2zM12 6.5v14"/>',
    tekrar: '<path d="M4 12a8 8 0 0 1 14-5.3L20.5 9M20.5 4v5h-5M20 12a8 8 0 0 1-14 5.3L3.5 15M3.5 20v-5h5"/>',
    telefon: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    ayar: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    menu: '<path d="M3.5 6h17M3.5 12h17M3.5 18h17"/>',
    hedef: '<path d="M20.4 9.2A9.3 9.3 0 1 1 14.6 3.6M16.2 11A4.9 4.9 0 1 1 13 7.8M11.7 12.3L18 6M18 6V3l2.6-1.6v2.4H23L21.2 6z"/>',
    tamam: '<path d="M20.5 12v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2H17M8 11.5l4 4L22 5"/>',
    yazdir: '<path d="M7 8V3h10v5M7 17.5H4.5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2H17M17.5 11.5h.01"/><rect x="7" y="14" width="10" height="7.5" rx="1"/>',
    kart: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    cizelge: '<path d="M2 5h4M11 5h11M2 12h9M16 12h6M2 19h4M11 19h11M8.5 3v4M13.5 10v4M8.5 17v4"/>',
    liste: '<path d="M8.5 5H22M8.5 12H22M8.5 19H22M3 5h.01M3 12h.01M3 19h.01"/>',
    onay: '<path d="M1.5 13l4.5 5L15.5 6M11 17l1 1L22 6"/>',
    ara: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5.5 5.5"/>',
    zil: '<path d="M5.5 17V10.5a6.5 6.5 0 0 1 13 0V17l2 2h-17zM10 21.5h4M12 4V2.5"/>',
    gece: '<path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11z"/>',
    gunduz: '<circle cx="12" cy="12" r="4"/><path d="M12 3v1M12 20v1M3 12h1M20 12h1M5.6 5.6l.7.7M17.7 17.7l.7.7M5.6 18.4l.7-.7M17.7 6.3l.7-.7"/>',
    tam: '<path d="M3.5 9V3.5H9M15 3.5h5.5V9M20.5 15v5.5H15M9 20.5H3.5V15"/>',
    kisi: '<circle cx="12" cy="8" r="4.2"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const ikon = (ad, boy = 22) => `<svg class="ik" aria-hidden="true" width="${boy}" height="${boy}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${CIZGI[ad] || ""}</svg>`;

  // ---------- renkli konu resimleri (56 × 56) ----------
  const RESIM = {
    servo: '<path d="M6 24c-5-1-5 6 1 6M48 18c6-2 7 4 1 6" stroke="#1D5FB8" stroke-width="2.5"/><path d="M8 22l18 6v22L10 43z" fill="#1B4F9E"/><path d="M26 28l22-9-1 20-21 11z" fill="#174489"/><path d="M5 20L28 9l23 8-25 11z" fill="#2E78D2"/><path d="M5 20l21 8 25-11v4L26 32 5 24z" fill="#1F62B8"/><path d="M20 13l9-6 11 4-2 6-10 3-8-3z" fill="#3F8DE4"/><path d="M25 10l5-3 6 2-5 3z" fill="#CFE4FB"/><path d="M29 34l16-7-.5 9L29 43z" fill="#FFCB1F"/>',
    ultrasonik: '<path d="M22 38h12l3 5H19z" fill="#7C8A9C"/><rect x="1" y="15" width="54" height="25" rx="2.5" fill="#1C78C8"/><circle cx="14.5" cy="27.5" r="10" fill="#E9EDF2"/><circle cx="14.5" cy="27.5" r="8.3" fill="#23272F"/><circle cx="14.5" cy="27.5" r="4.5" fill="#4A515E"/><circle cx="13" cy="26" r="1.5" fill="#C9D0DA"/><circle cx="41.5" cy="27.5" r="10" fill="#E9EDF2"/><circle cx="41.5" cy="27.5" r="8.3" fill="#23272F"/><circle cx="41.5" cy="27.5" r="4.5" fill="#4A515E"/><circle cx="40" cy="26" r="1.5" fill="#C9D0DA"/><path d="M28 20v.01M28 35v.01" stroke="#0B3D6E" stroke-width="2.5"/>',
    izgara: '<rect x="5" y="5" width="14" height="14" rx="1.5" fill="#EF3B2D"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">1</text><rect x="21" y="5" width="14" height="14" rx="1.5" fill="#F4511E"/><text x="28" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">2</text><rect x="37" y="5" width="14" height="14" rx="1.5" fill="#F79A1E"/><text x="44" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">3</text><rect x="5" y="21" width="14" height="14" rx="1.5" fill="#2FA84F"/><text x="12" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">4</text><rect x="21" y="21" width="14" height="14" rx="1.5" fill="#5DB83B"/><text x="28" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">5</text><rect x="37" y="21" width="14" height="14" rx="1.5" fill="#F5C021"/><text x="44" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">6</text><rect x="5" y="37" width="14" height="14" rx="1.5" fill="#1E88E5"/><text x="12" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">7</text><rect x="21" y="37" width="14" height="14" rx="1.5" fill="#2E9BE6"/><text x="28" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">8</text><rect x="37" y="37" width="14" height="14" rx="1.5" fill="#2BB8A6"/><text x="44" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">9</text>',
    tamam: '<path d="M43 20.5A17.5 17.5 0 1 1 35 12.5" stroke="#0E9F78" stroke-width="3.2"/><path d="M19 26l8 8L45 15" stroke="#0E9F78" stroke-width="3.2"/>',
    led: '<path d="M23 38v14M33 38v14" stroke="#7A8798" stroke-width="3" stroke-linecap="butt"/><path d="M16 34V18a12 12 0 0 1 24 0v16z" fill="#F0302C"/><path d="M21 31V18a7 7 0 0 1 5-6.5" stroke="#FF8A80" stroke-width="2.5"/><rect x="12" y="32.5" width="32" height="7" rx="2.5" fill="#D61F22"/>',
    ldr: '<path d="M28 1v6M10 8l4 4M46 8l-4 4M3 24h6M47 24h6" stroke="#FBBF24" stroke-width="2.6"/><path d="M24 41v13M32 41v13" stroke="#66748A" stroke-width="3" stroke-linecap="butt"/><path d="M17 33a13 13 0 1 1 22 0z" fill="#FFC61A"/><path d="M21 20a8 8 0 0 1 5-4.5" stroke="#FFE999" stroke-width="2.5"/><path d="M14 33h28v5l-5 4H19l-5-4z" fill="#66748A"/><path d="M19 37h4M26 37h4M33 37h4" stroke="#DCE2EA" stroke-width="2"/>',
    gunes: '<path d="M43 1v3M52 5l-2 2M55 14h-3M33 5l2 2M52 23l-2-2" stroke="#F9A825" stroke-width="2"/><circle cx="43" cy="14" r="7.5" fill="#FBB01E"/><path d="M25 42h6v7h-6z" fill="#56657A"/><path d="M18 49h20v4H18z" fill="#7B899C"/><path d="M9 17h36l8 26H2z" fill="#51627A"/><path d="M11.5 20h31l6 20H6z" fill="#1F5BC4"/><path d="M9.7 26.5h35M7.8 33h39M21 20l-3.5 20M32.5 20L36 40" stroke="#BCD4F7" stroke-width="1.5"/>',
    pot: '<path d="M12 40l-9 6M15 44l-6 7" stroke="#E07B16" stroke-width="3"/><path d="M10 36v5c0 5 8 9 18 9s19-4 19-9v-5z" fill="#C9610E"/><ellipse cx="28.5" cy="36" rx="18.5" ry="9" fill="#F08A24"/><ellipse cx="28.5" cy="32.5" rx="15.5" ry="7.5" fill="#6E7D91"/><ellipse cx="28.5" cy="30.5" rx="13" ry="5.5" fill="#93A1B3"/><path d="M23.5 5.5h10V30c0 2.5-10 2.5-10 0z" fill="#64748B"/><path d="M26 7v22" stroke="#B4C0CE" stroke-width="2.5"/><ellipse cx="28.5" cy="5.5" rx="5" ry="2.5" fill="#A9B6C5"/>',
    trafik: '<path d="M17 8H8c1 5 4 8 9 9zM39 8h9c-1 5-4 8-9 9zM17 22H8c1 5 4 8 9 9zM39 22h9c-1 5-4 8-9 9zM17 36H8c1 5 4 8 9 9zM39 36h9c-1 5-4 8-9 9z" fill="#475569"/><rect x="15.5" y="2" width="25" height="52" rx="5" fill="#2B3648"/><circle cx="28" cy="13.5" r="7" fill="#F03A2E"/><circle cx="28" cy="28.5" r="7" fill="#FBC01D"/><circle cx="28" cy="43.5" r="7" fill="#2FB65A"/>',
    dalga: '<circle cx="28" cy="28" r="6" fill="#23408E"/><path d="M19 20a12 12 0 0 0 0 16M37 20a12 12 0 0 1 0 16M12.5 15a20 20 0 0 0 0 26M43.5 15a20 20 0 0 1 0 26M6 10a28 28 0 0 0 0 36M50 10a28 28 0 0 1 0 36" stroke="#1D74D0" stroke-width="3"/>',
    termometre: '<path d="M17 36V9.5a7 7 0 0 1 14 0V36a11 11 0 1 1-14 0z" fill="#fff" stroke="#3F5F8A" stroke-width="3"/><path d="M24 22v20" stroke="#F0432E" stroke-width="5"/><circle cx="24" cy="44" r="6.8" fill="#F0432E"/><path d="M37 11h7M37 17h7M37 23h7M37 29h7" stroke="#A9C0DD" stroke-width="2.2"/>',
    sera: '<path d="M4 51V20L28 4l24 16v31z" fill="#F3FBF7" stroke="#22694C" stroke-width="2.8"/><path d="M7 50c1-9 8-9 11-5 4-4 16-4 20 0 3-4 10-4 11 5z" fill="#A0694A"/><circle cx="13" cy="45" r="3" fill="#D8B49A"/><circle cx="43" cy="45" r="3" fill="#D8B49A"/><path d="M28 49V22" stroke="#1E8A4C" stroke-width="2.5"/><path d="M28 27c-6-5-6-11 0-16 6 5 6 11 0 16z" fill="#35B25F"/><path d="M27 38c-8 1-13-2-14-10 8-1 13 2 14 10zM29 38c8 1 13-2 14-10-8-1-13 2-14 10z" fill="#2A9D54"/><path d="M2 51h52" stroke="#22694C" stroke-width="2.8"/>',
    hareket: '<path d="M14 36a14 14 0 0 1 28 0z" fill="#F4F7FB" stroke="#8A97AB" stroke-width="2"/><path d="M20 35a8 8 0 0 1 16 0M28 22v13" stroke="#C3CCDA" stroke-width="1.6"/><rect x="11" y="36" width="34" height="12" rx="3" fill="#2B62B8"/><path d="M9 20a24 24 0 0 1 38 0M16 11a34 34 0 0 1 24 0" stroke="#F0432E" stroke-width="3"/>',
    damla: '<path d="M28 5c9 12 15 19 15 28a15 15 0 0 1-30 0C13 24 19 17 28 5z" fill="#2E9BE6"/><path d="M20 33a8.5 8.5 0 0 0 6 8.5" stroke="#CFE9FB" stroke-width="3"/>',
    saksi: '<path d="M28 34V18" stroke="#1E8A4C" stroke-width="3"/><path d="M28 22C18 22 14 16 14 8c9 0 14 5 14 14zM28 26c9 0 14-5 14-13-9 0-14 5-14 13z" fill="#35B25F"/><path d="M14 34h28l-3.5 17h-21z" fill="#C9702E"/><rect x="12" y="31" width="32" height="7" rx="2" fill="#E08A42"/>',
    kupa: '<path d="M15 12H6c0 9 4 13 11 14M41 12h9c0 9-4 13-11 14" stroke="#E39A12" stroke-width="3.5"/><path d="M15 6h26v14c0 9-5 15-13 15s-13-6-13-15z" fill="#FBBF24"/><path d="M20 10v9c0 4 1 7 3 9" stroke="#FDE9A8" stroke-width="3"/><path d="M25 34h6v8h-6z" fill="#E39A12"/><rect x="17" y="42" width="22" height="8" rx="2" fill="#8A5A2B"/>',
    rgb: '<circle cx="28" cy="19" r="13" fill="#EF4444" opacity=".9"/><circle cx="19" cy="35" r="13" fill="#22B14C" opacity=".85"/><circle cx="37" cy="35" r="13" fill="#2E7BE6" opacity=".85"/><circle cx="28" cy="30" r="5" fill="#fff"/>',
    mikrofon: '<rect x="20" y="4" width="16" height="28" rx="8" fill="#5B6B86"/><path d="M24 11h8M24 17h8M24 23h8" stroke="#C9D3E3" stroke-width="2"/><path d="M13 24a15 15 0 0 0 30 0M28 39v9M20 50h16" stroke="#2B3648" stroke-width="3"/><path d="M6 18v12M50 18v12" stroke="#17A293" stroke-width="3"/>',
    kumanda: '<rect x="17" y="12" width="22" height="42" rx="5" fill="#2B3648"/><circle cx="28" cy="20" r="4" fill="#F0432E"/><g fill="#C9D3E3"><rect x="21" y="28" width="6" height="4" rx="1"/><rect x="29" y="28" width="6" height="4" rx="1"/><rect x="21" y="35" width="6" height="4" rx="1"/><rect x="29" y="35" width="6" height="4" rx="1"/><rect x="21" y="42" width="6" height="4" rx="1"/><rect x="29" y="42" width="6" height="4" rx="1"/></g><path d="M20 8a11 11 0 0 1 16 0M15 4a18 18 0 0 1 26 0" stroke="#F0432E" stroke-width="2.5"/>',
    lcd: '<rect x="3" y="12" width="50" height="32" rx="3" fill="#1F8A4C"/><rect x="8" y="17" width="40" height="22" rx="2" fill="#1D5FB8"/><path d="M12 24h14M29 24h10M12 32h22" stroke="#D9ECFF" stroke-width="3"/><path d="M12 12V8M19 12V8M26 12V8M33 12V8M40 12V8" stroke="#A9B4C4" stroke-width="2"/>',
    motor: '<rect x="8" y="16" width="30" height="24" rx="6" fill="#8E9BB0"/><rect x="8" y="16" width="9" height="24" rx="4" fill="#5B6B86"/><rect x="38" y="22" width="5" height="12" fill="#5B6B86"/><rect x="43" y="26" width="10" height="4" rx="1" fill="#C3CCDA"/><path d="M4 22H1M4 34H1" stroke="#F0432E" stroke-width="3"/><path d="M22 23h10M22 28h10" stroke="#D9E0EA" stroke-width="2"/>',
    araba: '<rect x="8" y="18" width="40" height="18" rx="5" fill="#2E78D2"/><path d="M16 18l4-9h16l4 9z" fill="#5FA3EE"/><circle cx="22" cy="26" r="4" fill="#E9EDF2"/><circle cx="34" cy="26" r="4" fill="#E9EDF2"/><circle cx="22" cy="26" r="1.8" fill="#23272F"/><circle cx="34" cy="26" r="1.8" fill="#23272F"/><circle cx="16" cy="40" r="8" fill="#23272F"/><circle cx="40" cy="40" r="8" fill="#23272F"/><circle cx="16" cy="40" r="3.2" fill="#FBBF24"/><circle cx="40" cy="40" r="3.2" fill="#FBBF24"/>',
    ampul: '<path d="M28 4a16 16 0 0 0-9 29c2 1.5 3 3 3 5h12c0-2 1-3.5 3-5a16 16 0 0 0-9-29z" fill="#FFC61A"/><path d="M20 18a8 8 0 0 1 6-6" stroke="#FFF0B8" stroke-width="3"/><rect x="21" y="40" width="14" height="5" rx="2" fill="#66748A"/><rect x="23" y="46" width="10" height="5" rx="2.5" fill="#8E9BB0"/>',
    cetvel: '<path d="M6 42L42 6l9 9-36 36z" fill="#FBBF24"/><path d="M14 36l4 4M20 30l6 6M26 24l4 4M32 18l6 6M38 12l3 3" stroke="#8A5A12" stroke-width="2"/><path d="M8 8l8 2 30 30 2 8-8-2L10 16z" fill="#2E78D2"/><path d="M48 48l-3-7-4 4z" fill="#F7D9B5"/>',
    anahtar: '<path d="M48 13a11 11 0 0 1-15 13L16 46a5.5 5.5 0 0 1-8-8l19-17A11 11 0 0 1 41 6l-6 7 2 6 6 2z" fill="#8E9BB0"/><circle cx="12" cy="42" r="2" fill="#fff"/><path d="M34 34l14 14" stroke="#E07B16" stroke-width="7"/><path d="M27 27l6 6" stroke="#5B6B86" stroke-width="3.5"/>',
    bocek: '<ellipse cx="28" cy="33" rx="12" ry="16" fill="#EF4444"/><circle cx="28" cy="15" r="7" fill="#2B3648"/><path d="M28 19v30M16 30H7M16 38l-9 4M17 23l-8-5M40 30h9M40 38l9 4M39 23l8-5M24 9l-4-5M32 9l4-5" stroke="#2B3648" stroke-width="2.5"/><circle cx="22" cy="31" r="2.5" fill="#2B3648"/><circle cx="34" cy="31" r="2.5" fill="#2B3648"/>',
    sunum: '<rect x="5" y="8" width="46" height="30" rx="3" fill="#fff" stroke="#2B62B8" stroke-width="3"/><path d="M28 38v8M18 52l10-8 10 8M28 8V3" stroke="#5B6B86" stroke-width="3"/><path d="M14 30v-7M22 30V18M30 30v-9M38 30V14" stroke="#17A293" stroke-width="4"/>',
    tatil: '<circle cx="28" cy="28" r="12" fill="#FFC61A"/><path d="M28 4v6M28 46v6M4 28h6M46 28h6M11 11l4 4M41 41l4 4M11 45l4-4M41 15l4-4" stroke="#F7A01B" stroke-width="3.5"/>',
    sohbet: '<path d="M5 8h30a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H18l-8 8v-8H5a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="#2E78D2"/><path d="M43 22h7a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2v7l-8-7H26a4 4 0 0 1-4-4v-5h15a6 6 0 0 0 6-6z" fill="#17A293"/><path d="M9 16h20M9 22h13" stroke="#fff" stroke-width="2.5"/>',
    dunya: '<circle cx="28" cy="28" r="22" fill="#3A9BE8"/><path d="M13 14c6-3 10 0 9 5s-7 4-6 9 4 5 2 10c-6-3-10-8-11-13 0-4 2-8 6-11zM33 7c6 1 11 5 14 10l-6 2-6-4zM32 27c5-4 11-3 17 0 0 9-5 16-12 19-3-6 1-9-3-12-3-2-4-5-2-7z" fill="#46B96A"/>',
    bayrak: '<path d="M12 4v48" stroke="#66748A" stroke-width="4"/><path d="M14 7c11-6 18 6 32 0v24c-14 6-21-6-32 0z" fill="#E3262E"/><circle cx="27" cy="19" r="6" fill="#fff"/><circle cx="29" cy="19" r="4.8" fill="#E3262E"/><path d="M36 15.5l1.1 2.3 2.5.4-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.4z" fill="#fff"/>',
    deney: '<path d="M22 5h12v15l13 25a5 5 0 0 1-4.5 7h-29A5 5 0 0 1 9 45l13-25z" fill="#EAF3FC" stroke="#5B7BA6" stroke-width="2.5"/><path d="M17 33h22l6 13a3 3 0 0 1-3 4H14a3 3 0 0 1-3-4z" fill="#8B5CF6"/><circle cx="24" cy="41" r="2.5" fill="#DCCBFF"/><circle cx="33" cy="38" r="2" fill="#DCCBFF"/><path d="M19 5h18" stroke="#5B7BA6" stroke-width="4"/>',
    harita: '<path d="M4 13l15-6 18 6 15-6v36l-15 6-18-6-15 6z" fill="#DDF3E4" stroke="#2A9D54" stroke-width="2.5"/><path d="M19 7v36M37 13v36" stroke="#2A9D54" stroke-width="2"/><path d="M29 14a8 8 0 0 1 8 8c0 6-8 14-8 14s-8-8-8-14a8 8 0 0 1 8-8z" fill="#EF4444"/><circle cx="29" cy="22" r="3" fill="#fff"/>',
    kutu: '<path d="M28 4l22 11v26L28 52 6 41V15z" fill="#D98B3F"/><path d="M28 27v25l22-11V15z" fill="#B96F2A"/><path d="M6 15l22 12 22-12L28 4z" fill="#EFAE68"/><path d="M17 9.5l22 12v8" stroke="#FDE9CC" stroke-width="4"/>',
    soru: '<circle cx="28" cy="28" r="23" fill="#8B5CF6"/><path d="M20.5 22a7.5 7.5 0 1 1 11 6.5c-2.5 1.5-3.5 3-3.5 6M28 41.5v.01" stroke="#fff" stroke-width="5"/>',
    terazi: '<path d="M28 6v42M17 50h22M9 14h38" stroke="#5B6B86" stroke-width="3.5"/><path d="M9 14L2 32h14zM47 14l-7 18h14z" stroke="#8E9BB0" stroke-width="2"/><path d="M2 32h14a7 7 0 0 1-14 0zM40 32h14a7 7 0 0 1-14 0z" fill="#FBBF24"/><circle cx="28" cy="8" r="4" fill="#17A293"/>',
    buyutec: '<circle cx="23" cy="23" r="16" fill="#D8ECFB" stroke="#2B62B8" stroke-width="4.5"/><path d="M15 20a9 9 0 0 1 7-6" stroke="#fff" stroke-width="3"/><path d="M35 35l15 15" stroke="#E07B16" stroke-width="7"/>',
    grafik: '<rect x="4" y="5" width="48" height="46" rx="6" fill="#EEF3FD"/><rect x="11" y="30" width="7" height="14" rx="1.5" fill="#2E9BE6"/><rect x="22" y="22" width="7" height="22" rx="1.5" fill="#17A293"/><rect x="33" y="27" width="7" height="17" rx="1.5" fill="#FBBF24"/><path d="M11 22l13-9 11 6 12-9" stroke="#EF4444" stroke-width="3"/>',
    kalkan: '<path d="M28 3l20 7v15c0 14-8 23-20 28C16 48 8 39 8 25V10z" fill="#17A293"/><path d="M28 3v50C16 48 8 39 8 25V10z" fill="#28B7A6"/><path d="M18 27l7.5 7.5L39 20" stroke="#fff" stroke-width="4.5"/>',
    kopru: '<path d="M2 38h52" stroke="#5B6B86" stroke-width="5"/><path d="M16 10v38M40 10v38" stroke="#E07B16" stroke-width="5"/><path d="M2 32c8-4 12-12 14-20 3 18 21 18 24 0 2 8 6 16 14 20M22 26v12M28 28v10M34 26v10M8 28v10M48 28v10" stroke="#E07B16" stroke-width="2"/><path d="M2 50c5-3 8 3 13 0s8 3 13 0 8 3 13 0 8 3 13 0" stroke="#2E9BE6" stroke-width="3"/>',
    oruntu: '<rect x="5" y="6" width="19" height="19" rx="4" fill="#EF4444"/><circle cx="41" cy="15.5" r="10" fill="#2E9BE6"/><circle cx="14.5" cy="41" r="10" fill="#2E9BE6"/><rect x="31.5" y="31.5" width="19" height="19" rx="4" fill="#EF4444"/>',
    takvim: '<rect x="5" y="8" width="46" height="43" rx="7" fill="#fff" stroke="#C9D5EC" stroke-width="2"/><path d="M5 15a7 7 0 0 1 7-7h32a7 7 0 0 1 7 7v6H5z" fill="#2E78D2"/><path d="M16 4v8M40 4v8" stroke="#17306B" stroke-width="4"/><g fill="#9CC3F2"><rect x="12" y="27" width="7" height="6" rx="1.5"/><rect x="24.5" y="27" width="7" height="6" rx="1.5"/><rect x="37" y="27" width="7" height="6" rx="1.5"/><rect x="12" y="38" width="7" height="6" rx="1.5"/></g><rect x="24.5" y="38" width="7" height="6" rx="1.5" fill="#17A293"/><rect x="37" y="38" width="7" height="6" rx="1.5" fill="#FBBF24"/>',
    ozelgun: '<rect x="5" y="8" width="46" height="43" rx="7" fill="#fff" stroke="#F1CDBE" stroke-width="2"/><path d="M5 15a7 7 0 0 1 7-7h32a7 7 0 0 1 7 7v6H5z" fill="#F0563A"/><path d="M16 4v8M40 4v8" stroke="#8E2A17" stroke-width="4"/><path d="M28 24l3.7 7.5 8.3 1.2-6 5.8 1.4 8.2-7.4-3.9-7.4 3.9 1.4-8.2-6-5.8 8.3-1.2z" fill="#FBBF24"/>',
    kod: '<rect x="3" y="7" width="50" height="42" rx="6" fill="#17306B"/><path d="M3 13a6 6 0 0 1 6-6h38a6 6 0 0 1 6 6v4H3z" fill="#2E78D2"/><path d="M10 12h.01M16 12h.01M22 12h.01" stroke="#fff" stroke-width="3"/><path d="M20 26l-8 7 8 7M36 26l8 7-8 7M31 23l-6 20" stroke="#7FE0D0" stroke-width="3.5"/>',
    robot: '<path d="M28 4v8" stroke="#5B6B86" stroke-width="3"/><circle cx="28" cy="4.5" r="3" fill="#F0432E"/><rect x="8" y="12" width="40" height="30" rx="10" fill="#E8EEF7" stroke="#A9B8D0" stroke-width="2"/><rect x="13" y="18" width="30" height="17" rx="8" fill="#17306B"/><path d="M20 27a2.5 2.5 0 0 1 5 0M31 27a2.5 2.5 0 0 1 5 0" stroke="#4FD8F0" stroke-width="2.8"/><path d="M4 23v9M52 23v9" stroke="#2E78D2" stroke-width="5"/><path d="M18 46h20l3 7H15z" fill="#A9B8D0"/>',
    cark: '<path d="M22 4h8l1 6 5 2 5-4 6 6-4 5 2 5 6 1v8l-6 1-2 5 4 5-6 6-5-4-5 2-1 6h-8l-1-6-5-2-5 4-6-6 4-5-2-5-6-1v-8l6-1 2-5-4-5 6-6 5 4 5-2z" transform="translate(2.5 .5) scale(.96)" fill="#5B7BA6"/><circle cx="28" cy="28" r="9" fill="#EEF3FD"/><circle cx="28" cy="28" r="4" fill="#E07B16"/>',
    palet: '<path d="M28 5C14 5 4 15 4 28s10 23 23 23c4 0 6-3 5-6-2-5 1-9 6-9h6c5 0 8-4 8-9C52 14 42 5 28 5z" fill="#F2D2A6"/><circle cx="16" cy="26" r="4" fill="#EF4444"/><circle cx="22" cy="15" r="4" fill="#FBBF24"/><circle cx="35" cy="14" r="4" fill="#22B14C"/><circle cx="43" cy="24" r="4" fill="#2E7BE6"/><circle cx="18" cy="37" r="4" fill="#8B5CF6"/>',
    roket: '<path d="M34 6c9-4 16-3 17-2 1 1 2 8-2 17-3 7-10 14-18 19L16 25C21 17 27 9 34 6z" fill="#F4F7FB" stroke="#A9B8D0" stroke-width="2"/><path d="M41 4.5c5-1.3 9-1 10-.5s1 5-.5 10z" fill="#EF4444"/><circle cx="37" cy="19" r="5" fill="#2E9BE6" stroke="#17306B" stroke-width="2"/><path d="M20 20l-12 4 8 5zM36 36l-4 12-5-8z" fill="#EF4444"/><path d="M15 34c-6 2-8 9-10 17 8-2 15-4 17-10-3 0-7-3-7-7z" fill="#FBA11B"/>',
    muze: '<path d="M28 4l24 13H4z" fill="#E0B470"/><path d="M4 17h48v5H4zM4 46h48v6H4z" fill="#C08F47"/><path d="M12 24v20M23 24v20M33 24v20M44 24v20" stroke="#EBD0A0" stroke-width="6"/><circle cx="28" cy="12" r="2.5" fill="#8A5A2B"/>',
    kitap: '<path d="M28 13C21 7 12 6 3 8v36c9-2 18-1 25 5 7-6 16-7 25-5V8c-9-2-18-1-25 5z" fill="#2E78D2"/><path d="M28 13c-6-4-13-5-20-4v30c7-1 14 0 20 4 6-4 13-5 20-4V9c-7-1-14 0-20 4z" fill="#fff"/><path d="M28 13v30M13 17c4 0 8 1 11 2M13 24c4 0 8 1 11 2M43 17c-4 0-8 1-11 2M43 24c-4 0-8 1-11 2" stroke="#9DB4D6" stroke-width="2"/>',
    yaprak: '<path d="M50 5C24 5 7 16 7 34c0 5 2 9 4 11C28 47 50 38 50 5z" fill="#35B25F"/><path d="M6 52C12 36 24 24 40 15" stroke="#17693A" stroke-width="3"/><path d="M20 33l-2-11M20 33l12 1M29 23l-1-9M29 23l11 0" stroke="#17693A" stroke-width="2"/>',
    dokun: '<rect x="3" y="4" width="16" height="16" rx="3.5" fill="#EF4444"/><rect x="21" y="4" width="16" height="16" rx="3.5" fill="#FBBF24"/><rect x="3" y="22" width="16" height="16" rx="3.5" fill="#2E9BE6"/><rect x="21" y="22" width="16" height="16" rx="3.5" fill="#22B14C"/><path d="M27 34V22a3.5 3.5 0 0 1 7 0v11l10 2.5a5 5 0 0 1 4 5.5l-1 7a6 6 0 0 1-6 5h-7a8 8 0 0 1-6-3l-8-9a3.3 3.3 0 0 1 5-4.3z" fill="#F9C9A0" stroke="#C98552" stroke-width="2"/>',
    zar: '<rect x="4" y="16" width="32" height="32" rx="7" fill="#E3262E"/><g fill="#fff"><circle cx="12" cy="24" r="3"/><circle cx="28" cy="24" r="3"/><circle cx="20" cy="32" r="3"/><circle cx="12" cy="40" r="3"/><circle cx="28" cy="40" r="3"/></g><circle cx="42" cy="13" r="7" fill="#D9A15B"/><path d="M37 19h10l1 6c-2 5 2 12 4 17H38z" fill="#D9A15B"/><rect x="34" y="42" width="20" height="7" rx="2.5" fill="#A86F2D"/>',
    pano: '<rect x="3" y="7" width="50" height="42" rx="5" fill="#A86F2D"/><rect x="8" y="12" width="40" height="32" rx="2" fill="#E6BE86"/><rect x="12" y="17" width="13" height="13" fill="#FFE066"/><rect x="29" y="16" width="14" height="10" fill="#A9D8FB"/><rect x="28" y="30" width="15" height="10" fill="#FBB6CE"/><rect x="13" y="33" width="11" height="8" fill="#B7EBC6"/><path d="M18.5 17v.01M36 16v.01M35.5 30v.01M18.5 33v.01" stroke="#E3262E" stroke-width="4"/>',
    form: '<rect x="9" y="8" width="38" height="45" rx="6" fill="#5B63D6"/><rect x="14" y="14" width="28" height="34" rx="2" fill="#fff"/><rect x="19" y="3" width="18" height="10" rx="4" fill="#2B2F80"/><path d="M18 23l2 2 4-4M18 32l2 2 4-4M18 41l2 2 4-4" stroke="#17A293" stroke-width="2.5"/><path d="M28 23h10M28 32h10M28 41h7" stroke="#A9B3CF" stroke-width="2.5"/>',
    tahta: '<rect x="3" y="7" width="50" height="35" rx="5" fill="#2B3648"/><rect x="7" y="11" width="42" height="27" rx="2" fill="#1C78C8"/><path d="M13 30c5-14 8-14 9-6s4 4 6-1 5-5 6 1 4 3 8-4" stroke="#fff" stroke-width="3"/><path d="M20 50h16M28 42v8" stroke="#66748A" stroke-width="4"/>',
    telefon: '<rect x="14" y="3" width="28" height="50" rx="6" fill="#17306B"/><rect x="17.5" y="9" width="21" height="36" rx="1.5" fill="#fff"/><rect x="21" y="15" width="14" height="14" rx="4" fill="#E3262E"/><path d="M24 24l3-4 2 3 3-5" stroke="#fff" stroke-width="2"/><path d="M28 33v7M25 37.5l3 3 3-3" stroke="#17A293" stroke-width="2.5"/><path d="M26 49h4" stroke="#A9B8D0" stroke-width="2"/>',
    saat: '<path d="M24 3h8M28 3v7" stroke="#C96F12" stroke-width="4"/><circle cx="28" cy="31" r="21" fill="#F79A1E"/><circle cx="28" cy="31" r="15.5" fill="#fff"/><path d="M28 21v10l7 4" stroke="#2B3648" stroke-width="3.5"/>',
    grup: '<circle cx="15" cy="19" r="7" fill="#17A293"/><circle cx="41" cy="19" r="7" fill="#17A293"/><path d="M3 44c0-9 5-14 12-14s12 5 12 14zM29 44c0-9 5-14 12-14s12 5 12 14z" fill="#28B7A6"/><circle cx="28" cy="23" r="8" fill="#2E78D2"/><path d="M13 51c0-10 6-16 15-16s15 6 15 16z" fill="#4C93E4"/>',
    sekizgen: '<circle cx="28" cy="28" r="23" fill="#7C4DDB"/><g fill="#5B31B4"><circle cx="28" cy="13" r="4"/><circle cx="41" cy="20.5" r="4"/><circle cx="41" cy="35.5" r="4"/><circle cx="28" cy="43" r="4"/><circle cx="15" cy="35.5" r="4"/><circle cx="15" cy="20.5" r="4"/></g><circle cx="28" cy="28" r="5" fill="#fff"/>',
    pentago: '<rect x="3" y="3" width="24" height="24" rx="4" fill="#D92B2B"/><rect x="29" y="3" width="24" height="24" rx="4" fill="#C22020"/><rect x="3" y="29" width="24" height="24" rx="4" fill="#C22020"/><rect x="29" y="29" width="24" height="24" rx="4" fill="#D92B2B"/><g fill="#8E1414"><circle cx="21" cy="10" r="3.5"/><circle cx="35" cy="21" r="3.5"/><circle cx="10" cy="46" r="3.5"/><circle cx="46" cy="36" r="3.5"/></g><g fill="#fff"><circle cx="10" cy="10" r="3.5"/><circle cx="21" cy="21" r="3.5"/><circle cx="35" cy="35" r="3.5"/><circle cx="46" cy="46" r="3.5"/></g><g fill="#16181D"><circle cx="46" cy="10" r="3.5"/><circle cx="10" cy="35" r="3.5"/><circle cx="21" cy="46" r="3.5"/></g>',
    at: '<path d="M17 45c0-9 6-11 7-18l-7 3-5 1-4-5c3-7 8-14 14-17l3-5 4 5c10 2 16 10 16 20 0 7-3 10-3 16z" fill="#C98A3F"/><path d="M31 10c8 3 11 9 11 18 0 6-3 10-3 17" stroke="#8A5A2B" stroke-width="3"/><circle cx="23" cy="18" r="2" fill="#4A2C10"/><rect x="11" y="45" width="34" height="8" rx="3" fill="#8A5A2B"/>',
    tac: '<path d="M6 16l11 11L28 9l11 18 11-11-5 27H11z" fill="#FBBF24"/><rect x="11" y="43" width="34" height="7" rx="2" fill="#E39A12"/><circle cx="6" cy="14" r="3.5" fill="#EF4444"/><circle cx="50" cy="14" r="3.5" fill="#EF4444"/><circle cx="28" cy="7" r="3.5" fill="#2E9BE6"/>',
    satranc: '<rect x="4" y="4" width="48" height="48" rx="4" fill="#F3DDB8"/><path d="M4 4h12v12H4zM28 4h12v12H28zM16 16h12v12H16zM40 16h12v12H40zM4 28h12v12H4zM28 28h12v12H28zM16 40h12v12H16zM40 40h12v12H40z" fill="#A86F2D"/>'
  };
  const resim = (ad, boy = 55) => `<svg class="rs" aria-hidden="true" width="${boy}" height="${boy}" viewBox="0 0 56 56" fill="none" stroke-linecap="round" stroke-linejoin="round">${RESIM[ad] || RESIM.kitap}</svg>`;

  // Hafta başlığından konu resmi: ilk eşleşen kural geçerlidir, bu yüzden özel konular önce yazılır.
  const KONU = [["TATİL", "tatil"], ["TRAFİK", "trafik"], ["GÜNEŞİ TAKİP", "gunes"], ["PARK SENSÖRÜ", "dalga"], ["AKILLI SERA", "sera"], ["AKILLI KAPAK|ULTRASONİK", "ultrasonik"], ["TINKERCAD'DEN", "izgara"], ["TAMAMLAMA", "tamam"],
    ["KIZILÖTESİ", "kumanda"], ["POTANSİYOMETRE", "pot"], ["SERVO", "servo"], ["BUTONLA LED", "led"], ["RGB", "rgb"], ["LDR", "ldr"], ["LCD", "lcd"], ["TERMOMETRE", "termometre"], ["PIR", "hareket"], ["TOPRAK NEM", "saksi"], ["SES SENSÖRÜ", "mikrofon"], ["SU SEVİYE|SUYU", "damla"],
    ["ROBOT ARABA", "araba"], ["DC MOTOR", "motor"], ["TINKERCAD TASARIMI|MODEL TASARIMI|TASARIM ODAKLI", "cetvel"], ["MONTAJ|TERSİNE", "anahtar"], ["HATA AYIKLAMA", "bocek"], ["SUNUM HAZIRLIĞI", "sunum"], ["FUAR|FESTİVAL|KİM KAZANDI|DEĞERLENDİRMESİ", "kupa"],
    ["MİLLÎ UZAY|UZAY|HAVACILIK|GİRİŞİM", "roket"], ["MİLLÎ|LİDERLİK", "bayrak"], ["ÜLKELER|SKA", "dunya"], ["DEĞERLERİMİ|MİSAFİR|İLETİŞİM", "sohbet"], ["YAPAY ZEKÂ", "robot"], ["KODLAMA|ALGORİTMA", "kod"],
    ["HARİTASI", "harita"], ["KUTU", "kutu"], ["ETİK", "kalkan"], ["KAYNAK|DEDEKTİF|GÖRÜNMEZ|İZİNDE|GÖZLEM", "buyutec"], ["IŞIĞIN|IŞIK|YA OLMASAYDI|FİKİR|PROBLEMİ SEÇ|MUCİT", "ampul"], ["VERİ|SAHA", "grafik"], ["KÖPRÜ", "kopru"], ["ÖRÜNTÜ", "oruntu"],
    ["DERS PROGRAMI", "takvim"], ["KARAR|SAVUN|MAHKEME|KANIT|ÇÖZÜMÜMÜ", "terazi"], ["SORU|MERAK", "soru"], ["BİLİM", "deney"], ["YEŞİL|İKLİM|DÖNGÜSEL|SÜRDÜRÜLEBİLİR", "yaprak"], ["MÜZE|MİRAS", "muze"], ["SANAT|TASARIM|YARATICI", "palet"], ["MÜHENDİS|TEKNOLOJİ", "cark"], ["ARAŞTIR", "buyutec"], ["DÜŞÜNME|DODO", "ampul"], ["HİKÂYE", "kitap"]];
  const konuResmi = (baslik) => (KONU.find(([k]) => k.split("|").some((x) => baslik.includes(x))) || [, "kitap"])[1];

  // BÜYÜK HARFLİ plan başlıklarını okunur yazar: "LDR IŞIK SENSÖRÜ: GECE LAMBASI" → "LDR Işık Sensörü: Gece Lambası"
  const AYNEN = { TINKERCAD: "Tinkercad", LDR: "LDR", LED: "LED", RGB: "RGB", PIR: "PIR", LCD: "LCD", DC: "DC", SKA: "SKA", "BİLSEM": "BİLSEM" };
  const KUCUK = ["VE", "İLE", "Mİ", "MI", "MÜ", "MU"];
  function baslikYap(s) {
    let ilk = true;
    return s.replace(/([A-ZÇĞİÖŞÜÂÎÛ]+)((?:['’][A-ZÇĞİÖŞÜÂÎÛ]+)?)/g, (_, k, ek) => {
      const kucuk = !ilk && KUCUK.includes(k); ilk = false;
      return (AYNEN[k] || (kucuk ? k.toLocaleLowerCase("tr") : k[0] + k.slice(1).toLocaleLowerCase("tr"))) + ek.toLocaleLowerCase("tr");
    });
  }

  // ---------- menü ----------
  const MENU = [
    ["plan", "Yıllık Plan", "plan"], ["bu-hafta", "Bu Hafta", "takvim"], ["gunler", "Belirli Gün & AB", "yildiz"], ["projeler", "Projeler", "katman"], ["kulup", "Çocuk Kulübü", "kulup"], ["pano", "Pano", "pano"],
    ["formlar", "Proje Formları", "belge"], ["dokun", "Dokunarak Etkinlik", "dokun"], ["kagit", "Kâğıt Kalem Oyunları", "kalem"], ["canva", "Canva", "palet"], ["araclar", "Tahta Araçları", "ekran"], null,
    ["tekrar.html", "Ders Tekrarı", "tekrar"], ["uygulama.html", "Telefona Kur", "telefon"], ["nasil", "Nasıl Kullanılır?", "yardim"], ["kaynaklar", "Kaynaklar", "kaynak"]
  ];
  const ALT = [["plan", "Plan", "plan"], ["bu-hafta", "Bu Hafta", "takvim"], ["dokun", "Etkinlik", "dokun"], ["kulup", "Kulüp", "kulup"]];
  const PROGRAM = [["D1", "Destek 1", "D1"], ["D3", "Destek 3", "D3"], ["KOD", "Kodlama", "K"]];

  // Yan menüyü ve telefonun alt menüsünü kurar. anaSayfa: index.html içinde miyiz (bağlantılar # ile başlar, program seçimi görünür)?
  function kur(anaSayfa) {
    const git = (y) => y.endsWith(".html") ? y : (anaSayfa ? "" : "index.html") + "#" + y;
    const yan = document.createElement("aside");
    yan.id = "yan"; yan.className = "yan";
    yan.innerHTML = `<a class="yan-marka" href="${git("plan")}" title="Ana sayfa"><span class="yan-isaret"><svg aria-hidden="true" width="23" height="22" viewBox="0 0 23 22" fill="#fff"><path d="M1 3l4-.8V19l-4 .8zM6.5 2h4v17.5h-4zM12.5 2h4v17.5h-4zM18 2.2l4 .8v16.8l-4-.8z"/></svg></span><span class="yan-ad"><b>Öğretmenler Odası</b><small>Akıl ve Zeka Oyunları Atölyesi</small></span></a>
      ${anaSayfa ? `<div class="plan-sec" role="tablist" aria-label="Program seçimi">${PROGRAM.map(([k, ad, kisa]) => `<button data-plan="${k}" role="tab" aria-label="${ad}" title="${ad}"><span class="uzun">${ad}</span><span class="kisa">${kisa}</span></button>`).join("")}</div>` : ""}
      <nav class="yan-menu" aria-label="Ana menü">${MENU.map((m) => m ? `<a href="${git(m[0])}" data-yol="${m[0]}" title="${m[1].replace("&", "&amp;")}">${ikon(m[2])}<span>${m[1].replace("&", "&amp;")}</span></a>` : "<hr>").join("")}
        ${anaSayfa ? `<button type="button" id="btnAyar" title="Ayarlar (öğretmen, okul, sınıf listesi)">${ikon("ayar")}<span>Ayarlar</span></button>` : ""}</nav>
      <div class="yan-resim" aria-hidden="true"></div>`;
    const perde = document.createElement("div"); perde.className = "yan-perde";
    const alt = document.createElement("nav");
    alt.className = "alt-menu"; alt.setAttribute("aria-label", "Hızlı menü");
    alt.innerHTML = ALT.map(([y, ad, ik]) => `<a href="${git(y)}" data-yol="${y}">${ikon(ik, 24)}<span>${ad}</span></a>`).join("") + `<button type="button" aria-expanded="false" aria-controls="yan">${ikon("menu", 24)}<span>Menü</span></button>`;
    document.body.prepend(yan, perde); document.body.append(alt);
    document.body.classList.add("kabuklu");
    const dugme = alt.querySelector("button");
    const ac = (acik) => { document.body.classList.toggle("yan-acik", acik); dugme.setAttribute("aria-expanded", acik); };
    dugme.onclick = () => ac(!document.body.classList.contains("yan-acik"));
    perde.onclick = () => ac(false);
    yan.addEventListener("click", (e) => { if (e.target.closest("a, #btnAyar")) ac(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") ac(false); });
  }
  function aktif(yol) {
    document.querySelectorAll("[data-yol]").forEach((a) => { const o = a.dataset.yol === yol; a.classList.toggle("aktif", o); if (o) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  }

  // ---------- tema ----------
  const koyuMu = () => document.documentElement.dataset.tema === "koyu";
  function temaDegis() {
    const koyu = !koyuMu();
    if (koyu) document.documentElement.dataset.tema = "koyu"; else delete document.documentElement.dataset.tema;
    localStorage.setItem("masa.tema", koyu ? "koyu" : "acik");
    return koyu;
  }

  // Düz HTML'deki yer tutucuları doldurur: data-ik="zil" (çizgi simge), data-rs="telefon" (renkli resim)
  function simgele(kok = document) {
    kok.querySelectorAll("[data-ik]").forEach((x) => { x.innerHTML = ikon(x.dataset.ik, +x.dataset.boy || 22); });
    kok.querySelectorAll("[data-rs]").forEach((x) => { x.innerHTML = resim(x.dataset.rs, +x.dataset.boy || 55); });
  }

  return { ikon, resim, konuResmi, baslikYap, MENU, kur, aktif, temaDegis, simgele };
})();
