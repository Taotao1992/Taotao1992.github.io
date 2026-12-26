/* Small 3D globe for the footer of taotao1992.github.io. No dependencies.
   The land is real relief: a coastline distance map (Natural Earth, public domain) is ray-marched in the fragment shader.
   The visitor's place comes from the browser's time zone and never leaves the page. */
(() => {
  'use strict';
  const el = document.querySelector('[data-globe]');
  if (!el || !('IntersectionObserver' in window)) return;
  const saver = navigator.connection && navigator.connection.saveData;
  if (saver) return;
  const coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- where things are ---------- */
  const HOME = [-27.56, 151.95]; // UniSQ Toowoomba
  const ZONES = 'Africa:Abidjan+5-4,Accra+6+0,Addis_Ababa+9+39,Algiers+37+3,Asmara+15+39,Asmera+15+39,Bamako+13-8,Bangui+4+19,Banjul+13-17,Bissau+12-16,Blantyre-16+35,Brazzaville-4+15,Bujumbura-3+29,Cairo+30+31,Casablanca+34-8,Ceuta+36-5,Conakry+10-14,Dakar+15-17,Dar_es_Salaam-7+39,Djibouti+12+43,Douala+4+10,El_Aaiun+27-13,Freetown+8-13,Gaborone-25+26,Harare-18+31,Johannesburg-26+28,Juba+5+32,Kampala+0+32,Khartoum+16+33,Kigali-2+30,Kinshasa-4+15,Lagos+6+3,Libreville+0+9,Lome+6+1,Luanda-9+13,Lubumbashi-12+27,Lusaka-15+28,Malabo+4+9,Maputo-26+33,Maseru-29+28,Mbabane-26+31,Mogadishu+2+45,Monrovia+6-11,Nairobi-1+37,Ndjamena+12+15,Niamey+14+2,Nouakchott+18-16,Ouagadougou+12-2,Porto-Novo+6+3,Sao_Tome+0+7,Tripoli+33+13,Tunis+37+10,Windhoek-23+17|America:Adak+52-177,Anchorage+61-150,Anguilla+18-63,Antigua+17-62,Araguaina-7-48,Argentina/Buenos_Aires-35-58,Argentina/Catamarca-28-66,Argentina/Cordoba-31-64,Argentina/Jujuy-24-65,Argentina/La_Rioja-29-67,Argentina/Mendoza-33-69,Argentina/Rio_Gallegos-52-69,Argentina/Salta-25-65,Argentina/San_Juan-32-69,Argentina/San_Luis-33-66,Argentina/Tucuman-27-65,Argentina/Ushuaia-55-68,Aruba+12-70,Asuncion-25-58,Atikokan+49-92,Bahia-13-39,Bahia_Banderas+21-105,Barbados+13-60,Belem-1-48,Belize+18-88,Blanc-Sablon+51-57,Boa_Vista+3-61,Bogota+5-74,Boise+44-116,Buenos_Aires-35-58,Cambridge_Bay+69-105,Campo_Grande-20-55,Cancun+21-87,Caracas+10-67,Catamarca-28-66,Cayenne+5-52,Cayman+19-81,Chicago+42-88,Chihuahua+29-106,Ciudad_Juarez+32-106,Coral_Harbour+49-92,Cordoba-31-64,Costa_Rica+10-84,Coyhaique-46-72,Creston+49-117,Cuiaba-16-56,Curacao+12-69,Danmarkshavn+77-19,Dawson+64-139,Dawson_Creek+56-120,Denver+40-105,Detroit+42-83,Dominica+15-61,Edmonton+54-113,Eirunepe-7-70,El_Salvador+14-89,Fort_Nelson+59-123,Fortaleza-4-38,Glace_Bay+46-60,Godthab+64-52,Goose_Bay+53-60,Grand_Turk+21-71,Grenada+12-62,Guadeloupe+16-62,Guatemala+15-91,Guayaquil-2-80,Guyana+7-58,Halifax+45-64,Havana+23-82,Hermosillo+29-111,Indiana/Indianapolis+40-86,Indiana/Knox+41-87,Indiana/Marengo+38-86,Indiana/Petersburg+38-87,Indiana/Tell_City+38-87,Indiana/Vevay+39-85,Indiana/Vincennes+39-88,Indiana/Winamac+41-87,Indianapolis+40-86,Inuvik+68-134,Iqaluit+64-68,Jamaica+18-77,Jujuy-24-65,Juneau+58-134,Kentucky/Louisville+38-86,Kentucky/Monticello+37-85,Kralendijk+12-68,La_Paz-16-68,Lima-12-77,Los_Angeles+34-118,Louisville+38-86,Lower_Princes+18-63,Maceio-10-36,Managua+12-86,Manaus-3-60,Marigot+18-63,Martinique+15-61,Matamoros+26-98,Mazatlan+23-106,Mendoza-33-69,Menominee+45-88,Merida+21-90,Metlakatla+55-132,Mexico_City+19-99,Miquelon+47-56,Moncton+46-65,Monterrey+26-100,Montevideo-35-56,Montreal+44-79,Montserrat+17-62,Nassau+25-77,New_York+41-74,Nome+64-165,Noronha-4-32,North_Dakota/Beulah+47-102,North_Dakota/Center+47-101,North_Dakota/New_Salem+47-101,Nuuk+64-52,Ojinaga+30-104,Panama+9-80,Paramaribo+6-55,Phoenix+33-112,Port-au-Prince+19-72,Port_of_Spain+11-62,Porto_Velho-9-64,Puerto_Rico+18-66,Punta_Arenas-53-71,Rankin_Inlet+63-92,Recife-8-35,Regina+50-105,Resolute+75-95,Rio_Branco-10-68,Santarem-2-55,Santiago-33-71,Santo_Domingo+18-70,Sao_Paulo-24-47,Scoresbysund+70-22,Sitka+57-135,St_Barthelemy+18-63,St_Johns+48-53,St_Kitts+17-63,St_Lucia+14-61,St_Thomas+18-65,St_Vincent+13-61,Swift_Current+50-108,Tegucigalpa+14-87,Thule+77-69,Tijuana+33-117,Toronto+44-79,Tortola+18-65,Vancouver+49-123,Whitehorse+61-135,Winnipeg+50-97,Yakutat+60-140|Antarctica:Casey-66+111,Davis-69+78,DumontDUrville-67+140,Macquarie-54+159,Mawson-68+63,McMurdo-78+167,Palmer-65-64,Rothera-68-68,Syowa-69+40,Troll-72+3,Vostok-78+107|Arctic:Longyearbyen+78+16|Asia:Aden+13+45,Almaty+43+77,Amman+32+36,Anadyr+65+177,Aqtau+45+50,Aqtobe+50+57,Ashgabat+38+58,Atyrau+47+52,Baghdad+33+44,Bahrain+26+51,Baku+40+50,Bangkok+14+101,Barnaul+53+84,Beirut+34+36,Bishkek+43+75,Brunei+5+115,Calcutta+23+88,Chita+52+113,Chongqing+31+121,Colombo+7+80,Dacca+24+90,Damascus+34+36,Dhaka+24+90,Dili-9+126,Dubai+25+55,Dushanbe+39+69,Famagusta+35+34,Gaza+32+34,Harbin+31+121,Hebron+32+35,Ho_Chi_Minh+11+107,Hong_Kong+22+114,Hovd+48+92,Irkutsk+52+104,Jakarta-6+107,Jayapura-3+141,Jerusalem+32+35,Kabul+35+69,Kamchatka+53+159,Karachi+25+67,Kathmandu+28+85,Katmandu+28+85,Khandyga+63+136,Kolkata+23+88,Krasnoyarsk+56+93,Kuala_Lumpur+3+102,Kuching+2+110,Kuwait+29+48,Macao+22+114,Macau+22+114,Magadan+60+151,Makassar-5+119,Manila+15+121,Muscat+24+59,Nicosia+35+33,Novokuznetsk+54+87,Novosibirsk+55+83,Omsk+55+73,Oral+51+51,Phnom_Penh+12+105,Pontianak+0+109,Pyongyang+39+126,Qatar+25+52,Qostanay+53+64,Qyzylorda+45+65,Rangoon+17+96,Riyadh+25+47,Saigon+11+107,Sakhalin+47+143,Samarkand+40+67,Seoul+38+127,Shanghai+31+121,Singapore+1+104,Srednekolymsk+67+154,Taipei+25+122,Tashkent+41+69,Tbilisi+42+45,Tehran+36+51,Thimbu+27+90,Thimphu+27+90,Tokyo+36+140,Tomsk+56+85,Ujung_Pandang-5+119,Ulaanbaatar+48+107,Ulan_Bator+48+107,Urumqi+44+88,Ust-Nera+65+143,Vientiane+18+103,Vladivostok+43+132,Yakutsk+62+130,Yangon+17+96,Yekaterinburg+57+61,Yerevan+40+44|Atlantic:Azores+38-26,Bermuda+32-65,Canary+28-15,Cape_Verde+15-24,Faeroe+62-7,Faroe+62-7,Madeira+33-17,Reykjavik+64-22,South_Georgia-54-37,St_Helena-16-6,Stanley-52-58|Australia:Adelaide-35+139,Brisbane-27+153,Broken_Hill-32+141,Canberra-34+151,Darwin-12+131,Eucla-32+129,Hobart-43+147,Lindeman-20+149,Lord_Howe-32+159,Melbourne-38+145,Perth-32+116,Queensland-27+153,Sydney-34+151|Europe:Amsterdam+52+5,Andorra+42+2,Astrakhan+46+48,Athens+38+24,Belgrade+45+20,Berlin+52+13,Bratislava+48+17,Brussels+51+4,Bucharest+44+26,Budapest+48+19,Busingen+48+9,Chisinau+47+29,Copenhagen+56+13,Dublin+53-6,Gibraltar+36-5,Guernsey+49-3,Helsinki+60+25,Isle_of_Man+54-4,Istanbul+41+29,Jersey+49-2,Kaliningrad+55+20,Kiev+50+31,Kirov+59+50,Kyiv+50+31,Lisbon+39-9,Ljubljana+46+15,London+52+0,Luxembourg+50+6,Madrid+40-4,Malta+36+15,Mariehamn+60+20,Minsk+54+28,Monaco+44+7,Moscow+56+38,Oslo+60+11,Paris+49+2,Podgorica+42+19,Prague+50+14,Riga+57+24,Rome+42+12,Samara+53+50,San_Marino+44+12,Sarajevo+44+18,Saratov+52+46,Simferopol+45+34,Skopje+42+21,Sofia+43+23,Stockholm+59+18,Tallinn+59+25,Tirane+41+20,Ulyanovsk+54+48,Vaduz+47+10,Vatican+42+12,Vienna+48+16,Vilnius+55+25,Volgograd+49+44,Warsaw+52+21,Zagreb+46+16,Zurich+47+9|Indian:Antananarivo-19+48,Chagos-7+72,Christmas-10+106,Cocos-12+97,Comoro-12+43,Kerguelen-49+70,Mahe-5+55,Maldives+4+74,Mauritius-20+58,Mayotte-13+45,Reunion-21+55|Pacific:Apia-14-172,Auckland-37+175,Bougainville-6+156,Chatham-44-177,Chuuk+7+152,Easter-27-109,Efate-18+168,Enderbury-3-172,Fakaofo-9-171,Fiji-18+178,Funafuti-9+179,Galapagos-1-90,Gambier-23-135,Guadalcanal-10+160,Guam+13+145,Honolulu+21-158,Kanton-3-172,Kiritimati+2-157,Kosrae+5+163,Kwajalein+9+167,Majuro+7+171,Marquesas-9-140,Midway+28-177,Nauru-1+167,Niue-19-170,Norfolk-29+168,Noumea-22+166,Pago_Pago-14-171,Palau+7+134,Pitcairn-25-130,Pohnpei+7+158,Ponape+7+158,Port_Moresby-10+147,Rarotonga-21-160,Saipan+15+146,Tahiti-18-150,Tarawa+1+173,Tongatapu-21-175,Truk+7+152,Wake+19+167,Wallis-13-176';
  function place() {
    if (el.dataset.at) return el.dataset.at.split(',').map(Number); // for testing
    let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return null; }
    const cut = z.indexOf('/'); if (cut < 0) return null;
    const group = ZONES.split('|').find(g => g.startsWith(z.slice(0, cut) + ':')); if (!group) return null;
    const name = z.slice(cut + 1), hit = group.slice(cut + 1).split(',').find(e => e.startsWith(name) && /^[+-]\d+[+-]\d+$/.test(e.slice(name.length)));
    if (!hit) return null;
    const m = hit.slice(name.length).match(/([+-]\d+)([+-]\d+)/); return [+m[1], +m[2]];
  }
  const R = Math.PI / 180, vec = p => [Math.cos(p[0] * R) * Math.sin(p[1] * R), Math.sin(p[0] * R), Math.cos(p[0] * R) * Math.cos(p[1] * R)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const you = place(), A = vec(HOME); let B = you && vec(you), gap = B ? Math.acos(Math.max(-1, Math.min(1, dot(A, B)))) : 0;
  const near = !!B && gap < 5 * R; if (near) B = null; // same city: one pin is enough
  const band = el.closest('.visitor-band'), key = live => { if (band) band.classList.toggle('has-visitor', live && !!B); };

  /* ---------- shaders ---------- */
  const VS = `#version 300 es
in vec2 aQ; void main(){ gl_Position = vec4(aQ, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec4 uV;            /* centre x, y, pixels per unit, camera distance */
uniform mat3 uM;            /* globe -> view */
uniform sampler2D uT; uniform vec3 uA, uB; uniform vec4 uS; /* has visitor pin, ring size, ring strength, ring place (0 = A, 1 = B) */
const float DEG = 57.29578, HT = .026;
float coast(vec3 g){ vec2 u = vec2(atan(g.x, g.z) / 6.2831853 + .5, .5 - asin(clamp(g.y, -1., 1.)) / 3.1415927); return (textureLod(uT, u, 0.).r * 2. - 1.) * 5.; }
float rise(float s){ float t = clamp((s + .22) / 1.05, 0., 1.); return HT * (1. - (1. - t) * (1. - t)); }
float soft(vec3 r, vec3 m, vec3 t, vec3 b, vec2 h, float w){ float z = dot(r, m); if (z < .03) return 0.; vec2 q = abs(vec2(dot(r, t), dot(r, b)) / z) - h, s = 1. - smoothstep(-w, w, q); return s.x * s.y; }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
/* a small ball on a stem: returns colour with coverage */
vec4 pin(vec3 ro, vec3 rd, vec3 d, vec3 col, float px, float tG, vec3 L){
  vec3 top = d * 1.135, s0 = d * 1.0; vec4 res = vec4(0.);
  /* stem: closest approach between the ray and the segment */
  vec3 u = top - s0, w = ro - s0; float a = dot(u, u), b = dot(u, rd), dd = dot(u, w), e = dot(rd, w), den = a - b * b;
  float sc = clamp((dd - b * e) / den, 0., 1.), tc = dot(s0 + u * sc - ro, rd); vec3 q = ro + rd * tc - (s0 + u * sc); float cov = clamp((.0085 - length(q)) / px + .5, 0., 1.);
  if (cov > 0. && tc < tG + .004) res = vec4(lin(vec3(.86, .9, .97)) * .8, 1.) * cov;
  float r = .046; vec3 oc = ro - top; float tb = -dot(oc, rd); vec3 cl = oc + rd * tb; float m = length(cl), k = clamp((r - m) / px + .5, 0., 1.);
  if (k > 0. && tb < tG + .03){
    float hh = sqrt(max(r * r - min(m * m, r * r * .998), 0.)); vec3 n = normalize(oc + rd * (tb - hh));
    float df = clamp(dot(n, L) * .62 + .5, 0., 1.), sp = pow(max(dot(n, normalize(L - rd)), 0.), 60.);
    vec3 c = col * (.32 + .95 * df) + sp * 1.1 + pow(1. - max(dot(n, -rd), 0.), 3.) * .16; res = vec4(c, 1.) * k + res * (1. - k);
  }
  return res;
}
void main(){
  vec2 p = (gl_FragCoord.xy - uV.xy) / uV.z; float D = uV.w; vec3 ro = vec3(0., 0., D), rd = normalize(vec3(p, -D)); /* image plane through the centre */
  float px = 1. / uV.z, b = dot(ro, rd), c0 = D * D; float ne = sqrt(max(c0 - b * b, 0.)); /* ne: how close the ray passes to the centre */
  vec3 L = normalize(vec3(-.58, .70, .62)); vec4 col = vec4(0.); float tG = 1e3; mat3 I = transpose(uM);
  float ho = 1. + HT, dO = b * b - c0 + ho * ho;
  if (dO > 0.){
    float t0 = -b - sqrt(dO), dI = b * b - c0 + 1.; bool in_ = dI > 0.; float t1 = in_ ? -b - sqrt(dI) : -b; /* the shell between sea level and the land top */
    float t = t0, hit = -1., last = t0; const int N = 18;
    for (int i = 1; i <= N; i++){ t = mix(t0, t1, float(i) / float(N)); vec3 q = ro + rd * t; float r = length(q); if (r < 1. + rise(coast(I * (q / r)))) { hit = t; break; } last = t; }
    bool land = hit > 0. && hit < t1 - 1e-4;
    if (land){ float a = last, z = hit; for (int i = 0; i < 5; i++){ float m = .5 * (a + z); vec3 q = ro + rd * m; float r = length(q); if (r < 1. + rise(coast(I * (q / r)))) z = m; else a = m; } hit = z; }
    if (land || in_){
      tG = land ? hit : t1; vec3 q = ro + rd * tG, N0 = normalize(q), g = I * N0, n = N0; float s = coast(g);
      vec3 T = normalize(cross(abs(g.y) > .98 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), g)), Bt = cross(g, T); float e = .0062;
      float hx = rise(coast(normalize(g + T * e))) - rise(coast(normalize(g - T * e))), hy = rise(coast(normalize(g + Bt * e))) - rise(coast(normalize(g - Bt * e)));
      float up = smoothstep(-.06, .34, s); /* sea to land, one soft pixel wide */
      n = normalize(N0 - uM * (T * hx + Bt * hy) / (2. * e) * up);
      float nv = max(dot(n, -rd), 0.), n0 = max(dot(N0, -rd), 0.);
      /* sea: the blue to violet of the portrait card */
      float gr = clamp(dot(q.xy, vec2(.42, -.52)) + .5, 0., 1.);
      vec3 sea = mix(lin(vec3(.27, .62, 1.)), lin(vec3(.21, .41, .95)), smoothstep(0., .55, gr)); sea = mix(sea, lin(vec3(.40, .25, .87)), smoothstep(.5, 1.05, gr));
      float lonD = atan(g.x, g.z) * DEG, latD = asin(clamp(g.y, -1., 1.)) * DEG, wd = px * DEG / max(n0, .12);
      float gl = min(abs(fract(lonD / 30. + .5) - .5) * 30. * cos(latD / DEG), abs(fract(latD / 30. + .5) - .5) * 30.); sea += .055 * (1. - smoothstep(.0, 1.15 * wd + .12, gl)) * smoothstep(80., 66., abs(latD));
      vec3 lnd = lin(vec3(.965, .98, 1.));
      float df = clamp((dot(n, L) + .42) / 1.42, 0., 1.); df *= df * .35 + .65; float sky = .5 + .5 * n.y;
      vec3 lit = vec3(1.02, 1., .97) * df * 1.12 + mix(vec3(.17, .16, .30), vec3(.30, .36, .47), sky);
      vec3 Lt = L - N0 * dot(L, N0); float sh = 0.; if (length(Lt) > .02){ vec3 h1 = I * normalize(N0 + normalize(Lt) * .020), h2 = I * normalize(N0 + normalize(Lt) * .038); sh = max(smoothstep(-.1, .8, coast(h1)), .55 * smoothstep(-.1, .8, coast(h2))) * smoothstep(0., .35, length(Lt)); }
      float ao = mix(.70, 1., smoothstep(.25, -2.2, s));
      vec3 ll = vec3(1.02, 1., .97) * df * 1.22 + mix(vec3(.20, .21, .44), vec3(.38, .47, .64), sky);
      vec3 cs = sea * (.30 + 1.0 * lit) * mix(1., .70, sh) * ao, cl = lnd * ll * mix(.84, 1., smoothstep(.0, 1.6, s));
      vec3 H = normalize(L - rd), rf = reflect(rd, N0), m = normalize(vec3(-.62, .80, .86)), tt = normalize(cross(vec3(0., 1., 0.), m));
      cs += vec3(1.) * (.20 * soft(rf, m, tt, cross(m, tt), vec2(.36, .24), .30) + .10 * pow(max(dot(N0, H), 0.), 16.));
      cl += .05 * pow(max(dot(n, H), 0.), 18.);
      vec3 c = mix(cs, cl, up); float fr = pow(1. - n0, 3.2); c = mix(c, mix(lin(vec3(.66, .82, 1.)) * (.55 + .6 * df), lin(vec3(.50, .66, .97)) * (.62 + .30 * df), up), fr * mix(.62, .78, up));
      /* ring that spreads from the visitor's place */
      vec3 rp = uS.w > .5 ? uB : uA; float an = acos(clamp(dot(N0, rp), -1., 1.)) * DEG, wr = max(wd * 1.1, .55); vec3 rc = uS.w > .5 ? lin(vec3(.18, .83, .75)) : lin(vec3(.98, .68, .18));
      c = mix(c, rc, uS.z * (1. - smoothstep(0., wr, abs(an - uS.y))) * step(.01, uS.z)); c = mix(c, c * .55, .55 * (1. - smoothstep(.2, 2.4, an)));
      if (uS.x > .5){ float a2 = acos(clamp(dot(N0, uA), -1., 1.)) * DEG; c = mix(c, c * .55, .55 * (1. - smoothstep(.2, 2.4, a2))); }
      col = vec4(c, land ? 1. : clamp((1. - ne) / px + .5, 0., 1.)); col.rgb *= col.a;
    }
  }
  /* thin air */
  float air = ne > .985 && b < 0. ? max(exp(-max(ne - 1., 0.) * 30.) * .36 - .014, 0.) : 0.; col += vec4(lin(vec3(.42, .66, 1.)), 1.) * air * (1. - col.a);
  vec4 q1 = pin(ro, rd, uA, lin(vec3(.98, .66, .12)), px, tG, L); col = q1 + col * (1. - q1.a);
  if (uS.x > .5){ vec4 q2 = pin(ro, rd, uB, lin(vec3(.05, .72, .64)), px, tG, L); col = q2 + col * (1. - q2.a); }
  vec3 c = col.a > 0. ? col.rgb / col.a : vec3(0.); c = c / (1. + max(max(c.r, max(c.g, c.b)) - .86, 0.) * .9); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  o = vec4(c * col.a, col.a);
}`;
  const AVS = `#version 300 es
in vec2 aK; uniform vec4 uV; uniform vec2 uZ; uniform mat3 uM; uniform vec3 uA, uB; uniform vec3 uG; /* angle, lift, line width in px */
out float vS, vT, vH;
vec3 at(float t){ float w = uG.x, s = sin(w); vec3 d = (sin((1. - t) * w) * uA + sin(t * w) * uB) / s; return uM * d * (1.135 + uG.y * sin(3.1415927 * t)); }
vec2 scr(vec3 q){ return q.xy * uV.w / (uV.w - q.z) * uV.z; }
void main(){
  vec3 q = at(aK.x), r = at(aK.x + .004); vec2 a = scr(q), d = normalize(scr(r) - a); vec2 n = vec2(-d.y, d.x);
  vec3 ro = vec3(0., 0., uV.w), v = q - ro; float l = length(v); v /= l; float b = -dot(ro, v), ne = sqrt(max(dot(ro, ro) - b * b, 0.));
  vH = l > b ? smoothstep(.985, 1.012, ne) : 1.; vS = aK.y; vT = aK.x;
  gl_Position = vec4((uV.xy + a + n * aK.y * (uG.z * .5 + 1.)) / uZ * 2. - 1., 0., 1.);
}`;
  const AFS = `#version 300 es
precision highp float; in float vS, vT, vH; uniform vec3 uG; uniform float uP; out vec4 o;
void main(){
  float w = uG.z * .5, a = clamp(w + .5 - abs(vS) * (w + 1.), 0., 1.) * vH * smoothstep(0., .03, vT) * smoothstep(1., .97, vT);
  vec3 c = mix(vec3(.98, .70, .22), vec3(.13, .80, .72), smoothstep(.12, .88, vT)); float g = uP < 0. ? 0. : exp(-pow((vT - uP) * 11., 2.));
  c = mix(c, vec3(1.), g * .75); a *= .80 + .20 * g; o = vec4(c * a, a);
}`;

  /* ---------- set-up ---------- */
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); let gl, P, Q, quad, arc, ready = false, dead = false;
  function begin(vs, fs, name) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, name); gl.linkProgram(p); return p;
  }
  async function finish(p) {
    const x = gl.getExtension('KHR_parallel_shader_compile'); /* compiles off the main thread where it exists */
    if (x) for (let i = 0; i < 200 && !gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR); i++) await new Promise(r => setTimeout(r, 25));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error((gl.getProgramInfoLog(p) || '') + gl.getAttachedShaders(p).map(h => gl.getShaderInfoLog(h)).join(' '));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  const strip = data => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return v; };
  const SEG = 72;
  async function start() {
    try {
      const im = new Image(); im.src = el.dataset.globe; await im.decode();
      gl = cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: !!el.dataset.keep }); if (!gl) return;
      P = begin(VS, FS, 'aQ'); Q = begin(AVS, AFS, 'aK'); P = await finish(P); Q = await finish(Q); quad = strip([-1, -1, 1, -1, -1, 1, 1, 1]);
      const k = []; for (let i = 0; i <= SEG; i++) k.push(i / SEG, -1, i / SEG, 1); arc = strip(k);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      cv.addEventListener('webglcontextlost', () => { dead = true; el.classList.remove('is-live'); key(false); });
      el.appendChild(cv); size(); input(); ready = true; t0 = performance.now(); draw(t0); el.classList.add('is-live'); key(true); kick();
    } catch (e) { dead = true; if (cv.parentNode) cv.remove(); if (el.dataset.keep) console.error(e); }
  }
  let W = 1, H = 1, K = 1;
  function size() { const d = Math.min(window.devicePixelRatio || 1, 2), w = el.clientWidth, h = el.clientHeight; K = d * (d < 1.5 ? 2 : coarse ? 1.2 : 1.5); W = Math.round(w * K); H = Math.round(h * K); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } }

  /* ---------- pose: which point of the earth faces the reader ---------- */
  const mid = () => {
    if (!B) return you || HOME;
    const far = gap > 2.72, t = far ? 1 - 1.02 / gap : .5, w = [Math.sin((1 - t) * gap), Math.sin(t * gap)]; /* a point on the line between the two places */
    let v = [0, 1, 2].map(i => A[i] * w[0] + B[i] * w[1]), l = Math.hypot(...v); v = v.map(x => x / l);
    let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; l = Math.hypot(...n) || 1;
    const lo = Math.atan2(v[0], v[2]), west = n[0] * Math.cos(lo) - n[2] * Math.sin(lo) < 0 ? 1 : -1, k = west * Math.max(.09, .44 * (1 - Math.pow(gap / 2.5, 2))); /* step aside, so that the arc reads as an arc */
    v = v.map((x, i) => x + n[i] / l * k); l = Math.hypot(...v); return [Math.asin(v[1] / l) / R, Math.atan2(v[0], v[2]) / R];
  };
  const aim = mid(); aim[0] = Math.max(-30, Math.min(38, aim[0]));
  let lon = aim[1], lat = aim[0], vx = 0, vy = 0, held = false, rest = 0, spin = 0, t0 = 0, last = 0, raf = 0, on = false, shown = 0;
  const ROLL = -.12;
  function matrix(lo, la) { const a = -lo * R, b = la * R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), c = Math.cos(ROLL), s = Math.sin(ROLL);
    /* roll * tilt * turn, column major */
    const m = [[ca, 0, sa], [sb * sa, cb, -sb * ca], [-cb * sa, sb, cb * ca]], r = [m[0].map((x, i) => c * x - s * m[1][i]), m[0].map((x, i) => s * x + c * m[1][i]), m[2]];
    return [r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1], r[0][2], r[1][2], r[2][2]]; }
  const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  function draw(now) {
    const T = (now - t0) / 1000, e = calm ? 1 : 1 - Math.pow(1 - Math.min(1, T / 1.6), 4), m = matrix(lon - (1 - e) * 70, lat), D = 5.4, unit = Math.min(W, H) * .5 * .79, cx = W / 2, cy = H / 2;
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const a = app(m, A), b = B ? app(m, B) : [0, 0, 0], ph = calm ? .35 : (T % 2.8) / 2.8, u = P.u;
    gl.useProgram(P.p); gl.disable(gl.BLEND); gl.uniform4f(u.uV, cx, cy, unit, D); gl.uniformMatrix3fv(u.uM, false, m); gl.uniform1i(u.uT, 0); gl.uniform3fv(u.uA, a); gl.uniform3fv(u.uB, b);
    gl.uniform4f(u.uS, B ? 1 : 0, 2 + 10 * (1 - Math.pow(1 - ph, 2)), (B || near) ? .85 * Math.pow(1 - ph, 1.4) : 0, B ? 1 : 0);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (B) {
      const v = Q.u; gl.useProgram(Q.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(v.uV, cx, cy, unit, D); gl.uniform2f(v.uZ, W, H); gl.uniformMatrix3fv(v.uM, false, m); gl.uniform3fv(v.uA, A); gl.uniform3fv(v.uB, B);
      gl.uniform3f(v.uG, gap, .015 + .085 * gap / Math.PI * (gap / Math.PI + 1), 1.55 * K); gl.uniform1f(v.uP, calm ? -1 : 1.15 - (T % 3.6) / 3.6 * 1.3); gl.bindVertexArray(arc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2);
    }
    gl.bindVertexArray(null);
  }

  /* ---------- turning ---------- */
  function input() {
    let id = null, x, y; const stop = e => { if (e.pointerId !== id) return; id = null; held = false; el.classList.remove('is-grabbed'); rest = performance.now() + 2200; spin = 0; kick(); };
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; vx = vy = 0; held = true; el.setPointerCapture(id); el.classList.add('is-grabbed'); kick(); });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const k = 62 / (Math.min(el.clientWidth, el.clientHeight) * .395), dx = (e.clientX - x) * k, dy = (e.clientY - y) * k; x = e.clientX; y = e.clientY; lon -= dx; lat = Math.max(-70, Math.min(70, lat + dy)); vx = vx * .5 - dx * 30; vy = vy * .5 + dy * 30; kick(); });
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
  }
  function kick() { if (!raf && ready && !dead && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; if (dead || !on || document.hidden) return;
    const quick = held || Math.abs(vx) + Math.abs(vy) > 6 || now - t0 < 1800; if (!quick && now - shown < 28) { raf = requestAnimationFrame(loop); return; } shown = now;
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (!held) {
      const f = Math.exp(-dt * 3.6); lon += vx * dt; lat = Math.max(-70, Math.min(70, lat + vy * dt)); vx *= f; vy *= f;
      if (!calm && now > rest && now - t0 > 4200) { spin = Math.min(1, spin + dt / 2.5); lon += 4.2 * spin * dt; lat += (aim[0] - lat) * Math.min(1, dt * .35 * spin); }
    }
    draw(now); if (!calm || held || Math.abs(vx) + Math.abs(vy) > .4) raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver((es, ob) => { if (es.some(e => e.isIntersecting)) { ob.disconnect(); start(); } }, { rootMargin: '400px' }).observe(el);
  new IntersectionObserver(es => { const was = on; on = es[es.length - 1].isIntersecting; if (on && !was && ready && !el.dataset.seen) { el.dataset.seen = 1; t0 = performance.now(); } if (on) kick(); }, { threshold: .15 }).observe(el);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => { if (ready && !dead) { size(); draw(performance.now()); } }, { passive: true });
  if (el.dataset.keep) window.__globe = { pose(lo, la, t) { lon = lo; lat = la; t0 = performance.now() - (t || 9000); draw(performance.now()); } };
})();
