// ====================================================================
//  FAVELLA 1 — dati e contenuti del sito (aggiornati alla v1.6.3)
// ====================================================================

// VERSION = la versione PUBBLICAMENTE disponibile (release GitHub + PyPI). Non
// alzarla finché non esistono davvero gli artefatti: pilota i link di download.
// Dalla 1.0.1 coincide col motore vendorato nel sito: la patch è di sola
// distribuzione (igiene dei nomi dei moduli installati), grammatica identica.
export const VERSION = "1.6.3";
export const VERSION_LABEL = "v1.6.3 — Le frontiere nuove";
// ENGINE_VERSION = il motore vendorato in public/favella-engine/ (quello che gira
// nel browser: playground, cassette, galleria). Dalla 1.1.0 può precedere VERSION:
// il sito serve il motore nuovo prima che esistano installer e pacchetto pip.
export const ENGINE_VERSION = "1.6.3";

// Indirizzo ufficiale del progetto.
export const SITE_URL = "https://favella.eu";

// Versione del SITO (indipendente da quella del motore):
// 1.0 = lancio con il corso su cassetta · 1.1 = «Programma con FAVELLA 1»
// · 1.2 = grande allineamento alla v0.29.0 (distribuzione, manuale 2ª ed.).
// · 1.3 = FAQ nella Guida rapida (dalle domande reali dei primi autori).
// · 2.0 = traguardo v1.0.0 (linguaggio completo), ecosistema (pip/libreria/
//   galleria), manuale v1.0.0 (84 pp.) e casa ufficiale su favella.eu.
// · 2.0.1 = motore vendorato risincronizzato alla 1.0.1 (utils → favella_utils).
// · 2.1.0 = aggiornamento finale: tutto in un repository solo (motore, sito, IDE,
//   branding), download alla 1.0.1, l'IDE sperimentale annunciato in chiaro.
// · 2.2.0 = motore 1.2.0 (salvataggi, collaudo che gioca, posto iniziale) e
//   Il Viaggiatore come gioco a sé, scaricabile.
// · 2.3.0 = motore 1.2.1, banner di Il Viaggiatore ridisegnato sulla sua
//   identità visiva, /esperimento risincronizzato col gioco (taccuino, loghi).
// · 2.4.0 = motore 1.3.0: tutte le criticità dell'analisi corrette.
// · 2.5.0 = motore 1.4.0: pulsanti-verbo nelle cassette-gioco, manuale a 95 pp.
// · 2.6.0 = motore 1.4.1 (quattro difetti trovati giocando Il Viaggiatore),
//   manuale aggiornato, /esperimento e galleria con Il Viaggiatore 1.11.0.
// · 2.6.1 = motore 1.4.2: «usa X su Y» in più modi, «look».
// · 2.7.0 = Favella Studio 1.0 (pagina /studio), FAVELLA 1 dichiarata conclusa.
// · 2.8.0 = redesign totale del sito («Nottetempo»: stessa palette, linguaggio visivo
//   nuovo), banner del manuale cartaceo ridisegnato, Favella Studio 1.1, link, numeri e
//   informazioni controllati uno per uno.
// · 2.8.1 = fix layout shift e altezze stabili su LivingBook in Home, navigazione ad ancore
//   interne senza nuova scheda in Btn (StudioPage), download diretti di Favella Studio 1.1.3
//   e distinzione netta tra motore CLI e IDE desktop su /download, link e note allineati.
// · 2.8.2 = motore 1.4.3: tre difetti chiusi dopo una verifica completa del motore.
// · 2.8.3 = Favella Studio 1.2.0 (revisione completa e ridisegno «Scrittoio»): pagina
//   /studio, schermate rifatte, notizia.
// · 2.8.4 = motore 1.4.4 (la riga degli errori) e Favella Studio 1.2.1 con la guida
//   all'uso in PDF: download sulla pagina /studio, notizie.
// · 2.8.5 = manuale, terza edizione cartacea (96 pagine, 12,99 €) inviata ad Amazon KDP:
//   banner e notizia «in uscita». Da fare quando Amazon la pubblica: vedi PAPERBACK.
// · 2.8.6 = Favella Studio 1.2.2 (la scritta del demone dice la verità; guida rivista).
// · 2.8.7 = Il Viaggiatore 1.11.1 (col motore FAVELLA 1.4.4, al posto della 1.4.1).
// · 2.8.8 = Il Viaggiatore 1.12.0, la versione definitiva: le chiusure raccolgono il viaggio, «chi hai
//   incontrato», il gioco concluso.
// · 2.9.0 = motore 1.5.0, «le lezioni del Relitto»: frasi nuove, manuale a 102 pp., riga di stato
//   nelle cassette, download e numeri allineati.
// · 2.9.1 = Favella Studio 1.2.3: dentro c'è il motore 1.5.0, e i pannelli non perdono le frasi
//   nuove; guida a 46 pagine.
// · 2.9.2 = il manuale cartaceo, terza edizione (96 pagine, FAVELLA 1.4.4), è su Amazon: l'ultima
//   edizione su carta. Verifica completa del sito contro lo stato del progetto.
// · 2.9.3 = Il Viaggiatore 1.14.0: il motore 1.5.0 dentro il gioco, i loghi d'apertura animati e
//   sonori, il nome dell'autore. Notizia, banner e /esperimento allineati.
// · 2.10.0 = Il Viaggiatore 1.23.0, doppiato per intero: /esperimento con la voce (circa un'ora, sedici voci,
//   trailer compreso) e il cartello delle licenze e dei crediti; la storia della galleria alla 1.23.0; il
//   carattere del biglietto (Covered By Your Grace, OFL); notizia, banner e privacy aggiornati.
// · 2.11.0 = Il Viaggiatore 1.35.0, la versione desktop più completa: la key art nuova (il guado di Acquamorta
//   al tramonto) nel banner della Galleria e nella notizia in evidenza, in webp in public/viaggiatore/; il banner
//   distingue la web (1.23.0, definitiva, /esperimento invariato) dalla desktop (1.35.0, Windows e Linux, coi suoi
//   plus); i link di download puntano alla release v1.35.0.
// · 2.12.0 = motore 1.6.0, «le frontiere nuove» (relazioni di prima classe, procedure nominate, oggetti contabili,
//   invariante di clamp, connessioni a senso unico) e Favella Studio 1.4.0 (un editor per ogni frase nuova + il
//   grafo di vincibilità): header con «Novità» voce di primo livello in evidenza, reparti informativo/didattico/news
//   aggiornati, numeri di versione e conteggio dei test (1498) allineati. ⚠️ VERSION→1.6.0 e STUDIO_VERSION→1.4.0
//   fanno puntare i download a v1.6.0 (tag già esistente) e studio-v1.4.0 (tag DA PUBBLICARE dalla madre).
// · 2.12.1 = motore 1.6.1: la compilazione torna veloce (la ricerca dei contabili non riparte più da ogni
//   carattere). Download, motore del browser, notizia, changelog e conteggio dei test (1510) allineati; il
//   manuale PDF dice v1.6.1, e le sue pagine sono 113 (il numero qui era rimasto a 102).
// · 2.13.0 = il video «FAVELLA — La storia» (YouTube, 2:33) sotto la testata della home. Si mostra una copertina
//   locale e il lettore di YouTube, dal dominio senza cookie (youtube-nocookie.com), si carica solo al play:
//   la CSP apre frame-src a quel solo dominio; privacy e cookie lo dicono.
// · 2.14.0 = Il Viaggiatore 1.40.0, anche in inglese (il testo; la voce inglese è in lavorazione) e solo da scaricare:
//   il banner della Galleria non offre più la versione da giocare nel browser, soltanto il download per Windows e
//   Linux; la notizia in evidenza; la vecchia notizia della 1.23 porta al download; la privacy non nomina più il gioco
//   fra gli strumenti che girano nel browser.
// · 2.14.1 = motore 1.6.2: il linter e il collaudo vedono i teletrasporti e le procedure (nessuna frase nuova, gioco
//   invariato). Download, motore del browser, notizia, changelog e conteggio dei test (1520, collaudo 54) allineati.
//   Favella Studio resta alla 1.4.0 (motore 1.6.0 dentro): si aggiorna con la sua release.
// · 2.15.0 = motore 1.6.3 (l'impronta di stato distingue relazioni e scorte dei contabili; cache del parser con un
//   tetto; storie ufficiali byte-identiche; 1534 test, collaudo 54) e galleria rifatta: Il Viaggiatore alla 1.43.1
//   (anche in inglese), Il Relitto Silente diventato un gioco a sé (remake desktop, demo dell'atto I) con un box suo,
//   tolto dalle storie-demo giocabili; notizia in evidenza della 1.6.3.
// · 2.15.1 = Il Viaggiatore 1.46.0, gioco concluso e distribuito (Simone, 3/12/2026): box della galleria aggiornato
//   (voce inglese completa, licenze ElevenLabs uniformi), di nuovo il gioco nel browser, e la pagina su itch.io e la
//   scheda su IFDB.
// · 2.15.2 = la notizia in evidenza di Il Viaggiatore concluso, su itch.io e su IFDB (Simone, 3/12/2026); la 1.6.3
//   scende a notizia secondaria.
// · 2.16.0 = Favella Studio 1.5.1 (motore 1.6.3 dentro, pannelli per tutte le frasi, modifiche che toccano solo la
//   frase giusta, ingrandimento fino al 300%, guida alla seconda edizione di 50 pagine): notizia in evidenza (Il
//   Viaggiatore scende a secondaria, la 1.6.3 a normale), pagina /studio con le novità della 1.5 e schermate rifatte,
//   download, home, descrizioni, banner e anteprime allineati; conteggio dei test (1580, collaudo 54).
export const SITE_VERSION = "2.16.0";

/** Il video racconto di FAVELLA su YouTube (vedi components/VideoStoria.tsx). */
export const VIDEO_STORIA = {
  id: "8d-8NcyTQ3Q",
  titolo: "FAVELLA — La storia",
  durata: "2:33",
  url: "https://www.youtube.com/watch?v=8d-8NcyTQ3Q",
} as const;

export const GITHUB_URL = "https://github.com/Pitz72/FAVELLA1";
export const RELEASES_URL = "https://github.com/Pitz72/FAVELLA1/releases/latest";
// Pacchetto ufficiale su PyPI (pip install favella1)
export const PYPI_URL = "https://pypi.org/project/favella1/";

// Eseguibili desktop della release corrente (link diretti agli asset GitHub).
// Aggiornare i nomi file a ogni nuova release.
const _REL = "https://github.com/Pitz72/FAVELLA1/releases/download/v1.6.3";
export const DOWNLOAD_WINDOWS = `${_REL}/favella1-setup-1.6.3-windows-x64.exe`;
export const DOWNLOAD_MACOS = `${_REL}/favella1-1.6.3-macos-arm64.dmg`;
export const DOWNLOAD_LINUX = `${_REL}/favella1-1.6.3-linux-x86_64.AppImage`;
// Cartelle del repository pubblico: dall'agosto 2026 motore, sito e IDE stanno
// tutti qui dentro, non più sparsi fra repo diversi.
const _REPO = "https://github.com/Pitz72/FAVELLA1/tree/main";
export const GITHUB_SITO_URL = `${_REPO}/landingpage`;
// Il Viaggiatore: dal settembre 2026 è un gioco a sé, con repository e release propri.
export const VIAGGIATORE_REPO_URL = "https://github.com/Pitz72/il-viaggiatore-favella";
// Dal 31 ottobre 2026 (1.40.0) il gioco si scarica e basta, per Windows e Linux (Simone): la versione da giocare nel
// browser non si offre più (dal 1° novembre 2026 è tornata su GitHub Pages, e dal 3 dicembre la si offre di nuovo anche qui). La 1.40.0 è anche in inglese (il racconto, l'interfaccia, il trailer, i titoli di coda; la
// voce recitata in inglese è in lavorazione) e raccoglie tutto quello della versione desktop: opzioni a schede, pausa,
// salvataggi con nome e rapidi, i trofei, la musica delle zone, la sequenza finale coi titoli di coda. La storia è quella
// della 1.12.0, la definitiva, col motore FAVELLA 1.5.0 e il doppiaggio integrale.
export const VIAGGIATORE_DESKTOP_VERSION = "1.46.0";
export const VIAGGIATORE_RELEASE_URL = `${VIAGGIATORE_REPO_URL}/releases/tag/v${VIAGGIATORE_DESKTOP_VERSION}`;
// Il gioco nel browser (GitHub Pages, sempre all'ultima release), la pagina su itch.io e la scheda su IFDB (3/12/2026).
export const VIAGGIATORE_GIOCA_URL = "https://pitz72.github.io/il-viaggiatore-favella/gioca/";
export const VIAGGIATORE_ITCH_URL = "https://pitz72.itch.io/il-viaggiatore";
export const VIAGGIATORE_IFDB_URL = "https://ifdb.org/viewgame?id=j9rxw3th4wbsca8v";

// Il Relitto Silente: dal novembre 2026 è un gioco a sé, un remake desktop (app
// Tauri) con la storia scritta in FAVELLA 1. In sviluppo (0.2.x → 1.0.0): c'è una
// DEMO dell'atto I da scaricare per Windows e Linux. Download DIRETTI degli
// eseguibili (il clic scarica il file), SENZA mostrare nel sito il link o il nome
// di GitHub e senza link al repository (scelta di Simone, 26/11/2026).
const _RELITTO_DEMO = "https://github.com/Pitz72/il-relitto-silente-opensource/releases/download/demo-atto-1";
export const RELITTO_DEMO_WINDOWS = `${_RELITTO_DEMO}/Il-Relitto-Silente-Demo-atto-I-Windows.exe`;
export const RELITTO_DEMO_LINUX = `${_RELITTO_DEMO}/Il-Relitto-Silente-Demo-atto-I-Linux.AppImage`;

// Favella Studio: l'ambiente di scrittura visuale (cartella studio/ del repository).
// Ha le sue Release («studio-v<versione>», mai «Latest»): Windows e Linux; macOS si costruisce da sé.
export const STUDIO_VERSION = "1.5.1";
const _STUDIO_REL = `https://github.com/Pitz72/FAVELLA1/releases/download/studio-v${STUDIO_VERSION}`;
export const DOWNLOAD_STUDIO_WINDOWS = `${_STUDIO_REL}/FavellaStudio-Setup-${STUDIO_VERSION}.exe`;
export const DOWNLOAD_STUDIO_LINUX = `${_STUDIO_REL}/FavellaStudio-${STUDIO_VERSION}.AppImage`;
export const STUDIO_RELEASE_URL = `https://github.com/Pitz72/FAVELLA1/releases/tag/studio-v${STUDIO_VERSION}`;
export const STUDIO_MAC_URL = "https://github.com/Pitz72/FAVELLA1/blob/main/studio/BUILD-MACOS.md";
export const STUDIO_SOURCE_URL = "https://github.com/Pitz72/FAVELLA1/tree/main/studio";
// La guida all'uso di Studio (PDF accessibile): sempre l'ultima, dal repository.
export const STUDIO_GUIDE_URL = "https://github.com/Pitz72/FAVELLA1/raw/main/studio/guida/guida-favella-studio.pdf";
export const STUDIO_GUIDE_PAGES = 50;
export const GITHUB_IDE_URL = `${_REPO}/studio`;
export const GITHUB_MOTORE_URL = `${_REPO}#-il-cuore-del-linguaggio`;
export const GITHUB_MANUALE_URL = `${_REPO}/documentazione/manuale`;
export const GITHUB_ESEMPI_URL = `${_REPO}/esempi`;
export const GITHUB_BRANDING_URL = `${_REPO}/branding`;
export const GITHUB_DISCUSSIONS_URL = "https://github.com/Pitz72/FAVELLA1/discussions";
export const GITHUB_ISSUES_URL = "https://github.com/Pitz72/FAVELLA1/issues";
export const DEMO_PATH = "esempi/demo/relitto-silente/";

// Manuale di Programmazione completo (PDF tipografico, su GitHub)
export const MANUAL_PDF_URL = "https://github.com/Pitz72/FAVELLA1/raw/main/documentazione/manuale/manuale.pdf";
// Edizione cartacea a colori del manuale (Amazon.it) — auto-finanziamento del progetto.
export const AMAZON_PAPERBACK_URL = "https://www.amazon.it/dp/B0H6SKM9JR";
export const MANUAL_PRICE = "13,51 €";
// Il PDF gratuito (documentazione/manuale/manuale.pdf) è sempre l'ultima edizione.
export const MANUAL_PDF_PAGES = 113;
export const MANUAL_PDF_EDITION = "Terza edizione";
// Ciò che oggi si compra su Amazon.it, verificato sulla scheda del libro il 15 ottobre 2026: la
// terza edizione (96 pagine, FAVELLA 1.4.4), stessa scheda e stesso ASIN della seconda. Il prezzo
// è 13,51 €: i 12,99 € impostati su KDP più l'IVA dei libri (4%). È l'ultima edizione su carta:
// Simone non ne farà altre, salvo cambiamenti davvero radicali. Il PDF gratuito resta aggiornato
// a ogni versione (oggi 1.6.3, MANUAL_PDF_PAGES); `next` serve solo se un'edizione è in uscita.
export const PAPERBACK = {
  edition: "Terza edizione",
  version: "1.4.4",
  pages: 96,
  next: null as { edition: string; version: string; pages: number; price: string } | null,
};

export const AUTHOR_NAME = "Simone Pizzi";
export const AUTHOR_EMAIL = "simonepizzi.1972@proton.me";
export const TELEGRAM_HANDLE = "@SimonePizz";
export const TELEGRAM_URL = "https://t.me/SimonePizz";
export const FACEBOOK_GROUP_URL = "https://www.facebook.com/groups/1678487103427555";

// Retro-compatibilità con vecchi import
export const YOUR_NAME = AUTHOR_NAME;
export const YOUR_EMAIL = AUTHOR_EMAIL;

// --------------------------------------------------------------------
//  Statistiche di colpo d'occhio
// --------------------------------------------------------------------
// I numeri veri, verificati sul repository (python test_linguaggio.py, test_collaudo.py,
// galleria in public/favella-engine/galleria, corso in data/course.ts). Un posto solo:
// la Home, le FAQ e il testo del progetto li leggono da qui.
export const STATS_NUMERI = { test: 1580, collaudo: 54, avventure: 10, cassette: 21 };

export const STATS = [
  { value: String(STATS_NUMERI.test), label: "test verdi", hint: `+ ${STATS_NUMERI.collaudo} di collaudo` },
  { value: ENGINE_VERSION, label: "linguaggio completo", hint: "dalla 1.0 si aggiunge, non si rompe" },
  { value: "0", label: "ambiguità", hint: "grammatica LALR(1)" },
  { value: "100%", label: "italiano", hint: "le frasi SONO il codice" },
];

// --------------------------------------------------------------------
//  Caratteristiche (home)
// --------------------------------------------------------------------
export interface Feature {
  icon: "prose" | "logic" | "dialog" | "parser" | "open" | "play";
  title: string;
  body: string;
}

export const FEATURES: Feature[] = [
  {
    icon: "prose",
    title: "Il codice è prosa",
    body: "Niente parentesi né punti e virgola: scrivi «La biblioteca è una stanza.» e il mondo prende vita. Se sai descrivere una scena, sai programmarla.",
  },
  {
    icon: "logic",
    title: "Logica narrativa completa",
    body: "Stati, contatori (tenuti dentro un intervallo con una sola frase), condizioni con e / oppure / non, procedure nominate da richiamare, relazioni di prima classe fra le entità, oggetti contabili, eventi a turni e «demoni» che sorvegliano il mondo e scattano da soli.",
  },
  {
    icon: "dialog",
    title: "Personaggi e dialoghi",
    body: "NPC con conversazioni ramificate, opzioni condizionali e conseguenze sulle scelte — un sistema di dialogo da interactive fiction.",
  },
  {
    icon: "parser",
    title: "Un motore solido",
    body: `Compilatore a due passate con parser LALR(1) non ambiguo per costruzione, in Python. Una suite di ${STATS_NUMERI.test} test, più ${STATS_NUMERI.collaudo} di collaudo, garantisce ogni costrutto.`,
  },
  {
    icon: "open",
    title: "Aperto e libero",
    body: "FAVELLA 1 è open-source su GitHub. Toolchain, documentazione ed esempi sono pubblici: chiunque può leggere, usare, forkare e contribuire.",
  },
  {
    icon: "play",
    title: "Una demo che si gioca",
    body: "«La Casa di Via Stradivari» è l'avventura ufficiale, giocabile qui nel browser: otto stanze, una trentina di oggetti, enigmi a catena e un finale. Vincibile dall'inizio alla fine.",
  },
];

// --------------------------------------------------------------------
//  News & Roadmap
// --------------------------------------------------------------------
export interface NewsItem {
  tag: string;
  date: string;
  title: string;
  body: string;
  emphasis?: "primary" | "secondary" | "normal";
  cta?: { label: string; href: string };
  // Illustrazione opzionale della card (es. il punto interrogativo del teaser).
  art?: "question";
  // Immagine di testa della notizia in evidenza: «viaggiatore» = la key art del gioco,
  // «studio» = il banner di Favella Studio (public/studio/favella-studio-banner.jpg).
  image?: "viaggiatore" | "studio";
}

export const NEWS: NewsItem[] = [
  {
    tag: "Studio",
    date: "Dicembre 2026",
    emphasis: "primary",
    image: "studio",
    title: "Favella Studio 1.5: il motore 1.6.3, e ogni pannello tocca solo la sua frase",
    body: "Favella Studio arriva alla 1.5, con dentro il motore FAVELLA 1.6.3, ed è una revisione completa. I pannelli ora coprono tutte le frasi del linguaggio. C'è il pannello Presentazione, con titolo, autore, prologo, riga di stato e messaggi del motore. Nelle regole ci sono gli arrivi, i demoni «dopo N turni», «per la prima volta» e il ramo «altrimenti»; nei dialoghi, le battute con una condizione e gli argomenti. Ogni modifica tocca solo la sua frase, non più la riga intera. Se nel frattempo il testo è cambiato, Studio si ferma e chiede di ripetere, invece di scrivere nel posto sbagliato. Riaprire una regola e salvarla senza cambiare niente lascia il testo identico. L'app è anche più accessibile: si ingrandisce fino al 300%, il fuoco non si perde mai mentre si gioca, e le finestre di dialogo non perdono quello che hai scritto. La 1.5.1, uscita subito dopo, corregge tre difetti. L'annulla del testo resta anche cambiando sezione, un modulo già compilato non si chiude per sbaglio con Esc, e la mappa ricorda le stanze rinominate. La guida all'uso è alla seconda edizione, 50 pagine. Le storie scritte prima si aprono e si giocano come sempre.",
    cta: { label: `Scarica Favella Studio ${STUDIO_VERSION}`, href: "/studio" },
  },
  {
    tag: "Il Viaggiatore",
    date: "Dicembre 2026",
    emphasis: "secondary",
    image: "viaggiatore",
    title: "Il Viaggiatore 1.46, il gioco finito: ora anche su itch.io e su IFDB",
    body: "Dopo mesi di lavoro Il Viaggiatore, il gioco completo scritto in FAVELLA 1, è finito. La 1.46.0 è doppiata per intero, in italiano e in inglese: il narratore e tutti i quattordici personaggi. Ha la musica di ogni zona, i suoni dei luoghi, trenta trofei e i titoli di coda con la loro canzone. Da oggi si trova anche su itch.io, con i pacchetti per Windows e Linux, e ha la sua scheda su IFDB, il catalogo delle avventure testuali, dove FAVELLA 1 compare come sistema di sviluppo. Si gioca anche nel browser, senza installare niente. È gratuito, e il sorgente è aperto.",
    cta: { label: "Il Viaggiatore su itch.io", href: VIAGGIATORE_ITCH_URL },
  },
  {
    tag: "Linguaggio",
    date: "Novembre 2026",
    emphasis: "normal",
    title: "FAVELLA 1.6.3: l'impronta di stato vede relazioni e scorte",
    body: "Due correzioni interne del motore, nessuna frase nuova: le storie si giocano identiche, byte per byte. L'impronta di stato — il riassunto con cui il motore riconosce una partita, e con cui i salvataggi, rigiocati dal principio, controllano di essere integri — era cieca a due cose arrivate con la 1.6.0: le coppie delle relazioni («il giocatore si fida di X») e le quantità dei contabili («tre pozioni contro una»). Due partite che differivano solo lì risultavano identiche, e un salvataggio divergente solo lì passava il controllo. Ora l'impronta le distingue, ma solo quando la storia le usa: chi non ha relazioni né contabili mantiene l'impronta identica a prima, perciò le dieci storie ufficiali non cambiano. E la cache dei parser, che in un processo che compila molte storie diverse cresceva senza limite, ora ha un tetto. Suite a 1534 asserzioni più 54 di collaudo, tutte verdi.",
    cta: { label: "Scarica FAVELLA 1.6.3", href: "/download" },
  },
  {
    tag: "Il Relitto Silente",
    date: "Novembre 2026",
    emphasis: "normal",
    title: "Il Relitto Silente: un gioco a sé, con la demo dell'atto I",
    body: "«Il Relitto Silente» — l'avventura di fantascienza a bordo della Santa Maria, scritta in FAVELLA 1 — è diventata un gioco a sé: un'app desktop con la sua interfaccia a pulsanti, la musica e i suoni, le voci. Ventitré stanze, novantatré oggetti, sei finali; si gioca col mouse o con la tastiera, e chi preferisce l'avventura testuale classica può scrivere i comandi. Il gioco è in sviluppo — il primo rilascio intero sarà la 1.0.0 — ma c'è già una demo dell'atto I da scaricare e giocare, per Windows e per Linux. La trovi nella Galleria.",
    cta: { label: "Vai alla Galleria", href: "/galleria" },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "primary",
    image: "viaggiatore",
    title: "Il Viaggiatore 1.40: anche in inglese, e solo da scaricare",
    body: "Il Viaggiatore si gioca anche in inglese. Al primo avvio una finestra chiede la lingua del testo, italiano o inglese, e la voce: il doppiaggio italiano, nessuna voce, o il lettore di schermo; poi tutto si cambia dalle opzioni. In inglese sono tradotti il racconto intero, i nomi, l'interfaccia, il trailer e i titoli di coda, e si gioca coi pulsanti, perché il parser di FAVELLA capisce l'italiano; per questo c'è un trofeo solo dell'inglese, «Parola per parola», che prende il posto di quello dei comandi scritti. Il motore e la storia in FAVELLA non cambiano: il gioco traduce il testo che il motore stampa, quando lo mostra. La voce recitata in inglese è in lavorazione. E da questa versione il gioco si scarica e basta, per Windows e per Linux: la versione da giocare nel browser, ferma alla 1.23 e solo in italiano, non si offre più. Chi ha il gioco installato riceve l'aggiornamento da solo.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Linguaggio",
    date: "Novembre 2026",
    emphasis: "normal",
    title: "FAVELLA 1.6.2: il collaudo vede teletrasporti e procedure",
    body: "Nessuna frase nuova: la 1.6.2 raccoglie le correzioni trovate nella revisione finale del motore, e le storie si giocano identiche. Il linter e il collaudo statico, prima, non capivano due cose. Una stanza in cui si arriva solo con «e adesso il giocatore va in …» era data per irraggiungibile, e da lì le stanze seguenti per isolate; ora la destinazione conta come raggiunta e si prosegue per le uscite. Le conseguenze dentro una procedura («Definisci \"far passare la notte\" come: …») erano invisibili: un contatore cambiato solo da lì risultava «mai usato», e una vittoria dentro una procedura non si vedeva. Ora si vedono, con la condizione della regola che la richiama. Infine «esegui \"riposa\"» col nome fra virgolette non dà più «Mi aspettavo: PROCEDURA», ma dice di scrivere il nome senza virgolette, come nel manuale. Tre prove nuove nella suite, che arriva a 1520 asserzioni più 54 di collaudo, tutte verdi.",
    cta: { label: "Scarica FAVELLA 1.6.3", href: "/download" },
  },
  {
    tag: "Linguaggio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "FAVELLA 1.6.1: la compilazione torna veloce",
    body: "Una correzione sola, trovata aggiornando il remake de «Il Relitto Silente» alla 1.6.0. La ricerca delle dichiarazioni degli oggetti contabili ripartiva da ogni carattere del sorgente, anche nelle storie che di contabili non ne hanno, e una storia lunga come il Relitto si compilava in quasi il doppio del tempo della 1.5.0. Ora la ricerca parte solo dove può cominciare una frase e trova le stesse dichiarazioni, provate su tutte le storie ufficiali e su ventimila testi costruiti a caso: il Relitto torna a 101 millisecondi, contro i 178 della 1.6.0. Nessuna frase nuova, e le storie si giocano identiche.",
    cta: { label: "Scarica FAVELLA 1.6.3", href: "/download" },
  },
  {
    tag: "Linguaggio",
    date: "Ottobre 2026",
    emphasis: "primary",
    title: "FAVELLA 1.6.0: le frontiere nuove",
    body: "Dopo la 1.5.0 il linguaggio apre cinque frontiere, tutte facoltative e additive: le storie di ieri girano identiche. Le relazioni di prima classe collegano due parti con una locuzione tua — «\"si fida di\" è una relazione molti a molti.», «La chiave di ottone apre la cella.» — da asserire, cambiare nelle regole e interrogare («se qualcuno si fida del giocatore»). Le procedure nominate danno un nome a una sequenza di conseguenze da richiamare dove serve («Definisci \"far passare la notte\" come: …», poi «esegui far passare la notte»). Gli oggetti contabili tengono una cosa in più copie con la concordanza che dichiari tu («La pozione, plurale \"pozioni\", è contabile.»): il giocatore ne prende, lascia e consuma quante vuole. L'invariante di clamp tiene un contatore in un intervallo con una frase sola («La sete resta sempre fra 0 e 100.»), applicata dopo ogni modifica. E le connessioni a senso unico sopprimono il ritorno automatico («… collega giù a il pozzo senza ritorno.»). Dieci storie ufficiali compilano e si giocano identiche, byte per byte. Suite a 1498 test più 50 di collaudo, grammatica sempre LALR(1) senza ambiguità.",
    cta: { label: "Scarica FAVELLA 1.6.3", href: "/download" },
  },
  {
    tag: "Studio",
    date: "Ottobre 2026",
    emphasis: "primary",
    title: "Favella Studio 1.4.0: gli editor delle frontiere, e il grafo di vincibilità",
    body: "Studio porta dentro il motore 1.6.0 e, per ogni frase nuova, un editor dedicato: il pannello Relazioni (le coppie «soggetto → oggetto» in una griglia, da collegare o togliere), gli oggetti contabili nel pannello Oggetti (spunta «contabile», plurale e quantità per luogo), l'invariante di clamp e gli stati calcolati fra i contatori, le procedure nominate fra le regole, e i collegamenti a senso unico sulla mappa con una freccia singola. La novità più grande è il grafo di vincibilità: un interruttore sulla mappa accende una vista che dice se la storia si può davvero vincere, segna le stanze irraggiungibili ed elenca che cosa serve per arrivare in fondo, gli oggetti orfani, le regole che non scattano mai e le scorte che non bastano. Ogni modifica dai pannelli rigenera la frase .fav canonica e la scrive nel testo. Le storie scritte prima si aprono e si giocano come sempre.",
    cta: { label: `Scarica Favella Studio ${STUDIO_VERSION}`, href: "/studio" },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il Viaggiatore 1.35: la versione desktop, la più completa",
    body: "Il Viaggiatore ha una versione desktop nuova, la 1.35.0, per Windows e Linux: raccoglie in una release sola il lavoro dalla 1.24 alla 1.35. La storia, i testi e il doppiaggio sono quelli della 1.23, e le partite salvate prima si caricano; cambia il gioco intorno alla storia. Le opzioni stanno in un pannello a schede: i volumi di musica, voce ed effetti, l'alta accessibilità (contrasto alto, testo più grande, movimento ridotto), la finestra o lo schermo intero, la qualità della grafica. Esc mette in pausa e c'è un menu d'avvio. I salvataggi sono quanti se ne vuole, ciascuno col suo nome e la miniatura del panorama; F5 salva al volo, F9 ricarica. I trofei sono trenta, in sei famiglie. Ogni zona ha la sua musica, dalla colonna sonora di The Runtimers, e l'album si scarica dagli Extra. Dopo uno dei sei finali arriva la sequenza finale: Acquamorta al tramonto, la notte, i titoli di coda e la canzone «La mano sa ancora la forma». Le versioni web, su GitHub Pages e qui nella prova sul sito, restano alla 1.23 e sono definitive così: la storia intera, doppiata, col trailer. Le musiche di The Runtimers, generate con Lyria 3.5 di Google, stanno fuori dalla licenza libera, come le voci ElevenLabs di quattro personaggi.",
    cta: { label: "Scarica Il Viaggiatore 1.35", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il Viaggiatore 1.23: il racconto ha una voce",
    body: "Il Viaggiatore ora si ascolta: dalla 1.19 alla 1.23 il gioco è stato doppiato per intero con la sintesi vocale, circa un'ora di parlato in sedici voci. Il narratore legge le descrizioni e le scelte, ognuno dei quattordici personaggi ha la sua voce e il suo tono per ogni battuta, una voce di servizio dice i suggerimenti e le scorte d'acqua e di cibo, composte numero per numero; anche il trailer d'apertura è letto dal narratore, con la musica che gli scende sotto. La voce segue il testo che il motore FAVELLA stampa, si ferma al primo tasto e si ripete con F2; le risposte di un dialogo si ascoltano passandoci sopra. Chi usa un lettore di schermo può lasciare a lui la lettura, dal pulsante «♪ voce». Dopo i loghi c'è ora il cartello delle licenze e dei crediti: storia, testi, musica, grafica e voci Google Gemini sotto CC BY-SA 4.0, il codice e il motore sotto MIT; le voci ElevenLabs di Imma, Rosaria, Tore e Vito (elevenlabs.io) sono fuori dalla licenza libera e solo per uso non commerciale. La storia resta quella della 1.12.0, e anche la versione web, su GitHub Pages, ha la voce.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il Viaggiatore 1.14.0: il motore 1.5.0, e i loghi che si creano",
    body: "Il Viaggiatore porta dentro FAVELLA 1.5.0, lo stesso motore del sito: la storia resta quella della 1.12.0, e le storie della 1.4 girano identiche, provate comando per comando. All'avvio i due loghi si creano davanti a chi guarda, con il loro suono nella versione desktop: lo schermo di Runtime Multimedia si accende come un vecchio televisore, una testina scrive il marchio lettera per lettera e il triangolo «play» lancia i suoi pixel; il simbolo di FAVELLA si compone pezzo per pezzo, dalla scintilla della gemma alle pagine che si aprono a ventaglio, fino al motto battuto a macchina. Sotto il titolo del trailer, ora, c'è il nome dell'autore. Le partite salvate si ricostruiscono, e il gioco lo dice; chi ha il gioco installato riceve l'aggiornamento da solo. Anche la prova qui sul sito è aggiornata.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Manuale",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il manuale cartaceo, terza edizione, è su Amazon",
    body: "La terza edizione del Manuale di Programmazione è in vendita su Amazon.it, sulla stessa scheda della seconda: 96 pagine a colori, copertina flessibile, 13,51 €, allineata a FAVELLA 1.4.4 (salvataggi, collaudo che gioca, sinonimi d'autore, pulsanti-verbo). Prima della stampa il manuale è stato riletto contro il motore: ogni esempio di codice e ogni comportamento descritto è stato provato. È l'ultima edizione su carta: tutto ciò che insegna vale anche nella 1.5.0, che aggiunge senza togliere, e le frasi nuove stanno nel PDF gratuito, che resta aggiornato a ogni versione (oggi 102 pagine).",
    cta: { label: `Acquista su Amazon (${MANUAL_PRICE})`, href: AMAZON_PAPERBACK_URL },
  },
  {
    tag: "Studio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Favella Studio 1.2.3: dentro c'è FAVELLA 1.5.0",
    body: "Studio ora porta il motore 1.5.0, con le frasi nuove delle lezioni del Relitto. Le frasi si scrivono nel testo; i pannelli le mostrano e, quando riscrivono una regola, un'uscita o i nomi di un oggetto, non le perdono più. Una regola riaperta con «Modifica» conserva «oppure accendi», «per la prima volta», «e poi dire» e «e basta»; un'uscita che vale «se la botola è aperta» ha il segno «con una condizione» e, sulla mappa, una linea a puntini; togliere un nome da «si chiamano anche \"uncini\", \"rampini\" e \"arpioni\"» toglie solo quello. Nella Prova c'è la riga di stato della storia, come nella pagina esportata, e l'ispettore mostra gli stati calcolati. Le storie scritte con la 1.4 si aprono e si giocano come prima. La guida all'uso è aggiornata: 46 pagine.",
    cta: { label: `Scarica Favella Studio ${STUDIO_VERSION}`, href: "/studio" },
  },
  {
    tag: "Linguaggio",
    date: "Ottobre 2026",
    emphasis: "primary",
    title: "FAVELLA 1.5.0: le lezioni del Relitto",
    body: "La 1.4.4 doveva essere l'ultima versione. Poi il remake de «Il Relitto Silente», il gioco più grande mai scritto in FAVELLA, ha mostrato che cosa costa ancora fatica a chi scrive una storia lunga, e la 1.5.0 lo raccoglie in una versione sola. Un divieto che vale per tutto si scrive una volta: «Prima di sintonizza qualcosa se la protezione è attiva: dire \"PROTEZIONE VITALE.\" e basta.». Uno stato si calcola da solo: «La protezione è attiva quando l'aria è meno di 30.». Le cose che succedono una volta sola dicono «per la prima volta»; un testo usato dieci volte ha un nome; una porta si apre «se la botola è aperta»; «Quando il giocatore entra nella stiva» scatta prima della descrizione; «e poi dire» racconta le cifre giuste; l'apostrofo curvo resta curvo. Per chi collauda c'è «favella1 trascrivi» e i percorsi con le attese. Tutto facoltativo: le storie scritte con la 1.4 girano identiche, provate comando per comando su undici storie ufficiali. Il manuale PDF è aggiornato (102 pagine); la terza edizione cartacea resta valida.",
    cta: { label: "Scarica FAVELLA 1.5.0", href: "/download" },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il Viaggiatore 1.13: un tasto per uscire, e la musica nel browser",
    body: "Tre ritocchi all'app, la storia resta quella della 1.12.0. Nella versione desktop, in partita e nella schermata finale c'è il tasto «✕ esci», che chiude il gioco dopo aver salvato il posto automatico. Nel browser la musica del trailer non partiva, perché il clic che chiude l'avviso arrivava prima del trailer: ora parte da sola. E la versione web su GitHub Pages ha la sua anteprima quando la si condivide. Anche la prova qui sul sito è aggiornata.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il Viaggiatore è concluso: la 1.12.0, e le chiusure raccolgono il viaggio",
    body: "La 1.12.0 è l'ultima versione de Il Viaggiatore e chiude il lavoro. Porta due rifiniture. Alla soglia di casa le sei chiusure ora raccolgono il viaggio: dopo la scena, una riga per ciò che hai lasciato per strada, e solo per ciò che hai fatto davvero (il cibo a Saverio, la pompa della diga col tuo filtro, Vito, Imma, Rosaria, Pasquale, la fede venduta a Ciro). E a lato dello schermo la fiducia diventa «chi hai incontrato»: sotto ogni nome, che cosa gli hai fatto. Sono gesti, non conti: non dicono quanto manca. Con questa versione il gioco è concluso: la storia, l'app e i collaudi restano come sono, e il repository resta aperto come riferimento. Le partite salvate si ricostruiscono e il gioco lo dice; chi ha già il gioco installato lo riceve da solo.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Il Viaggiatore",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Il Viaggiatore 1.11.1: ora gira sul motore FAVELLA 1.4.4",
    body: "Il gioco era uscito, alla 1.11.0, con dentro il motore 1.4.1. La 1.11.1 non cambia la storia: porta nel gioco il motore 1.4.4. In pratica, «usa X su Y» si può dire in più modi («usa la chiave per aprire la porta», «apri la porta con la chiave»), un comando senza senso come «usa la tanica su nord» risponde con garbo invece che con un errore, e «Con cosa vuoi usarla?» non consuma più un turno. Le partite salvate si caricano come prima; solo in rari casi la partita ricaricata può avere un turno di differenza, e il gioco lo dice. L'aggiornamento arriva da solo a chi ha già il gioco installato.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Studio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Favella Studio 1.2.2: una scritta più onesta, e la guida rivista",
    body: "Una correzione piccola. Nel pannello dei demoni, la scelta «appena la condizione diventa vera» diceva «(una volta)», ma il motore fa scattare il demone a ogni passaggio da falsa a vera: ora la scritta dice «(ogni volta che lo diventa)». Il comportamento non cambia, cambia ciò che l'app ne dice. Anche la guida all'uso è stata riletta contro l'app, riga per riga, e ritoccata in tre punti.",
    cta: { label: "Scopri Favella Studio", href: "/studio" },
  },
  {
    tag: "Studio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Favella Studio ha la sua guida",
    body: "Quarantacinque pagine con le schermate vere, un capitolo per ogni parte dell'app: la finestra, il testo, le stanze e la mappa, gli oggetti, i personaggi e i dialoghi, le regole, la prova, le reti di sicurezza, la leggibilità e tutte le scorciatoie. Gli esempi sono quelli del manuale, «La Casa di Via Stradivari», che Studio 1.2.1 apre con un clic. È un PDF accessibile, che i lettori di schermo leggono con i suoi titoli e le descrizioni delle figure; sta anche dentro l'app, nel menu. Scrivendola sono venuti fuori alcuni difetti, ora corretti: in Studio il menu dei file nella barra in alto, e nel motore (FAVELLA 1.4.4) la riga indicata per certi errori.",
    cta: { label: "Scarica la guida (PDF)", href: STUDIO_GUIDE_URL },
  },
  {
    tag: "Studio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Favella Studio 1.2: rivisto da cima a fondo, e ridisegnato per leggere bene",
    body: "Una revisione completa dell'ambiente di scrittura, riga per riga. Corregge i difetti trovati (il più grave lasciava la finestra vuota aprendo certe regole) e ridisegna l'interfaccia per chi ci vede poco: tema notte o carta, contrasto alto per entrambi, ogni testo misurato ad almeno 4,5:1, tutto raggiungibile da tastiera, finestre e racconto della partita letti dai lettori di schermo. Le modifiche fatte dai pannelli si annullano; «Apri una storia» è tornato; l'aggiornamento automatico chiede il permesso e controlla l'impronta del file prima di installarlo. Dentro c'è il motore FAVELLA 1.4.3.",
    cta: { label: "Scopri Favella Studio", href: "/studio" },
  },
  {
    tag: "Studio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "Favella Studio 1.0: l'ambiente di scrittura è qui",
    body: "Un'app per scrivere la tua avventura senza perderti fra i file. Il testo, le stanze (con una mappa da trascinare), gli oggetti, i personaggi e i loro dialoghi, le regole e le parole del giocatore, e la prova della storia con i pulsanti-verbo: cinque sezioni, nell'ordine in cui si scrive. Ogni modifica dei pannelli si scrive nel testo, che puoi affiancare; la grandezza dell'interfaccia si regola, i contrasti sono alti, tutto si raggiunge da tastiera. Dentro c'è il motore vero del linguaggio, quindi non serve installare Python. È gratuito e open source: l'installer per Windows e l'AppImage per Linux sono su GitHub; chi ha un Mac se lo costruisce da sé con un comando, e le istruzioni sono nel repository.",
    cta: { label: "Scopri Favella Studio", href: "/studio" },
  },
  {
    tag: "Linguaggio",
    date: "Ottobre 2026",
    emphasis: "normal",
    title: "FAVELLA 1 è finito: la 1.4.4 è la versione definitiva",
    body: "Dopo la 1.0 il linguaggio è cresciuto soltanto aggiungendo, una storia vera dopo l'altra: i salvataggi, il collaudo che gioca, le regole «Prima di» e «Dopo di», i pulsanti-verbo. Adesso non manca più niente. La 1.4.4 è l'ultima versione di FAVELLA 1 e non verrà più toccata: il linguaggio, il motore, il manuale (nella sua terza edizione, anche cartacea) e il sito restano com'è. Le storie che scrivi oggi funzioneranno uguali fra dieci anni. Il repository resta aperto, con licenza MIT, come riferimento per chi voglia imparare, riprendere il lavoro o portarlo altrove.",
    cta: { label: "Scarica FAVELLA 1.4.4", href: "/download" },
  },
  {
    tag: "Linguaggio",
    date: "Settembre 2026",
    emphasis: "primary",
    title: "FAVELLA 1.2: le partite si salvano, il collaudo gioca",
    body: "La 1.2 porta nel linguaggio quello che è servito per fare di Il Viaggiatore un gioco vero. Anzitutto le partite si salvano: «salva mattina» mette da parte la partita, «carica mattina» la riporta esattamente dov'era, nel terminale, qui sul sito e nei giochi esportati in HTML, e dopo il caricamento «annulla» e «ancora» funzionano come prima. FAVELLA non fotografa il mondo: ricorda i comandi dati, al caricamento li rigioca in un attimo e controlla con un'impronta dello stato che la partita sia proprio quella. Poi il collaudo gioca: «favella1 esplora» fa girare decine di partite a caso, con giocatori che sbagliano a scrivere, parlano con tutti e annullano, e ti dice dove la storia si rompe, con i comandi per riprodurlo; «favella1 collaudo --finali» dice quali finali si raggiungono davvero. Arriva anche il posto iniziale degli oggetti: con Il posto della mappa è \"Su un mobile, una MAPPA piegata della provincia.\" la mappa si presenta dentro la scena finché nessuno la tocca, poi la frase sparisce e la mappa entra nell'elenco come ogni altro oggetto. E i sinonimi valgono anche per i comandi che dichiari tu («\"lancia\" è come getta.»). Le storie già scritte funzionano come prima.",
    cta: { label: "Scarica FAVELLA 1.4", href: "/download" },
  },
  {
    tag: "Galleria",
    date: "Ottobre 2026",
    emphasis: "primary",
    title: "Il Viaggiatore 1.11.0: la versione definitiva, per Windows e Linux",
    body: "Il Viaggiatore era nato come esperimento, una storia lunga scritta in FAVELLA per vedere fin dove il motore regge. Adesso è un gioco completo, con un repository e una release tutti suoi. Sette zone e trentanove luoghi di un sud rimasto senz'acqua, quattordici personaggi, sei finali. Si comincia da un trailer montato sulla colonna sonora originale. Dalla 1.11.0 la voce si sparge: ciò che qualcuno ti ha detto in faccia, o il bluff che hai tentato, arriva alle orecchie di altri, e i pulsanti compongono i gesti senza svelare le soluzioni. I salvataggi sono sei, più uno automatico, e si fanno con F5 e F9; ognuno conserva un'impronta dello stato, così al caricamento il gioco controlla di aver ricostruito proprio la partita che avevi lasciato. L'installer per Windows e l'AppImage per Linux si aggiornano da soli quando esce una versione nuova; per chi preferisce ci sono anche la versione portatile per Windows e il pacchetto .deb. Il codice è sotto licenza MIT; storia, testi, musica e grafica sotto CC BY-SA 4.0. Qui sul sito, nella Galleria, resta la versione da provare nel browser.",
    cta: { label: "Scarica Il Viaggiatore", href: VIAGGIATORE_RELEASE_URL },
  },
  {
    tag: "Tutto in chiaro",
    date: "Agosto 2026",
    emphasis: "primary",
    title: "Un repository solo: motore, sito, IDE, branding",
    body: "FAVELLA era sparsa. Il linguaggio stava in un repository pubblico, il sito che stai leggendo in uno privato che esisteva solo sul disco di casa, l'IDE in un terzo repository chiuso a chiave. I file originali del marchio non stavano da nessuna parte: una cartella sul computer, e basta. Adesso è tutto insieme e tutto in chiaro, con licenza MIT: motore, sorgente del sito, IDE, manuale, le dieci avventure, perfino i master grafici a piena risoluzione. Non c'è più un pezzo di FAVELLA che esista soltanto sul computer di chi l'ha scritta. Il motore intanto passa alla 1.0.1. È una patch che riguarda solo il modo in cui il pacchetto viene installato: i moduli avevano nomi troppo generici e finivano per pestare i piedi ad altri pacchetti Python. Il linguaggio non cambia di una virgola.",
    cta: { label: "Apri il repository", href: "https://github.com/Pitz72/FAVELLA1" },
  },
  {
    tag: "Traguardo",
    date: "Giugno 2026",
    emphasis: "primary",
    title: "FAVELLA 1.0.0 — il linguaggio è completo",
    body: "Ci siamo: FAVELLA raggiunge la versione 1.0.0. È un traguardo, non solo un numero. Dopo i Temi — il caso e le quantità, il mondo che si trasforma in scena, gli stati che si parlano fra loro — il linguaggio è dichiarato chiuso e definitivo: nessuna nuova grammatica, solo un anno di costrutti che si sono consolidati l'uno nell'altro. La rete di sicurezza è cresciuta a 681 test verdi più 43 di collaudo, e la grammatica resta non ambigua per costruzione. Da oggi quello che scrivi oggi continuerà a funzionare domani.",
    cta: { label: "Vedi le novità", href: "/aggiornamenti" },
  },
  {
    tag: "Disponibile",
    date: "Giugno 2026",
    emphasis: "normal",
    title: "Il Manuale di FAVELLA 1 è uscito su Amazon — in carta e a colori",
    body: "Il manuale esiste ora in due forme. L'ebook in PDF resta gratuito e scaricabile, fedele alla filosofia open source del progetto: tutto ciò che serve per imparare è e resta libero. Accanto, da oggi, c'è l'edizione cartacea a colori — 84 pagine, copertina flessibile — pubblicata su Amazon a 13,51 €. È un oggetto curato, quasi da collezione, per chi ama i bei manuali; non un muro a pagamento, ma un modo per sostenere FAVELLA. Il prezzo copre appena le spese di stampa e aiuta ad auto-finanziare il progetto. Chi vuole solo studiare scarica il PDF; chi vuole anche tenerlo sullo scaffale — e darci una mano — può ordinarlo.",
    cta: { label: "Acquista su Amazon (13,51 €)", href: AMAZON_PAPERBACK_URL },
  },
  {
    tag: "Nuovo",
    date: "Giugno 2026",
    emphasis: "normal",
    title: "Un ecosistema: pip, una libreria di moduli, una galleria di storie",
    body: "Intorno al linguaggio è nato il suo contorno. Ora il motore è un pacchetto Python ufficiale: «pip install favella1», e ce l'hai ovunque, da usare come programma o come libreria. C'è una libreria di moduli .fav pronti da includere nelle tue storie, e una galleria di tre avventure complete e vincibili, da leggere come esempi e da rigiocare — qui sul sito, col motore vero, o dalla riga di comando con «favella1 libreria» e «favella1 galleria».",
    cta: { label: "Gioca la galleria", href: "/galleria" },
  },
  {
    tag: "Disponibile",
    date: "Giugno 2026",
    emphasis: "normal",
    title: "Il Manuale di Programmazione, allineato a v1.0.0",
    body: "Il manuale d'autore cresce con il linguaggio: 84 pagine, 21 capitoli, con un capitolo nuovo dedicato al caso e alle quantità (i Temi 1 e 2) e gli inserti sui costrutti più recenti — il mondo che si trasforma, gli stati che si copiano e si confrontano. La Casa di Via Stradivari resta l'esempio-guida dall'inizio alla fine. Impaginato per la stampa, oltre che per lo schermo, con la nuova copertina di marca.",
    cta: { label: "Scarica il manuale (PDF)", href: MANUAL_PDF_URL },
  },
  {
    tag: "Linguaggio",
    date: "Fatto",
    emphasis: "normal",
    title: "I Temi: il caso, le quantità, gli stati che si parlano",
    body: "L'ultima ondata di costrutti prima della chiusura. I contatori ora si parlano (danno che scala con la forza, soglie relative, dadi: «un numero fra 2 e 6»); la casualità entra anche negli stati («il meteo diventa uno fra sereno, pioggia, nebbia») e negli eventi («se càpita (1 su 4)»); il mondo si trasforma in scena (cala la notte e una stanza diventa buia); e uno stato può copiare o confrontare un altro stato, per impersonare un personaggio o ricordare una scelta. Tutto riproducibile, tutto annullabile.",
  },
  {
    tag: "Linguaggio",
    date: "Fatto",
    emphasis: "normal",
    title: "Il mondo vivo: l'Asse A è completo",
    body: "Una serie di aggiunte che rendono le storie più naturali da scrivere e da giocare. La casa ora può avere stanze buie e oggetti che le illuminano; i personaggi possono spostarsi da soli di stanza in stanza; il giocatore può dire «prendila» dopo «esamina la torcia», disfare l'ultimo turno con ANNULLA, e ritrovare descrizioni che variano a ogni sguardo. Niente workaround: ogni attrito emerso scrivendo le demo è diventato una parola del linguaggio.",
  },
  {
    tag: "Strumenti",
    date: "Fatto",
    emphasis: "normal",
    title: "FAVELLA 1 si installa: un programma vero per Windows, macOS e Linux",
    body: "Per usare FAVELLA fuori dal browser non servono più Python e pazienza: c'è un installer pronto per ognuno dei tre sistemi, e dentro un comando solo, «favella1». Con quello giochi una storia («favella1 gioca storia.fav»), la controlli prima di pubblicarla («favella1 compila»), apri un piccolo studio con editor e motore che gira tutto in locale, senza rete («favella1 playground»), o trasformi l'avventura in una pagina web da regalare a chi vuoi («favella1 esporta»). Le build escono da sole a ogni versione.",
    cta: { label: "Scarica l'ultima versione", href: RELEASES_URL },
  },
  {
    tag: "Da provare",
    date: "Giugno 2026",
    emphasis: "normal",
    title: "Programma con FAVELLA 1 — il laboratorio nel browser",
    body: "Non devi installare niente per scrivere la tua prima avventura: la pagina «Programma» è il motore vero di FAVELLA, che gira nel tuo browser. Scrivi a sinistra, premi «Compila e gioca», provi a destra; se sbagli, leggi l'errore autentico del compilatore, con il numero di riga. Quando la storia ti piace, la scarichi come file .fav e la apri con la CLI: la tua storia viaggia con te.",
    cta: { label: "Apri il laboratorio", href: "/programma" },
  },
  {
    tag: "Da provare",
    date: "Giugno 2026",
    emphasis: "normal",
    title: "Il corso interattivo: ventuno cassette, e sotto gira FAVELLA davvero",
    body: "Un omaggio ai corsi di programmazione su cassetta dei primi anni '80, ma vivo: ventuno «cassette», una per capitolo del manuale, che ti insegnano FAVELLA facendoti scrivere — fino ai Temi, le aggiunte più recenti (il caso, le quantità, il mondo che cambia, gli stati che si parlano). Quando una lezione ti chiede una frase, è il motore vero a compilarla. In più un'avventura completa — «La Casa di Via Stradivari» — giocabile dentro la pagina.",
    cta: { label: "Entra nel corso interattivo", href: "/corso" },
  },
];

// --------------------------------------------------------------------
//  Evoluzioni del linguaggio e dell'ecosistema (dal documento di
//  progettazione pubblico del repository). DONE = già realizzate dalla
//  v0.18 in poi; NEXT = la direzione di marcia oltre la v0.29.
// --------------------------------------------------------------------
export interface RoadmapItem {
  area: "linguaggio" | "strumenti" | "ecosistema";
  title: string;
  body: string;
}

// Già realizzate (erano «prossime evoluzioni», ora sono nel motore).
export const DONE_EVOLUTIONS: RoadmapItem[] = [
  {
    area: "linguaggio",
    title: "Pronomi e anafora",
    body: "«Esamina la torcia», poi «prendila»: il motore ricorda l'ultimo oggetto nominato, con genere e numero. La singola aggiunta che più ha fatto sembrare vivo il parser.",
  },
  {
    area: "linguaggio",
    title: "Risposte che variano",
    body: "Descrizioni alternative («La descrizione del mare è una di: …»), in rotazione o casuali: esaminare due volte la stessa cosa non dà più due volte la stessa frase.",
  },
  {
    area: "linguaggio",
    title: "ANNULLA, ANCORA, trascrizione",
    body: "I comandi di servizio classici dell'avventura testuale: disfare l'ultimo turno, ripetere l'ultimo comando, registrare la partita su file.",
  },
  {
    area: "linguaggio",
    title: "Buio e luce",
    body: "«La cantina è buia.» e «La torcia illumina.»: il pattern più universale dell'interactive fiction è ora una primitiva del linguaggio.",
  },
  {
    area: "linguaggio",
    title: "Personaggi che si muovono",
    body: "«La guardia va nel corridoio.», «Il gatto cambia stanza.»: gli NPC ora camminano da soli, annunciati a chi sta nella stanza. Il mondo non è più un museo.",
  },
  {
    area: "strumenti",
    title: "Installer multipiattaforma",
    body: "Un programma pronto per Windows, macOS e Linux, con la CLI unica «favella1» e un playground che gira tutto in locale. Le build escono da sole a ogni versione.",
  },
  {
    area: "strumenti",
    title: "Il collaudatore di storie",
    body: "Un controllo statico che legge la storia e segnala se la vittoria è raggiungibile, quali regole non scattano mai, quali oggetti non servono a niente — senza giocare a mano.",
  },
  {
    area: "linguaggio",
    title: "Il caso e le quantità",
    body: "I contatori si parlano: danno che scala con la forza, soglie relative, dadi («un numero fra 2 e 6»). E la casualità entra negli stati e negli eventi («uno fra…», «se càpita (1 su 4)»). Tutto riproducibile e annullabile.",
  },
  {
    area: "linguaggio",
    title: "Il mondo che si trasforma",
    body: "Cala la notte e una stanza diventa buia; una battuta di dialogo cambia in base a ciò che è successo; uno stato copia o confronta un altro stato, per impersonare un personaggio o ricordare una scelta.",
  },
  {
    area: "ecosistema",
    title: "pip install favella1",
    body: "Il motore è un pacchetto Python ufficiale su PyPI: lo installi con un comando in qualunque ambiente, e lo usi come libreria oltre che come programma.",
  },
  {
    area: "ecosistema",
    title: "Libreria di moduli",
    body: "Pezzi di mondo pronti da includere nelle proprie storie, esplorabili con «favella1 libreria». Si imparano i pattern usandoli.",
  },
  {
    area: "ecosistema",
    title: "La galleria delle storie",
    body: "Tre avventure complete e vincibili, da leggere come esempi e rigiocare, sfogliabili con «favella1 galleria». La vetrina della community parte da qui.",
  },
];

// Da fare: la rotta oltre la v1.0.0 — il linguaggio è stabile, cresce il contorno.
export const NEXT_EVOLUTIONS: RoadmapItem[] = [
  {
    area: "strumenti",
    title: "Si cresce solo aggiungendo",
    body: "FAVELLA 1 è completo. La 1.6.0 ha aperto frontiere nuove — relazioni di prima classe, procedure nominate, oggetti contabili, invariante di clamp, connessioni a senso unico — e le storie già scritte girano identiche: è la regola da sempre. Il linguaggio si muove solo quando una storia vera ne mostra il bisogno; quello che funziona oggi funzionerà anche fra dieci anni.",
  },
  {
    area: "ecosistema",
    title: "Il repository resta, come riferimento",
    body: "Il codice è pubblico e sotto licenza MIT: chi vuole imparare come si costruisce un linguaggio in italiano, riprendere il lavoro o portarlo altrove lo trova su GitHub. La galleria e la libreria restano a disposizione, e le tue storie continueranno a girare.",
  },
];

// --------------------------------------------------------------------
//  Il Progetto — testo esteso
// --------------------------------------------------------------------
export const PROJECT_TEXT = `FAVELLA 1 nasce da una duplice passione: quella per la narrativa interattiva — sulla scia di capolavori come Zork e le avventure testuali di Infocom — e quella per i linguaggi di programmazione. Per anni il punto di riferimento del settore è stato Inform 7: potente, ma legato all'inglese e a una sintassi che intimorisce chi non è programmatore. L'idea di un'alternativa italiana, intuitiva e moderna, è rimasta a lungo un sogno nel cassetto.

L'intuizione che muove FAVELLA è radicale nella sua semplicità: e se l'italiano non fosse usato per *commentare* il codice, ma fosse il codice stesso? In FAVELLA non esistono parentesi graffe da bilanciare né punti e virgola da ricordare. Si scrive «La porta di ferro è chiusa.» e quella frase, così com'è, diventa una regola del mondo. La promessa di copertina del progetto è proprio questa: il tuo codice è una storia.

Con l'avvento dei Large Language Models quel sogno è diventato un progetto concreto. FAVELLA 1 non è stato scritto in solitudine, ma in un dialogo costante con un'intelligenza artificiale: non un semplice strumento, ma un partner di sviluppo con cui definire le specifiche, esplorare il design della grammatica, generare codice e fare refactoring. Un approccio ibrido che lascia all'autore umano la visione e le decisioni, e accelera tutto il resto.

Sotto la prosa c'è ingegneria vera. Il primo motore a espressioni regolari è stato sostituito da un compilatore a due passate con un parser formale LALR(1) (Lark/EBNF), reso non ambiguo per costruzione: i nomi di stanze e oggetti diventano token "chiusi" raccolti da una symbol-table, così l'italiano resta naturale ma la grammatica resta deterministica. Da lì il linguaggio è cresciuto per livelli — logica composita, stato di gioco, estendibilità, espressività narrativa, NPC e dialoghi, maturità della toolchain, capacità di trasporto, reattività dei "demoni" — fino a un mondo che si comporta da vivo: buio e luce, personaggi che camminano, pronomi, descrizioni che variano, il caso e le quantità, gli stati che si parlano. Ogni passo è protetto da una suite oggi a ${STATS_NUMERI.test} test, più ${STATS_NUMERI.collaudo} di collaudo.

Con la versione 1.0.0 il linguaggio si è dichiarato completo: ogni costrutto aveva trovato il suo posto. Da allora le versioni 1.x possono solo aggiungere, senza toccare ciò che funziona. La 1.2 ha portato i salvataggi, un collaudo che gioca partite vere e il posto iniziale degli oggetti: tutte cose venute fuori scrivendo un gioco vero, Il Viaggiatore. Il linguaggio ha il suo manuale — un «Manuale di Programmazione» tipografico di ${MANUAL_PDF_PAGES} pagine che racconta ogni costrutto con una storia d'esempio dall'inizio alla fine — e tutto un ecosistema intorno: un installer per Windows, macOS e Linux con la riga di comando «favella1», un playground che funziona offline, il pacchetto «pip install favella1», una libreria di moduli da includere e una galleria di avventure giocabili. La casa ufficiale del progetto è favella.eu; il codice è su GitHub, pubblico e aperto. Nell'autunno del 2026 il remake de «Il Relitto Silente», il gioco più grande scritto in FAVELLA, ha insegnato ancora qualcosa, e la 1.5.0 l'ha raccolto senza toccare le storie già scritte. Poi la 1.6.0 ha aperto frontiere nuove: le relazioni di prima classe fra le entità (chi si fida di chi, quale chiave apre quale porta), le procedure nominate da richiamare, gli oggetti contabili, l'invariante di clamp che tiene un contatore in un intervallo e le connessioni a senso unico — sempre in modo additivo, con le storie di ieri che girano identiche. Il codice resta pubblico, con licenza MIT, come riferimento per chi voglia imparare, riprendere il lavoro o portarlo altrove.`;

// --------------------------------------------------------------------
//  Changelog (sintesi delle release recenti)
// --------------------------------------------------------------------
export interface UpdateLog {
  version: string;
  title: string;
  content: string;
}

export const UPDATE_LOGS: UpdateLog[] = [
  {
    version: "1.6.3",
    title: "L'impronta di stato vede relazioni e scorte",
    content: "Due correzioni interne, senza frasi nuove: grammatica e gioco invariati. L'impronta di stato — il riassunto con cui il motore riconosce una partita, e con cui i salvataggi, rigiocati dal principio, controllano di essere integri — era cieca alle coppie delle relazioni («il giocatore si fida di X») e alle quantità dei contabili («tre pozioni contro una»), arrivate con la 1.6.0: due partite che differivano solo lì risultavano identiche. Ora l'impronta le distingue, ma solo quando la storia le usa, perciò le dieci storie ufficiali restano byte-identiche. E la cache dei parser, che in un processo che compila molte storie diverse cresceva senza limite, ha un tetto. Suite a 1534 test più 54 di collaudo.",
  },
  {
    version: "1.6.2",
    title: "Il collaudo vede teletrasporti e procedure",
    content: "Correzioni trovate nella revisione finale del motore, senza frasi nuove: grammatica e gioco invariati, cambiano solo gli avvisi e il collaudo statico. Una stanza raggiunta solo col teletrasporto del giocatore («e adesso il giocatore va in …») non è più segnalata «irraggiungibile», e da lì si prosegue per le uscite. Le conseguenze dentro le procedure («Definisci … come: …») sono viste dal linter e dal collaudo: un contatore cambiato solo da una procedura non è più «mai usato», e una vittoria dentro una procedura si vede, con la condizione della regola che la richiama. «esegui» col nome fra virgolette dice di scrivere il nome senza virgolette. Tre test nuovi nella suite del linguaggio (1520) e uno nel collaudo (54).",
  },
  {
    version: "1.6.1",
    title: "La compilazione torna veloce",
    content: "Trovato aggiornando il remake de «Il Relitto Silente» alla 1.6.0: la ricerca delle dichiarazioni degli oggetti contabili si provava a ogni carattere del sorgente, fino al separatore seguente, e una storia lunga si compilava in quasi il doppio del tempo (il Relitto: 178 millisecondi contro i 93 della 1.5.0). Ora parte solo dove può cominciare una frase, che è proprio dove trovava già ogni dichiarazione: le stesse dichiarazioni, nello stesso punto, e il Relitto torna a 101 millisecondi. Nessuna frase nuova, il gioco non cambia.",
  },
  {
    version: "1.6.0",
    title: "Le frontiere nuove",
    content: "Cinque frontiere nuove, tutte facoltative. Le relazioni di prima classe collegano due parti con una locuzione dichiarata («\"si fida di\" è una relazione molti a molti.»), da asserire d'autore, cambiare nelle regole e interrogare, con arietà e reciprocità. Le procedure nominate danno un nome a una sequenza di conseguenze, richiamabile anche da un'altra procedura («Definisci \"…\" come: …», poi «esegui …»). Gli oggetti contabili tengono una cosa in più copie, col plurale dichiarato dall'autore (prendi/lascia/consuma N, condizioni e interpolazione sulle scorte). L'invariante di clamp tiene un contatore in un intervallo («La sete resta sempre fra 0 e 100.»), applicata dopo ogni modifica. E le connessioni a senso unico sopprimono il ritorno automatico («senza ritorno»). Tutto additivo: dieci storie ufficiali compilano e si giocano identiche, byte per byte. Suite a 1498 test più 50 di collaudo, grammatica sempre LALR(1) senza ambiguità. Favella Studio 1.4.0 porta gli editor di tutte queste frasi e il grafo di vincibilità.",
  },
  {
    version: "1.5.0",
    title: "Le lezioni del Relitto",
    content: "Il remake de «Il Relitto Silente» ha lasciato venti lezioni per il motore, e la 1.5.0 le raccoglie. Frasi nuove, tutte facoltative: «e basta» per un divieto che vale per tutto, gli stati calcolati («… è attiva quando …»), «per la prima volta», «il giocatore va in» e «si ritrova in», «e poi dire», «si chiamano anche» con più nomi, i testi con un nome, le regole su più verbi, «non fa passare il tempo», «segnala», «Quando il giocatore entra in …», le uscite con una condizione, «I demoni guardano la fine del turno.», la riga di stato e l'IFID. Corretti i salvataggi che si dichiaravano diversi a torto, il caricamento che segnava le stanze come viste, le opzioni di dialogo con «collega», i [se] sbilanciati; i [se] si annidano e la tipografia italiana passa intatta. Le storie della 1.4 girano identiche.",
  },
  {
    version: "1.4.4",
    title: "Gli errori indicano la riga giusta",
    content: "Trovato scrivendo la guida di Favella Studio. Alcuni errori nascono dopo l'analisi della frase e il motore deve cercarne la riga nel testo: prima vinceva la prima riga che conteneva il primo nome del messaggio, anche dentro un'altra parola (« sopra » in « Soprabito ») o in un commento, e in Favella Studio il clic sul problema portava nel posto sbagliato. Adesso contano le parole intere, i commenti no, e vince la riga che cita più nomi. Nessuna frase nuova, il gioco non cambia.",
  },
  {
    version: "1.4.3",
    title: "Tre difetti chiusi — la versione definitiva",
    content: "Una verifica completa del motore, con migliaia di comandi provati e tutte le prove di Il Viaggiatore, ha trovato tre difetti, e la 1.4.3 li chiude. Una regola «Prima di vai nord» che cambia il mondo, quando a nord non c'è un'uscita, adesso conta come un turno: prima «annulla» non la disfaceva e un salvataggio ricaricato la dimenticava. «Usa la chiave su nord» risponde «Non vedi nulla del genere qui.» invece di un errore interno. E la domanda «Con cosa vuoi usarla?» non consuma più un turno. Nessuna frase nuova: le storie scritte per la 1.4.2 girano identiche. È l'ultima versione di FAVELLA 1.",
  },
  {
    version: "1.4.2",
    title: "«Usa X su Y» in più modi",
    content: "Da una partita vera: chi non riusciva ad aprire una botola con la chiave aveva provato otto formulazioni sensate, e nessuna agganciava la regola. Adesso «usa la chiave per aprire la botola», «usa la chiave ed apri la botola» e «apri la botola con la chiave» valgono «usa la chiave sulla botola» e trovano la regola dell'autore; dopo «usa la chiave» basta rispondere «la botola» a «Con cosa vuoi usarla?»; «look» è come «guarda». Tutto additivo: le storie delle versioni precedenti girano identiche. È l'ultima versione di FAVELLA 1 fino alla 1.4.3.",
  },
  {
    version: "1.4.1",
    title: "Quattro difetti trovati giocando Il Viaggiatore",
    content: "Una mossa verso un'uscita che non c'è non fa più passare il tempo; «lascia» non ristampa la stanza; «accendi su» e «apri nord» rispondono «Non vedi nulla del genere qui.» invece di un errore interno; e l'avviso di un verbo del motore rimappato dice che cosa faceva la parola, con la nuova forma facoltativa «(voluto)» per dichiarare che il cambio è inteso.",
  },
  {
    version: "1.4.0",
    title: "I pulsanti-verbo",
    content: "Chi gioca può comporre la frase toccando un verbo, un oggetto e, se serve, un secondo oggetto, oltre che scriverla: nella pagina esportata e nelle cassette del sito. L'autore sceglie con una frase: «I comandi si scrivono.», «I comandi si scelgono con i pulsanti.», o tutti e due. Sotto il cofano il motore smette di scrivere con print() ed emette un flusso di eventi tipizzati, e il compilatore si divide in nucleo, strumenti per l'IDE ed esportazione.",
  },
  {
    version: "1.3.0",
    title: "Tutte le criticità dell'analisi, corrette",
    content: "I refusi non consumano turni, «esci» non chiude la partita per sbaglio, nuovi verbi (apri, chiudi, accendi, spegni, mangia, bevi, aspetta…) e direzioni (su, giù, nordest…), «dai la mela alla guardia», «prendi tutto». Per chi scrive: «se la guardia è in cucina», uscite che si aprono in partita, regole «Prima di» e «Dopo di», «altrimenti», testi condizionali, titolo e prologo, numeri in lettere. Le frasi scritte per la 1.2 restano valide.",
  },
  {
    version: "1.2.1",
    title: "ANNULLA riporta indietro anche ANCORA",
    content: "Una correzione piccola ma che si sente giocando. Prima, dopo «prendi la mappa» e «annulla», il comando «ancora» rifaceva proprio la presa appena disfatta. Adesso «annulla» riporta indietro anche la memoria di «ancora», che ripete il comando precedente, o dice che non c'è nulla da ripetere. La grammatica non cambia.",
  },
  {
    version: "1.2.0",
    title: "Salvare, collaudare giocando, sinonimi per ogni verbo",
    content: "La prima versione distribuita dopo la 1.0.1, e contiene anche la 1.1. Le partite si salvano e si riprendono («salva mattina», «carica mattina») ovunque giri il motore: il salvataggio è la sequenza dei comandi più un'impronta dello stato, e al caricamento la partita si ricostruisce rigiocandola. Il collaudo impara a giocare: «favella1 esplora» lancia partite a caso e segnala testi rotti, uscite che non si aprono, oggetti che il parser non vede; «favella1 collaudo --finali» dice quali finali si raggiungono. I sinonimi valgono anche per i comandi dichiarati dall'autore, e il collaudo statico avvisa quando una scorta parte sotto la soglia che le serve e nessuna regola la fa crescere. Nessuna storia esistente cambia comportamento. Manuale a 86 pagine; suite a 734 test più 50 di collaudo.",
  },
  {
    version: "1.1.0",
    title: "Il posto iniziale degli oggetti (arrivato con la 1.2)",
    content: "La prima frase nuova dopo la 1.0: «Il posto della mappa è \"…\".» dà a un oggetto una presentazione d'autore, mostrata sotto la descrizione della stanza finché nessuno lo sposta. Alla prima presa la frase sparisce per sempre e l'oggetto torna nell'elenco normale; «annulla» la riporta. Dal lavoro su Il Viaggiatore vengono anche un avviso nuovo (una regola che mette un oggetto in inventario ignorando il limite di trasporto dichiarato) e una correzione della documentazione: il demone «Quando» scatta a ogni passaggio da falso a vero, non una volta sola. Nessuna storia esistente cambia comportamento. Il manuale sale a 85 pagine; la suite a 702 test più 43 di collaudo.",
  },
  {
    version: "1.0.1",
    title: "Un repository solo, e i nomi dei moduli a posto",
    content: "Il linguaggio e la grammatica restano quelli della 1.0.0: qui cambia solo come il pacchetto arriva sul computer di chi lo installa. Il motore metteva in «site-packages» un modulo chiamato «utils», nome talmente comune da rischiare di scavalcare, o di farsi scavalcare da, quello di qualunque altro pacchetto: ora si chiama «favella_utils». Accanto, il riordino grosso. Il sorgente del sito e l'IDE sperimentale Favella Studio entrano nel repository pubblico, dove prima stavano uno in locale e l'altro dietro una porta chiusa, e con loro i file originali del marchio a piena risoluzione. Tutto sotto MIT, tutto in un posto solo.",
  },
  {
    version: "1.0.0",
    title: "Il linguaggio è completo",
    content: "Il traguardo: FAVELLA si dichiara chiusa e definitiva. Nessuna modifica di grammatica rispetto alla 0.34.0 — la 1.0.0 sancisce che il linguaggio è completo. Intorno è cresciuto l'ecosistema: il pacchetto «pip install favella1» (motore come programma e come libreria), una libreria di moduli .fav da includere («favella1 libreria») e una galleria di tre avventure vincibili («favella1 galleria»). Il manuale arriva a 84 pagine con la nuova copertina di marca; la rete di sicurezza è a 681 test più 43 di collaudo.",
  },
  {
    version: "0.30.0 – 0.34.0",
    title: "I Temi: il caso, le quantità, gli stati che si parlano",
    content: "L'ultima ondata di espressività prima della chiusura. Le quantità diventano dinamiche: danno che scala con una statistica («di [forza]»), confronti relativi fra contatori, estrazione casuale («un numero fra 2 e 6»). La casualità entra anche negli stati («diventa uno fra sereno, pioggia, nebbia») e negli eventi («se càpita (1 su 4)»), seedata e annullabile. Il mondo si trasforma in scena: una stanza «diventa buia» o si rischiara, una battuta di dialogo cambia secondo lo stato. E uno stato può copiare o confrontare un altro stato («il corteggiato diventa il preferito», «se è come il preferito»). Grammatica sempre LALR(1) non ambigua.",
  },
  {
    version: "0.29.0",
    title: "Distribuzione multipiattaforma",
    content: "FAVELLA esce dal repository: installer nativi per Windows (NSIS), macOS (.dmg) e Linux (AppImage), generati da soli a ogni rilascio via GitHub Actions. Una CLI unica, «favella1», raccoglie gioca, compila, collaudo, playground ed esporta. Il playground gira tutto in locale, senza rete, sul motore nativo.",
  },
  {
    version: "0.27.0 – 0.28.1",
    title: "Revisione totale di solidità",
    content: "Tre tornate di correttezza e robustezza prima del manuale: copula plurale negli stati e contatori, proprietà opposte di genere diverso, turno atomico (una conseguenza che fallisce a metà non lascia il mondo incoerente), dialoghi annullabili, cache del parser. Il motore arriva a 582 test più 43 di collaudo.",
  },
  {
    version: "0.24.0 – 0.26.0",
    title: "Il mondo vivo (Asse A: buio, NPC, sinonimi)",
    content: "Buio e luce come primitive («La cantina è buia.», «La torcia illumina.»); personaggi che si spostano da soli («va nel corridoio», «cambia stanza»), con annuncio a chi è presente; sinonimi di verbo («\"ghermisci\" è come prendi.»). Grammatica sempre LALR(1) non ambigua.",
  },
  {
    version: "0.23.0",
    title: "Il collaudatore statico",
    content: "Un controllo che legge la storia e verifica la «catena della vittoria»: la fine è raggiungibile? quali regole non scattano mai? quali oggetti non servono? Disponibile da riga di comando, senza giocare a mano.",
  },
  {
    version: "0.22.0",
    title: "Risposte che variano",
    content: "Descrizioni a varianti, casuali («è una di: …») o a rotazione («è in sequenza: …»), con interpolazione dei valori dentro ogni variante. La casualità è riproducibile e ANNULLA riavvolge anche quella.",
  },
  {
    version: "0.21.0",
    title: "ANNULLA, ANCORA, trascrizione",
    content: "I comandi di servizio classici dell'avventura testuale: «annulla» disfa l'ultimo turno con una macchina del tempo fedele (posizioni, inventario, stati, contatori, casualità), «ancora» ripete l'ultimo comando, «trascrizione» salva la partita su file.",
  },
  {
    version: "0.20.0",
    title: "Pronomi e anafora",
    content: "Dopo «esamina la torcia» basta «prendila»: il motore ricorda l'ultimo oggetto nominato e lo riconosce dal pronome, con genere e numero, anche dalla forma tonica «prendi quella». Se l'oggetto è uscito di scena, lo dice invece di sbagliare.",
  },
  {
    version: "0.19.0",
    title: "Lezioni dallo stress-test di genere",
    content: "Nate costruendo un genere fuori-asse (un simulatore di guida): verbi senza oggetto («\"accelera\" è un comando senza oggetto.»), inventario iniziale («Il giocatore ha la torcia.»), e tick silenziosi negli eventi e nei demoni (il «dire» diventa facoltativo se c'è già una conseguenza).",
  },
  {
    version: "0.18.0",
    title: "Consolidamento del linguaggio — «linguaggio al massimo»",
    content: "Chiusi i Livelli 1-8. Colmati tutti i buchi emersi scrivendo le demo: regole a due oggetti che valutano il «se», copula plurale «sono», genitivo «dei», accenti affidabili, preposizioni articolate, posizione e teletrasporto del giocatore, testo d'esito personalizzato per vinci/perdi, confronti «al massimo N» e «non è N», verbi personalizzati multi-parola, negazione di gruppi. Suite da 386 a 446 test. Grammatica sempre LALR(1) non ambigua.",
  },
  {
    version: "0.17.0",
    title: "Robustezza d'ordine + audit dei Livelli 1-8",
    content: "L'ordine delle frasi non conta più: posizioni, proprietà, descrizioni, conseguenze e bersagli delle regole sono risolti a fine compilazione, sul mondo completo. «La gemma è nella scatola.» funziona anche prima di dichiarare la scatola. Più due bug corretti dall'audit (no-op a partita conclusa, linter cieco ai demoni).",
  },
  {
    version: "0.16.0",
    title: "Valore iniziale configurabile dei contatori",
    content: "«La forza parte da 3.» — un contatore può avere un valore di partenza, ideale per statistiche in stile GDR (forza, vita, mana) e per il gating delle azioni. Additivo e indipendente dall'ordine.",
  },
  {
    version: "0.15.0",
    title: "Livello 8 — Reattività / Demoni",
    content: "Gli eventi condizionali, l'ultima capacità mancante: «Ogni turno se [condizione]: …» (ri-scatta) e «Quando [condizione]: …» (sul fronte di salita). Sentinelle autonome che sorvegliano il mondo e scattano da sole — veleno, allarmi, soglie, scadenze — con anti-loop per costruzione.",
  },
  {
    version: "0.14.0",
    title: "Concordanza di genere/numero sulle proprietà",
    content: "In un linguaggio italiano «aperto» e «aperta» devono valere uguale: ora le proprietà di stato sono confrontate per radice, ignorando la desinenza. Il portale che «si apre» si apre davvero, qualunque genere usi l'autore.",
  },
  {
    version: "0.13.0",
    title: "Livello 7 — Capacità di trasporto",
    content: "Un limite opzionale agli oggetti trasportabili: «Il giocatore può portare 5 oggetti.» con bonus additivi «Lo zaino dà 15 spazi.». Senza dichiarazione, l'inventario resta illimitato.",
  },
  {
    version: "0.12.0",
    title: "Livello 6 — Maturità della toolchain",
    content: "Linter semantico (stanze irraggiungibili, oggetti orfani, regole morte, variabili inutilizzate), moduli e import multi-file con «Includi \"file.fav\".», e una specifica EBNF formale versionata della grammatica.",
  },
  {
    version: "0.11.0",
    title: "Livello 5b — NPC e dialoghi ramificati",
    content: "Un sistema di dialogo completo da interactive fiction: personaggi, conversazione modale con opzioni numerate, ramificazione tra nodi, conseguenze sulle scelte e opzioni condizionali.",
  },
  {
    version: "0.10.0",
    title: "Livello 5 — Espressività narrativa",
    content: "Interpolazione dinamica «[punteggio]» nei testi, regole globali senza oggetto, descrizioni condizionali in base allo stato e concordanza grammaticale italiana minima negli elenchi di oggetti.",
  },
];

// --------------------------------------------------------------------
//  Guida rapida (panoramica; il manuale completo è il PDF su GitHub)
// --------------------------------------------------------------------
export const MANUAL_CONTENT = `# Guida rapida a FAVELLA 1

Una panoramica essenziale della sintassi alla **v1.6.0**, pensata per cominciare subito. Per la trattazione organica di tutti i costrutti c'è il **Manuale di Programmazione** completo — ${MANUAL_PDF_PAGES} pagine, scaricabile in PDF da GitHub. La filosofia è una sola: **il tuo codice è una storia**. Scrivi frasi in italiano, ognuna chiusa da un **punto \`.\`**; i commenti iniziano con \`#\`.

---

## Installare e avviare FAVELLA

Per scrivere una storia hai tre strade, dalla più immediata alla più completa.

**Nel browser, subito.** La pagina «Programma» di questo sito è il motore vero di FAVELLA, che gira nel tuo browser: scrivi a sinistra, premi «Compila e gioca», provi a destra. Non devi installare niente, e la storia te la porti via come file \`.fav\`.

**Sul tuo computer, con l'installer.** Dalle Release su GitHub scarichi l'installer per il tuo sistema — \`.exe\` per Windows, \`.dmg\` per macOS, \`.AppImage\` per Linux. Ti dà un unico comando, \`favella1\`:

* \`favella1 gioca storia.fav\` — avvia l'avventura nel terminale.
* \`favella1 compila storia.fav\` — controlla la storia e ne segnala errori e avvisi.
* \`favella1 playground\` — apre un editor col motore, in locale e senza rete.
* \`favella1 esporta storia.fav\` — crea una pagina HTML autoportante da condividere.

**Il codice aperto.** Se vuoi il motore Python — per studiarlo, estenderlo o usarlo come libreria — il repository è pubblico su GitHub.

---

## 1. Il mondo: stanze e oggetti

Una **stanza** è un luogo; una **cosa** è un oggetto con cui interagire.

\`\`\`favella
La Grotta di Cristallo è una stanza.
La descrizione della grotta è "Stalattiti luminose pendono dal soffitto.".

Una spada antica è una cosa.
La spada antica è nella grotta.
La spada antica è prendibile.
\`\`\`

### Il posto iniziale (dalla 1.2)
Se vuoi presentare un oggetto dentro la scena, invece che nell'elenco «Puoi vedere qui», dagli un **posto**. La frase compare sotto la descrizione della stanza finché nessuno sposta l'oggetto; alla prima presa sparisce.

\`\`\`favella
Il posto della spada antica è "Conficcata nella roccia, una SPADA ANTICA manda riflessi azzurri.".
\`\`\`

### Collegare le stanze
FAVELLA crea da sé il collegamento di ritorno.

\`\`\`favella
La grotta collega nord a la Sala del Trono.
\`\`\`

---

## 2. Proprietà e stato

Una **proprietà** è un aggettivo di stato; le proprietà opposte si escludono.

\`\`\`favella
La porta di ferro è chiusa.
Accesa e spenta sono opposte.
\`\`\`

Per la logica più ricca ci sono **stati** e **contatori**:

\`\`\`favella
Il semaforo è uno stato.
Il punteggio è un contatore.
La forza è un contatore.
La forza parte da 3.
\`\`\`

---

## 3. Le regole: «Invece di»

Una regola intercetta un'azione del giocatore e la sostituisce. Il verbo va all'**imperativo**, come lo digiterebbe il giocatore (\`apri\`, non \`aprire\`).

\`\`\`favella
Invece di prendi la statua: dire "È troppo pesante.".
\`\`\`

### Regole condizionali
Si attivano solo se la condizione è vera (e hanno priorità sulle semplici):

\`\`\`favella
Invece di apri la porta di ferro se il giocatore ha la chiave: dire "La porta si apre!".
\`\`\`

Le condizioni si combinano con **e** / **oppure** / **non** e le parentesi:

\`\`\`favella
Invece di esci se non ( il giocatore ha la chiave e la torcia è accesa ): dire "Ti manca qualcosa.".
\`\`\`

---

## 4. Conseguenze dinamiche: «e adesso»

Una regola può cambiare il mondo aggiungendo \`e adesso …\`:

\`\`\`favella
Invece di usa la chiave su la porta: dire "Click!" e adesso la porta è aperta.
\`\`\`

Tra le conseguenze: spostare un oggetto (\`e adesso la chiave è in inventario\`), mutare uno stato o un contatore (\`e adesso aumenta il punteggio di 5\`), teletrasportare il giocatore (\`e adesso il giocatore è in la Sala del Trono\`; dalla 1.5 \`va in\` mostra sempre la stanza d'arrivo e \`si ritrova in\` mai) e chiudere la partita con un testo (\`e adesso vinci "Sei libero!"\`).

---

## 5. Reazioni autonome: i «demoni»

Sentinelle che sorvegliano il mondo a ogni turno e scattano da sole:

\`\`\`favella
La tensione è un contatore.
Ogni 1 turno: dire "La tensione cresce." e adesso aumenta la tensione.
Quando la tensione è almeno 8: dire "Il portale ti risucchia." e adesso perdi.
\`\`\`

«Quando» scatta ogni volta che la condizione **diventa** vera: se torna falsa e poi di nuovo vera, scatta ancora. Per un evento che deve accadere una volta sola in tutta la partita, dalla 1.5 basta aggiungere \`per la prima volta\`: \`Quando la tensione è almeno 8 per la prima volta: …\`.

---

## 6. Personaggi e dialoghi

\`\`\`favella
L'Anziano è un personaggio.
Il dialogo dell'Anziano comincia con "saluto".
L'Anziano al nodo "saluto" dice "Sei tu, finalmente.".
Al nodo "saluto" l'opzione "Chi sei?" conduce al nodo "verità".
Al nodo "saluto" l'opzione "Addio." chiude il dialogo.
\`\`\`

---

## 7. Le frasi della 1.5

La 1.5 aggiunge frasi per le storie lunghe. Sono tutte facoltative: le storie scritte prima girano identiche.

\`\`\`favella
Prima di sintonizza qualcosa se la protezione è attiva: dire "PROTEZIONE VITALE." e basta.
La protezione è attiva quando l'aria è meno di 30.
Invece di usa oppure accendi il faro per la prima volta: dire "Il faro si accende." e adesso il faro è acceso; altrimenti dire "È già acceso.".
Invece di respira: dire "Respiri." e adesso diminuisci l'aria di 15 e poi dire "Aria: [aria].".
La plancia collega giù a la cantina se la botola è aperta; altrimenti "La botola è chiusa.".
Quando il giocatore entra nella stiva per la prima volta: dire "Fa freddo.".
I ganci si chiamano anche "uncini", "rampini" e "arpioni".
Il testo "allarme" è "Una voce: aria al [aria] per cento.".
"esamina" non fa passare il tempo.
La riga di stato è "Aria: [aria] · Turno [turno]".
\`\`\`

- **\`e basta\`** chiude una regola «Prima di» e ferma l'azione: un divieto che vale per tutto si scrive una volta sola.
- **Stati calcolati**: \`… è attiva quando …\` dà allo stato il valore della prima condizione vera, da solo.
- **\`oppure\`** fra i verbi fa una regola per più azioni; **\`per la prima volta\`** vale una volta, poi tocca all'\`altrimenti\`.
- **\`e poi dire\`** parla dopo le conseguenze, quindi legge i valori nuovi.
- Un'**uscita con \`se\`** c'è solo mentre la condizione è vera; con un testo dopo \`altrimenti\`, chi prova a passare lo legge.
- **\`Quando il giocatore entra in …\`** scatta all'arrivo, prima della descrizione.
- Un **testo con un nome** si richiama con \`[allarme]\` in qualunque altro testo.
- **\`non fa passare il tempo\`** rende gratis i verbi che guardano senza toccare; la **riga di stato** compare in cima allo schermo (nel sito e nella pagina esportata).

Il resto (\`segnala\`, l'IFID, \`I demoni guardano la fine del turno.\`) è nel manuale, con la spiegazione di ogni frase.

---

## 8. Le frontiere della 1.6

La 1.6 apre capacità nuove, sempre facoltative e additive: le storie della 1.5 (e della 1.4) girano identiche.

### Relazioni di prima classe
Una relazione binaria **nominata** collega due parti — entità o il giocatore — con una locuzione d'uso. La dichiari, la asserisci d'autore, la cambi nelle regole e la interroghi.

\`\`\`favella
"si fida di" è una relazione molti a molti.
"apre" è una relazione uno a molti ed è reciproca.
Il giocatore si fida di Saverio.
La chiave di ottone apre la cella.
Invece di tradisci Vito: dire "Fatto." e adesso il giocatore non si fida più di Vito.
Invece di esci se qualcuno si fida del giocatore: dire "Qualcuno conta su di te.".
\`\`\`

L'arietà (\`uno a uno\` / \`uno a molti\` / \`molti a molti\`) governa gli sfratti delle coppie in conflitto; la reciprocità è facoltativa. \`[chi si fida del giocatore]\` rende l'elenco dei soggetti. In questa prima versione le relazioni sono d'autore e interrogabili, non ancora azionabili dal giocatore.

### Procedure nominate
Una sequenza di conseguenze dichiarata una volta e richiamata dove serve — anche da un'altra procedura, con una guardia contro i cicli:

\`\`\`favella
Definisci "far passare la notte" come: aumenta la sete di 10 e adesso aumenta la stanchezza di 5 e adesso la lampada è spenta.
Invece di dormi: dire "Dormi fino all'alba." e adesso esegui far passare la notte.
\`\`\`

### Oggetti contabili
Una cosa tenuta in **più copie**, con la concordanza **dichiarata** dall'autore (il motore non pluralizza da sé):

\`\`\`favella
La pozione, plurale "pozioni", è contabile.
Il giocatore ha 3 pozioni.
Ci sono 5 frecce in la faretra.
\`\`\`

Il giocatore ne prende, lascia o consuma quante vuole (\`prendi 2 pozioni\`, \`prendi una pozione\`, \`prendi tutte le pozioni\`, \`consuma una pozione\`), e la stanza, l'inventario e i contenitori mostrano le copie concordate (\`3 pozioni\`, \`1 pozione\`). Condizioni sulle scorte: \`se il giocatore ha almeno 2 pozioni\` (anche esatto / più di / meno di) e \`se non restano pozioni\`; interpolazione \`[quante pozioni]\`.

### Invariante di clamp
Tenere un contatore dentro un intervallo si dichiara una volta sola, e il motore la rispetta dopo **ogni** modifica (e sul valore iniziale):

\`\`\`favella
La sete resta sempre fra 0 e 100.
\`\`\`

Gli estremi possono essere un numero o un altro contatore (\`… fra 0 e [soglia]\`). ANNULLA riavvolge anche i clamp.

### Connessioni a senso unico
\`A collega D a B\` crea da sé anche il ritorno \`B → A\`; il suffisso \`senza ritorno\`, in ultima posizione, lo sopprime:

\`\`\`favella
La botola collega giù a il pozzo senza ritorno.
\`\`\`

---

## Domande frequenti (FAQ)

*Domande raccolte da chi sta davvero scrivendo storie con FAVELLA. Riferite alla **v1.6.0**.*

### Il giocatore può salvare la partita?
Sì, dalla versione 1.2, e tu non devi scrivere niente. \`salva\` mette da parte la partita, \`salva mattina\` le dà un nome; \`carica\` o \`carica mattina\` la riprende esattamente dov'era, anche a metà di una conversazione. Nel terminale il salvataggio è un file (\`mattina.salvataggio\`) nella cartella da cui si gioca; nel browser resta nella memoria del browser. Se nella tua storia \`carica\` è un comando tuo (\`"carica" è un comando.\` per un fucile), vince il tuo.

### Come controllo che la mia storia non si rompa da qualche parte?
Con \`favella1 esplora storia.fav\`: gioca decine di partite a caso, con giocatori che sbagliano a scrivere e annullano, e ti elenca i punti in cui qualcosa non va (un \`[nome]\` rimasto nel testo, un'uscita elencata che non si apre, un oggetto che il parser non vede), con i comandi per riprodurli. \`favella1 collaudo storia.fav --finali\` ti dice invece quali finali si raggiungono. Per le storie lunghe dagli la soluzione in un file, un comando per riga: \`--percorso soluzione.txt\`.

### Posso far comparire un messaggio quando voglio, senza legarlo a un comando del giocatore?
Sì. FAVELLA ha tre modi per mostrare testo durante il gioco senza agganciarlo a un verbo o a un oggetto:
\`\`\`favella
Al turno 3: dire "Qualcuno ti osserva da lontano.".
Ogni 5 turni: dire "Da qualche parte un orologio batte le ore.".
Quando lo smascheramento è sì diventa vera: dire "Adesso sei tu la talpa!".
\`\`\`
Il primo scatta a un turno preciso, il secondo a intervalli regolari, il terzo quando si avvera una condizione che decidi tu (basta accendere uno stato).

### Uno stato può prendere il valore di un altro stato?
Sì, dalla **v0.34.0**. Uno stato può **copiare** il valore corrente di un altro stato, ed essere **confrontato** con un altro stato — utile per impersonare un personaggio o ricordare una scelta:
\`\`\`favella
e adesso il corteggiato diventa il preferito.
Invece di esamina lo specchio se il corteggiato è come il preferito: dire "Sono la stessa persona.".
\`\`\`
La **copia** usa \`diventa\`; il **confronto** usa il marcatore \`è come\` (\`se X è come Y\`), per non confonderlo con \`è\` + un valore scritto a mano (\`se il corteggiato è anna\` resta il confronto con la *parola* «anna»). Vale solo fra **stati**: per copiare/confrontare due **contatori** usa il valore fra parentesi (\`il punteggio diventa [bonus]\`, \`se la vita è [soglia]\`). Mescolare uno stato e un contatore è segnalato come errore.

### Lo stato è una «variabile», come negli altri linguaggi?
Sì, e ne esistono due tipi. Lo **stato** è una variabile *simbolica*: contiene un valore di **una sola parola**, confrontabile solo per uguaglianza (come un'etichetta o un enum). Il **contatore** è la variabile *numerica*: ci fai aritmetica (\`aumenta\`, \`diminuisci\`, \`… diventa 5\`) e confronti d'ordine (\`almeno\`, \`più di\`, \`meno di\`, \`al massimo\`).

### Ricevo «Entità sconosciuta» su una riga che mi sembra corretta. Perché?
Quasi sempre l'errore vero è nella riga **precedente**: una descrizione con il punto messo *dentro* le virgolette. Scrivi \`"…testo".\` (punto **fuori**), non \`"…testo."\`. Il punto interno viene rimosso insieme al testo, la frase si fonde con quella successiva e quest'ultima «sparisce», facendo scattare l'errore più in basso.

### I nomi degli stati vanno messi tra virgolette?
No. Le virgolette \`"…"\` servono **solo** ai testi mostrati al giocatore (descrizioni, dialoghi). Un nome di stato si scrive nudo: \`Il nome di Backy è uno stato.\` — non \`Il "nome di Backy" è uno stato.\`

### Che valori può avere uno stato?
Una sola parola, senza spazi né \`/\`. Quindi \`Nord Italia\` diventa \`NordItalia\` (oppure \`settentrionale\`), e \`non tatuato\` diventa \`nontatuato\`. Se ti serve un numero, usa un **contatore**.

### Come faccio un combattimento a turni, con un nemico che attacca da solo?
Modella il combattimento come **presenza nella stanza**: il nemico ha un contatore di vita, e un **demone** lo fa colpire a ogni turno finché è vivo e tu sei lì. Tu attacchi con un verbo tuo.
\`\`\`favella
La vita del troll è un contatore.
La vita del troll parte da 6.
La forza è un contatore.
La forza parte da 2.
"attacca" è un comando.
Invece di attacca il troll: dire "Lo colpisci!" e adesso diminuisci la vita del troll di [forza].
Ogni turno se il giocatore è in la cripta e la vita del troll è più di 0: dire "Il troll ti colpisce!" e adesso diminuisci la vita di 2.
Quando la vita del troll è al massimo 0: dire "Il troll crolla!" e adesso aumenta l'esperienza di 10.
\`\`\`
Due accorgimenti: usa \`al massimo 0\` (non \`è 0\`) per la morte, così regge anche se l'ultimo colpo «sfonda» lo zero; e ricorda che fuggire dalla stanza ti sottrae ai colpi. Lo vedi all'opera nella demo «La Cripta del Lich» su GitHub.

### Il danno può variare a caso, o dipendere dalla forza del personaggio?
Sì, dalla **v0.31.0**. Una quantità (\`di …\`) può essere un numero scritto a mano, il **valore di un contatore** fra parentesi quadre, oppure un'**estrazione casuale**:
\`\`\`favella
Invece di attacca il drago: dire "Colpisci!" e adesso diminuisci la vita del drago di [forza].
Invece di incanta il drago: dire "Magia!" e adesso diminuisci la vita del drago di un numero fra 2 e 6.
\`\`\`
Le parentesi \`[forza]\` significano «il valore di questo contatore» — proprio come quando interpoli \`[forza]\` dentro un testo. Così il danno **scala con la statistica** (sali di livello → colpisci più forte) e i dadi sono finalmente possibili. L'estrazione casuale è riproducibile e **ANNULLA la riavvolge**.

### Posso confrontare due contatori fra loro? (es. «se la mia vita è meno di quella del nemico»)
Sì, dalla **v0.31.0**. Il termine di confronto, oltre a un numero, può essere un altro contatore fra parentesi quadre:
\`\`\`favella
Quando la vita del troll è meno di [vita] diventa vera: dire "Il troll esita: è più malconcio di te.".
Ogni turno se l'oro è almeno [prezzo]: dire "Te lo puoi permettere.".
\`\`\`
Il confronto è **dinamico**: se la cella di destra cambia, cambia anche il risultato. Abilita soglie *relative* (gelosie, difficoltà che si adatta) senza batterie di regole a numero fisso.

### Come gestisco una scorta (3 pozioni, le munizioni, le razioni…)?
In due modi, secondo che cosa è la scorta.

**Con un contatore**, quando è una quantità astratta (le munizioni, i punti vita, le razioni): un numero che cala quando consumi, e il testo lo scrivi tu (\`[pozioni]\` interpola la quantità, così resta in italiano corretto).
\`\`\`favella
Le pozioni sono un contatore.
Le pozioni partono da 3.
"bevi" è un comando.
Invece di bevi se le pozioni è almeno 1: dire "Bevi una pozione. (Ne restano [pozioni].)" e adesso aumenta la salute di 5 e adesso diminuisci le pozioni.
Invece di bevi se le pozioni è 0: dire "Non hai più pozioni.".
\`\`\`

**Con un oggetto contabile** (dalla **v1.6.0**), quando è una cosa vera del mondo che il giocatore prende e lascia in più copie. FAVELLA non pluralizza da sé — lo spirito del progetto resta quello — quindi il plurale lo **dichiari tu**, una volta sola:
\`\`\`favella
La pozione, plurale "pozioni", è contabile.
Il giocatore ha 3 pozioni.
Ci sono 5 frecce in la faretra.
\`\`\`
Poi \`prendi 2 pozioni\`, \`lascia una pozione\`, \`consuma una pozione\` e \`prendi tutte le pozioni\` funzionano da soli, e gli elenchi mostrano «3 pozioni» o «1 pozione» con la concordanza che hai dichiarato. Condizioni sulle scorte: \`se il giocatore ha almeno 2 pozioni\` e \`se non restano pozioni\`; interpolazione \`[quante pozioni]\`.

### Posso far cambiare il meteo (o un altro stato) a caso?
Sì, dalla **v0.32.0**. Oltre a dare a uno stato un valore fisso, puoi farglielo **pescare a caso** da un elenco:
\`\`\`favella
Il meteo è uno stato.
Il meteo è sereno.
Ogni 3 turni: il meteo diventa uno fra sereno, pioggia, nebbia.
\`\`\`
A ogni scatto il meteo diventa *uno fra* i valori elencati, scelto a sorte. È la casualità *simbolica* (valori di stato), gemella dell'estrazione *numerica* \`un numero fra 2 e 6\` dei contatori. Come per quella, la scelta è riproducibile e **ANNULLA la riavvolge**.

### Posso far succedere qualcosa solo «ogni tanto», con una probabilità?
Sì, dalla **v0.32.0**, con la condizione \`càpita (N su M)\` — vera *N volte su M*:
\`\`\`favella
Ogni turno se càpita (1 su 4): dire "Un'auto sbuca dal nulla!" e adesso diminuisci la salute di 1.
Invece di scava se càpita (1 su 3): dire "Hai trovato una moneta!" e adesso aumenta l'oro.
\`\`\`
\`1 su 4\` scatta circa una volta ogni quattro; \`3 su 3\` sempre, \`0 su 5\` mai. Si combina con \`e\`/\`oppure\`/\`non\` come ogni altra condizione, e si usa in regole, demoni e dialoghi. Anche qui la pesca è seedata e **ANNULLA la riavvolge**: un imprevisto disfatto si ripresenta identico. È ciò che rende un simulatore (guida, sopravvivenza, GDR) davvero *rigiocabile*.

### Posso far scendere la notte e spegnere la luce delle stanze?
Sì, dalla **v0.33.0**. Oltre al buio dichiarato all'avvio (\`La grotta è buia.\` + un oggetto che \`illumina\`), ora puoi **commutarlo in scena**: una stanza diventa buia o si rischiara a metà partita.
\`\`\`favella
Al turno 5: dire "Cala la notte." e adesso la cantina diventa buia.
Quando l'alba arriva diventa vera: dire "Sorge il sole." e adesso la cantina diventa illuminata.
\`\`\`
\`diventa buia\` spegne la luce (senza una torcia accesa, «È buio pesto.»); \`diventa illuminata\` (o \`chiara\`) la riaccende. È stato del mondo, quindi **ANNULLA lo riavvolge**. *Nota:* per uno spazio **all'aperto** la notte spesso non è buio pesto (ci sono le stelle, e vuoi mostrare le uscite): lì conviene ancora uno **stato** \`momento\` con descrizioni condizionali. Usa il buio commutabile quando la luce deve davvero mancare (una cantina, una torcia che si spegne).

### La battuta di un personaggio può cambiare in base a quello che è successo?
Sì, dalla **v0.33.0**. Come le descrizioni, anche la battuta di un nodo di dialogo ammette varianti \`se\`: vince la prima la cui condizione è vera, e quella senza \`se\` fa da ripiego.
\`\`\`favella
Anna al nodo "incontro" dice "Sei tornato, finalmente." se l'affinità di Anna è almeno 4.
Anna al nodo "incontro" dice "Oh. Ciao.".
\`\`\`
Prima dovevi sdoppiare l'*opzione* (due righe con la stessa etichetta); ora puoi far variare direttamente ciò che il personaggio *dice*, senza toccare le scelte del giocatore.

### Il gioco si chiude di colpo con un errore su un «carattere» (codec/charmap). Perché?
Capita su **Windows** se in un testo mostrato al giocatore metti un carattere «fantasia» fuori dal set occidentale standard — per esempio \`★\`, \`─\`, certe frecce o emoji. La console di Windows non riesce a stamparlo e la partita si interrompe. Soluzione: nelle stringhe usa lettere accentate, \`«»\`, trattini \`—\` (questi vanno bene) ed evita simboli decorativi esotici; in alternativa \`>>\`, \`===\`, \`*\`. (Nei **commenti** \`#\` puoi scrivere qualsiasi cosa: non vengono mai stampati.)

### Come do un nome a una direzione? «"sinistra" è come est.» non funziona.
\`è come\` serve per i **verbi** (\`"ghermisci" è come prendi.\`), non per le direzioni: con una direzione dà solo un avviso e non fa nulla. Per le direzioni l'idioma — più pulito — è dichiarare una **coppia di opposte**, che il motore tiene in coppia (andata e ritorno automatici):
\`\`\`favella
Sinistra e destra sono direzioni opposte.
La piazza collega sinistra al vicolo.
\`\`\`
Da quel momento il giocatore può digitare \`sinistra\` per muoversi, e \`destra\` lo riporta indietro.

### Una regola «Invece di» deve sempre «dire» qualcosa?
No (dalla v0.30.0). Se una regola cambia solo lo stato del mondo, puoi **omettere il testo**, esattamente come per eventi e demoni:
\`\`\`favella
Invece di riposa: aumenta le forze di 2.
\`\`\`
Niente riga vuota a schermo: il gesto agisce in silenzio. Se invece vuoi una risposta, la metti come prima: \`… : dire "Ti riposi." e adesso aumenta le forze di 2.\`.

### Ho usato un carattere strano in un nome (es. «doppio/gioco») e il compilatore protesta. Cosa posso usare?
Nei **nomi** (di stanze, oggetti, stati, contatori) puoi usare solo lettere — anche accentate — cifre, spazi e l'apostrofo. Caratteri come \`/\`, \`-\`, \`%\` non sono ammessi: dalla v0.30.0 il compilatore te lo dice con un messaggio chiaro, riga e colonna del carattere incriminato (prima dava un errore interno oscuro). Scrivi \`doppiogioco\` o \`doppio gioco\`.

---

> Questa è solo la punta dell'iceberg. Il **Manuale di Programmazione** completo (${MANUAL_PDF_PAGES} pagine, in PDF) tratta ogni costrutto nel dettaglio; codice, specifica della grammatica e la demo «Il Relitto Silente» sono tutti pubblici su GitHub.`;
