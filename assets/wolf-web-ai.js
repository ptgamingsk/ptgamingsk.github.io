/* WOLF AI WEB ASSISTANT 1.1 — local, deterministic community assistant.
 * Messages stay in the browser; public website JSON is read only when needed.
 * No external AI API, credentials, tracking, cookies, or stored conversation.
 */
(function (global) {
  'use strict';
  const ZONE = 'Europe/Bratislava';
  const DATA = Object.freeze(['kick-stats.json', 'youtube-stats.json', 'facebook-stats.json', 'stream-program.json', 'web-notify.json']);
  const LINKS = Object.freeze({
    kick: 'https://kick.com/ptgamingsk',
    youtube: 'https://www.youtube.com/@PTGamingSK',
    roblox: 'https://www.youtube.com/@PTGamingSKRoblox',
    twitch: 'https://www.twitch.tv/ptgamingsk',
    facebook: 'https://www.facebook.com/PTGamingSK/',
    discord: 'https://discord.gg/RSHP5XMgYN',
    support: 'https://discord.gg/4zcpWN4BNx',
    schedule: 'rozvrh.html',
    stats: 'statistiky.html',
    videos: 'https://www.youtube.com/@PTGamingSK/videos',
    clips: 'https://www.youtube.com/@PTGamingSK/shorts',
    community: 'socialne-siete.html#discord',
    feedback: 'komunita.html#navrhy',
    history: 'https://www.youtube.com/@PTGamingSK/streams',
    vip: 'pravidla-vip-sutaze.html',
    collections: 'projekty.html#kolekcie',
    merch: 'projekty.html#produkty',
    night: 'projekty.html#nocna-svorka-2027',
    app: 'projekty.html#aplikacia',
    changelog: 'zmeny-aplikacie.html',
    software: 'software/index.html',
    games: 'https://www.youtube.com/@PTGamingSK/videos',
    news: 'index.html#wolf-web-novinky',
    latest: 'index.html#wolf-latest-uploads',
    login: 'prihlasenie.html',
    profile: 'moj-profil.html',
    social: 'socialne-siete.html',
    about: 'omne.html',
    directory: 'kategorie.html'
  });
  const clean = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const validCount = v => Number.isSafeInteger(v) && v >= 0;
  const validDate = (s, now) => {
    const n = typeof s === 'string' ? Date.parse(s) : NaN;
    return Number.isFinite(n) && n <= now + 120000 ? n : null;
  };
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const localFields = t => Object.fromEntries(timeFormatter.formatToParts(new Date(t))
    .filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
  const pad = x => String(x).padStart(2, '0');
  const dateKey = p => [p.year, pad(p.month), pad(p.day)].join('-');
  const keyAt = t => dateKey(localFields(t));
  const dayIndex = p => new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() || 7;
  const byDay = (p, offset) => {
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + offset));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  };
  function wallTime(p, hhmm) {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(hhmm))) return NaN;
    const [hour, minute] = hhmm.split(':').map(Number);
    const wanted = Date.UTC(p.year, p.month - 1, p.day, hour, minute);
    let guess = wanted;
    // Convert Bratislava wall-clock time without assuming current DST or browser timezone.
    for (let i = 0; i < 4; i++) {
      const shown = localFields(guess);
      guess += wanted - Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute, shown.second);
    }
    const result = localFields(guess);
    return dateKey(result) === dateKey(p) && result.hour === hour && result.minute === minute ? guess : NaN;
  }
  function words(lang) {
    return lang === 'cs' ? {
      locale:'cs-CZ', weekdays:['pondělí','úterý','středa','čtvrtek','pátek','sobota','neděle'],
      off:'Volno / offline', data:'Poslední zaznamenané údaje', missing:'Aktuální údaj se nepodařilo načíst. Ověř ho přímo na webu nebo kanálu.',
      preview:'Offline náhled: údaje jsou z uloženého snímku, nikoli živé.',
      weekly:'Pravidelný rozvrh streamů (slovenský čas):', next:'Podle zveřejněného rozvrhu je nejbližší plánovaný stream:',
      noNext:'V dostupném rozvrhu není potvrzený další termín.', plan:'Plán vysílání se může změnit.',
      live:'Podle poslední dostatečně čerstvé kontroly PTGamingSK právě vysílá na Kicku.',
      offline:'Podle poslední dostatečně čerstvé kontroly PTGamingSK na Kicku nevysílá.',
      noLive:'Aktuální stav LIVE/OFFLINE se nepodařilo potvrdit. Podívej se přímo na Kick.',
      check:'Naposledy ověřeno', subs:'odběratelů', views:'zhlédnutí', followers:'sledujících', videos:'videí',
      linkKick:'Otevřít Kick', linkYoutube:'Otevřít YouTube', linkFacebook:'Otevřít Facebook',
      linkSchedule:'Rozvrh streamů', linkStats:'Statistiky kanálů', linkNews:'Novinky na webu',
      linkDiscord:'Připojit se na Discord', linkDirectory:'Kategorie webu',
      title:'WOLF AI', subtitle:'Komunitní asistent', open:'Otevřít chat WOLF AI', close:'Zavřít chat',
      intro:'Ahoj! Vítej ve vlčí smečce! Jsem WOLF AI. Ukážu ti nejnovější videa, Shorts a rozvrh živých vysílání.',
      notice:'Odpovídám z veřejných údajů webu. Nejsem generativní AI a zprávy nikam neodesílám.',
      input:'Napiš otázku…', send:'Odeslat zprávu', loading:'Načítám údaje…', today:'Dnes', tomorrow:'Zítra'
    } : {
      locale:'sk-SK', weekdays:['pondelok','utorok','streda','štvrtok','piatok','sobota','nedeľa'],
      off:'Voľno / offline', data:'Posledné zaznamenané údaje', missing:'Aktuálny údaj sa nepodarilo načítať. Over ho priamo na webe alebo kanáli.',
      preview:'Offline náhľad: údaje sú z uloženej snímky, nie naživo.',
      weekly:'Pravidelný rozvrh streamov (slovenský čas):', next:'Podľa zverejneného rozvrhu je najbližší plánovaný stream:',
      noNext:'V dostupnom rozvrhu nie je potvrdený ďalší termín.', plan:'Plán vysielania sa môže zmeniť.',
      live:'Podľa poslednej dostatočne čerstvej kontroly PTGamingSK práve vysiela na Kicku.',
      offline:'Podľa poslednej dostatočne čerstvej kontroly PTGamingSK na Kicku nevysiela.',
      noLive:'Aktuálny stav LIVE/OFFLINE sa nepodarilo potvrdiť. Pozri si to priamo na Kicku.',
      check:'Naposledy overené', subs:'odberateľov', views:'zhliadnutí', followers:'sledovateľov', videos:'videí',
      linkKick:'Otvoriť Kick', linkYoutube:'Otvoriť YouTube', linkFacebook:'Otvoriť Facebook',
      linkSchedule:'Rozvrh streamov', linkStats:'Štatistiky kanálov', linkNews:'Novinky na webe',
      linkDiscord:'Pridať sa na Discord', linkDirectory:'Kategórie webu',
      title:'WOLF AI', subtitle:'Komunitný asistent', open:'Otvoriť chat WOLF AI', close:'Zavrieť chat',
      intro:'Ahoj! Vitaj vo vlčej svorke! Som WOLF AI. Ukážem ti najnovšie videá, Shorty a rozvrh živých vysielaní.',
      notice:'Odpovedám z verejných údajov webu. Nie som generatívna AI a správy nikam neodosielam.',
      input:'Napíš otázku…', send:'Odoslať správu', loading:'Načítavam údaje…', today:'Dnes', tomorrow:'Zajtra'
    };
  }
  const dateFmt = (t, lang) => new Intl.DateTimeFormat(words(lang).locale, {timeZone:ZONE,dateStyle:'medium',timeStyle:'short'}).format(new Date(t));
  const nFmt = (n, lang) => new Intl.NumberFormat(words(lang).locale).format(n);
  const titleOf = (row, lang) => {
    const value = lang === 'cs' ? row?.titleCz || row?.titleSk : row?.titleSk || row?.titleCz;
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, 180) : '';
  };
  function validWeekly(data) {
    if (data?.weekly?.timeZone !== ZONE || !Array.isArray(data.weekly.days)) return [];
    const unique = new Map();
    for (const r of data.weekly.days) {
      if (!Number.isInteger(r?.day) || r.day < 1 || r.day > 7 || unique.has(r.day)) continue;
      if (r.off === true || (titleOf(r,'sk') && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.start) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.end))) unique.set(r.day, r);
    }
    return [...unique.values()].sort((a,b)=>a.day-b.day);
  }
  function completedSet(program, kick, extra) {
    const out = new Set();
    for (const list of [program?.completedDates,kick?.completedStreamDates,extra?.completedStreamDates]) {
      if (Array.isArray(list)) for (const date of list) if (/^\d{4}-\d{2}-\d{2}$/.test(date)) out.add(date);
    }
    if (typeof kick?.lastCompletedStreamDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(kick.lastCompletedStreamDate)) out.add(kick.lastCompletedStreamDate);
    return out;
  }
  function upcoming(program, kick, now, lang, extra) {
    const completed = completedSet(program, kick, extra);
    const result = [];
    if (Array.isArray(program?.streams)) for (const x of program.streams) {
      const at = Date.parse(x?.startsAt);
      if (Number.isFinite(at) && at > now && !completed.has(keyAt(at)) && titleOf(x,lang)) result.push({at,title:titleOf(x,lang)});
    }
    const today = localFields(now);
    const rows = validWeekly(program);
    for (let i=0;i<8;i++) {
      const p=byDay(today,i),r=rows.find(x=>x.day===dayIndex(p));
      if (!r || r.off || completed.has(dateKey(p))) continue;
      const at=wallTime(p,r.start);
      if (Number.isFinite(at) && at>now) result.push({at,title:titleOf(r,lang)});
    }
    return result.sort((a,b)=>a.at-b.at)[0] || null;
  }
  function latestLive(kick, extra, now) {
    const at = validDate(kick?.liveCheckedAt || kick?.updatedAt, now);
    const sources = [];
    if (at !== null && typeof kick?.isLive === 'boolean') sources.push({at,isLive:kick.isLive});
    if (Number.isFinite(extra?.at) && extra.at <= now+60000 && typeof extra?.isLive === 'boolean') sources.push({at:extra.at,isLive:extra.isLive});
    const mostRecent = sources.sort((a,b)=>b.at-a.at)[0];
    return mostRecent && now-mostRecent.at <= 15*60000 ? mostRecent : null;
  }
  const make = (text, links=[], intent='') => ({text, links, intent});
  const l = (key,label) => ({key,label});
  function classify(q, last='') {
    if (/\b(kde|kam)\b.*\b(najdem|najdu|najst|najit|najdes|najdete|sledovat|najit|najst)\b.*\bptgamingsk\b|\b(kde|kam)\b.*\bptgamingsk\b.*\b(najdem|najdu|najst|najit|sledovat)\b/.test(q))return 'findCreator';
    // Intents are evaluated by meaning, not substring hits inside unrelated words.
    if (/^(?:(?:prajem|preji|zelam|preju) )?(dobry den|dobre rano|dobre dopoludnie|dobre dopoledne|dobre popoludnie|dobre odpoledne|dobry vecer|dobru noc|dobrou noc)( |$)/.test(q) && q.split(' ').length<=5) return 'hello';
    if (/^(ahoj|cau|zdravim|hello|nazdar|servus|ahoj wolf ai)( |$)/.test(q) && q.split(' ').length<=4) return 'hello';
    if (/^(dakujem|dik|diky|dekuji|dekuju|vdaka|super|vdacny|parada)( |$)/.test(q) && q.split(' ').length<=4) return 'thanks';
    // A public, anonymous visitor is not an authenticated Discord member or owner.
    if (/\b(vies|vis|poznas|poznate)\b.*\b(kto som|kdo jsem|kto ti pise|kdo ti pise)\b|\b(kto som|kdo jsem|poznas ma|poznas me|poznate me|poznate ma|ako sa volam|jak se jmenuji|jak se jmenuju)\b|^(ja )?(som|jsem) ptgamingsk\b/.test(q)) return 'visitorIdentity';
    if (/\b(level|levely|xp|odznak|odznaky|hodnost|uroven)\b/.test(q)) return 'visitorIdentity';
    if (/\b(kto|kdo)\b.*\b(vytvoril|vymyslel|naprogramoval|spravil|urobil|udelal|zalozil)\b.*\b(ta|te|tebe|wolf ai|asistenta|web|stranku)\b|\b(kto|kdo) (ta|te|tebe) (vytvoril|vymyslel|spravil|urobil|udelal|naprogramoval)\b|\b(kto|kdo) je (majitel|zakladatel|tvurce|tvorca)( (webu|stranky|wolf ai|wolf edition))?$/.test(q)) return 'creator';
    if (/narodenin|narozenin/.test(q)) return 'birthday';
    if (/\b(support|ticket|tickety|podpora|podporu|podpory|pomoc|kontakt)\b|nahlasit problem|nahlasit chybu|podat staznost|podat stiznost|ziv(y|eho) (clovek|cloveka)|hovorit s clovekom|mluvit s clovekem|prepojit s tvorcom|spojit s tvorcom/.test(q)) return 'support';
    if (/\bvip\b|sutaz|soutez|pravidl/.test(q)) return 'vip';
    if (/kolek|merch|oblecen|mikina|trick|bunda|navliec|povlec|osusk|kosik|shop|obchod/.test(q)) return 'collection';
    if (/aplikac|\bapk\b|android|iphone|mobiln/.test(q)) return 'app';
    if (/wolf software|pc cleaner|program pre windows|programy pre windows|softver/.test(q)) return 'software';
    if (/hlasovan|hlasovat|navrh|pripomien|napad|napady/.test(q)) return /hlasov/.test(q)?'vote':'feedback';
    if (/histori.*stream|zaznam.*stream|predosle stream|minule stream/.test(q)) return 'history';
    if (/kolko.*clen|kolik.*clen|clenov|clenu|pocet clen/.test(q)) return 'members';
    if (/odber|subscriber|zhliad|zhled|views|statistik|sledovatel|sledujic|follower|pocet.*vide|kolko.*vide|kolik.*vide|kolko.*(kick|youtube|facebook)|kolik.*(kick|youtube|facebook)/.test(q)) return 'stats';
    if (/wolf ai|asistent|chatgpt|generativ|umela inteligencia|co (si|dokazes)|kto si|kdo jsi/.test(q)) return 'assistant';
    if (/rozvrh|harmonogram|program (stream|vysiel)|kedy|kdy|najbliz|dalsi stream|\bdnes\b|\bzajtra\b|\bzitra\b|pondel|utoro?k|\butery\b|stred|stvrt|ctvrt|piat|patek|sobot|nedel/.test(q) && /stream|vysiel|vysil|hr[a-z]*|rozvrh|program|harmonogram|nazivo|najbliz|^(a )?(dnes|zajtra|zitra)$|pondel|utoro?k|\butery\b|stred|stvrt|ctvrt|piat|patek|sobot|nedel/.test(q)) return 'schedule';
    if (/je.*(live|online|offline)|\b(live|nazivo|zive|offline)\b|prav[e]? (vysiel|stream|vysil)|teraz vysiel|vysiela teraz|\bvysiela(s)?\b|\bvysila(s)?\b/.test(q)) return 'live';
    if (/novink|aktualit|oznameni|oznamenia/.test(q)) return 'news';
    if (/klip|shorts|short video/.test(q)) return 'clips';
    if (/najnovs.*video|posledn.*video|video|youtube/.test(q)) return 'videos';
    if (/discord|server.*komunit|komunit|svork/.test(q)) return 'discord';
    if (/\bkick\b/.test(q)) return 'kick';
    if (/\bfacebook\b/.test(q)) return 'facebook';
    if (/co hra|co hraje|ake hry|jake hry|\bhry\b|\bgta\b|fortnite|mafia|ets2/.test(q)) return 'games';
    if (/o mne|o tebe|kto je ptgaming|kdo je ptgaming|ptgamingsk/.test(q)) return 'about';
    if (/advent|vianocn.*kalendar|vanocn.*kalendar/.test(q)) return 'calendar';
    if (/socialn|social media|platform/.test(q)) return 'social';
    if (/kategoria|kategorie|menu|navigac|webov|strank/.test(q)) return 'directory';
    if (/^(a (youtube|kick|facebook)|kolko ich je|kolik jich je|a rozvrh|a zajtra|a zitra|a dnes)$/.test(q) && last) return last;
    return 'unknown';
  }
  function chooseDay(q, now) {
    const p=localFields(now),d=dayIndex(p);
    if (/\bdnes\b/.test(q)) return {date:p,heading:'today'};
    if (/\b(zajtra|zitra)\b/.test(q)) return {date:byDay(p,1),heading:'tomorrow'};
    const variants=[/pondel/,/utoro?k|\butery\b/,/stred/,/stvrt|ctvrt/,/piat|patek/,/sobot/,/nedel/];
    const i=variants.findIndex(re=>re.test(q));
    if(i>=0)return {date:byDay(p,(i+1-d+7)%7),heading:'weekday'};
    return null;
  }
  async function answer(question, ctx={}) {
    const q=clean(question),lang=ctx.lang==='cs'?'cs':'sk',w=words(lang),cs=lang==='cs',now=Number.isFinite(ctx.now)?ctx.now:Date.now();
    const tr=(sk,cz)=>cs?cz:sk;
    const read=async n=>{try{return await ctx.getData?.(n) || null;}catch{return null;}};
    const result=(text,links=[],intent)=>make(text,links,intent);
    const note=ctx.preview?'\n'+w.preview:'';
    const intent=classify(q,ctx.lastIntent);
    switch(intent){
      case 'hello': {
        let greeting=w.intro;
        if(/\bdobry den\b/.test(q))greeting=tr('Dobrý deň prajem! 🐺 Vitajte vo Vlčej svorke. Ako vám môžem pomôcť?','Dobrý den přeji! 🐺 Vítejte ve Vlčí smečce. Jak vám mohu pomoci?');
        else if(/\bdobre rano\b/.test(q))greeting=tr('Dobré ráno! 🐺 Vitajte vo Vlčej svorke. Ako vám môžem pomôcť?','Dobré ráno! 🐺 Vítejte ve Vlčí smečce. Jak vám mohu pomoci?');
        else if(/\bdobry vecer\b/.test(q))greeting=tr('Dobrý večer! 🐺 Ako vám môžem pomôcť?','Dobrý večer! 🐺 Jak vám mohu pomoci?');
        else if(/\bdobr[eu]\b.*\b(noc)\b/.test(q)||/\bdobrou noc\b/.test(q))greeting=tr('Dobrú noc! 🐺 Ďakujeme za návštevu.','Dobrou noc! 🐺 Děkujeme za návštěvu.');
        else if(/dopoludnie|dopoledne|popoludnie|odpoledne/.test(q))greeting=tr('Pekný deň prajem! 🐺 Ako vám môžem pomôcť?','Hezký den přeji! 🐺 Jak vám mohu pomoci?');
        else if(/^zdravim\b/.test(q))greeting=tr('Zdravím! 🐺 Vitajte vo Vlčej svorke. Ako vám môžem pomôcť?','Zdravím! 🐺 Vítejte ve Vlčí smečce. Jak vám mohu pomoci?');
        return result(greeting,[l('latest',tr('Najnovšie videá','Nejnovější videa')),l('schedule',w.linkSchedule)],intent);
      }
      case 'thanks':return result(tr('Rád pomôžem, vlčia svorka! 🐺','Rád pomůžu, vlčí smečko! 🐺'),[],intent);
      case 'visitorIdentity': {
        const a=ctx.auth;
        if(a?.signedIn&&a.verified){
          let p=null;try{p=await Promise.race([Promise.resolve(ctx.getProgress?.()),new Promise(resolve=>setTimeout(()=>resolve(null),3000))])}catch{}
          const hasProgress=Number.isSafeInteger(p?.level)&&p.level>=1&&validCount(p?.xp)&&p.level===1+Math.floor(p.xp/100)&&typeof p.rank==='string';
          const progress=hasProgress?'\n'+tr('Tvoj level: ','Tvoje úroveň: ')+p.level+' · '+p.rank+' · '+p.xp+' XP':'';
          const body=a.owner===true?tr('Vitaj, PTGamingSK! 🐺 Spoznal som tvoj overený prihlasovací účet. 👑 TVORCA WOLF EDITION a majiteľ WOLF AI.','Vítej, PTGamingSK! 🐺 Rozpoznal jsem tvůj ověřený účet. 👑 TVŮRCE WOLF EDITION a majitel WOLF AI.'):tr('Si prihlásený člen Vlčej svorky s menom ','Jsi přihlášený člen Vlčí smečky se jménem ')+String(a.name||'').slice(0,40)+'. 🐺';
          return result(body+progress,[l('profile',tr('Môj profil','Můj profil'))],intent);
        }
        if(a?.signedIn)return result(tr('Si prihlásený, ale ešte potvrď svoj e-mail.','Jsi přihlášený, ale ještě potvrď svůj e-mail.'),[l('login',tr('Môj účet','Můj účet'))],intent);
        return result(tr('Tvoju identitu ako hosťa neviem overiť. Ak chceš, prihlás sa. PTGamingSK je tvorca webu a majiteľ WOLF AI.','Tvou identitu jako hosta nemohu ověřit. Pokud chceš, přihlas se. PTGamingSK je tvůrce webu a majitel WOLF AI.'),[l('login',tr('Prihlásiť sa','Přihlásit se')),l('about','O PTGamingSK')],intent);
      }
      case 'creator':return result(tr('Vytvoril ma PTGamingSK, slovenský herný streamer a zakladateľ WOLF EDITION. Som jeho lokálny komunitný webový asistent a odpovedám z verejných údajov. 🐺','Vytvořil mě PTGamingSK, slovenský herní streamer a zakladatel WOLF EDITION. Jsem jeho lokální komunitní webový asistent a odpovídám z veřejných údajů. 🐺'),[l('about','O PTGamingSK')],intent);
      case 'assistant':return result(tr('Som WOLF AI – lokálny komunitný asistent PTGamingSK. Vyhľadávam pripravené odpovede a verejné údaje webu. Nie som generatívny model a tvoje otázky neodosielam na server.','Jsem WOLF AI – lokální komunitní asistent PTGamingSK. Vyhledávám připravené odpovědi a veřejné údaje webu. Nejsem generativní model a tvé otázky neodesílám na server.'),[l('latest',tr('Najnovšie videá','Nejnovější videa')),l('schedule',w.linkSchedule)],intent);
      case 'birthday':return result(tr('Na Discord serveri PTGamingSK hľadaj kanál 🎂・narodeniny. Ak máš prístup, príkaz /narodeniny slúži na nastavenie narodenín. Ak kanál nevidíš, spýtaj sa vedenia servera.','Na Discord serveru PTGamingSK hledej kanál 🎂・narodeniny. Pokud máš přístup, příkaz /narodeniny slouží k nastavení narozenin. Pokud kanál nevidíš, zeptej se vedení serveru.'),[l('discord',w.linkDiscord)],intent);
      case 'support':return result(tr('Potrebuješ pomoc? Otvor oficiálny Discord PTGamingSK a prejdi do 🎫・podpora. Na paneli WOLF TICKETS si vyber Pomoc, Sťažnosť alebo Iné. Bot ti vytvorí súkromný ticket pre teba a vedenie. Heslá ani citlivé údaje tam neposielaj.','Potřebuješ pomoc? Otevři oficiální Discord PTGamingSK a přejdi do 🎫・podpora. Na panelu WOLF TICKETS si vyber Pomoc, Stížnost nebo Jiné. Bot ti vytvoří soukromý ticket pro tebe a vedení. Hesla ani citlivé údaje neposílej.'),[l('support',tr('🎫 Otvoriť WOLF TICKETS','🎫 Otevřít WOLF TICKETS'))],intent);
      case 'vip':return result(tr('WOLF VIP je komunitná rola na Discorde. Aktuálne podmienky získania roly over u vedenia. Pravidlá VIP súťaží nájdeš na webe; bez potvrdeného oznámenia nepredpokladám, že práve prebieha súťaž.','WOLF VIP je komunitní role na Discordu. Aktuální podmínky získání role ověř u vedení. Pravidla VIP soutěží najdeš na webu; bez potvrzeného oznámení nepředpokládám, že právě probíhá soutěž.'),[l('vip',tr('VIP pravidlá','VIP pravidla')),l('discord',w.linkDiscord)],intent);
      case 'collection':return result(tr('Kolekcie zatiaľ na webe neponúkame. Predaj spustíme až po zabezpečení obchodného partnera.','Kolekce zatím na webu nenabízíme. Prodej spustíme, až budeme mít obchodního partnera.'),[],intent);
      case 'app':return result(tr('Aplikácie momentálne nie sú v hlavnej ponuke webu.','Aplikace momentálně nejsou v hlavní nabídce webu.'),[],intent);
      case 'software':return result(tr('WOLF SOFTWARE momentálne nie je v hlavnej ponuke webu.','WOLF SOFTWARE momentálně není v hlavní nabídce webu.'),[],intent);
      case 'vote':return result(tr('Hlasovanie na webe už nie je dostupné. Návrhy na streamy môžeš poslať cez sekciu Návrhy a pripomienky.','Hlasování na webu již není dostupné. Návrhy na streamy můžeš poslat přes sekci Návrhy a připomínky.'),[l('feedback',tr('Návrhy a pripomienky','Návrhy a připomínky')),l('discord',w.linkDiscord)],intent);
      case 'feedback':return result(tr('Máš nápad pre PTGamingSK? Použi sekciu Návrhy a pripomienky alebo Discord.','Máš nápad pro PTGamingSK? Použij sekci Návrhy a připomínky nebo Discord.'),[l('feedback',tr('Návrhy a pripomienky','Návrhy a připomínky')),l('discord',w.linkDiscord)],intent);
      case 'history':return result(tr('Záznamy streamov nájdeš priamo na YouTube alebo na Kicku.','Záznamy streamů najdeš přímo na YouTube nebo na Kicku.'),[l('history',tr('Záznamy na YouTube','Záznamy na YouTube')),l('kick',w.linkKick)],intent);
      case 'schedule': {
        const [program,kick]=await Promise.all([read('stream-program.json'),read('kick-stats.json')]);
        if(!program)return result(w.missing+note,[l('schedule',w.linkSchedule),l('kick',w.linkKick)],intent);
        const rows=validWeekly(program), day=chooseDay(q,now);
        if(day && rows.length) {
          const r=rows.find(x=>x.day===dayIndex(day.date));
          if(!r)return result(w.noNext+note,[l('schedule',w.linkSchedule)],intent);
          const title=day.heading==='today'?w.today:day.heading==='tomorrow'?w.tomorrow:w.weekdays[r.day-1];
          const text=r.off?w.off:titleOf(r,lang)+' · '+r.start+' – '+r.end;
          const ended=completedSet(program,kick,ctx.kickExtra).has(dateKey(day.date));
          return result(title+' ('+day.date.day+'. '+day.date.month+'. '+day.date.year+'): '+text+(ended&&!r.off?'\n'+tr('Termín je označený ako ukončený.','Termín je označen jako ukončený.'):'')+'\n'+w.plan+note,[l('schedule',w.linkSchedule),l('kick',w.linkKick)],intent);
        }
        if (/rozvrh|harmonogram|program|tyzden|tyden/.test(q) && rows.length) {
          return result(w.weekly+'\n'+rows.map(r=>w.weekdays[r.day-1]+': '+(r.off?w.off:titleOf(r,lang)+' · '+r.start+' – '+r.end)).join('\n')+'\n'+w.plan+note,[l('schedule',w.linkSchedule)],intent);
        }
        const next=upcoming(program,kick,now,lang,ctx.kickExtra);
        return result((next?w.next+'\n'+dateFmt(next.at,lang)+' · '+next.title+'\n'+w.plan:w.noNext)+note,[l('schedule',w.linkSchedule),l('kick',w.linkKick)],intent);
      }
      case 'live': {
        const kick=await read('kick-stats.json'), live=ctx.preview?null:latestLive(kick,ctx.kickExtra,now);
        const last=validDate(kick?.liveCheckedAt||kick?.updatedAt,now);
        let text=live?(live.isLive?w.live:w.offline)+'\n'+w.check+': '+dateFmt(live.at,lang):w.noLive;
        if(!live && last!==null)text+='\n'+w.check+': '+dateFmt(last,lang);
        return result(text+note,[l('kick',w.linkKick),l('schedule',w.linkSchedule)],intent);
      }
      case 'stats': {
        const wantsYT=/youtube|odber|subscriber|zhliad|zhled|views|pocet.*vide/.test(q);
        const wantsFB=/facebook/.test(q), wantsKick=/\bkick\b|follower|sledovatel|sledujic/.test(q)&&!wantsFB&&!/youtube/.test(q);
        const all=!wantsYT&&!wantsFB&&!wantsKick;
        const names=[...(all||wantsYT?['youtube']:[]),...(all||wantsKick?['kick']:[]),...(all||wantsFB?['facebook']:[])];
        const values=await Promise.all(names.map(async n=>[n,await read(n+'-stats.json')]));
        const lines=[];
        for(let [name,d] of values){
          // Reuse a newer already-validated public snapshot supplied by the existing homepage, if present.
          if(name==='youtube' && ctx.youtubeExtra && validDate(ctx.youtubeExtra.updatedAt,now)!==null &&
             ['subscribers','views','videos'].every(k=>validCount(ctx.youtubeExtra[k])) &&
             (validDate(d?.updatedAt,now)===null||Date.parse(ctx.youtubeExtra.updatedAt)>Date.parse(d.updatedAt)))d=ctx.youtubeExtra;
          const at=validDate(d?.updatedAt,now);
          if(at===null)continue;
          const metrics=name==='youtube'?[
            ['subscribers',tr('odberateľov','odběratelů')],['views',w.views],['videos',w.videos]
          ]:[['followers',w.followers]];
          const bits=metrics.filter(([k])=>validCount(d?.[k])).map(([k,label])=>nFmt(d[k],lang)+' '+label);
          if(bits.length)lines.push(({youtube:'YouTube',kick:'Kick',facebook:'Facebook'})[name]+': '+bits.join(' · ')+'\n'+w.check+': '+dateFmt(at,lang));
        }
        return result((lines.length?w.data+':\n'+lines.join('\n\n'):w.missing)+note,[l('stats',w.linkStats)],intent);
      }
      case 'members':return result(tr('Prehľad WOLF WEB SYNC je určený pre majiteľa. Viac o komunite nájdeš na Discorde.','Přehled WOLF WEB SYNC je určen majiteli. Více o komunitě najdeš na Discordu.'),[l('discord',w.linkDiscord)],intent);
      case 'news': {
        const news=await read('web-notify.json');
        const items=Array.isArray(news?.items)?news.items.map(x=>({title:lang==='cs'&&typeof x.titleCz==='string'?x.titleCz:x.title,at:validDate(x.publishedAt,now)})).filter(x=>x.at!==null&&typeof x.title==='string'&&x.title.trim()).sort((a,b)=>b.at-a.at).slice(0,3):[];
        return result(items.length?tr('Najnovšie zverejnené oznámenia:','Nejnovější zveřejněná oznámení:')+'\n'+items.map(x=>'• '+x.title.slice(0,180)).join('\n')+note:tr('Novinky nájdeš na Domove v sekcii Novinky z WOLF svorky.','Novinky najdeš na úvodní stránce v sekci Novinky z WOLF smečky.')+note,[l('news',tr('WOLF WEB NOTIFY','WOLF WEB NOTIFY'))],intent);
      }
      case 'videos':return result(tr('Vitaj vo vlčej svorke! Najnovšie vydané video a Short nájdeš na Domove. Pozri si aj rozvrh vysielania, všetky videá a záznamy.','Vítej ve vlčí smečce! Nejnovější vydané video a Short najdeš na úvodní stránce. Podívej se i na rozvrh vysílání, všechna videa a záznamy.'),[l('latest',tr('Najnovšie video a Short','Nejnovější video a Short')),l('videos',tr('Všetky videá','Všechna videa')),l('schedule',w.linkSchedule),l('history',tr('Záznamy streamov','Záznamy streamů'))],intent);
      case 'clips':return result(tr('Herné klipy a Shorts nájdeš priamo na YouTube.','Herní klipy a Shorts najdeš přímo na YouTube.'),[l('clips','Klipy a Shorts'),l('youtube',w.linkYoutube)],intent);
      case 'discord':return result(tr('Vlčia svorka PTGamingSK má komunitu na Discorde: oznámenia, chat, hlasovanie, VIP a WOLF AI.','Vlčí smečka PTGamingSK má komunitu na Discordu: oznámení, chat, hlasování, VIP a WOLF AI.'),[l('discord',w.linkDiscord),l('community',tr('Vlčia svorka','Vlčí smečka'))],intent);
      case 'kick':return result(tr('Hlavné živé vysielanie PTGamingSK sleduj na Kicku. Aktuálny rozvrh nájdeš na webe.','Hlavní živé vysílání PTGamingSK sleduj na Kicku. Aktuální rozvrh najdeš na webu.'),[l('kick',w.linkKick),l('schedule',w.linkSchedule)],intent);
      case 'facebook':return result(tr('Na Facebooku nájdeš herné momenty a krátke videá PTGamingSK.','Na Facebooku najdeš herní momenty a krátká videa PTGamingSK.'),[l('facebook',w.linkFacebook)],intent);
      case 'games':return result(tr('PTGamingSK tvorí herný obsah, príbehové hry a streamy. Presný výber hier sa môže meniť; pozri si aktuálny rozvrh a videá.','PTGamingSK tvoří herní obsah, příběhové hry a streamy. Přesný výběr her se může měnit; podívej se na aktuální rozvrh a videa.'),[l('games',tr('Videá','Videa')),l('schedule',w.linkSchedule)],intent);
      case 'findCreator':return result(tr('PTGamingSK nájdeš na Kicku, kde vysiela naživo, na YouTube s videami a Shorts, aj na jeho samostatnom Roblox kanáli. Pridaj sa k Vlčej svorke na Discorde alebo ho sleduj na Facebooku a Twitchi. 🐺','PTGamingSK najdeš na Kicku, kde vysílá živě, na YouTube s videi a Shorts i na jeho samostatném Roblox kanálu. Přidej se k Vlčí smečce na Discordu nebo ho sleduj na Facebooku a Twitchi. 🐺'),[l('kick','Kick'),l('youtube','YouTube PTGamingSK'),l('roblox','YouTube PTGamingSK ROBLOX'),l('discord','Discord'),l('facebook','Facebook'),l('twitch','Twitch')],intent);
      case 'about':return result(tr('PTGamingSK je slovenský herný streamer a tvorca digitálneho obsahu. Je zakladateľom WOLF EDITION a majiteľom WOLF AI. Vlčia svorka je jeho komunita.','PTGamingSK je slovenský herní streamer a tvůrce digitálního obsahu. Je zakladatelem WOLF EDITION a majitelem WOLF AI. Vlčí smečka je jeho komunita.'),[l('about',tr('O PTGamingSK','O PTGamingSK'))],intent);
      case 'calendar':return result(tr('Adventný kalendár už nie je súčasťou webu WOLF 2027. Herné klipy a Shorts nájdeš na YouTube.','Adventní kalendář již není součástí webu WOLF 2027. Herní klipy a Shorts najdeš na YouTube.'),[l('clips','Klipy a Shorts')],intent);
      case 'social':return result(tr('PTGamingSK pôsobí hlavne na Kicku, YouTube, Discorde a Facebooku.','PTGamingSK působí hlavně na Kicku, YouTube, Discordu a Facebooku.'),[l('social',tr('Sociálne siete','Sociální sítě'))],intent);
      case 'directory':return result(tr('V prehľade kategórií nájdeš hry, streamy, novinky, komunitu, WOLF systémy, aplikácie a kolekcie.','V přehledu kategorií najdeš hry, streamy, novinky, komunitu, WOLF systémy, aplikace a kolekce.'),[l('directory',w.linkDirectory)],intent);
      default:return result(tr('Mrzí ma to, na túto otázku nemám spoľahlivú odpoveď. Môžem ťa nasmerovať na živú podporu PTGamingSK a jeho tímu. Klikni na WOLF TICKETS na Discorde a otvor si súkromný ticket. 🐺','Mrzí mě to, na tuto otázku nemám spolehlivou odpověď. Mohu tě nasměrovat na živou podporu PTGamingSK a jeho týmu. Klikni na WOLF TICKETS na Discordu a otevři si soukromý ticket. 🐺'),[l('support',tr('🎫 Prejsť na živú podporu','🎫 Přejít na živou podporu'))],intent);
    }
  }

  // Node's test runner uses the same answer engine as the real browser widget.
  if(typeof module==='object'&&module.exports){module.exports={answer,classify,clean,wallTime,upcoming,latestLive,validWeekly,LINKS};return;}
  if(typeof document==='undefined'||document.documentElement.dataset.wolfChatEmbed==='1'||document.getElementById('wolf-ai-chat'))return;
  const supportPage=location.pathname.endsWith('/podpora.html');
  const script=document.currentScript;
  const assetBase=new URL('.',script?.src||new URL('assets/wolf-web-ai.js',location.href));
  const siteBase=new URL('../',assetBase);
  const previewMode=location.protocol==='file:' && !!global.WOLF_AI_PREVIEW_DATA;
  const cache=new Map();
  async function getData(name){
    if(!DATA.includes(name))return null;
    if(previewMode)return global.WOLF_AI_PREVIEW_DATA[name]||null;
    const now=Date.now(),old=cache.get(name);
    if(old&&now-old.at<30000)return old.value;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6500);
    try{
      const response=await fetch(new URL(name,assetBase),{cache:'no-store',credentials:'omit',signal:controller.signal});
      if(!response.ok)throw Error('Data unavailable');
      const value=await response.json();
      if(!value||typeof value!=='object')throw Error('Invalid public data');
      cache.set(name,{at:now,value});
      return value;
    }finally{clearTimeout(timeout);}
  }
  async function getCommunity(){
    if(previewMode)return null;
    const now=Date.now(),old=cache.get('community');
    if(old&&now-old.at<30000)return old.value;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6500);
    try{
      // The same public, aggregate-only source as the existing WOLF WEB SYNC.
      const res=await fetch('https://raw.githubusercontent.com/ptgamingsk/wolf-community-data/main/status.json',{cache:'no-store',credentials:'omit',signal:controller.signal});
      if(!res.ok)return null;
      const d=await res.json(),at=validDate(d?.updatedAt,now);
      if(d?.version!==1||at===null||!validCount(d.members))return null;
      const value={at,members:d.members,vips:validCount(d.vips)?d.vips:null};
      cache.set('community',{at:now,value});
      return value;
    }finally{clearTimeout(timeout);}
  }
  const avatar=new URL('wolf-web-ai-avatar.webp',assetBase).href;
  const host=document.createElement('div');host.id='wolf-ai-chat';document.body.append(host);
  const root=host.attachShadow({mode:'open'});
  const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
  const style=el('style');style.textContent=`
    :host{position:fixed;right:max(15px,env(safe-area-inset-right));bottom:calc(max(15px,env(safe-area-inset-bottom)) + var(--wolf-keyboard,0px));z-index:9000;color:#f1faf3;font:14px/1.5 Inter,"Segoe UI",system-ui,sans-serif;box-sizing:border-box}
    *,*::before,*::after{box-sizing:border-box}button,input,a{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid #a2ff85;outline-offset:3px}
    .message-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;line-height:1.35;font-weight:800;margin-bottom:6px;max-width:100%;overflow-wrap:anywhere}.message-name{color:#eaffdf}.message-creator{color:#ffd56a;background:#34280f;border:1px solid #9c7836;border-radius:12px;padding:2px 6px}.message-rank{color:#bcf9a5;background:#173d24;border:1px solid #497a45;border-radius:12px;padding:2px 6px}.message-rank[hidden]{display:none}
    .launcher[hidden],.community-launcher[hidden]{display:none!important}.launcher-row{display:flex;align-items:center;justify-content:flex-end;gap:8px;max-width:calc(100vw - 28px)}.community-panel .head{flex-shrink:0}.community-panel iframe{display:block;width:100%;border:0;flex:1;min-height:0;background:#0b1417}.community-launcher[aria-expanded=true]{border-color:#53fc18;background:#1d3828}.community-launcher{cursor:pointer;display:flex;align-items:center;gap:7px;min-height:54px;padding:8px 13px;border:1px solid #47754a;border-radius:20px;color:#eaffdf;background:#12261e;box-shadow:0 6px 24px #0008;font-weight:800;font-size:13px;text-decoration:none;white-space:nowrap}.community-launcher:hover{background:#1d3828;border-color:#53fc18}.community-launcher:focus-visible{outline:2px solid #a2ff85;outline-offset:3px}.community-launcher-icon{font-size:20px;line-height:1}.community-unread{width:9px;height:9px;border-radius:50%;background:#53fc18;box-shadow:0 0 9px #53fc18;flex-shrink:0}.community-unread[hidden]{display:none!important}@media(max-width:520px){.community-launcher{min-height:49px;padding:8px 10px;font-size:12px;border-radius:17px}}@media(max-width:340px){.community-launcher-label{display:none}.community-launcher{width:49px;justify-content:center}}.launcher{display:flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:7px 15px 7px 9px;border-radius:20px;border:1px solid #53fc18;color:#eaffdf;background:linear-gradient(145deg,#203f2b,#0d181b 70%);box-shadow:0 0 19px #53fc1845,0 8px 26px #000b;font-weight:850;font-size:13px;letter-spacing:.015em}
    .launcher:hover{background:#1d3828}.launcher img{width:37px;height:37px;object-fit:contain;filter:drop-shadow(0 0 6px #53fc1859);animation:wolf-awake .9s ease-out both}
    @keyframes wolf-awake{0%{opacity:.55;transform:scale(.88)}60%{opacity:1;transform:scale(1.05)}100%{opacity:1;transform:scale(1)}}
    .panel{position:absolute;right:0;bottom:67px;width:min(390px,calc(100vw - 30px));height:min(550px,calc(var(--wolf-view-height,100dvh) - 100px));max-height:calc(var(--wolf-view-height,100dvh) - 100px);min-height:0;border:1px solid #53fc1870;border-radius:17px;background:#0b1417;box-shadow:0 15px 44px #000d,0 0 26px #53fc181c;overflow:hidden;display:flex;flex-direction:column;isolation:isolate}
    .panel[hidden]{display:none!important}.head{display:flex;align-items:center;gap:11px;padding:13px 15px;border-bottom:1px solid #345044;background:linear-gradient(115deg,#203c2e,#10191d 80%);flex:none}
    .head img{width:45px;height:45px;object-fit:contain;filter:drop-shadow(0 0 7px #53fc1840)}.head-title{display:grid;gap:1px;flex:1;min-width:0}.head-title strong{font-size:16px;line-height:1.15;color:#f1fff0;letter-spacing:.015em}.head-title small{color:#bbd1bd;font-size:11px}.close{background:#132326;border:1px solid #42644c;border-radius:8px;color:#e7f9e5;width:34px;height:34px;font-size:17px;line-height:1;font-weight:700}
    .messages{padding:14px 13px 9px;overflow:auto;overscroll-behavior:contain;flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;scrollbar-color:#466749 #0b1417}
    .message{margin:0;max-width:92%;padding:10px 12px;border:1px solid #355046;border-radius:12px 12px 12px 4px;white-space:pre-wrap;overflow-wrap:anywhere;color:#e2eee8;background:#182528;align-self:flex-start;line-height:1.48}
    .message.user{align-self:flex-end;background:#20452a;border-color:#538542;border-radius:12px 12px 4px 12px;color:#edffe9}.message.notice{font-size:11px;max-width:100%;background:#101b1e;color:#b1c8b7;border-color:#283c37}
    .message-links{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;white-space:normal}.message-links a{display:inline-flex;align-items:center;min-height:32px;background:#0d1e16;border:1px solid #4b744b;border-radius:6px;padding:5px 8px;color:#aeff9b;text-decoration:none;font-size:11px;font-weight:750}.message-links a:hover{background:#203d29;border-color:#53fc18}
    .suggestions{display:flex;flex-wrap:wrap;gap:6px;padding:7px 13px 10px;flex:none;max-height:101px;overflow-y:auto}.suggestions button{font-size:11px;line-height:1.3;font-weight:700;border-radius:8px;padding:7px 9px;background:#142521;color:#d7fada;border:1px solid #3e6346;min-height:31px}.suggestions button:hover{border-color:#53fc18;color:#fff}
    .status{font-size:11px;line-height:1.3;color:#b2c9b6;padding:0 13px;margin:0;min-height:0;flex:none}.status:empty{display:none}
    form{display:flex;gap:7px;padding:12px 13px 13px;background:#101b1e;border-top:1px solid #2e443c;flex:none}input{flex:1;min-width:0;border:1px solid #405b48;border-radius:9px;padding:10px 11px;background:#071014;color:#f1fff1;font-size:13px}input::placeholder{color:#9fb6a6}input:disabled{opacity:.6}
    .send{flex:none;padding:0 13px;min-width:43px;border-radius:9px;border:1px solid #8eff58;background:#53fc18;color:#071307;font-weight:950;font-size:17px}.send:disabled{opacity:.48;cursor:default}
    @media(max-width:520px){:host{right:12px;bottom:calc(max(12px,env(safe-area-inset-bottom)) + var(--wolf-keyboard,0px))}.panel{width:calc(100vw - 24px);height:min(560px,calc(var(--wolf-view-height,100dvh) - 90px));max-height:calc(var(--wolf-view-height,100dvh) - 90px);bottom:62px}.launcher{min-height:49px}.launcher img{width:33px;height:33px}input{font-size:16px}.message{font-size:13px}.head img{width:38px;height:38px}}
    @media(max-height:360px){.suggestions{display:none}.head{padding:7px 10px}.head img{width:28px;height:28px}form{padding:6px 9px}.messages{padding:8px}}
    .welcome{position:absolute;bottom:calc(100% + 10px);right:0;width:min(290px,calc(100vw - 28px));padding:13px 36px 13px 14px;border:1px solid #53fc18;border-radius:13px;background:#142521;color:#f1fff0;box-shadow:0 6px 24px #0008;font-size:14px;line-height:1.45}.welcome[hidden]{display:none!important}.welcome-close{position:absolute;right:5px;top:5px;border:0;background:transparent;color:#d8eed7;font-size:21px;line-height:1.2;padding:4px 8px;cursor:pointer}
    @media(prefers-reduced-motion:reduce){.launcher img{animation:none}}
  `;
  root.append(style);
  const panel=el('section','panel');panel.id='wolf-assistant-panel';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-labelledby','wolf-assistant-title');
  const header=el('div','head'),img=el('img');img.src=avatar;img.alt='';img.width=45;img.height=45;header.append(img);
  const headerTitle=el('div','head-title'),title=el('strong',null,'WOLF AI');title.id='wolf-assistant-title';const subtitle=el('small');headerTitle.append(title,subtitle);header.append(headerTitle);
  const close=el('button','close','×');close.type='button';header.append(close);panel.append(header);
  const messages=el('div','messages');messages.setAttribute('role','log');messages.setAttribute('aria-live','polite');messages.setAttribute('aria-relevant','additions text');panel.append(messages);
  const suggestions=el('div','suggestions');panel.append(suggestions);
  const status=el('p','status');status.setAttribute('role','status');panel.append(status);
  const form=el('form'),input=el('input');input.type='text';input.maxLength=280;input.autocomplete='off';input.spellcheck=true;
  const send=el('button','send','➤');send.type='submit';send.disabled=true;form.append(input,send);panel.append(form);
  const launcher=el('button','launcher');launcher.hidden=!supportPage;launcher.type='button';launcher.setAttribute('aria-controls',panel.id);launcher.setAttribute('aria-expanded','false');
  const icon=el('img');icon.src=avatar;icon.alt='';icon.width=37;icon.height=37;launcher.append(icon,el('span',null,'WOLF AI'));const communityPanel=el('section','panel community-panel');communityPanel.id='wolf-community-panel';communityPanel.hidden=true;communityPanel.setAttribute('role','region');communityPanel.setAttribute('aria-label','Komunitný chat');const communityHead=el('div','head'),communityTitle=el('strong',null,'💬 Komunitný chat'),communityClose=el('button','close','×');communityClose.type='button';communityClose.setAttribute('aria-label','Zavrieť komunitný chat');communityHead.append(communityTitle,communityClose);communityPanel.append(communityHead);const quick=el('button','community-launcher');quick.hidden=supportPage;quick.type='button';quick.setAttribute('aria-controls',communityPanel.id);quick.setAttribute('aria-expanded','false');quick.append(el('span','community-launcher-icon','💬'));const quickLabel=el('span','community-launcher-label','Komunitný chat');const quickUnread=el('span','community-unread');quickUnread.hidden=true;quickUnread.setAttribute('aria-hidden','true');quick.append(quickLabel,quickUnread);quick.setAttribute('aria-label','Komunitný chat');const launcherRow=el('div','launcher-row');launcherRow.append(quick,launcher);root.append(panel,communityPanel,launcherRow);
  const welcome=el('aside','welcome');welcome.hidden=true;welcome.setAttribute('role','status');const welcomeText=el('span'),welcomeClose=el('button','welcome-close','×');welcomeClose.type='button';welcomeClose.setAttribute('aria-label','Zavrieť privítanie');welcome.append(welcomeText,welcomeClose);root.append(welcome);
  let busy=false,started=false,lastIntent='',cachedProgress=null,cachedAt=0,cachedAuth=null;
  function ownProgress(sender){
    if(!sender?.signedIn||!sender.verified||typeof global.wolfGetOwnProgress!=='function')return Promise.resolve(null);
    if(cachedAuth===sender&&cachedProgress&&Date.now()-cachedAt<60000)return cachedProgress;
    cachedAuth=sender;cachedAt=Date.now();cachedProgress=Promise.resolve().then(()=>global.wolfGetOwnProgress()).catch(()=>null);return cachedProgress;
  }
  const language=()=>document.documentElement.lang==='cs'?'cs':'sk';
  let notifyModule=null;
  function paintUnread(unread){quickUnread.hidden=!unread;quick.setAttribute('aria-label',quickLabel.textContent+(unread?(language()==='cs'?', nová zpráva':', nová správa'):''));}
  function syncNotify(){const state=global.wolfAuthState;if(!notifyModule&&!state?.signedIn)return;if(!notifyModule)notifyModule=import('/assets/wolf-chat-notify.mjs?v=20261230-2');notifyModule.then(m=>m.syncChatNotifications(paintUnread)).catch(()=>{notifyModule=null;paintUnread(false)});}
  global.addEventListener('wolf-auth-state',syncNotify);syncNotify();global.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===communityFrame?.contentWindow&&e.data?.type==='wolf-chat-close')setCommunityOpen(false)});
  function add(text,kind='assistant',links=[],sender=null,progress=null){
    const row=el('div','message '+kind,text);
    if(kind==='user'){
      const meta=el('div','message-meta'),name=el('span','message-name',sender?.signedIn?String(sender.name||'Člen svorky').slice(0,40):(language()==='cs'?'Ty (host)':'Ty (hosť)'));meta.append(name);
      if(sender?.verified&&sender.owner===true)meta.append(el('span','message-creator','👑 TVORCA WOLF EDITION'));
      const rank=el('span','message-rank');rank.hidden=true;meta.append(rank);row.prepend(meta);
      if(progress)progress.then(p=>{if(global.wolfAuthState!==sender||!row.isConnected||!Number.isSafeInteger(p?.level)||p.level<1||!validCount(p.xp)||p.level!==1+Math.floor(p.xp/100))return;rank.textContent='🐺 Level '+p.level;rank.hidden=false}).catch(()=>{});
    }
    if(links.length){
      const block=el('div','message-links');
      for(const item of links){
        const path=LINKS[item.key];if(!path)continue;
        const a=el('a',null,item.label);
        const url=new URL(path,siteBase);
        a.href=url.href;
        if(url.protocol==='https:'&&url.origin!==siteBase.origin){a.target='_blank';a.rel='noopener noreferrer';}
        block.append(a);
      }
      if(block.children.length)row.append(block);
    }
    messages.append(row);
    while(messages.children.length>42)messages.firstElementChild.remove();
    messages.scrollTop=messages.scrollHeight;
  }
  const SK_PROMPTS=['Kde nájdem PTGamingSK?','Kedy bude ďalší stream?','Potrebujem podporu','Aké je najnovšie video?'];
  const CZ_PROMPTS=['Kde najdu PTGamingSK?','Kdy bude další stream?','Potřebuji podporu','Jaké je nejnovější video?'];
  function localize(){
    const w=words(language());
    quickLabel.textContent=language()==='cs'?'Komunitní chat':'Komunitný chat';communityTitle.textContent='💬 '+quickLabel.textContent;quick.setAttribute('aria-label',quickLabel.textContent);subtitle.textContent=w.subtitle;launcher.setAttribute('aria-label',panel.hidden?w.open:w.close);
    close.setAttribute('aria-label',w.close);input.placeholder=w.input;input.setAttribute('aria-label',w.input);
    send.setAttribute('aria-label',w.send);
    welcomeText.textContent=language()==='cs'?'🐺 Vítej ve vlčí smečce! Zeptej se mě na videa a streamy.':'🐺 Vitaj vo vlčej svorke! Opýtaj sa ma na videá a streamy.';
    if(busy)status.textContent=w.loading;
    suggestions.replaceChildren();
    for(const text of language()==='cs'?CZ_PROMPTS:SK_PROMPTS){
      const b=el('button',null,text);b.type='button';b.disabled=busy;b.addEventListener('click',()=>submit(text));suggestions.append(b);
    }
  }
  let communityFrame=null;
  function setCommunityOpen(open,focus=true){
    if(open){welcome.hidden=true;setOpen(false,false);if(!communityFrame){communityFrame=el('iframe');communityFrame.title='Komunitný chat';communityFrame.src=new URL('komunitny-chat.html?panel=1',siteBase).href;communityPanel.append(communityFrame)}}else if(communityFrame){communityFrame.remove();communityFrame=null}
    communityPanel.hidden=!open;quick.setAttribute('aria-expanded',String(open));global.wolfChatPanelOpen=open;global.dispatchEvent(new Event('wolf-chat-panel'));if(!open&&focus)quick.focus({preventScroll:true});
  }
  function setOpen(open,focus=true){
    if(open){welcome.hidden=true;if(!communityPanel.hidden)setCommunityOpen(false,false)}
    panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));launcher.setAttribute('aria-label',open?words(language()).close:words(language()).open);
    if(open){
      if(!started){started=true;add(words(language()).intro,'assistant',[{key:'latest',label:language()==='cs'?'Nejnovější videa':'Najnovšie videá'},{key:'schedule',label:language()==='cs'?'Rozvrh vysílání':'Rozvrh vysielania'}]);add(words(language()).notice+(previewMode?'\n'+words(language()).preview:''),'notice');}
      if(focus && !matchMedia('(pointer:coarse)').matches)input.focus({preventScroll:true});
      messages.scrollTop=messages.scrollHeight;
    }else if(focus)launcher.focus({preventScroll:true});
  }
  async function submit(raw){
    const question=String(raw||'').trim().slice(0,280);if(!question||busy)return;
    if(panel.hidden)setOpen(true,false);
    const sender=global.wolfAuthState,progress=ownProgress(sender);add(question,'user',[],sender,progress);input.value='';busy=true;send.disabled=true;
    for(const b of suggestions.querySelectorAll('button'))b.disabled=true;
    const lang=language();status.textContent=words(lang).loading;
    try{
      const r=await answer(question,{lang,getData,preview:previewMode,lastIntent,kickExtra:global.ptWolfKickSnapshot,youtubeExtra:global.ptWolfYouTubeStats,getCommunity,auth:sender,getProgress:()=>progress});
      add(r.text,'assistant',r.links);if(r.intent!=='unknown'&&r.intent!=='hello'&&r.intent!=='thanks')lastIntent=r.intent;
    }catch{add(words(lang).missing,'assistant',[l('support',lang==='cs'?'🎫 Přejít na živou podporu':'🎫 Prejsť na živú podporu')]);}
    finally{busy=false;status.textContent='';if(!panel.hidden&&!matchMedia('(pointer:coarse)').matches)input.focus({preventScroll:true});send.disabled=!input.value.trim();for(const b of suggestions.querySelectorAll('button'))b.disabled=false;messages.scrollTop=messages.scrollHeight;}
  }
  localize();
  welcomeClose.addEventListener('click',()=>{welcome.hidden=true;});
  let greeted=false;try{greeted=sessionStorage.getItem('wolf-welcome-seen')==='1';}catch{}
  if(supportPage&&!greeted)setTimeout(()=>{if(!panel.hidden)return;welcome.hidden=false;try{sessionStorage.setItem('wolf-welcome-seen','1');}catch{}setTimeout(()=>{welcome.hidden=true},10000)},1700);
  form.addEventListener('submit',e=>{e.preventDefault();submit(input.value);});
  input.addEventListener('input',()=>{send.disabled=busy||!input.value.trim();});
  quick.addEventListener('click',()=>setCommunityOpen(communityPanel.hidden));communityClose.addEventListener('click',()=>setCommunityOpen(false));launcher.addEventListener('click',()=>setOpen(panel.hidden));
  close.addEventListener('click',()=>setOpen(false));
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!communityPanel.hidden){e.preventDefault();setCommunityOpen(false);return}if(e.key==='Escape'&&!panel.hidden){e.preventDefault();setOpen(false);}});
  document.addEventListener('click',e=>{const a=e.target.closest?.('[data-wolf-ai-open]');if(a){e.preventDefault();if(supportPage)setOpen(true);else location.assign(new URL('podpora.html#wolf-ai-chat',siteBase).href);}});
  function fromHash(){if(location.hash==='#wolf-ai-chat'){if(supportPage)setOpen(true,false);else location.replace(new URL('podpora.html#wolf-ai-chat',siteBase).href)}else if(location.hash==='#wolf-community-panel'){if(supportPage)location.replace(new URL('komunitny-chat.html',siteBase).href);else setCommunityOpen(true,false)}}
  window.addEventListener('hashchange',fromHash);fromHash();
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function updateViewport(){
    const v=global.visualViewport;if(!v)return;
    host.style.setProperty('--wolf-view-height',Math.round(v.height)+'px');
    host.style.setProperty('--wolf-keyboard',Math.max(0,Math.round(global.innerHeight-v.height-v.offsetTop))+'px');
  }
  global.visualViewport?.addEventListener('resize',updateViewport);global.visualViewport?.addEventListener('scroll',updateViewport);updateViewport();
})(typeof window!=='undefined'?window:globalThis);
