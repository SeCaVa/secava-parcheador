import './style.css';
import { catalogSchema, identify, matches, type Catalog, type Project, type Release, type Fingerprint } from './core/catalog';
import { MAX_ROM } from './core/patch';
import { downloadPatch } from './core/download';

const root = document.querySelector<HTMLDivElement>('#app')!;
// Idioma de la interfaz: ?lang=en|es, si no lo guardado, si no el del navegador (castellano si empieza por «es»).
const pedido = new URLSearchParams(location.search).get('lang');
const LANG: 'es' | 'en' = pedido === 'en' || pedido === 'es' ? pedido
  : (localStorage.getItem('lang') as 'es' | 'en' | null) ?? (/^es\b/i.test(navigator.language || 'es') ? 'es' : 'en');
if (pedido === 'en' || pedido === 'es') localStorage.setItem('lang', pedido);
document.documentElement.lang = LANG;
if (LANG === 'en') document.title = 'SeCaVa · Patching terminal';
const ES = {
  skip: 'Saltar al parcheador', nav: 'Navegación principal', nav1: 'Parcheador', nav2: 'Catálogo', nav3: 'Cómo funciona',
  soundTitle: 'Activar sonidos', sound: (on: boolean) => `Sonido: ${on ? 'sí' : 'no'}`, other: 'English', otherTitle: 'Switch to English',
  eyebrow: 'TERMINAL DE TRADUCCIÓN · ES-ES', h1: 'Tus aventuras.<br>Ahora, <em>en castellano.</em>',
  lead: 'Tu ROM, el parche correcto y un nuevo idioma.<br class="desktop"> Todo desde el navegador. Así de sencillo.',
  cart: 'ES', note: 'Hecho con paciencia.<br><b>Para jugar en tu idioma.</b>',
  tallyTitle: 'CONTADOR DE AVENTURAS TRADUCIDAS', tallySum: 'parcheos en total',
  tallyMore: 'Y muchos más si contamos Whack a Hack!, los canales de Telegram y algunos youtubers.', byGame: 'Por juego',
  load: '01 / CARGA TU ROM', local: 'PROCESAMIENTO LOCAL', ready: 'LISTO PARA CONECTAR',
  dropH: 'Tu próxima aventura<br>empieza aquí.', dropP: 'Arrastra tu ROM a esta pantalla', or: 'o', choose: 'Seleccionar ROM',
  dropSmall: 'ARCHIVO SIN COMPRIMIR · HASTA 512 MiB', chooseLabel: 'Seleccionar archivo ROM', stays: 'Tu archivo se queda en tu dispositivo.',
  waiting: 'ESPERANDO ROM', progress: 'Progreso de la operación', hint: 'El sistema reconocerá tu ROM por sus hashes.', cancel: 'Cancelar operación',
  steps: 'Pasos', s1: 'Identifica', s2: 'Traduce', s3: 'Descarga', resetT: 'Reiniciar parcheador',
  pick: 'ELIGE TU AVENTURA', archive: 'Archivo de traducciones', sub: 'Explora el catálogo o deja que tu ROM elija por ti.',
  search: 'Buscar una traducción…', searchL: 'Buscar traducciones', all: 'TODOS LOS PROYECTOS', checked: 'COMPATIBILIDAD COMPROBADA',
  filter: 'CASTELLANO <b>ES</b>', querying: 'Consultando catálogo…',
  features: 'Características', p1: '100 % en tu dispositivo', p1t: 'Ni tu ROM ni sus hashes salen del navegador.',
  p2: 'Cada byte, comprobado', p2t: 'ROM, parche y resultado verificados.', p3: 'Sin instalaciones', p3t: 'Abre, arrastra y juega en tu idioma.',
  manual: 'MANUAL DE CAMPO', helpH: 'Un momento para traducir.<br>Horas para explorar.',
  faq: [
    ['¿Qué archivo necesito?', 'Una copia propia de la ROM base exacta indicada en la ficha del proyecto, sin comprimir. El nombre no determina la compatibilidad: comprobamos tamaño, CRC32 y los hashes fuertes registrados. Radical Red y Lazarus requieren previamente sus hacks en inglés.'],
    ['¿Cómo funciona la identificación?', 'Calculamos CRC32, SHA-1 y SHA-256 en un Web Worker local. Comparamos todos los valores registrados. Solo ofrecemos parches compatibles y verificamos además el SHA-256 del parche, sus tres CRC internos y el resultado.'],
    ['¿Qué ocurre con mi ROM y mi privacidad?', 'Tu archivo solo se lee en memoria. No se suben ROMs, nombres ni hashes; no hay analítica ni servidores de procesamiento. La web descarga su catálogo y los parches declarados. Reiniciar libera los datos de la operación. No alojamos ni enlazamos ROMs comerciales.'],
    ['¿Por qué alguna versión está pendiente?', 'Si faltan hashes de referencia o los datos publicados no coinciden con el parche, la descarga queda bloqueada. La ficha indica exactamente qué dato falta o discrepa. Una versión nueva nunca hereda automáticamente la compatibilidad de otra.'],
    ['¿Funciona en el móvil?', 'Sí, en navegadores modernos con HTTPS, Web Workers y WebCrypto. Admitimos originales y resultados de hasta 512 MiB y parches de hasta 192 MiB. El navegador necesita memoria adicional; cierra otras pestañas si no puede completar la operación. Los juegos de NDS (512 MiB) piden bastante memoria al navegador: si falla, cierra otras pestañas o prueba en otro navegador u ordenador. No es una garantía para todos los dispositivos.'],
  ],
  footer: 'Un proyecto de fans, hecho para la comunidad.<br>Sin afiliación con Nintendo, GAME FREAK o The Pokémon Company.', privacy: 'Privacidad y ayuda',
  identified: 'ROM IDENTIFICADA', noMatch: 'SIN COINCIDENCIA', verified: 'CONEXIÓN VERIFICADA', notReg: 'ROM NO REGISTRADA',
  found: (n: number) => `${n} traducción(es) compatible(s). Selecciona una versión para continuar.`,
  notFound: 'Tu ROM no está registrada como compatible en el catálogo habilitado. Consulta la base requerida; no se aplicará ningún parche.',
  applying: 'APLICANDO TRADUCCIÓN', done: 'TRADUCCIÓN COMPLETADA', adventure: 'AVENTURA LISTA',
  doneMsg: (crc: string) => `Resultado verificado. CRC32 ${crc}. Ya puedes descargarlo.`, stopped: 'OPERACIÓN DETENIDA',
  workerErr: 'El Worker no pudo completar la operación. Puede faltar memoria. Vuelve a cargar el archivo o prueba en otro dispositivo.',
  size: 'Tamaño', localFile: 'archivo local', baseOk: 'ROM base reconocida', seeHashes: 'Ver los hashes de tu archivo',
  compatible: '✓ Compatible con tu ROM', demo: 'Demostración sintética', pendingV: 'Pendiente de verificación',
  status: { active: 'Activo', outdated: 'Desactualizado', experimental: 'Experimental' } as Record<string, string>,
  empty: 'No hay proyectos con ese nombre.', summary: (a: number, b: number) => `${a} de ${b} proyectos habilitados · datos verificados`,
  yours: '02 / TU TRADUCCIÓN', demoTag: '· DEMOSTRACIÓN', game: 'Juego', noAuthor: 'Autor pendiente de documentar',
  version: 'Versión de la traducción', onlyGh: ' · solo en GitHub', missing: 'Faltan los datos de compatibilidad.',
  count: (n: string, v: string) => `<b>${n}</b> veces parcheado (${v})`, baseData: 'ROM base y datos de verificación', rev: 'Revisión',
  patch: 'Parche', result: 'Resultado', noBase: 'Tu archivo no coincide con la ROM base de esta versión. Revisa los hashes y la revisión indicados.',
  old: 'Esta versión antigua ya no se aplica desde la web. Descarga el parche desde su release y aplícalo con otro parcheador BPS, o elige una versión reciente.',
  oldLink: (v: string) => `Descargar el parche de ${v}`, download: 'Descargar resultado verificado', apply: 'Aplicar traducción',
  loadFirst: 'Carga tu ROM para verificar su compatibilidad.', repo: 'Repositorio y créditos', notes: (v: string) => `Notas de ${v}`,
  pendingList: (n: number) => `Versiones pendientes (${n})`, base: 'Base', seeRelease: 'Consultar Release',
  badSize: 'Selecciona un archivo de entre 1 byte y 512 MiB. En móvil, archivos grandes pueden requerir otro dispositivo.',
  hashing: 'CALCULANDO HASHES', hashingMsg: 'Leyendo y calculando CRC32, SHA-1 y SHA-256 en tu dispositivo…', identifying: 'IDENTIFICANDO ROM',
  noPatch: 'El parche no está preparado en este despliegue. Contacta con el mantenedor.',
  dl: 'DESCARGANDO PARCHE', dlMsg: 'Descargando el parche oficial verificado…', vApply: 'VERIFICANDO Y APLICANDO',
  vApplyMsg: 'Verificando el parche, aplicando la traducción y comprobando el resultado…', dlStop: 'DESCARGA DETENIDA',
  dlErr: 'Error de descarga. Comprueba tu conexión y reintenta.', one: 'Arrastra un único archivo ROM sin comprimir.',
  cancelled: 'Operación cancelada. Se han liberado sus datos.', total: (d: string) => `${d} parcheos en total`,
  noBrowser: 'Necesitas un navegador moderno con HTTPS (o localhost), Web Workers y WebCrypto.',
  noCatalog: (st: number) => `No se pudo leer el catálogo (HTTP ${st}).`, catNA: 'CATÁLOGO NO DISPONIBLE', badCatalog: 'Catálogo inválido.',
  lang: { es: 'ES', en: 'EN · English' } as Record<string, string>,
};
const EN: typeof ES = {
  skip: 'Skip to the patcher', nav: 'Main navigation', nav1: 'Patcher', nav2: 'Catalog', nav3: 'How it works',
  soundTitle: 'Turn sounds on', sound: (on: boolean) => `Sound: ${on ? 'on' : 'off'}`, other: 'Español', otherTitle: 'Cambiar a castellano',
  eyebrow: 'PATCHING TERMINAL · EN', h1: 'Your adventures.<br>Patched <em>in your browser.</em>',
  lead: 'Your ROM, the right patch and nothing to install.<br class="desktop"> Everything happens in your browser.',
  cart: 'EN', note: 'Made with patience.<br><b>Ready to play.</b>',
  tallyTitle: 'PATCHED ADVENTURES COUNTER', tallySum: 'patches applied in total',
  tallyMore: 'And many more counting Whack a Hack!, Telegram channels and some YouTubers.', byGame: 'By game',
  load: '01 / LOAD YOUR ROM', local: 'LOCAL PROCESSING', ready: 'READY TO CONNECT',
  dropH: 'Your next adventure<br>starts here.', dropP: 'Drag your ROM onto this screen', or: 'or', choose: 'Select ROM',
  dropSmall: 'UNCOMPRESSED FILE · UP TO 512 MiB', chooseLabel: 'Select ROM file', stays: 'Your file stays on your device.',
  waiting: 'WAITING FOR ROM', progress: 'Operation progress', hint: 'The system will recognise your ROM by its hashes.', cancel: 'Cancel operation',
  steps: 'Steps', s1: 'Identify', s2: 'Patch', s3: 'Download', resetT: 'Reset patcher',
  pick: 'CHOOSE YOUR ADVENTURE', archive: 'Patch archive', sub: 'Browse the catalog or let your ROM choose for you.',
  search: 'Search for a patch…', searchL: 'Search patches', all: 'ALL PROJECTS', checked: 'COMPATIBILITY CHECKED',
  filter: 'ENGLISH <b>EN</b> · SPANISH <b>ES</b>', querying: 'Loading catalog…',
  features: 'Features', p1: '100 % on your device', p1t: 'Neither your ROM nor its hashes leave the browser.',
  p2: 'Every byte checked', p2t: 'ROM, patch and result are all verified.', p3: 'Nothing to install', p3t: 'Open, drag and play.',
  manual: 'FIELD MANUAL', helpH: 'A moment to patch.<br>Hours to explore.',
  faq: [
    ['Which file do I need?', 'Your own copy of the exact base ROM listed in the project card, uncompressed. The file name does not matter: we check its size, CRC32 and the registered strong hashes. Boundless Black 2 SCV Edition (English) goes directly on Pokémon Black Version 2 (USA, Europe), NDSi Enhanced, CRC32 D4427FD1: you do not need to patch the hack first.'],
    ['How do I patch it, step by step?', '1. Click «Select ROM» (or drag your ROM onto the screen). 2. Wait while your file is identified: compatible patches are marked «Compatible with your ROM». 3. Choose the English version (EN) of the game and click «Apply patch». 4. When it says «Patch complete», click «Download verified result» and load the .nds file in your emulator or flash cart.'],
    ['How does identification work?', 'We compute CRC32, SHA-1 and SHA-256 in a local Web Worker and compare every registered value. We only offer compatible patches, and we also verify the patch SHA-256, its three internal CRCs and the result.'],
    ['What happens to my ROM and my privacy?', 'Your file is only read in memory. No ROMs, names or hashes are uploaded; there is no analytics and no processing server. The site downloads its catalog and the declared patches. Resetting frees the operation data. We do not host or link commercial ROMs.'],
    ['Why is a version pending?', 'If reference hashes are missing or the published data does not match the patch, the download is blocked. The card says exactly which data is missing or wrong. A new version never inherits another version\'s compatibility.'],
    ['Does it work on mobile?', 'Yes, in modern browsers with HTTPS, Web Workers and WebCrypto. Originals and results up to 512 MiB and patches up to 192 MiB are supported. NDS games (512 MiB) need a lot of browser memory: if it fails, close other tabs or try another browser or a computer. It is not guaranteed on every device.'],
  ],
  footer: 'A fan project, made for the community.<br>Not affiliated with Nintendo, GAME FREAK or The Pokémon Company.', privacy: 'Privacy and help',
  identified: 'ROM IDENTIFIED', noMatch: 'NO MATCH', verified: 'CONNECTION VERIFIED', notReg: 'ROM NOT REGISTERED',
  found: (n: number) => `${n} compatible patch(es). Choose a version to continue.`,
  notFound: 'Your ROM is not registered as compatible in the enabled catalog. Check the required base ROM; no patch will be applied.',
  applying: 'APPLYING PATCH', done: 'PATCH COMPLETE', adventure: 'ADVENTURE READY',
  doneMsg: (crc: string) => `Result verified. CRC32 ${crc}. You can download it now.`, stopped: 'OPERATION STOPPED',
  workerErr: 'The Worker could not finish the operation. Memory may be short. Load the file again or try another device.',
  size: 'Size', localFile: 'local file', baseOk: 'Base ROM recognised', seeHashes: 'Show your file hashes',
  compatible: '✓ Compatible with your ROM', demo: 'Synthetic demo', pendingV: 'Pending verification',
  status: { active: 'Active', outdated: 'Outdated', experimental: 'Experimental' },
  empty: 'No projects with that name.', summary: (a: number, b: number) => `${a} of ${b} projects enabled · verified data`,
  yours: '02 / YOUR PATCH', demoTag: '· DEMO', game: 'Game', noAuthor: 'Author not documented yet',
  version: 'Patch version', onlyGh: ' · GitHub only', missing: 'Compatibility data is missing.',
  count: (n: string, v: string) => `<b>${n}</b> times patched (${v})`, baseData: 'Base ROM and verification data', rev: 'Revision',
  patch: 'Patch', result: 'Result', noBase: 'Your file does not match the base ROM of this version. Check the hashes and revision shown.',
  old: 'This old version can no longer be applied here. Download the patch from its release and apply it with another BPS patcher, or choose a recent version.',
  oldLink: (v: string) => `Download the ${v} patch`, download: 'Download verified result', apply: 'Apply patch',
  loadFirst: 'Load your ROM to check its compatibility.', repo: 'Repository and credits', notes: (v: string) => `${v} release notes`,
  pendingList: (n: number) => `Pending versions (${n})`, base: 'Base', seeRelease: 'See release',
  badSize: 'Choose a file between 1 byte and 512 MiB. On mobile, large files may need another device.',
  hashing: 'COMPUTING HASHES', hashingMsg: 'Reading and computing CRC32, SHA-1 and SHA-256 on your device…', identifying: 'IDENTIFYING ROM',
  noPatch: 'The patch is not prepared in this deployment. Contact the maintainer.',
  dl: 'DOWNLOADING PATCH', dlMsg: 'Downloading the verified official patch…', vApply: 'VERIFYING AND APPLYING',
  vApplyMsg: 'Verifying the patch, applying it and checking the result…', dlStop: 'DOWNLOAD STOPPED',
  dlErr: 'Download error. Check your connection and try again.', one: 'Drag a single uncompressed ROM file.',
  cancelled: 'Operation cancelled. Its data has been freed.', total: (d: string) => `${d} patches applied in total`,
  noBrowser: 'You need a modern browser with HTTPS (or localhost), Web Workers and WebCrypto.',
  noCatalog: (st: number) => `The catalog could not be read (HTTP ${st}).`, catNA: 'CATALOG NOT AVAILABLE', badCatalog: 'Invalid catalog.',
  lang: { es: 'ES · Spanish', en: 'EN' },
};
const T = LANG === 'en' ? EN : ES;
const projectLang = (p: Project) => p.language ?? 'es';
const otherLang = LANG === 'en' ? 'es' : 'en';
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const size = (n: number) => n < 1024 ? `${n} bytes` : `${(n / 1048576).toLocaleString(LANG === 'en' ? 'en-GB' : 'es-ES', { maximumFractionDigits: 2 })} MiB`;
let catalog: Catalog = { schemaVersion: 1, projects: [] };
let selectedProject = '', selectedRelease = '', hashes: Fingerprint | undefined;
let fileName = '', busy = false, downloadUrl = '', sound = false;
let request: AbortController | undefined;
let worker: Worker;
let audio: AudioContext | undefined;
const base = new URL(import.meta.env.BASE_URL, location.href).href;

root.innerHTML = `
  <a class="skip" href="#terminal">${T.skip}</a>
  <header class="header"><a class="brand" href="./"><span class="brand-icon" aria-hidden="true">S<span>▰</span></span><span><b>SeCaVa</b> <small>TRADUCCIONES</small></span></a>
    <nav aria-label="${T.nav}"><a class="nav-active" href="#terminal">${T.nav1}</a><a href="#catalogo">${T.nav2}</a><a href="#ayuda">${T.nav3}</a><a class="lang-switch" href="?lang=${otherLang}" hreflang="${otherLang}" lang="${otherLang}" title="${T.otherTitle}">${T.other}</a></nav>
    <button class="sound" id="sound" aria-pressed="false" title="${T.soundTitle}">♪ <span>${T.sound(false)}</span></button>
  </header>
  <main><section class="intro"><div><p class="eyebrow"><span class="green-dot"></span> ${T.eyebrow}</p><h1>${T.h1}</h1><p>${T.lead}</p></div><div class="intro-note"><span class="mini-cartridge" aria-hidden="true">${T.cart}</span><span>${T.note}</span></div></section>
  <section class="tally" id="tally" aria-labelledby="tally-title" hidden><div class="tally-screen"><p class="eyebrow" id="tally-title"><span class="green-dot"></span> ${T.tallyTitle}</p>
    <p class="tally-number"><span id="tally-total">0</span></p>
    <p class="tally-legend"><span><b id="tally-sum">0</b> ${T.tallySum}</span></p>
    <p class="tally-more">${T.tallyMore}</p></div>
    <ol class="tally-games" id="tally-games" aria-label="${T.byGame}"></ol></section>
  <div class="workspace"><section id="terminal" class="device" aria-labelledby="terminal-title"><div class="device-top"><span class="lens" aria-hidden="true"></span><span class="led red" aria-hidden="true"></span><span class="led yellow" aria-hidden="true"></span><span class="led green" aria-hidden="true"></span><span class="device-model">SCV / TRANSLATION SYSTEM</span></div>
    <div class="device-body"><div class="screen-label"><h2 id="terminal-title">${T.load}</h2><span>${T.local}</span></div>
    <div class="screen"><div class="screen-top"><span><i aria-hidden="true"></i> <span id="screen-state">${T.ready}</span></span><span aria-hidden="true">▮▮▮</span></div>
      <div id="drop-zone" class="drop-zone"><div class="cartridge" aria-hidden="true"><div class="cart-label"><span>SCV</span><b>↧</b><small>ROM FILE</small></div><div class="cart-pins"></div></div>
        <h3>${T.dropH}</h3><p>${T.dropP}</p><span class="or">${T.or}</span><button id="choose" class="primary">${T.choose} <span aria-hidden="true">↗</span></button>
        <small>${T.dropSmall}</small></div>
      <input class="visually-hidden" id="rom-file" type="file" accept=".gba,.gbc,.gb,.nes,.sfc,.smc,.nds,.bin,.rom" aria-label="${T.chooseLabel}">
      <div class="file-info" id="file-info" hidden></div>
      <div class="screen-bottom"><span aria-hidden="true">◆</span><span>${T.stays}</span><span aria-hidden="true">◆</span></div></div>
    <div class="operation"><div class="operation-title"><span id="phase-label">${T.waiting}</span><span id="percent">—</span></div><progress id="progress" max="100" value="0" aria-label="${T.progress}"></progress><p id="live" role="status" aria-live="polite">${T.hint}</p><button id="cancel" class="text-button" hidden>${T.cancel}</button></div>
    <div id="selection" class="selection" hidden></div>
    <div class="device-controls"><div class="steps" aria-label="${T.steps}"><span id="step-1" class="current"><b>1</b> ${T.s1}</span><i></i><span id="step-2"><b>2</b> ${T.s2}</span><i></i><span id="step-3"><b>3</b> ${T.s3}</span></div><button id="reset" class="reset" title="${T.resetT}" aria-label="${T.resetT}">↺</button></div>
    </div><div class="device-foot"><span>SECAVA TRADUCCIONES</span><span aria-hidden="true">▰ ▰ ▰ ▰ ▰</span></div></section>
  <aside id="catalogo" class="catalog" aria-labelledby="catalog-title"><div class="catalog-heading"><div><p class="eyebrow">${T.pick}</p><h2 id="catalog-title">${T.archive}<span>.</span></h2></div><span class="count" id="count">05</span></div>
    <p class="catalog-sub">${T.sub}</p><label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="${T.search}" aria-label="${T.searchL}"><kbd aria-hidden="true">/</kbd></label>
    <div class="catalog-filter"><span id="catalog-mode">${T.all}</span><span>${T.filter}</span></div><div id="project-list" class="project-list"></div>
    <p class="catalog-caption"><span class="green-dot"></span> <span id="catalog-summary">${T.querying}</span></p>
  </aside></div>
  <section class="promises" aria-label="${T.features}"><div><span aria-hidden="true">▣</span><b>${T.p1}</b><p>${T.p1t}</p></div><div><span aria-hidden="true">✓</span><b>${T.p2}</b><p>${T.p2t}</p></div><div><span aria-hidden="true">↯</span><b>${T.p3}</b><p>${T.p3t}</p></div></section>
  <section id="ayuda" class="help"><div><p class="eyebrow">${T.manual}</p><h2>${T.helpH}</h2></div><div class="faq">${T.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
  </main><footer><a class="footer-brand" href="#">SeCaVa <span>TRADUCCIONES</span></a><p>${T.footer}</p><a href="#ayuda">${T.privacy} ↗</a></footer>`;

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
function beep() {
  if (!sound) return;
  try { audio ??= new AudioContext(); void audio.resume(); const o = audio.createOscillator(), g = audio.createGain(); o.type = 'square'; o.frequency.value = 660; g.gain.setValueAtTime(.025, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .09); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .1); } catch { /* Sound is optional. */ }
}
function announce(message: string, error = false) { $('#live').textContent = message; $('#live').classList.toggle('error', error); }
function phase(text: string, n: number | null = 0) { $('#phase-label').textContent = text; $('#percent').textContent = n === null ? '…' : `${n} %`; const p = $<HTMLProgressElement>('#progress'); if (n === null) p.removeAttribute('value'); else p.value = n; }
function setBusy(value: boolean) { busy = value; $('#cancel').hidden = !value; $<HTMLButtonElement>('#choose').disabled = value; $<HTMLInputElement>('#rom-file').disabled = value; $<HTMLButtonElement>('#reset').disabled = value; renderProjects(); renderSelection(); }
function clearDownload() { if (downloadUrl) URL.revokeObjectURL(downloadUrl); downloadUrl = ''; }
function bootWorker() {
  worker?.terminate(); worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.type === 'identified') {
      hashes = data.hashes; const found = identify(hashes!, catalog);
      if (!selectedProject && found.length) { const f = found.find(x => projectLang(x.project) === LANG) ?? found[0]; selectedProject = f.project.id; selectedRelease = f.release.id; }
      phase(found.length ? T.identified : T.noMatch, 100);
      $('#screen-state').textContent = found.length ? T.verified : T.notReg;
      announce(found.length ? T.found(found.length) : T.notFound);
      $('#step-2').classList.add('current'); beep(); setBusy(false); renderFile();
    } else if (data.type === 'progress') phase(T.applying, 35 + Math.floor(data.value * .55));
    else if (data.type === 'done') {
      clearDownload(); downloadUrl = URL.createObjectURL(new Blob([data.result], { type: 'application/octet-stream' }));
      phase(T.done, 100); $('#screen-state').textContent = T.adventure;
      announce(T.doneMsg(data.hashes.crc32.toUpperCase()));
      $('#step-3').classList.add('current'); setBusy(false); beep(); $('#download')?.focus();
      if (selectedProject && !selected().project?.demo) countPatch(selectedProject);
    } else if (data.type === 'error') { setBusy(false); phase(T.stopped); announce(data.message, true); }
  };
  worker.onerror = () => { hashes = undefined; setBusy(false); renderFile(); bootWorker(); phase(T.stopped); announce(T.workerErr, true); };
}
function selected() { const project = catalog.projects.find(p => p.id === selectedProject); return { project, release: project?.releases.find(r => r.id === selectedRelease) }; }
function hashDetails(h: { crc32: string; sha1?: string; sha256?: string }, bytes?: number) { return `<dl class="hashes">${bytes === undefined ? '' : `<dt>${T.size}</dt><dd>${esc(size(bytes))}</dd>`}${(['crc32', 'sha1', 'sha256'] as const).filter(k => h[k]).map(k => `<dt>${k.toUpperCase().replace('SHA', 'SHA-')}</dt><dd>${esc(h[k]?.toUpperCase())}</dd>`).join('')}</dl>`; }
function renderFile() {
  $('#drop-zone').classList.toggle('compact', !!hashes);
  const info = $('#file-info'); info.hidden = !hashes;
  if (hashes) {
    const bases = new Map(identify(hashes, catalog).flatMap(({release})=>release.bases.filter(b=>matches(hashes!,b)).map(b=>[b.id,b] as const)));
    const identity = [...bases.values()].map(b=>`${b.name} · ${b.region} · ${b.revision}`);
    info.innerHTML = `<div class="file-heading"><span aria-hidden="true">▣</span><div><b>${esc(fileName)}</b><span>${esc(size(hashes.size))} · ${T.localFile}</span></div></div>${identity.length ? `<p class="identity"><b>${T.baseOk}</b><br>${identity.map(esc).join('<br>')}</p>` : ''}<details><summary>${T.seeHashes}</summary>${hashDetails(hashes, hashes.size)}</details>`;
  }
}
function renderProjects() {
  const query = $<HTMLInputElement>('#search').value.toLocaleLowerCase(LANG);
  const visible = catalog.projects.filter(p => p.name.toLocaleLowerCase(LANG).includes(query))
    .sort((a, b) => Number(projectLang(b) === LANG) - Number(projectLang(a) === LANG));   // primero los del idioma de la interfaz
  $('#count').textContent = String(catalog.projects.filter(p => !p.demo).length).padStart(2, '0');
  $('#project-list').innerHTML = visible.map(p => {
    const compatible = hashes && p.releases.some(r => r.bases.some(b => matches(hashes!, b)));
    const symbol = p.demo ? '⌘' : (['◇', '▟', '✦', '▥', '↯'][p.number - 1] ?? '▣');
    const art = p.image ? `<img src="${esc(new URL(p.image, base).href)}" alt="" loading="lazy">` : `<span>${symbol}</span>`;
    return `<button class="project ${p.id === selectedProject ? 'selected' : ''}" data-project="${esc(p.id)}" ${busy ? 'disabled' : ''} aria-pressed="${p.id === selectedProject}"><span class="project-art art-${esc(p.id)}" aria-hidden="true">${art}</span><span class="project-copy"><span class="project-meta">${LANG === 'en' ? 'No.' : 'N.º'} ${String(p.number).padStart(3, '0')} <i>·</i> ${esc(p.platform)} <i>·</i> <b class="lang-tag">${projectLang(p).toUpperCase()}</b></span><strong>${esc(p.name.replace('Pokémon ', ''))}</strong><span class="project-status ${compatible ? 'compatible' : ''}">${compatible ? T.compatible : p.demo ? T.demo : p.releases.length ? `${esc(T.status[p.status])} · ${esc(p.releases[0].version)}` : T.pendingV}</span></span><span class="project-arrow" aria-hidden="true">↗</span></button>`;
  }).join('') || `<p class="empty">${T.empty}</p>`;
  $('#catalog-mode').textContent = hashes ? T.checked : T.all;
  const enabled = catalog.projects.filter(p => !p.demo && p.releases.length).length;
  $('#catalog-summary').textContent = T.summary(enabled, catalog.projects.filter(p=>!p.demo).length);
}
function renderSelection() {
  const { project: p } = selected(); const area = $('#selection'); area.hidden = !p;
  if (!p) return;
  if (!p.releases.some(r => r.id === selectedRelease)) selectedRelease = p.releases[0]?.id ?? '';
  const r = p.releases.find(r => r.id === selectedRelease);
  const compatible = !!(r && hashes && r.bases.some(b => matches(hashes!, b)));
  area.innerHTML = `<p class="eyebrow">${T.yours} ${p.demo ? T.demoTag : ''}</p><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><p class="credit">${T.game}: ${esc(p.author ?? T.noAuthor)}<br>${esc(p.credits)}</p>
    ${p.releases.length ? `<label class="version-label" for="version">${T.version}</label><select id="version" ${busy ? 'disabled' : ''}>${p.releases.map(r => `<option value="${esc(r.id)}" ${r.id === selectedRelease ? 'selected' : ''}>${esc(r.version)} · ${r.format.toUpperCase()} · ${esc(r.publishedAt)}${r.patch.path ? '' : T.onlyGh}</option>`).join('')}</select>` : `<p class="notice">${esc(p.pendingReason ?? T.missing)}</p>`}
    ${r && downloads?.releases[r.id] !== undefined ? `<p class="version-count">${T.count(fmt(downloads.releases[r.id]), esc(r.version))}</p>` : ''}
    <p class="instructions">${esc(r?.instructions ?? p.instructions)}</p>
    ${r ? `<details class="base-details"><summary>${T.baseData}</summary>${r.bases.map(b => `<h4>${esc(b.name)}</h4><p>${esc(b.region)} · ${T.rev} ${esc(b.revision)}</p>${hashDetails(b.hashes, b.size)}`).join('')}<h4>${T.patch} ${esc(r.format.toUpperCase())}</h4>${hashDetails({ crc32: '', sha256: r.patch.sha256 }, r.patch.size)}<h4>${T.result}: ${esc(r.output.name)}</h4>${hashDetails(r.output.hashes, r.output.size)}</details>` : ''}
    ${hashes && r && !compatible ? `<p class="notice">${T.noBase}</p>` : ''}
    ${r && !r.patch.path && !p.demo ? `<p class="notice">${T.old}</p><a class="repo-link" href="${esc(r.releaseUrl)}" target="_blank" rel="noopener noreferrer">${T.oldLink(esc(r.version))} ↗</a>` :
    downloadUrl ? `<a id="download" class="primary download" href="${downloadUrl}" download="${esc(r?.output.name ?? 'traduccion.bin')}">${T.download} ↓</a>` : `<button id="apply" class="primary apply" ${busy || !compatible ? 'disabled' : ''}>${T.apply} <span aria-hidden="true">→</span></button>${!hashes && r ? `<small>${T.loadFirst}</small>` : ''}`}
    ${!p.demo ? `<a class="repo-link" href="${esc(p.repository)}" target="_blank" rel="noopener noreferrer">${T.repo} ↗</a>${r ? `<a class="repo-link" href="${esc(r.releaseUrl)}" target="_blank" rel="noopener noreferrer">${T.notes(esc(r.version))} ↗</a>` : ''}` : ''}
    ${(p.pendingReleases?.length ?? 0) ? `<details class="pending"><summary>${T.pendingList(p.pendingReleases!.length)}</summary>${p.pendingReleases!.map(r => `<article><h4>${esc(r.version)} · ${esc(r.publishedAt)}</h4><p>${esc(r.blockedReason)}</p><p>${T.base}: ${esc(r.bases[0].name)} (${esc(r.bases[0].revision)})</p>${hashDetails(r.bases[0].hashes, r.bases[0].size)}<a href="${esc(r.releaseUrl)}" target="_blank" rel="noopener noreferrer">${T.seeRelease} ↗</a></article>`).join('')}</details>` : ''}`;
  $('#version')?.addEventListener('change', event => { selectedRelease = (event.target as HTMLSelectElement).value; clearDownload(); renderSelection(); });
  $('#apply')?.addEventListener('click', () => { void apply(); });
}
async function loadFile(file: File) {
  if (busy) return;
  if (!file.size || file.size > MAX_ROM) { announce(T.badSize, true); return; }
  clearDownload(); hashes = undefined; fileName = file.name; bootWorker(); renderFile();
  phase(T.hashing, null); announce(T.hashingMsg);
  $('#screen-state').textContent = T.identifying; setBusy(true); worker.postMessage({ type: 'identify', file });
}
async function apply() {
  const { release } = selected();
  if (busy || !release || !hashes || !release.bases.some(b => matches(hashes!, b))) return;
  if (!release.patch.path) { announce(T.noPatch, true); return; }
  setBusy(true); phase(T.dl, 0); announce(T.dlMsg);
  const controller = new AbortController(); request = controller;
  try {
    const patch = await downloadPatch(release.patch.path, base, controller.signal, n => phase(T.dl, Math.floor(n * .3)), release.patch.parts, release.patch.size);
    if (controller.signal.aborted) return;
    phase(T.vApply, 35); announce(T.vApplyMsg);
    worker.postMessage({ type: 'apply', release, patch: patch.buffer }, [patch.buffer]);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    setBusy(false); phase(T.dlStop); announce(error instanceof Error ? error.message : T.dlErr, true);
  }
}
$('#choose').addEventListener('click', () => $<HTMLInputElement>('#rom-file').click());
$('#rom-file').addEventListener('change', event => { const input = event.target as HTMLInputElement; if (input.files?.[0]) void loadFile(input.files[0]); input.value = ''; });
for (const event of ['dragover', 'drop']) window.addEventListener(event, e => e.preventDefault());
$('#drop-zone').addEventListener('dragover', event => { event.preventDefault(); if (!busy) $('#drop-zone').classList.add('dragging'); });
$('#drop-zone').addEventListener('dragleave', () => $('#drop-zone').classList.remove('dragging'));
$('#drop-zone').addEventListener('drop', event => { event.preventDefault(); $('#drop-zone').classList.remove('dragging'); if (event.dataTransfer?.files.length !== 1) announce(T.one, true); else void loadFile(event.dataTransfer.files[0]); });
$('#project-list').addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-project]');
  if (!button || busy) return;
  selectedProject = button.dataset.project!; selectedRelease = ''; clearDownload(); beep(); renderProjects(); renderSelection();
  $('#selection').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
});
$('#search').addEventListener('input', renderProjects);
document.addEventListener('keydown', event => { if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement).tagName)) { event.preventDefault(); $('#search').focus(); } });
function reset() {
  request?.abort(); request = undefined; bootWorker(); hashes = undefined; fileName = ''; selectedProject = ''; selectedRelease = ''; clearDownload(); setBusy(false); renderFile();
  phase(T.waiting); announce(T.hint); $('#screen-state').textContent = T.ready; $('#step-2').classList.remove('current'); $('#step-3').classList.remove('current');
}
$('#cancel').addEventListener('click', () => { reset(); announce(T.cancelled); });
$('#reset').addEventListener('click', reset);
$('#sound').addEventListener('click', () => { sound = !sound; $('#sound').setAttribute('aria-pressed', String(sound)); $('#sound span').textContent = T.sound(sound); beep(); });
window.addEventListener('pagehide', () => { clearDownload(); worker?.terminate(); request?.abort(); });
type Downloads = { updatedAt: string; total: number; projects: Record<string, number>; releases: Record<string, number> };
const COUNTER = 'https://traducciones.secava.eu/api/article';
let downloads: Downloads | undefined;
let webCounts: Record<string, number> | undefined;
const counterPath = (projectId: string) => `/parcheador/${projectId}`;
const numberFormat = new Intl.NumberFormat(LANG === 'en' ? 'en-GB' : 'es-ES', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
const fmt = (n: number) => numberFormat.format(n);
async function loadCounters() {
  try {
    const response = await fetch(new URL('descargas.json', base), { credentials: 'omit', cache: 'no-cache' });
    if (response.ok) downloads = await response.json() as Downloads;
  } catch { /* El contador es opcional. */ }
  try {
    const ids = catalog.projects.filter(p => !p.demo).map(p => p.id);
    const response = await fetch(`${COUNTER}?${new URLSearchParams({ path: ids.map(counterPath).join(',') })}`, { credentials: 'omit', signal: AbortSignal.timeout(8000) });
    const result = await response.json();
    if (response.ok && !result.errno) { const data = (result.data ?? result) as { time?: number }[]; webCounts = Object.fromEntries(ids.map((id, i) => [id, Math.max(0, Number(data[i]?.time) || 0)])); }
  } catch { /* Sin servidor, solo se muestra el histórico de GitHub. */ }
  renderTally(); renderProjects();
}
function countFor(projectId: string) { return (downloads?.projects[projectId] ?? 0) + (webCounts?.[projectId] ?? 0); }
function renderTally() {
  if (!downloads && !webCounts) return;
  const total = (downloads?.total ?? 0) + Object.values(webCounts ?? {}).reduce((a, b) => a + b, 0);
  const digits = fmt(total);
  $('#tally').hidden = false;
  $('#tally-total').textContent = digits;
  $('#tally-sum').textContent = digits;
  const games = catalog.projects.filter(p => !p.demo).map(p => ({ p, n: countFor(p.id) })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...games.map(g => g.n));
  $('#tally-games').innerHTML = games.map(({ p, n }) => `<li><span>${esc(p.name.replace(/^Pokémon /, ''))}</span><i data-w="${Math.round(n / max * 100)}"></i><b>${fmt(n)}</b></li>`).join('');
  for (const bar of document.querySelectorAll<HTMLElement>('#tally-games i')) bar.style.setProperty('--w', `${bar.dataset.w}%`);
  $('#tally').setAttribute('aria-label', T.total(digits));
}
function countPatch(projectId: string) {
  void fetch(COUNTER, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: counterPath(projectId) }), signal: AbortSignal.timeout(8000) })
    .then(r => { if (r.ok && webCounts) { webCounts[projectId] = (webCounts[projectId] ?? 0) + 1; renderTally(); } }).catch(() => {});
}
async function init() {
  try {
    if (!window.Worker || !crypto.subtle) throw new Error(T.noBrowser);
    const response = await fetch(new URL('catalog.json', base), { credentials: 'omit', cache: 'no-cache' });
    if (!response.ok) throw new Error(T.noCatalog(response.status));
    catalog = catalogSchema.parse(await response.json()); bootWorker(); renderProjects(); void loadCounters();
  } catch (error) { phase(T.catNA); announce(error instanceof Error ? error.message : T.badCatalog, true); $<HTMLButtonElement>('#choose').disabled = true; }
}
void init();
