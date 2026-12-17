# Registro delle Versioni (Changelog) - FAVELLA 1

Tutti i cambiamenti significativi a questo progetto saranno documentati in questo file.

---

## [Non rilasciato] — gli strumenti per Favella Studio 1.5 (1.5.0 e 1.5.1)
### 🧰 `strumenti_ide` e il sidecar 0.16.0 (il motore resta 1.6.3)
Solo gli strumenti che Favella Studio usa per i suoi pannelli: compilatore, grammatica
e gioco non cambiano, e le storie ufficiali compilano e si giocano identiche.
- **Una compilazione per tutti i pannelli**: l'analisi della storia è in cache (le ultime
  quattro versioni del testo), e gli analizzatori la condividono.
- **Span con le colonne** (`col`, `endCol`): ogni frase ha la sua posizione esatta, anche
  quando sulla stessa riga ce ne sono altre.
- **Riscrittura fedele**: `serializza_frase` scrive nello stile dell'autore (gli articoli
  di stati e contatori, le preposizioni dei luoghi, «adesso» anche nel ramo
  «altrimenti») e copre tutte le frasi del linguaggio. Corretti: «moltiplica/dividi/resto»
  riscritti come «diminuisci»; il doppio articolo («sulla la tuta»); l'accordo («Le chiavi
  sono…», «si chiamano», «1 oggetto», «1 spazio», «nella scatola»).
- **Uscite**: il ritorno automatico si lega alla frase giusta anche con due collegamenti
  fra le stesse stanze; `oneWay` dice solo il «senza ritorno» scritto.
- **Modelli nuovi**: `analizza_presentazione`, gli arrivi, le battute con condizione, gli
  argomenti, le varianti delle descrizioni; gli span dei valori in cui vince l'ultima
  frase (partenza, capacità, posto) sono quelli dell'ultima.
- **Sidecar 0.16.0**: `world.story`, `session.save` v2 (sorgenti, impronta, versione del
  motore) e `session.load` che dice se la storia è cambiata; il comando rigiocato è un
  evento `comando`; le quadre letterali tornano «\\[» «\\]» nei modelli dei pannelli.

---

## [1.6.3] - 2026-11-26
### 🔐 L'impronta di stato vede le relazioni e le scorte; la cache del parser ha un tetto
Due correzioni interne, nate da una revisione del motore. Nessuna frase nuova,
grammatica e comportamento del gioco invariati: le dieci storie ufficiali hanno
impronta e partita identiche, byte per byte.

- **L'impronta di stato era cieca a relazioni e contabili.** `impronta_stato`
  riassume una partita in poche righe confrontabili (luogo, turno, inventario,
  stati, contatori, oggetti, demoni, caso), e i salvataggi sono a **replay**: si
  rigioca la sequenza dei comandi dal mondo iniziale e si confronta l'impronta.
  Fino alla 1.6.2 l'impronta NON includeva né le coppie delle relazioni (B3, «il
  giocatore si fida di X») né le quantità dei contabili (B1, «3 pozioni»): due
  partite che differivano solo lì risultavano identiche, e un replay divergente
  solo lì avrebbe superato il controllo d'integrità senza che nessuno se ne
  accorgesse. Ora l'impronta include relazioni e scorte, ma **solo quando la
  storia le usa**: una storia che non ne ha mantiene l'impronta identica a prima
  (perciò le storie ufficiali, che non usano i costrutti della 1.6, non cambiano).
  L'ANNULLA già le riavvolgeva — stanno nelle istantanee —: a cambiare è solo
  l'impronta.
- **La cache dei parser cresceva senza limite.** `_CACHE_PARSER` era un dizionario
  senza tetto, una voce per ogni insieme di nomi: un processo lungo che compila
  molte storie diverse (il sito, Favella Studio) la faceva crescere
  all'indefinito. Ora è una cache **LRU con un tetto** (64 grammatiche): oltre il
  limite esce quella usata meno di recente. La correttezza non cambia (ricostruire
  un parser è deterministico) e un `GrammarError` continua a non essere mai messo
  in cache, così la guardia anti-ambiguità resta valida.

Test: tre nuovi in `test_linguaggio.py` per l'impronta (una relazione asserita, una
scorta che cala, e la regressione che prova l'invarianza su una storia senza quei
costrutti) e uno per il tetto della cache; suite 1534 passati, collaudo 54. Copie
del motore nel sito (`landingpage/public/favella-engine/engine/`) risincronizzate.

---

## [1.6.2] - 2026-11-26
### 🔎 Il linter e il collaudo vedono teletrasporti e procedure
Correzioni trovate nella revisione finale del motore. Nessuna frase nuova, grammatica e
comportamento del gioco invariati: cambiano solo gli avvisi e il collaudo statico.

- **Stanze raggiunte col teletrasporto.** Una stanza in cui si arriva solo con
  `e adesso il giocatore va in …` (o `è in`, `si ritrova in`) era segnalata
  «irraggiungibile». Ora la destinazione conta come raggiunta, e da lì si prosegue per le
  uscite.
- **Procedure.** Le conseguenze dentro `Definisci "…" come: …` restavano invisibili al
  linter: un contatore cambiato solo da una procedura era «mai usato», una stanza raggiunta
  solo da una procedura «irraggiungibile».
- **Collaudo statico** (`favella1 collaudo`): oltre una stanza raggiunta col
  teletrasporto si prosegue per le uscite (prima le stanze successive risultavano
  isolate); contano anche le conseguenze degli arrivi (`Quando il giocatore entra in …`)
  e dei corpi delle procedure, con la condizione della regola che le esegue: una
  vittoria dentro una procedura ora si vede.
- **`esegui` con il nome fra virgolette** (`esegui "riposa"`) dava «Mi aspettavo:
  PROCEDURA». Ora il messaggio dice di scrivere il nome della procedura senza virgolette
  (com'è nel manuale). Corretti anche i commenti del codice che mostravano le virgolette.

Test: tre nuovi in `test_linguaggio.py` (teletrasporto, procedure, virgolette; 1520
passati) e uno in `test_collaudo.py` (54 passati). Copie del motore nel sito risincronizzate.

---

## [1.6.1] - 2026-10-27
### ⏱️ La compilazione torna veloce
Trovato aggiornando il remake de «Il Relitto Silente» alla 1.6.0. Nessuna frase nuova,
grammatica e comportamento del gioco invariati: cambia solo **quanto** ci mette il
compilatore.

Con la 1.6.0 il Relitto (quattordici moduli, 221 mila caratteri) compilava in quasi il
doppio del tempo della 1.5.0: 178 ms contro 93 in CPython, 0,90 secondi contro 0,61
dentro Pyodide, dove l'app del gioco li paga all'avvio. Il tempo in più era quasi tutto in
una sola espressione regolare della prima passata, quella che cerca le dichiarazioni
degli oggetti contabili (`La pozione, plurale "pozioni", è contabile.`): il nome
dell'oggetto si provava a **ogni carattere** del sorgente, fino al separatore seguente,
anche in una storia che di contabili non ne ha. Sul Relitto: 126 ms per non trovare niente.

Ora il nome si prova solo dove può cominciare un tratto di frase (a inizio testo, dopo un
punto, un a capo o una virgola), che è proprio la posizione da cui la ricerca trovava già
ogni dichiarazione. Le dichiarazioni trovate sono **le stesse**, nello stesso punto e con
lo stesso nome: confrontate su 114 file `.fav` (le storie ufficiali, la galleria, Il
Viaggiatore, il Relitto) e su 20 mila testi costruiti a caso con 54 mila dichiarazioni.
La ricerca sul Relitto scende da 126 a 6 ms, la compilazione a 101 ms in CPython, quasi
quella della 1.5.0.

Alla **prima** compilazione di un processo, quella che paga chi apre una partita, resta
un costo che non è un difetto: la grammatica della 1.6 è più grande, e il parser LALR si
costruisce da capo (543 ms contro 781 sul Relitto, misurati con il profilatore). Dentro
Pyodide, dove l'app del Relitto lo costruisce a ogni avvio, la compilazione passa così da
0,93 a 0,80 secondi; la 1.5.0 ne prendeva 0,62. Per scendere ancora servirebbe una cache
del parser fra un avvio e l'altro: un lavoro a sé, non una correzione.

Le intestazioni dei moduli, rimaste alla 1.5.0, dicono 1.6.1. Le copie del motore nel
sito (`landingpage/public/favella-engine/engine/`) sono risincronizzate.

**Test.** `test_linguaggio.py`: 1 test nuovo, le stesse dichiarazioni della 1.6.0 nei casi
limite e la ricerca che non riparte più da ogni carattere (1510 asserzioni); il test del
sidecar legge la versione da `VERSIONE_MOTORE` invece di cablarla; collaudo 50.

---

## [1.6.0] - 2026-10-24 — le frontiere nuove

> Raccoglie l'espansione del linguaggio
> oltre la 1.5.0, tutta additiva: le frasi valide in 1.5 restano valide e col
> medesimo significato; le dieci storie ufficiali hanno compilazione identica
> (impronta vuota byte-per-byte) e gioco deterministico invariato. Semantica
> precisa in `documentazione/grammatica-1.6.0.md`, §29–§30.

#### Frasi nuove
- **Invariante di clamp dichiarata** — `La sete resta sempre fra 0 e 100.`. Finora
  tenere un contatore dentro un intervallo si poteva solo con la *conseguenza* `X
  resta fra A e B`, da richiamare a mano a ogni modifica (dimenticarla lasciava i
  contatori andare sotto zero o sfondare il massimo). Ora si dichiara una volta e
  il motore la applica da solo dopo **ogni** scrittura del contatore (`aumenta`,
  `diminuisci`, `diventa`, `moltiplica`, `dividi`, `modulo`, copie, `resta fra`) e
  sul valore iniziale. Gli estremi possono essere un numero o un altro contatore
  (`… fra 0 e [soglia]`). Lo stato è catturato dalle istantanee: ANNULLA riavvolge
  anche i clamp. L'invariante su uno stato simbolico, o con un estremo che non è un
  contatore, è un errore d'autore gentile. Parola riservata nuova: `sempre`.
  (`def_invariante`; round-trip Studio: `analizza_variabili.counters[].clamp`,
  `serializza_frase` op `clamp_decl`.)
- **Connessione a senso unico** — `La botola collega giù a il pozzo senza ritorno.`.
  Finora `A collega D a B` era sempre bidirezionale (il motore aggiunge l'uscita di
  ritorno `B → A`). Il suffisso opzionale `senza ritorno` la sopprime: si crea solo
  `A → B`. Sta in ultima posizione, anche dopo un'uscita condizionata (`… se COND;
  altrimenti "…" senza ritorno`). Le direzioni opposte custom (`Su e giù sono
  direzioni opposte.`) e le conseguenze `collega` restano invariate. Parola
  riservata nuova: `ritorno`. (`senza_ritorno`; round-trip Studio:
  `analizza_outline.exits[].oneWay`, `rpc_world_graph` edge `oneWay`,
  `serializza_frase` op `connection` con `oneWay`.)
- **Relazioni di prima classe (B3)** — ispirate alle *relations* di Inform 7, mai
  avute in FAVELLA. Una relazione binaria nominata collega due parti (entità o il
  giocatore) con una locuzione d'uso: `"si fida di" è una relazione molti a molti.`,
  `"apre" è una relazione uno a molti ed è reciproca.`. Si **asserisce** d'autore
  (`Il giocatore si fida di Saverio.`, `La chiave di ottone apre la cella.`), si
  cambia nelle regole (`e adesso il giocatore si fida di Vito`, `… non si fida più
  di Vito`) e si **interroga** (`se il giocatore si fida di Saverio`, `se qualcuno
  si fida del giocatore`, anche negata). Arietà (`uno a uno`/`uno a molti`/`molti a
  molti`, con sfratto delle coppie in conflitto) e reciprocità opzionale; lo stato
  è catturato dalle istantanee (ANNULLA lo riavvolge). In questa prima versione è
  d'autore e interrogabile, **non** azionabile dal giocatore. Interpolazione a
  corredo: `[chi si fida del giocatore]` rende l'elenco dei soggetti correnti
  («Saverio e Vito»). Restano aperte (estensioni): il quantificatore `ogni` nelle
  asserzioni e le relazioni azionabili dal giocatore. Parole riservate nuove:
  `relazione`, `molti`, `ed`, `reciproca`, `reciproco`, `qualcuno`. (`def_relazione`,
  `def_relazione_fatto`, `cond_relazione`, `cons_rel_*`; terminale chiuso `RELAZIONE`
  generato per-file; round-trip Studio: `analizza_regole.menu.relations` +
  condizioni/conseguenze `op:"relation"`, `serializza_frase` op `relation_decl`/
  `relation_fact`.)
- **Procedure nominate (C1)** — una sequenza nominata di conseguenze, dichiarata
  una volta e richiamabile: `Definisci "far passare la notte" come: aumenta la sete
  di 10 e adesso aumenta la stanchezza di 5 e adesso la lampada è spenta.`, poi
  `Invece di dormi: … e adesso esegui far passare la notte.`. Senza parametri in
  questa prima versione; il corpo è una lista di conseguenze (il testo lo dice la
  regola che la richiama). Una procedura può richiamarne un'altra o se stessa, con
  una guardia di profondità contro i cicli. Parole riservate nuove: `definisci`,
  `esegui`. (`def_procedura`, `cons_procedura`; terminale chiuso `PROCEDURA`;
  round-trip Studio: `menu.procedures`, conseguenza `op:"callProc"`,
  `serializza_frase` op `procedure_def`.)
- **Oggetti contabili (B1)** — una cosa tenuta in **più copie**, con la concordanza
  **dichiarata** (mai indovinata): `La pozione, plurale "pozioni", è contabile.`. Il
  motore non pluralizza da sé — l'autore dà il plurale una volta (così resta fuori il
  NO-GO dei plurali automatici). Quantità iniziali in inventario, in una stanza o in
  un contenitore: `Il giocatore ha 3 pozioni.`, `Ci sono 5 frecce in la faretra.`. È
  la prima frontiera che tocca il **loop di gioco**: il giocatore prende/lascia/consuma
  N copie (`prendi 2 pozioni`, `prendi una pozione` = 1 di default, `prendi tutte le
  pozioni`, `lascia 2 pozioni`, `consuma una pozione`), e la stanza, l'inventario e i
  contenitori mostrano le copie concordate (`3 pozioni`, `1 pozione`). Condizioni sulle
  scorte: `se il giocatore ha almeno 2 pozioni` (anche esatto / più di / meno di) e
  `se non restano pozioni`; interpolazione `[quante pozioni]`. Le quantità vivono su
  `Oggetto.quantita` (mappa luogo→copie) e sono catturate dalle istantanee: ANNULLA le
  riavvolge. Un contabile è una cosa semplice (non contenitore/supporto/personaggio).
  Il verbo del giocatore `consuma` è nuovo e cede a un comando d'autore omonimo. Parole
  riservate nuove: `plurale`, `contabile`, `Ci`. (`def_contabile`, `def_giocatore_scorta`,
  `def_scorta_luogo`, `cond_pq_{eq,gte,gt,lt}`, `cond_scorta_finita`; terminale ENTITA
  esteso con le forme plurali + `mondo.plurali`; round-trip Studio: `menu.objects[].{countable,plural}`,
  condizioni `op:"stock"`, `serializza_frase` op `countable_decl`/`stock_player`/`stock_place`.)

> **Valutate ma rimandate** (vedi `documentazione/grammatica-1.6.0.md` §29.5): il
> quantificatore `ogni` nelle asserzioni di relazione e le relazioni azionabili dal
> giocatore. Restano estensioni di B1 (vedi §30): i cambi di quantità da una regola
> d'autore (una conseguenza che decrementa una scorta) e i contabili dentro i
> contenitori manipolati dal giocatore.

## [1.5.0] - 2026-10-15
### 🛰️ Le lezioni del Relitto
Il remake de «Il Relitto Silente» (quattordici moduli, 362 regole, una risorsa che cala a
ogni turno, sei finali) è il banco di prova più duro che FAVELLA abbia avuto. Ha lasciato
venti lezioni per il motore, verificate una per una sul codice e con storie di prova; la
1.5.0 le raccoglie tutte in una versione sola, insieme alle idee rimaste aperte nella
documentazione di lavoro. Il piano, con il motivo di ogni scelta, è in
`documentazione/piano-1.5.0.md`; la semantica precisa nella specifica
`documentazione/grammatica-1.5.0.md`, §28.

**Compatibilità.** Tutte le frasi della 1.4 restano valide e significano la stessa cosa.
Undici storie ufficiali (La Casa, Il Relitto Silente, Salerno-Reggio, Notte di gara, La
notte lunga, Cuori al caffè, La cripta del lich, I tre sigilli, Il faro, Il giardino
murato, Il Viaggiatore) giocate con la 1.4.4 e con la 1.5.0: impronta e testo identici a
ogni comando, 23.477 comandi. I salvataggi della 1.4 si caricano.

#### Correzioni
- **Salvataggi che si dichiaravano «diversi».** Con «Le uscite nominano solo le stanze
  visitate», un salvataggio fatto dopo la prima stanza si caricava dicendo che la storia
  era cambiata, ed era falso: il punto di partenza dava la prima stanza per mai vista.
- **Caricare segnava come vista la stanza** in cui si era: dopo CARICA la stanza si mostra
  senza cambiare la partita.
- **Un'opzione di dialogo con «collega»** non compilava («nome non valido», alla riga 1).
- **`[se]` senza `[fine]`** (o un `[fine]` di troppo) compilava, e il giocatore leggeva i
  marcatori: ora è un errore che dice dove. E i `[se]` si possono annidare.
- **Il linter** non segnala più come «mai usato» uno stato letto solo in un `[se]`; avvisa
  quando uno stato si scrive e non si legge mai (`(voluto)` lo zittisce, per ciò che legge
  l'interfaccia) e quando un oggetto entra in inventario ma, se lo si lascia, non si può
  riprendere.

#### Frasi nuove
- `Prima di … : dire "…" e basta.` — un vincolo che ferma l'azione, prima di tutte le
  altre regole: `Prima di sintonizza qualcosa se la protezione è attiva: dire "PROTEZIONE
  VITALE." e basta.`
- `La protezione è attiva quando l'aria è meno di 30 e la fuga è lontana.` — uno stato
  calcolato, che si legge come ogni stato (`se la protezione è attiva`, `[protezione]`).
- `per la prima volta` — sulle regole (poi vale l'`altrimenti`), sui demoni `Quando` e
  sugli arrivi.
- `e adesso il giocatore va nella gola` (mostra la stanza) e `… si ritrova nella gola`
  (non la mostra); `è nella gola` resta com'era.
- `e poi dire "…"` — un testo dopo le conseguenze, che legge i valori nuovi.
- `I ganci si chiamano anche "casse", "uncini" e "rampini".`
- `Il testo "presa di servizio" è "…".` e poi `[presa di servizio]` in qualunque testo;
  `Invece di usa oppure accendi il faro: …`.
- `"esamina" non fa passare il tempo.` — per i verbi che guardano.
- `e adesso segnala "gemito"` — un segnale per l'app o la pagina; il terminale tace.
- `Quando il giocatore entra nella stiva: …` — scatta all'arrivo, prima della
  descrizione; se chiude la partita, la stanza non si stampa.
- `La cucina collega nord a la cantina se la botola è aperta; altrimenti "La botola è
  chiusa.".` — un'uscita che si vede e si passa solo quando la condizione è vera.
- `I demoni guardano la fine del turno.` — i fronti dei demoni guardano lo stato di fine
  turno e la chiusura di un dialogo. È una frase d'autore e non il comportamento di tutti
  perché avrebbe cambiato storie già scritte (Il Viaggiatore, Cuori al caffè).
- `La riga di stato è "[luogo] · Aria [aria]".` — una riga in cima alla pagina esportata e
  alle cassette del sito, davanti al prompt nel terminale.
- `L'IFID è "…".` — l'identificatore della storia per gli archivi (IFDB); `favella1 ifid`
  ne genera uno.

#### Tipografia
Dentro le stringhe l'apostrofo `’` e le virgolette `“ ”` restano come l'autore le ha
scritte: «po’» esce «po’», e `"Il cartello dice “ATTENZIONE”."` compila. Nei nomi e nei
comandi del giocatore la tipografia non conta: chi scrive «l’ancora» dal telefono viene
capito.

#### Per chi ospita il motore e per chi collauda
- In `gioco.py`: `apri_partita`, `nuova_partita`, `prova` (un comando su un ramo, poi
  disfatto), `mostra_situazione`, `riga_di_stato`. Terminale, playground, Studio, pagina
  esportata e sito aprono la partita nello stesso modo.
- `pulsanti()` dice anche, per ogni cosa in vista, i verbi che hanno una regola e i loro
  effetti (`fatti`): un'interfaccia può filtrare senza leggere le strutture interne.
- `favella1 trascrivi storia.fav percorso.txt`; `favella1 collaudo storia.fav --percorsi
  … [--traccia aria] [--riprese]`, con le attese nei commenti (`# atteso: aria >= 20`, `#
  atteso: mai «…»`, o una condizione di FAVELLA); l'esploratore prova anche i verbi
  equivalenti sulle stesse cose.

**Test.** `test_linguaggio.py`: 1286 asserzioni (erano 1180), con la guardia LALR(1)
estesa a ogni frase nuova; collaudo 50.

---

## [Manuale] - 2026-10-06
### Revisione di aderenza alla 1.4.4 (prima della stampa su KDP)
Solo testo del manuale (`documentazione/manuale/`): nessun cambio al motore né alla
grammatica. Verificati contro il motore 1.4.4 tutti gli esempi `.fav`, le forme del
riepilogo e i comportamenti descritti; corretti sette punti imprecisi:

- rimando numerico sbagliato («capitolo sei» → sette) e «tabella in appendice» (non c'è
  appendice: sta nel capitolo «Riepilogo del linguaggio»);
- trascrizione dei pronomi: il motore risponde «Preso: la torcia.»; descritto il vero
  comportamento quando il genere non torna;
- numeri della Casa (otto stanze, una trentina di oggetti) e «quasi tutti» gli esempi
  vengono dalla Casa, non «tutti»;
- dove trovare la storia guida (GitHub: non è inclusa negli installer);
- «avviso di capienza dalla 1.1» → 1.2 (la 1.1.0 non fu rilasciata);
- nota sulle direzioni `basso`/`sopra` nella pianta, e comandi `libreria`, `galleria`,
  `versione` aggiunti alla tabella del comando `favella1`.

Ebook 95 pagine, interno KDP 96 pagine, copertina invariata. Terza edizione cartacea inviata ad Amazon KDP il 2026-10-06 (96 pagine, 12,99 €, in verifica); sito 2.8.5 e README aggiornati di conseguenza.

---

## [1.4.4] - 2026-10-06
### 🎯 Gli errori indicano la riga giusta
Trovato scrivendo la guida di Favella Studio. Nessuna frase nuova, grammatica e
comportamento del gioco invariati: cambia solo **dove** il motore dice che sta un
errore.

Alcuni errori (per esempio una proprietà data a una stanza, `La soffitta è sopra.`)
nascono dopo l'analisi della frase e non portano la riga con sé: il motore la cerca
nel testo, partendo dai nomi citati nel messaggio. Prima vinceva la **prima riga che
conteneva il primo nome, anche dentro un'altra parola o in un commento**:
«Proprietà 'sopra' per oggetto inesistente: 'La soffitta'» finiva sul «**Sopra**bito di
Adele» della descrizione dell'ingresso, centinaia di righe prima. Nel terminale si
leggeva la riga sbagliata; in Favella Studio il clic sul problema portava nel posto
sbagliato.

Ora i nomi contano solo come **parole intere**, i commenti non contano, vince la riga
che cita **più nomi** del messaggio e, a parità, quella che **comincia** con uno di loro
(la frase sbagliata comincia col suo soggetto).

**Test.** `test_linguaggio.py`: 1 test nuovo (1180 asserzioni); collaudo 50.

---

## [1.4.3] - 2026-10-06
### 🔍 Tre difetti trovati da una verifica completa del motore
Una verifica a tappeto della 1.4.2: tutte le suite, un fuzz di 1520 comandi (ogni
verbo della libreria con direzioni e argomenti strani), le undici suite di *Il
Viaggiatore* sul motore nuovo. Nessuna frase nuova, grammatica invariata: le storie
della 1.4.2 girano identiche, tranne nei tre punti qui sotto, che erano difetti.

1. **Grave: una regola `Prima di vai` verso un'uscita che non c'è ora fa un turno
   vero.** Dalla 1.4.1 una mossa a vuoto non fa passare il tempo. Ma se prima era
   scattata una regola come `Prima di vai nord: … e adesso la lanterna è spenta.`, il
   mondo cambiava e il turno restava «libero»: ANNULLA rispondeva «Non c'è niente da
   annullare», e SALVA/CARICA perdeva l'effetto della regola (e diceva che «la storia
   è cambiata»). Ora una regola scattata conta sempre come turno, come nella 1.4.0;
   senza regole, la mossa a vuoto resta senza turno.
2. **`usa la chiave su nord`, `usa nord sulla chiave`** (e `usa la chiave per aprire
   nord`, `usa la chiave ed apri su`…) rispondono «Non vedi nulla del genere qui.»
   invece di un «[ERRORE CRITICO]». La 1.4.1 lo aveva corretto per `apri`, `chiudi`,
   `accendi`, `spegni`, `mangia`, `bevi`, non per `usa`. E questi comandi, come un
   oggetto che non c'è, non fanno più passare il tempo.
3. **«Con cosa vuoi usarla?» non consuma un turno**, come «Cosa vuoi esaminare?».
   Prima `usa la chiave` + `botola` costava due turni (nelle storie a tempo, un sorso
   d'acqua in più) e ANNULLA disfaceva metà del gesto. La risposta entra nella
   sequenza salvabile come comando intero, in minuscolo.

**Salvataggi delle versioni precedenti.** Si caricano come sempre. Se contengono uno
di questi comandi, la partita ricaricata può avere un turno di differenza: il messaggio
lo dice e nomina la versione del motore con cui era stata salvata (prima avrebbe dato
la colpa alla storia, «la storia è cambiata dopo il salvataggio»).

**Strumenti.** `test_linguaggio.py` e `test_collaudo.py` non si interrompono più su
Windows quando l'uscita è rediretta su file (console cp1252). `strumenti_ide.py`
(cresciuto con Favella Studio 1.0–1.1 dopo la 1.4.2) torna alla stessa versione di
quello pubblicato.

**Test.** `test_linguaggio.py`: 3 test nuovi (1177 asserzioni); pytest 424.

---

## [1.4.2] - 2026-10-01
### 🧭 «Usa X su Y» si può dire in più modi
Dalla partita di Matthia a *Il Faro Spento* (2026-06-19): bloccato davanti alla
botola, aveva provato otto formulazioni sensate e nessuna agganciava la regola
`Invece di usa la chiave della botola sulla botola`. Solo additivo: ciò che
funzionava funziona uguale; ciò che finiva in «Non vedo…» o «Non si apre.» ora trova,
se c'è, la regola dell'autore.

1. **`usa X per aprire Y`, `usa X per Y`, `usa X ed apri Y`** valgono `usa X su Y`.
   (Anche con `chiudi`, `accendi`, `spegni`, `sblocca`, `forza`, `attiva`, `aziona`,
   `rompi`.) Un nome che contiene «per» («il pezzo per il motore») resta un nome.
2. **`apri Y con X`** (e `chiudi`, `accendi`, `spegni`) cerca la regola `usa X su Y`
   quando l'autore non ne ha scritta una per `apri`. Prima finiva in «Non si apre.».
   Se la regola non c'è, o la sua condizione è falsa, risponde come sempre.
3. **La risposta a «Con cosa vuoi usarla?»** completa il comando: dopo `usa la
   chiave`, scrivere `botola` o `sulla botola` vale `usa la chiave su botola`. Prima
   la risposta finiva in «Non capisco questo verbo.». Una risposta che è un verbo, una
   direzione o un nome ignoto è un comando nuovo, e la domanda non resta in sospeso.
4. **`look`** è come `guarda` (`l` lo era già dalla 1.4.0).

**Test.** `test_linguaggio.py`: 1 test nuovo (11 controlli).

---

## [1.4.1] - 2026-10-01
### 🔧 Quattro difetti trovati giocando «Il Viaggiatore»
Nessuna frase nuova di rilievo (una sola, facoltativa: `(voluto)`); le storie
scritte per la 1.4.0 si comportano come prima, tranne in tre punti che erano
difetti (qui sotto, 1, 2 e 4). Trovati dal collaudo e dalle partite del gioco
(repo `il-viaggiatore-favella`), che usa il motore come copia.

1. **Una mossa verso un'uscita che non c'è non fa più passare un turno.** «ovest»,
   «sali», «entra» dove non c'è passaggio dicevano «Non puoi andare in quella
   direzione.» e facevano scattare eventi, demoni, sete e fame; un comando non
   capito, dalla 1.3.0, no. Ora anche questa non fa passare il tempo, non entra
   nella sequenza salvabile e non lascia un'istantanea per ANNULLA. (Le regole
   `Invece di vai …` dell'autore non cambiano: sono scelte dell'autore.)
2. **«Lascia» non ristampa più la stanza.** Dopo «Lasciato: il coltello.» il motore
   riscriveva descrizione, uscite e presenze come per un «guarda»: in una partita
   lunga ogni posa riempiva lo schermo di un testo già letto. Ora risponde con la
   sola frase, come «prendi».
3. **L'avviso di un verbo del motore rimappato dice la verità e si può silenziare.**
   `"colpisci" è come attacca.` dava «'colpisci' è già un verbo del motore (fa come
   'colpisci')…»: il «fa come» nominava il verbo stesso, perché è il primo nome della
   sua azione. Ora dice «(è l'azione 'colpire')» (o «fa come 'prendi'» se il primo nome
   è un altro verbo) e come dichiarare che il cambio è voluto. Nuova forma, facoltativa:
   **`"colpisci" è come attacca (voluto).`** — il cambio vale e l'avviso non c'è.
   Anche per i sinonimi verso un verbo d'autore dichiarato più avanti.
4. **Un verbo seguito da una parola di direzione non solleva più un errore interno.**
   «accendi su», «apri nord», «chiudi giù», «mangia est», «spegni su» rispondevano
   «[ERRORE CRITICO] … 'NoneType' object has no attribute 'proprieta'»: la direzione è
   riconosciuta dal parser ma non è una cosa. Ora dicono «Non vedi nulla del genere
   qui.», come «esamina nord».

**Test.** `test_linguaggio.py`: 4 test nuovi (18 controlli) per i quattro punti.

---

## [1.4.0] - 2026-09-26
### 🔘 I pulsanti-verbo e l'architettura del motore (L-7)
Chiude l'ultima parte di L-7 dell'[analisi critica](documentazione/analisi-critica-1.2.1.md)
e realizza l'idea dei pulsanti-verbo (§8.4). Una sola frase nuova, additiva; le
frasi valide in 1.3 significano la stessa cosa e il motore scrive lo stesso
testo, byte per byte. Spec: `documentazione/grammatica-1.4.0.md` (§23).

**Il giocatore: i pulsanti-verbo**
- Nella pagina esportata (`favella1 esporta`) e nelle cassette-gioco del sito il
  giocatore può comporre la frase toccando un verbo, un oggetto e, se serve, un
  secondo oggetto: «Dai» → «Mela» → «alla guardia» manda `dai la mela alla
  guardia`, che il motore esegue come se fosse stata scritta. Accanto: le
  uscite, i comandi di servizio (guarda, inventario, aspetta, annulla, salva,
  carica) e, al momento giusto, le opzioni del dialogo, «Sì»/«No», i candidati
  di un nome ambiguo, «Ricomincia» a partita finita. Toccare un oggetto senza
  verbo lo esamina. Il comando composto resta nella trascrizione, così chi
  gioca impara come si scrive.
- **I criteri.** I pulsanti filtrano solo con ciò che il giocatore sa già (che
  cosa porta, che cosa vede, chi è un personaggio), mai con ciò che scoprirebbe
  provando: «Prendi» propone anche ciò che non si lascia prendere. I verbi
  d'autore di parole inventate e gli argomenti di conversazione, con il campo di
  testo accanto, compaiono solo dopo che il giocatore li ha trovati scrivendo:
  gli enigmi di parola restano enigmi. Dei verbi della libreria compaiono quelli
  di base e quelli per cui la storia ha un motivo (oggetti apribili,
  accendibili, commestibili, contenitori, dialoghi) o una regola.
- Il giocatore può nascondere i pulsanti (la scelta resta nel browser).

**L'autore**
- **`I comandi si scrivono.`** (niente pulsanti: per le storie che vogliono solo
  la tastiera), **`I comandi si scelgono con i pulsanti.`** (niente campo di
  testo: i verbi e gli argomenti d'autore sono lì da subito), **`I comandi si
  scrivono oppure si scelgono con i pulsanti.`** (il predefinito, anche senza
  frase).
- La pagina esportata prende il titolo da `Il titolo è "…".` e mostra ciò che il
  motore dice con uno stile per tipo: titoli di stanza, domande, battute,
  messaggi di servizio, esito della partita.

**Motore e strumenti (L-7)**
- **L'uscita è un flusso di eventi.** Il motore non scrive più con `print()`:
  ogni cosa che dice è un evento con un tipo (`stanza`, `testo`, `elenco`,
  `domanda`, `dialogo`, `opzione`, `sistema`, `fine`, `errore`,
  `intestazione`) consegnato a `mondo.uscita`. Senza un'uscita dell'host va sul
  terminale come prima (CLI, TRASCRIZIONE, test invariati); IDE, playground,
  esploratore, pagina esportata e sito raccolgono gli eventi
  (`favella_utils.raccogli_uscita`) invece di dirottare stdout. Il sidecar
  dell'IDE restituisce anche `events`; CARICA rigioca in silenzio con
  un'uscita muta; il playground, che è un server a thread, non tocca più lo
  stdout del processo.
- **`compilatore.py` diviso.** Il nucleo (grammatica, transformer, validazione,
  `Includi`, compilazione: circa 3.900 righe invece di 5.800) resta in
  `compilatore.py`; l'analisi per gli editor visuali, il riordino e il
  serializzatore vanno in `strumenti_ide.py`, l'esportazione HTML in
  `esportazione.py`. I vecchi import (`from compilatore import esporta_html`)
  funzionano ancora. Il motore nel browser carica gli stessi cinque moduli di
  prima, più leggeri; la pagina esportata non si porta più dietro la propria
  pagina HTML e l'IDE.
- **`gioco.pulsanti(mondo)`**: ciò che un'interfaccia a pulsanti può proporre
  adesso, in JSON, con le frasi già in italiano (`alla guardia`, `nella cassa`,
  `sul tavolo`).
- Un test verifica che gli elenchi dei moduli del motore coincidano ovunque
  (PyInstaller, sito, esperimento, validatore delle lezioni), un altro che i
  cinque moduli del browser giochino da soli.

**Compatibilità.** Nessuna frase cambia significato; `I comandi …` è una frase
nuova, e un oggetto che si chiama «I comandi …» resta un oggetto. Il testo del
motore è identico: le trascrizioni di 160 partite casuali sulle dieci storie
ufficiali (con salvataggi, caricamenti, annulla e ricomincia), i rapporti
dell'esploratore e due sessioni della riga di comando sono uguali byte per byte
a quelle della 1.3.0. Chi usava le funzioni dell'IDE da `compilatore` può continuare a farlo.

**Verifica.** Con i soli pulsanti, sulle dieci storie ufficiali, ogni comando
scritto che cambia il mondo nelle partite dell'esploratore ha fra i pulsanti un
equivalente che porta allo stesso identico stato (restano fuori solo i comandi
a più oggetti, come `prendi tutto`, che con i pulsanti si fanno uno alla
volta). Pagina esportata e sito provati in Chromium con il motore vero, anche a
misura di telefono. I 90 file `.fav` del repository compilano con la stessa
diagnostica; le lezioni del sito (`valida_checkpoint.py`) 53/53.

Suite: **1097 asserzioni del linguaggio + 50 di collaudo**, tutte verdi
(`pytest`: 413).

## [1.3.0] - 2026-09-26
### 🧭 Tutte le criticità dell'analisi
Risolve le criticità gravi (G-1…G-9), medie (M-1…M-11) e lievi (L-1…L-9) di
`documentazione/analisi-critica-1.2.1.md`; le gravissime erano già corrette
nella 1.2.2. Le estensioni di grammatica sono additive: le frasi valide in 1.2
restano valide. Spec: `documentazione/grammatica-1.3.0.md` (§22).

**Il giocatore**
- **Il tempo non passa sui comandi non capiti (G-5).** Verbo sconosciuto,
  oggetto che non c'è, nome ambiguo, AIUTO: niente turno, eventi, demoni né
  istantanea. Prima un refuso costava un turno (e un sorso d'acqua nel
  Viaggiatore).
- **Uscire e ricominciare (G-8).** `esci` è un movimento se c'è un'uscita
  «fuori», altrimenti chiede conferma; `ricomincia` chiede conferma. A partita
  finita si può ANNULLARE, RICOMINCIARE, CARICARE o scrivere FINE.
- **Verbi (G-4).** Nuovi: `apri`/`chiudi`, `accendi`/`spegni`, `mangia`, `bevi`
  (con gli oggetti `apribile`, `accendibile`, `commestibile`, `bevibile`),
  `aspetta`/`z`, `x`, `l`, `tocca`, `spingi`, `tira`, `premi`, `gira`, `rompi`,
  `colpisci`, `indossa`, `togli`, `dai`, `mostra`, `annusa`, `ascolta`. Un verbo
  con lo stesso nome dichiarato dall'autore vince. Direzioni `su`, `giù`,
  `nordest`, `nordovest`, `sudest`, `sudovest` (`Su e giù sono direzioni
  opposte.` ora compila); `entra`, `sali`, `scendi`, `esci X`.
- **Due oggetti con «a», «da», «sopra» (G-7).** `dai la mela alla guardia`,
  `prendi la mela dal tavolo`, `metti il vaso sopra il mobile`, anche nelle
  regole (`Invece di dai la mela alla guardia`).
- **Parser (M-5).** Ricerca per parole (non più per lettere: `ave` non trova
  la chiave), nomi con preposizioni (`la tazza con il manico`), `prendi tutto`,
  `lascia tutto`, `prendi la chiave e la torcia` in un turno, risposta alla
  domanda «Quale intendi…?», anafora nei comandi a due oggetti
  (`mettila nello zaino`), la stanza dice cosa c'è sui supporti.
- **L'italiano del motore (M-4).** «Preso: la mela.», «Hai messo la chiave
  nello zaino.», «Non puoi prenderla.», «Cosa vuoi prendere?», «Quale intendi:
  la chiave rossa o la chiave blu?»; `[mela]` a metà frase è «la mela».

**L'autore**
- **Parole chiave (G-1, G-2).** Le parole chiave non spezzano più gli
  aggettivi (`unta`, `alto`) e valgono con o senza maiuscola (`invece di`). Tutti
  gli errori di sintassi in una compilazione, in italiano, con consigli (`o` al
  posto di `oppure`, il punto dentro le virgolette…) (L-9).
- **Nomi e dichiarazioni (G-3).** Errori chiari per i nomi riservati, un nome
  usato per due cose, un oggetto in due posti; avvisi per le descrizioni
  doppie e per le stanze nate da un refuso in `collega`.
- **Dove stanno le cose (G-6).** `se la guardia è in cucina`, `se la chiave è
  nella scatola`, `se la mela è in inventario`, `se il gatto è qui`.
- **Proprietà (M-2).** `e adesso il panno non è più bagnato`; `prendibile` si
  legge e si assegna.
- **Mondo (M-8).** `e adesso la cucina collega nord a la dispensa` / `… non
  collega più nord`; `Il cielo è di scena.`; `Il cielo è anche nel cortile.`;
  `Le uscite nominano solo le stanze visitate.`.
- **Personaggi (M-10).** `La guardia ha la chiave.` (anche come condizione e
  conseguenza); argomenti di conversazione: `Se chiedi alla guardia di "chiave":
  dire "…".` e, per il giocatore, `chiedi alla guardia della chiave`.
- **Regole (M-9, M-1).** `Prima di` e `Dopo di` accanto a `Invece di`; ramo
  `altrimenti`; regole per categoria (`Invece di prendi qualcosa di pesante`);
  `e adesso` anche sulla prima conseguenza.
- **Testi (M-6).** `\n`, `\[ \]`, `[turno]`, `[luogo]`, `[Meteo]` con la
  maiuscola, testo condizionale `[se …]…[altrimenti]…[fine]`; `Il titolo è`,
  `L'autore è`, `Il prologo è`; `Il messaggio "non capisco" è "…".` per i
  messaggi del motore.
- **Numeri e tempo (M-7, L-1).** Numeri negativi e in lettere (`tre turni`),
  `1 oggetto`, `1 spazio`; `moltiplica`, `dividi`, `riduci … modulo`, `resta fra
  A e B`; `se il turno è almeno 10`; `Tre turni dopo che la miccia è accesa: …`.
- **Demoni (G-9, L-4).** `Quando il giocatore è in <partenza>` non scatta più
  al primo turno; preparare i demoni non consuma il caso.
- **Linter (M-3).** Niente più «mai assegnata» per le proprietà assegnate da
  eventi, demoni, dialoghi o dai verbi della libreria; segnaposto controllati in
  tutti i testi.
- **Moduli (M-11).** `Includi la libreria "verbi".` senza copiare il modulo;
  avviso quando la stanza di partenza dipende dall'ordine degli `Includi`.
  `verbi.fav` non dichiara più i verbi che il motore conosce da sé (li avrebbe
  resi verbi d'autore, senza logica).

**Motore e strumenti**
- **Concordanza (L-2):** bianco/bianchi, vecchio/vecchie, lungo/lunghe.
- **Istantanee (L-5):** regole, eventi e dialoghi fuori dalle istantanee di
  ANNULLA (Viaggiatore: da 98 a 47 KiB, da 7,9 a 3,6 ms).
- **Salvataggi (L-6):** un salvataggio si carica anche dopo una correzione della
  storia (stesso titolo o stesso file), rigiocato sulla nuova versione con un
  avviso; `SALVA`/`CARICA` non intercettano più `carica il carro` (L-3).
- **Copie del motore (L-7):** un test verifica che il motore copiato nel sito sia
  identico ai sorgenti. La separazione di `compilatore.py` e un'astrazione
  dell'uscita al posto di `print()` restano da fare: toccano ogni modulo e
  l'IDE, e non cambiano il linguaggio.
- IDE (lettura e riscrittura delle regole), collaudo statico ed esploratore
  conoscono le forme nuove; l'intestazione della partita (titolo, autore,
  prologo) è la stessa in terminale, IDE, playground e pagina esportata.

**Compatibilità.** Cambiano, perché prima erano difetti: i comandi non capiti
non consumano turni (le storie a tempo diventano più generose con i refusi);
`esci` non chiude più subito; la ricerca degli oggetti è per parole; i messaggi
del motore sono in italiano corretto; la stanza elenca ciò che sta sui supporti.
Una storia con un oggetto collocato in due posti o con un nome riservato non
compila più (il messaggio dice perché). I salvataggi della 1.2 si caricano.

**Verifica.** Ogni blocco ha i suoi test, che falliscono sul motore precedente.
Le undici storie ufficiali rigiocate con gli stessi comandi: divergono solo
dove previsto (messaggi, `aspetta`, turni non consumati, contenuto dei
supporti); i 59 file `.fav` del repository compilano come prima; il sito
(`valida_checkpoint.py`) 53/53.

Suite: **1026 asserzioni del linguaggio + 50 di collaudo**, tutte verdi
(`pytest`: 404).

## [1.2.2] - 2026-09-25
### 🛡️ Le quattro criticità gravissime
Patch di runtime e di validazione, grammatica identica alla 1.2.0. Corregge le
criticità gravissime GS-1…GS-4 di `documentazione/analisi-critica-1.2.1.md`:
in tutti e quattro i casi il motore faceva, in silenzio, altro da ciò che
l'autore aveva scritto. Dove una regola scattava già, scatta identica.

- **GS-1 — le regole valgono per tutti i sinonimi della loro azione.**
  `Invece di prendi la mela: …` scattava solo su `prendi`: con `raccogli`,
  `afferra` o `prendere`, sinonimi che la libreria conosce da sé, partiva la
  presa di default e la regola veniva scavalcata. Capitava anche nelle storie
  ufficiali: in *Il Viaggiatore* `posa la tanica` faceva lasciare la tanica
  dell'acqua nonostante la regola «La tanica non la molli»; in *Il Relitto
  Silente* `raccogli il disco` saltava il testo dell'autore. Ora, se nessuna
  regola è scritta con la parola digitata (o col nome dell'azione), valgono
  quelle scritte col **verbo principale** dell'azione (il primo dei suoi nomi:
  `esamina`, `prendi`, `lascia`, `metti`…). Una regola scritta con un sinonimo
  (`Invece di leggi il libro`) resta legata a quella parola e ha la precedenza.
  I verbi dichiarati dall'autore non diventano sinonimi fra loro. Codice:
  `gioco._cerca_regola` (le quattro fasi di precedenza di sempre, in una
  funzione), `Mondo.verbo_principale`.
  - L'azione «usare» è divisa: `apri`, `mangia` e `sposta` hanno ciascuno la sua
    (`aprire`, `mangiare`, `spostare`). Prima `Invece di usare la porta`
    catturava anche `mangia la porta`. Le risposte di default non cambiano.
  - L'avviso sui sinonimi dichiarati per parole già note dice il vero: «già un
    sinonimo di 'prendi'… la dichiarazione non serve» se la parola è nella
    stessa azione, «farà invece come 'prendi'» se ne cambia il significato.
    Prima diceva sempre «superflua», anche quando la dichiarazione era l'unica
    difesa contro il difetto qui sopra.
- **GS-2 — `guarda X` e `osserva X` esaminano X.** I due verbi stavano in due
  azioni e vinceva sempre «guarda la stanza»: `guarda il quadro` ristampava la
  stanza e le regole `Invece di guarda il quadro` non scattavano mai. Ora un
  verbo elencato da due azioni sceglie in base all'argomento
  (`Mondo.azione_del_verbo`): con un oggetto presente lo esamina; senza
  argomento, con `intorno`/`qui` o con parole che non sono oggetti presenti
  (`guarda adesso`, `guarda nord`) guarda la stanza come prima.
- **GS-3 — i nodi di dialogo non si fondono più in silenzio.** Le etichette dei
  nodi valgono per tutta la storia: se due personaggi scrivevano battute allo
  stesso nodo (`"saluto"`), le battute si sovrascrivevano e le opzioni si
  sommavano. Ora è un **errore** di compilazione che nomina il nodo e i
  personaggi e propone due etichette distinte. Un nodo comune raggiunto da più
  dialoghi resta lecito se le battute sono di un solo personaggio.
- **GS-4 — si possiede ciò che si ha addosso.** `se il giocatore ha la chiave`
  era falsa se la chiave stava nello zaino portato, e la capienza contava solo
  gli oggetti in mano, per cui uno zaino contenitore portava oggetti senza
  limite. Ora il possesso comprende, a ogni livello, il contenuto degli oggetti
  portati (anche di un contenitore chiuso). La capienza conta tutto: prendere
  un contenitore pieno pesa quanto il suo contenuto (uno zaino che «dà N spazi»
  copre il proprio contenuto), mettere un oggetto da terra in uno zaino portato
  chiede un posto, tirarlo fuori no. `lascia X` vale anche per ciò che sta nello
  zaino, e `inventario` conta e mostra il contenuto (rientrato) di ciò che si
  porta. Senza contenitori portati il comportamento è identico a prima. Codice:
  `Mondo.giocatore_possiede`, `oggetti_portati`, `racchiusi_in`,
  `numero_oggetti_portati`, `puo_prendere`; esploratore (anomalia CAPIENZA) e
  sidecar dell'IDE (`carryUsed`) usano il nuovo conteggio.
- **Difetto trovato durante il lavoro: verbi d'autore che passavano da una
  storia all'altra.** `carica_azioni` scriveva le azioni dei verbi d'autore nel
  dizionario **globale** della libreria. In un processo che carica più storie
  (il sito quando si cambia gioco, l'IDE, la suite) i verbi di una storia
  restavano attaccati alle successive: dopo una storia con `"leggi" è un
  comando.`, in un'altra `leggi il diario` rispondeva «Non succede nulla di
  particolare.». Nella stessa storia, la risposta a un verbo d'autore omonimo di
  uno di libreria cambiava fra la prima partita e le successive. Ora ogni mondo
  ha la sua copia.
- **Compatibilità.** La grammatica non cambia. Il comportamento cambia solo
  dove prima era sbagliato: sinonimi che scavalcavano le regole, `guarda X`,
  possesso e capienza con i contenitori portati; e una storia con due personaggi
  sullo stesso nodo non compila più. I salvataggi fatti con la 1.2.1 si caricano:
  se la partita salvata passava da uno di questi casi, CARICA avvisa che la
  partita ricostruita non è identica.
- **Verifica.** Undici storie ufficiali rigiocate con gli stessi comandi prima e
  dopo (4 caratteri × 4 partite × 150 turni ciascuna): nessuna risposta cambia,
  tranne quella dovuta alla contaminazione fra storie qui sopra. Con i sinonimi
  (`raccogli`, `guarda X`, `posa`) ogni partita diverge nel punto atteso.
- **Documentazione**: spec `grammatica-1.2.0.md` §21, manuale capp. 10, 16, 17 e
  19 (sorgenti; il PDF va rigenerato con `build.ps1`, che richiede il font Inter
  installato), `analisi-critica-1.2.1.md` aggiornata.

Suite: **795 asserzioni del linguaggio + 50 di collaudo**, tutte verdi
(`pytest`: 353). I nuovi test falliscono sul motore 1.2.1.

## [1.2.1] - 2026-09-23
### ↩️ ANNULLA riporta indietro anche ANCORA
Patch di runtime, grammatica identica alla 1.2.0.

- `Mondo.ultimo_comando` entra nelle istantanee di ANNULLA. Prima, dopo
  `prendi X`, `annulla`, il comando `ancora` rifaceva proprio il turno appena
  disfatto; ora ripete il comando che lo precedeva, o risponde che non c'è nulla
  da ripetere. Era una delle questioni aperte dal lavoro su *Il Viaggiatore*.
- Spec `grammatica-1.2.0.md` §19 e manuale cap. 19 aggiornati.

Suite: **735 asserzioni del linguaggio + 50 di collaudo**, tutte verdi
(`pytest`: 336). SALVA/CARICA ricollaudato su *Il Viaggiatore* (12 partite,
impronta e risposte identiche, ANNULLA e ANCORA compresi dopo il caricamento).

## [1.2.0] - 2026-09-23
### 💾 Salvare, collaudare giocando, sinonimi per ogni verbo
La prima versione **distribuita** dopo la 1.0.1: comprende anche tutta la 1.1.0
(il posto iniziale degli oggetti, qui sotto), che non è mai stata rilasciata da
sola. Le quattro novità vengono dal lavoro su *Il Viaggiatore*. Nessuna storia
`.fav` esistente cambia comportamento.

- **SALVA e CARICA** (`salva`, `salva mattina`, `carica`, `carica mattina`), nel
  terminale, nel playground, sul sito e nei giochi esportati in HTML. Il
  salvataggio è la sequenza effettiva dei comandi (i turni annullati ne escono,
  ANCORA vi entra col comando che ripete) più un'impronta SHA-256 dello stato:
  caricare vuol dire ripartire dal mondo iniziale e rigiocare, poi confrontare
  l'impronta. Niente `pickle`. ANNULLA e ANCORA funzionano anche subito dopo il
  caricamento; si salva anche a metà di una conversazione. Nel terminale il file
  è `<nome>.salvataggio` (JSON) nella cartella di lavoro; sotto Pyodide il
  salvataggio va nel `localStorage`, legato alla storia. Un host può fornire il
  proprio archivio (`mondo.archivio_salvataggi`). Se l'autore dichiara `"carica"`
  come comando suo, il verbo resta suo.
  Strutture: `Mondo.stato_essenziale()`, `Mondo.impronta_stato()`, fotografia del
  mondo iniziale in `imposta_posizione_iniziale`; runtime: `dati_salvataggio`,
  `carica_da_dati`, `ArchivioFile`, `ArchivioBrowser` in `gioco.py`.
- **Collaudo dinamico**: nuovo modulo `esploratore.py`. `favella1 esplora
  storia.fav` gioca partite a caso con quattro caratteri di giocatore e segnala
  eccezioni, segnaposto non risolti, oggetti elencati ma invisibili al parser,
  uscite elencate ma rifiutate, contatori sotto zero, capienza superata, comandi
  senza risposta e stalli, con i comandi per riprodurli; misura la copertura di
  luoghi, nodi di dialogo e oggetti. `favella1 collaudo storia.fav --finali` dice
  quali finali dichiarati vengono raggiunti e da quale partita. `--percorso FILE`
  gioca una soluzione scritta a mano e fa esplorare da ogni stanza che tocca.
- **Sinonimi per i verbi d'autore**: `"lancia" è come getta.` vale anche per un
  comando dichiarato dall'autore (prima solo per i verbi della libreria), e fra
  virgolette per un comando di più parole: `"butta via il cibo" è come "getta il
  cibo".`. Unica modifica di grammatica: seconda forma di `def_sinonimo`.
- **Collaudo statico e scorte**: la catena della vittoria tiene conto del verso
  dei contatori (una soglia «almeno N» la avvicina solo chi fa crescere il
  contatore); nuova sezione «scorte che non crescono mai» per le condizioni su un
  contatore che parte sotto la soglia e che nessuna conseguenza fa crescere.
- **Documentazione**: spec `documentazione/grammatica-1.2.0.md` (§20), manuale
  capp. 2, 10, 19 e riepilogo, PDF a 86 pagine.

Suite: **734 asserzioni del linguaggio + 50 di collaudo**, tutte verdi
(`pytest`: 336). SALVA/CARICA è stato provato anche su *Il Viaggiatore*: 12
partite fino a 128 comandi, con ANNULLA e ANCORA, ricaricate in un'istanza nuova
con impronta e risposte identiche.

## [1.1.0] - 2026-09-23 (non rilasciata: confluita nella 1.2.0)
### 📍 Il posto iniziale degli oggetti
Prima estensione del linguaggio dopo la milestone 1.0. È **additiva**: nessuna
storia `.fav` esistente cambia comportamento (unica eccezione teorica: un'entità
che si chiamasse esattamente «posto», ora parola riservata).

Nata da un caso reale, *Il Viaggiatore*: per dare atmosfera l'autore descrive gli
oggetti dentro la prosa della stanza («Su un mobile, una MAPPA piegata…»), e dopo
che il giocatore li ha presi la stanza continua a descriverli. Il motore non aveva
modo di dire «questa frase vale finché l'oggetto è al suo posto».

- **Nuova frase `def_posto`:**
  `Il posto della mappa è "Su un mobile, una MAPPA piegata della provincia.".`
  È l'*initial appearance* di Inform 7. Finché l'oggetto non è mai stato spostato,
  `mostra_stanza` stampa la frase sotto la descrizione della stanza (i posti di più
  oggetti si raccolgono in un solo capoverso, nell'ordine di collocazione) e toglie l'oggetto da «Puoi vedere qui». Alla prima rimozione dal suo
  luogo (presa, conseguenza di spostamento, movimento di un PNG) la frase sparisce
  per sempre; l'oggetto torna nell'elenco generico.
- **Strutture:** `Oggetto.posto`, `Oggetto.spostato`, `Oggetto.al_suo_posto()`;
  il segno è acceso da `Mondo.rimuovi_da_posizione` e azzerato a fine compilazione
  (l'inventario iniziale non conta). ANNULLA-safe per costruzione (istantanee).
- **Diagnostica:** posto su stanza o su entità inesistente → errore; posto doppio →
  avviso; posto di un oggetto che non comincia direttamente in una stanza → avviso.
  Il testo passa per il controllo dei segnaposto `[nome]`.
- **IDE:** lo snapshot degli oggetti espone `initialAppearance` e
  `initialAppearanceSpan`; `riordina_sorgente` raggruppa il posto con la posizione.
- **Documentazione:** spec `documentazione/grammatica-1.1.0.md` (§18), manuale
  d'autore cap. 6 «Il posto iniziale» e riepilogo; PDF ricompilato (85 pagine).
- **Correzione:** un oggetto con un posto che comincia in inventario, posato più
  tardi in una stanza, non mostra più la frase fuori luogo (era l'unico caso in
  cui l'avviso «non sarà mai mostrato» mentiva).

### 🔎 Consolidamento: ciò che Il Viaggiatore ha insegnato
Nessuna frase nuova, nessun comportamento cambiato: si fissa il motore com'è.
- **Spec e manuale corretti sul demone `Quando`:** scatta a *ogni* passaggio da
  falso a vero, non una volta per partita (la documentazione diceva il contrario
  dalla 0.x; il codice ha sempre fatto così). Il manuale (cap. 14) mostra come
  guardarlo con uno stato per un evento una tantum.
- **Avviso nuovo sulla capienza:** se la storia dichiara `Il giocatore può
  portare N oggetti` e una conseguenza usa `e adesso X è in inventario`, il
  compilatore avverte, una volta per oggetto, che quello spostamento ignora il
  limite. Il comportamento a runtime resta quello della 1.0.
- **ANCORA dopo ANNULLA** documentato: `ultimo_comando` è stato di sessione e
  ANNULLA non lo ripristina (manuale cap. 19, spec §19).
- **Spec §19** «semantica verificata»: precedenza delle regole `Invece di`, il
  parser che risponde «Non vedo…» prima delle regole, i sinonimi `è come` che non
  valgono per i verbi d'autore, le varianti con `se`, il determinismo del caso, il
  limite del collaudo statico sulle scorte. Manuale: nota nuova nel cap. 17.

Suite: **702 asserzioni del linguaggio** (+21) **+ 43 di collaudo**, tutte verdi
(`pytest`: 323).

> Non è mai stata rilasciata da sola: è arrivata al pubblico dentro la 1.2.0.

## [1.0.1] - 2026-08-10
### 🧹 Igiene del namespace nel pacchetto installabile
Patch di **sola distribuzione**: il linguaggio, la grammatica e il comportamento del
motore sono **identici alla 1.0.0**. Nessuna storia `.fav` cambia di una virgola.

- **`utils.py` → `favella_utils.py`.** Il wheel installa i moduli del motore in
  `site-packages` come moduli *top-level*, e `utils` è uno dei nomi più affollati
  dell'ecosistema Python. Due conseguenze reali, entrambe verificate:
  - qualunque `import utils` di un altro pacchetto, nello stesso ambiente,
    prendeva silenziosamente il modulo di FAVELLA;
  - `python -m favella` lanciato da una cartella che conteneva un `utils.py`
    dell'autore moriva con un traceback grezzo, perché la cwd vince su
    `site-packages`. Ora quello scenario funziona.

  Il console script `favella1` non era esposto al secondo problema (la cwd non
  entra in `sys.path`), quindi chi usa la CLI installata non ha mai visto il bug.
- Aggiornati di conseguenza `pyproject.toml` (`py-modules`), `favella1.spec`
  (`datas` + `hiddenimports`), l'elenco `_ENGINE_FILES` che `esporta_html` rilegge
  da disco, il sidecar `favella_server.py`, la suite e `index.md`/`PACKAGING.md`.
- Gli altri moduli restano coi nomi italiani di dominio (`strutture`, `gioco`,
  `compilatore`, `collaudo`, `libreria_azioni`): rischio di collisione trascurabile.
  La motivazione è ora scritta accanto a `py-modules` in `pyproject.toml`.

Suite invariata e verde: **681 asserzioni del linguaggio + 43 di collaudo**
(`pytest`: 312). Esportazione HTML e installazione da wheel riprovate a mano.

## [1.0.0] - 2026-06-16
### 🏁 Il linguaggio è completo — versione 1.0
Traguardo. La **1.0.0 non introduce modifiche di grammatica** rispetto alla 0.34.0:
è il rilascio che **dichiara chiuso e definitivo il linguaggio FAVELLA 1**. Un solo
numero di versione per motore, compilatore e specifica; spec di milestone
`documentazione/grammatica-1.0.0.md` (identica alla 0.34.0, con la nota di traguardo).

Cosa c'è dentro la 1.0:
- **Livelli 1–8** della roadmap (stanze, oggetti, regole «Invece di», stati e
  contatori, contenitori/supporti, dialoghi, capacità di trasporto, eventi e demoni).
- **Consolidamento 0.18.0** (regole a due oggetti col `se`, posizione del giocatore,
  testi d'esito, copula plurale, `al massimo`/`non è`, verbi multi-parola, `non(…)`).
- **Asse A «Il mondo vivo» 0.19.0→0.26.0** (pronomi/anafora, ANNULLA/ANCORA/
  trascrizione, varietà nelle descrizioni, buio e luce, movimento degli NPC,
  sinonimi di verbo, verbi intransitivi, inventario iniziale, tick silenziosi).
- **Revisione totale di solidità 0.27.0→0.28.1** (correttezza, robustezza, perf).
- **Piano di completamento**: Cassetto A (0.30.0), **Tema 1** «i contatori si parlano»
  (0.31.0), **Tema 2** «casualità d'autore» (0.32.0), **Tema 4** «il mondo che cambia
  in scena» (0.33.0), **Tema 3** «lo stato che parla allo stato» (0.34.0).
- **Fuori per scelta**: Tema 5a (quantità con plurali) e Tema 5b (template di entità)
  — la semplicità d'autore è una feature; una scorta è già un contatore.

Garanzie della 1.0: grammatica **LALR(1) a zero ambiguità** (guardia Earley
permanente), **suite verde** (681 asserzioni di linguaggio + 43 di collaudo, pytest
312), versioning unificato, una spec e un CHANGELOG per release. Da qui l'evoluzione
è di **ecosistema** (distribuzione, libreria di moduli, galleria di storie), non più
di linguaggio.

### 📦 Ecosistema (2026-06-16): pacchetto PyPI, libreria standard, galleria
Primo passo dell'**ecosistema** annunciato dalla 1.0.0. **Nessuna modifica al
motore** (resta `VERSIONE_MOTORE = 1.0.0`, suite 681+43 verde): solo confezione e
contenuti attorno al linguaggio.

- **Pacchetto installabile (`pip install favella1`).** Aggiunti
  `pyproject.toml` (layout piatto: i moduli del motore restano alla radice e si
  installano insieme — `esporta` li rilegge da lì a runtime — più il package
  `favella1` coi dati), `LICENSE` (**MIT**) e `MANIFEST.in`. La versione del
  pacchetto è derivata automaticamente da `strutture.VERSIONE_MOTORE`. Verificato
  con `python -m build` + `twine check` (wheel e sdist) e con un'installazione
  pulita in venv (CLI completa, **`esporta` incluso**, funzionante).
- **Libreria standard di moduli `Includi`-bili** in `favella1/libreria/`:
  `sinonimi.fav` (sinonimi dei verbi), `proprieta.fav` (coppie di proprietà
  opposte comuni), `verbi.fav` (verbi d'azione pronti). Vocabolario riusabile,
  sicuro da includere per intero (nessun avviso del linter).
- **Galleria di storie** in `favella1/galleria/`: tre avventure brevi, complete e
  **vincibili** col sorgente commentato — «Il Faro Spento», «Il Giardino Murato»,
  «Il Forziere dei Tre Sigilli» — più l'indice `galleria.json`. Ognuna passa il
  `collaudo` statico ed è stata giocata end-to-end fino alla vittoria.
- **Nuovi sottocomandi della CLI** (`favella.py`, lo strato sottile — motore
  intatto): `favella1 libreria [elenca|copia]` e
  `favella1 galleria [elenca|gioca|copia]`.

## [0.34.0] - 2026-06-16
### Tema 3: lo stato che parla allo stato 🔗
Quinta sessione del **piano di completamento del linguaggio**
(`documentazione/espansione-oltre-0.29.md`): il **Tema 3**, l'**indirezione fra
stati**. Fino a ieri uno «stato» si assegnava/confrontava solo contro un valore
**letterale** (`il corteggiato è Anna`); ora può farlo contro il **contenuto di un
altro stato**. Costrutto piccolo e mirato, pesato con prudenza (l'indirezione è
mezzo passo verso le variabili dei linguaggi veri) e tenuto minimo. Richiedente
reale: il tester Pietro («La Talpa», impersonare un personaggio). **Additivo** (le
4 demo e tutte le storie esistenti compilano e si comportano identiche). Modifica di
grammatica → bump **minor**; spec nuova `documentazione/grammatica-0.34.0.md` (§17).

- **Copia stato↔stato** (`ConseguenzaVariabileCopia`): `e adesso il corteggiato
  diventa il preferito.` copia il valore corrente di uno stato in un altro. Forma
  **nuda**, 0-ambigua (nessun `diventa PROPRIETA` compete dopo `diventa`).
- **Confronto stato↔stato** (`CondizioneVariabileUguali`): `se il corteggiato è
  come il preferito: …` (anche `non è come`). Il marcatore **`come`** è obbligatorio:
  senza, `VARIABILE è VARIABILE` collide con `VARIABILE è PROPRIETA` (confronto con
  un letterale) — un nome di stato è anche una parola-valore lecita. `come` separa i
  due casi in modo strutturale → LALR(1) 0-ambiguo (guardia Earley estesa). Si legge
  come italiano corrente («è come il preferito» = ha lo stesso valore).
- **Riservato agli stati; diagnostica gentile.** La forma nuda vale solo fra due
  **stati**: la copia/confronto fra **contatori** usa già il valore fra parentesi
  `[nome]` (Tema 1, più espressivo). Un mismatch stato↔contatore — o l'uso della
  forma nuda fra due contatori — è un errore d'autore localizzato che indirizza alla
  forma corretta. Validazione **differita** (lo stato a destra può essere dichiarato
  dopo). **ANNULLA-safe** (muta `Mondo.variabili`, già nelle istantanee; niente RNG).
- **Tema 5a (quantità/scorte): NO-GO.** Pesato e non realizzato: la «versione ridotta
  sui contatori» non richiede codice (una scorta è già un contatore col Tema 1); la
  versione piena apre plurali/concordanza, fuori dallo spirito di FAVELLA. Resta un
  idioma documentato, non una primitiva. Tema 5b (template): sconsigliato.
- **Demo non retrofittate.** Nessuna delle 4 demo ha due stati simbolici fra cui
  l'indirezione sia naturale (i pretendenti del dating sono entità/contatori):
  forzarla sarebbe contrived e rischierebbe l'additività. Il costrutto è coperto da
  8 test dedicati. (Stessa scelta della 4a in 0.33.0.)
- **Suite:** 681 asserzioni di linguaggio (+15) + 43 di collaudo, pytest 312, LALR(1)
  0-ambiguo. Le 4 demo restano vincibili/perdibili end-to-end identiche.

## [0.33.0] - 2026-06-16
### Tema 4: il mondo che cambia in scena 🌒
Quarta sessione del **piano di completamento del linguaggio**
(`documentazione/espansione-oltre-0.29.md`): il **Tema 4**, due «non si può» dal
lato della *messa in scena*, indipendenti e a riuso alto. **Additivo** (le 4 demo
e tutte le storie esistenti compilano e si comportano identiche). Modifica di
grammatica → bump **minor**; spec nuova `documentazione/grammatica-0.33.0.md`.

- **4a — buio commutabile.** Una conseguenza nuova (`ConseguenzaBuioStanza`):
  `e adesso la radura diventa buia.` spegne la luce di una stanza e
  `… diventa illuminata.` (o `chiara`) la riaccende. Fino a ieri il buio di stanza
  (`è buia`) era **statico** — solo all'avvio; ora il ciclo giorno/notte può calare
  il buio in scena. La proprietà è classificata per **radice** riusando il folding
  di concordanza (`bui-` → buio; `illuminat-`/`chiar-` → luce). **ANNULLA-safe**
  senza RNG (è stato del mondo). Diagnostica gentile: cambiare il buio a un oggetto,
  o con una proprietà non di luce, è un errore localizzato.
- **4b — battuta di nodo condizionale.** La regola della battuta guadagna una
  clausola `se` opzionale, per parità con le descrizioni:
  `Anna al nodo "x" dice "Ciao." se il doppiogioco è palese.` convive con la battuta
  incondizionata (fallback). Le varianti si **accumulano** e a render-time vince la
  prima la cui condizione è vera — riuso diretto del meccanismo «prima vera vince»
  delle descrizioni.
- **4c — creazione di oggetti: pesata e rimandata.** Creare un oggetto *non
  dichiarato* sfida il terminale chiuso `ENTITA`; il pattern «dichiara nel nulla e
  rivela» resta sufficiente. Non entra in 0.33.0 (annotato in
  `debiti-motore-da-integrare`).
- **Grammatica LALR(1) 0-ambigua.** 4a: dopo `ENTITA` il lookahead `"diventa"` è
  disgiunto da `_copula`/`"va"`/`"cambia"`, ed `ENTITA` è disgiunto da `VARIABILE`
  (niente collisione con `VARIABILE "diventa" …`). 4b: dopo il 2° testo il lookahead
  `"se"` vs `"."` è disgiunto. **Nessun** terminale o parola riservata nuovi. Guardia
  anti-ambiguità estesa a entrambi.
- **Demo.** Il saluto di Anna in `cuori-al-caffe.fav` ora si **scalda** quando
  l'affinità è alta (battuta condizionale 4b): risolve l'attrito annotato nel demo.
  Il 4a (buio commutabile) non è stato retrofittato nelle demo: la notte
  *all'aperto* del survival non è buio pesto (stelle + uscite visibili), e
  sostituirla regredirebbe le descrizioni notturne d'autore — il costrutto è
  comunque pienamente coperto dai test.
- **Test.** +10 test (4a: spegne/riaccende/sinonimo-chiara/ANNULLA/2 diagnostiche;
  4b: prima-vera-vince/runtime/segnaposto/retro-compatibilità). Suite **666
  linguaggio + 43 collaudo** (pytest **304**), LALR(1) 0-ambiguo.

---

## [0.32.0] - 2026-06-16
### Tema 2 (resto): casualità d'autore non-numerica 🎲
Terza sessione del **piano di completamento del linguaggio**
(`documentazione/espansione-oltre-0.29.md`): il **resto del Tema 2**. L'estrazione
*numerica* (`un numero fra A e B`) era già entrata in 0.31.0; ora arrivano i due
costrutti casuali **non numerici**. Entrambi riusano `Mondo.rng` — il generatore
**seedato** e **ANNULLA-safe** già usato da A2/A5 e dall'estrazione numerica — quindi
le partite restano riproducibili e disfare un turno riavvolge anche il caso.
**Additivo** (le 4 demo e tutte le storie esistenti compilano e si comportano
identiche). Modifica di grammatica → bump **minor**; spec nuova
`documentazione/grammatica-0.32.0.md`.

- **2b — scelta casuale fra valori di stato.** Una conseguenza nuova
  (`ConseguenzaSceltaStato`): `e adesso il meteo diventa uno fra sereno, pioggia,
  nebbia.` assegna allo «stato» un valore *simbolico* pescato a caso dall'elenco.
  È la casualità simbolica, distinta dall'estrazione numerica (i valori sono
  parole-stato, non interi). Con un solo valore la scelta è deterministica.
- **2c — condizione probabilistica.** Un atomo-condizione nuovo
  (`CondizioneProbabilita`): `Ogni turno se càpita (1 su 4): …` è vero con
  probabilità N/M (`M su M` sempre, `0 su M` mai). È l'unico `cond_base` senza un
  operando a sinistra (keyword dedicata `càpita`); componibile con
  `e`/`oppure`/`non` e usabile in regole, demoni, opzioni e descrizioni.
- **Grammatica LALR(1) 0-ambigua.** 2b condivide il prefisso `VARIABILE "diventa"`
  con `cons_contatore_set` ma se ne stacca al token dopo (`"uno"` vs
  `{NUMERO,"[","un"}` dell'operando; `uno ≠ un`). 2c parte da `càpita`, disgiunto
  da ogni altro FIRST di `cond_base`. Guardia anti-ambiguità estesa a entrambi.
  Riservata aggiunta: **`càpita`**.
- **Diagnostica e IDE.** Uno stato assegnato *solo* via `diventa uno fra …` non è
  più segnalato «dichiarato ma mai usato». Serializzazione JSON: `{op:"pick",…}`
  (scelta) e `{op:"chance",num,den}` (probabilità).
- **Demo.** La guida `notte-di-gara.fav` ora ha un **meteo davvero imprevedibile**
  (era sceneggiato su turni fissi): risolto l'attrito **D1** del suo stress-test.
- **Test.** +11 test (2b: pesca/riproducibilità/ANNULLA/valore-singolo/non-collisione/
  lint; 2c: frequenza/estremi/ANNULLA/in-regola/serializzazione). Suite **642
  linguaggio + 43 collaudo**, LALR(1) 0-ambiguo.

---

## [0.31.0] - 2026-06-16
### Tema 1: i contatori si parlano (operando-quantità + confronti) 🔢
Seconda sessione del **piano di completamento del linguaggio**
(`documentazione/espansione-oltre-0.29.md`): il **Tema 1**, il limite strutturale
n°1 emerso in TUTTE e quattro le demo di stress-test. Fino a ieri un contatore era
una **cella isolata** — aritmetica e confronti solo contro **costanti letterali**,
mai fra celle. Ora i contatori si parlano. **Additivo** (le 4 demo e tutte le
storie esistenti compilano e si comportano identiche; i numeri letterali restano
nudi e invariati). Modifica di grammatica → bump **minor**; spec nuova
`documentazione/grammatica-0.31.0.md`.

- **Operando-quantità.** Un solo concetto nuovo, ciò che produce un intero al
  momento dell'uso, in tre forme: un **NUMERO** letterale (`di 3`, storico), il
  **valore di un contatore** fra parentesi quadre (`di [forza]` — come
  l'interpolazione `[nome]` dei testi: `[x]` = «il valore corrente di x»), e
  un'**estrazione casuale** (`un numero fra 2 e 6`). Le quadre marcano il «valore
  dinamico»: il letterale resta nudo, il riferimento è fra parentesi.
- **Tema 1a — contatore come quantità.** `aumenta/diminuisci X di [Y]` e
  `X diventa [Y]`: il danno scala con una statistica, il consumo con la velocità,
  l'affinità con un'altra affinità. `diminuisci la vita del lich di [forza].`
- **Tema 1b — confronto grandezza↔grandezza.** I sei confronti (`è N`, `non è N`,
  `almeno`, `più di`, `meno di`, `al massimo`) accettano ora un `[contatore]` come
  termine destro: `se la vita del troll è meno di [la mia vita]: …`. Il confronto è
  **dinamico** (risolto a ogni valutazione): abilita le soglie *relative* (gelosie,
  difficoltà mobile) prima possibili solo con batterie di demoni.
- **Casualità d'autore (accorpata).** `il dado diventa un numero fra 1 e 6.`,
  `diminuisci la vita di un numero fra 2 e 6.`. Riusa l'RNG **seedato** del mondo
  (`Mondo.rng`, infrastruttura già esistente per A2/A5): le partite restano
  **riproducibili** e **ANNULLA riavvolge** anche l'estrazione. Solo l'estrazione
  numerica entra ora (è un operando-quantità della stessa famiglia); `diventa uno
  fra X, Y, Z` e `càpita (1 su N)` restano per una sessione futura.
- **Grammatica LALR(1) 0-ambigua.** Le tre forme partono da token disgiunti
  (`NUMERO | "[" | "un"`): `è più di 3` e `è più di [forza]` convivono con un solo
  token di lookahead. Le quadre `[` `]`, prima viste solo dentro le stringhe,
  diventano token letterali che non collidono con nulla. Guardia anti-ambiguità del
  corpus estesa a tutti i nuovi costrutti.
- **Diagnostica e IDE.** Un contatore citato **solo** come operando non è più un
  falso «dichiarato ma mai usato». Il serializzatore JSON dell'IDE espone il
  letterale come int (retrocompatibile) e le forme dinamiche come
  `{kind:"var",…}` / `{kind:"rand",…}`.
- **Scartato — 1c «valore successivo».** Il cambio di marcia (`sali di una
  marcia`) avrebbe richiesto un concetto di «scala ordinata»: le N regole esplicite
  restano più leggibili. Non fatto, per il principio «la semplicità è una feature».
- **Prova sul campo.** Una porzione della demo GDR (`esempi/demo/ruolo/`) è stata
  riscritta idiomatica col nuovo costrutto al posto del workaround a soglie.
- 9 nuovi test di regressione (linguaggio), guardia anti-ambiguità estesa. Suite:
  **623 + 43 di collaudo**, tutta verde (pytest e runner nativo).

## [0.30.0] - 2026-06-16
### Cassetto A: robustezza, diagnostica e due piccole simmetrie 🧰
Prima sessione del **piano di completamento del linguaggio** (`documentazione/espansione-oltre-0.29.md`):
quattro rifiniture a basso rischio, **additive** (le 4 demo di stress-test e tutte
le storie esistenti compilano e si comportano identiche). Una sola modifica di
grammatica (A3) → bump **minor**; spec nuova `documentazione/grammatica-0.30.0.md`.

- **A1 — Diagnostica dei nomi non validi.** Un carattere come `/` in un nome di
  entità/stato/contatore chiudeva in anticipo il letterale regex del terminale
  generato per-file, facendo fallire la costruzione del parser con un
  `GrammarError` interno e incomprensibile (riprodotto da un tester reale). Ora la
  Passata 1 (`valida_nomi_dichiarati`) lo intercetta **prima** del parser con un
  errore d'autore **localizzato** (riga, colonna, carattere) e codice
  `nome-non-valido`. Alfabeto ammesso nei nomi: lettere (anche accentate), cifre,
  spazi e l'apostrofo — lo stesso del terminale `WORD`.
- **A3 — `dire` opzionale nelle regole.** Per simmetria con i «tick silenziosi»
  di eventi e demoni (A9), una regola che muta solo lo stato può ora **omettere il
  testo**: `Invece di riposa: aumenta la forza.`. `def_regola` riusa lo stesso
  inline `_esito_temporale` di eventi/demoni; a runtime una regola con risposta
  vuota **non** stampa una riga vuota. **LALR(1) 0-ambiguo** (guardia anti-ambiguità
  del corpus estesa al nuovo costrutto).
- **A4 — Idioma di direzione.** `"sinistra" è come est.` non funziona: `è come`
  rimappa **solo i verbi**. Si mantiene l'idioma esistente — più pulito —
  `Sinistra e destra sono direzioni opposte.`, e si **migliora l'avviso**: quando
  il bersaglio di `è come` è una direzione, il warning lo dice e indica l'idioma
  corretto, invece del generico «non è un verbo noto».
- **A2 — Punto dentro le virgolette: RIMANDATO.** Indagine svolta: una diagnostica
  proattiva in Passata 1 non è perseguibile senza falsi positivi (la continuazione
  legittima `dire "X."` a capo seguita da `e adesso …` è indistinguibile dall'errore
  senza il parser, che la Passata 1 deliberatamente non è). La regola d'autore «il
  punto va fuori dalle virgolette» resta nel manuale. Decisione documentata nella spec.
- **Test.** Suite **601** asserzioni di linguaggio (era 585) + **43** collaudo, tutte
  verdi (pytest e runner nativo). Versioni allineate a **0.30.0**; puntatore
  anti-drift della spec aggiornato.

---

## [0.29.1] - 2026-06-16
### Robustezza: niente più crash sui caratteri fuori da Windows-1252 🛡️
Patch di **sola robustezza runtime**: la grammatica è **invariata** (la spec EBNF
resta valida), nessun cambio di semantica delle storie. Emersa da uno
**stress-test di genere a tappeto** (quattro demo di generi non nativi — guida,
sopravvivenza, dating, GDR — in `esempi/demo/`; vedi `documentazione/espansione-oltre-0.29.md`).

- **Fix del crash cp1252.** Un carattere non rappresentabile in Windows-1252
  (es. `★`, `─`, frecce, emoji) **dentro un testo mostrato al giocatore** faceva
  terminare il gioco con un `UnicodeEncodeError` fatale sulla console Windows —
  la logica era corretta, a cadere era solo la stampa. Ora la console viene
  riconfigurata a UTF-8 con `errors="replace"`: il carattere degrada invece di
  far crashare la partita. (I caratteri nei **commenti** `#` erano e restano
  innocui: non vengono mai stampati.)
- **Fonte unica.** Nuova `utils.assicura_console_utf8()`, condivisa dalla CLI
  `favella1` (`favella.py`) e dall'avvio del ciclo interattivo (`gioco.py::gioca`),
  così il fix copre **ogni** modo di lanciare una storia (`python gioco.py`
  incluso, che prima non riconfigurava nulla). Idempotente.
- **Bug della trascrizione.** Avviare/chiudere la `TRASCRIZIONE` ripristinava
  `sys.__stdout__` (il flusso grezzo cp1252), **annullando** la riconfigurazione
  e facendo riaffiorare il crash. Ora si torna al flusso console già riconfigurato.
- **Test.** Aggiunta una guardia di regressione deterministica (finta console
  cp1252) in `test_linguaggio.py`. Suite **585** asserzioni di linguaggio (era
  582) + 43 collaudo, tutte verdi. Versioni allineate a **0.29.1**.

---

## [Manuale] - 2026-06-14
### Rifinitura editoriale per la stampa (Amazon KDP) 📖
Lavoro **solo sul manuale** (`documentazione/manuale/`): nessun cambio al motore né
alla grammatica, suite invariate (**582** linguaggio + **43** collaudo). Gli esempi
`.fav` restano byte-corretti. Manuale allineato al motore **v0.29.0**.

- **Seconda edizione.** Etichetta «Seconda edizione · 2026» uniforme su copertina,
  frontespizio e colophon (prima l'edizione era indicata solo nel frontespizio).
  «Edizione» e «versione del motore» tenute distinte (lockstep su v0.29.0).
- **Doppia dedica.** Accanto a Bonaventura Di Bello, una dedica a **Pietro Bernasconi**,
  i cui stress-test di genere hanno ispirato le primitive A7–A9. Due strofe nella stessa
  pagina, separate da un filetto di marca.
- **Crismi tipografici di stampa.** Trim portato al formato **standard KDP 6,69×9,61″**
  (169,93×244,09 mm; prima 170×240, non standard). Capitoli che aprono su **pagina
  dispari** (recto, `pagebreak(to: "odd")`). Margine di cucitura interno 23 mm, ben
  oltre il minimo KDP. Interno **84 pagine**, 0 warning.
- **Doppia tiratura da sorgente unica.** `manuale.pdf` (digitale, con copertina navy a
  pagina intera) e `manuale-interno-kdp.pdf` (interno di stampa, senza copertina —
  `typst compile --input kdp=1`).
- **Copertina KDP integrale** (`copertina-kdp.typ` → `copertina-kdp.pdf`): wrap
  fronte-retro **351,0×250,4 mm** con bleed 3,175 mm e dorso 4,80 mm (84 pp., carta
  bianca). Quarta di copertina, marchio, area riservata al codice a barre/ISBN (KDP).
  Dorso in navy pieno senza testo (sotto 100 pp. KDP non ammette testo sul dorso).
- **Revisione linguistica integrale** dei 20 capitoli (prosa-italiana + humanizer): la
  prosa era già di livello, corretti i refusi reali rimasti (`servono`→`valgono`,
  `dà`→`dài`, `la dita`→`il dito`); nessun pattern LLM da rimuovere.

---

## [0.29.0] - 2026-06-14
### Distribuzione multipiattaforma — installer + CLI unica + playground offline 📦
Prima release **distribuibile**: un autore (anche non tecnico) installa FAVELLA e la
usa **senza clonare il repo né installare Python**. **Nessun cambio al motore**: la
grammatica resta `grammatica-0.28.0.md`, le suite invariate (**582** linguaggio + **43**
collaudo, tutte verdi). Tutto il nuovo codice è additivo e fuori dal motore.

- **Entry-point unico `favella1`** (`favella.py`): strato sottile (argparse) sopra i
  moduli esistenti, con sottocomandi `gioca` / `compila` / `collaudo` / `playground` /
  `esporta` / `versione` (alias inglesi: `play`/`check`/`test`/`export`/`version`).
  Console riconfigurata a UTF-8 per sicurezza sulle console legacy.
- **Playground locale offline** (`favella_playground.py`): `favella1 playground` avvia
  un mini-server (sola libreria standard, nessuna dipendenza nuova) su `127.0.0.1` e
  apre un editor + terminale nel browser, collegato al **motore nativo** — completamente
  offline, con la diagnostica reale del compilatore. (Diverso da `esporta`, che usa
  Pyodide e richiede la rete.)
- **Freeze PyInstaller** (`favella1.spec`, build *one-dir*): `--collect-all lark`, i 5
  moduli del motore inclusi anche come sorgente (servono a `esporta` via `sys._MEIPASS`),
  demo ufficiali nel bundle, icona di marca.
- **CI multipiattaforma** (`.github/workflows/release.yml`): build matrix
  Windows/macOS/Linux con PyInstaller; impacchettamento per-OS in **installer NSIS**
  (`.exe`), **`.dmg`** (Apple Silicon) e **AppImage**; smoke su ogni bundle; al push di
  un tag `v*` pubblica una **GitHub Release** con i tre installer. La suite del motore
  gira in CI e blocca eventuali regressioni.
- **Doc**: `PACKAGING.md` (architettura del pacchetto + procedura di rilascio
  tag→Release); `packaging/` con script NSIS e file AppImage.
- Versioni in lockstep su **0.29.0** (`VERSIONE_MOTORE` fonte di verità). La firma del
  codice è assente per ora: al primo avvio Gatekeeper/SmartScreen mostrano un avviso atteso.
- **Manuale tipografico aggiornato a 0.29.0** (Typst, da 17 a **20 capitoli**, 72 pp.):
  copre tutta l'evoluzione dalla v0.18.0 a oggi. Tre capitoli nuovi — «Installare e
  avviare FAVELLA» (installer/CLI/playground), «Buio e luce» (`è buia`/`illumina`),
  «I comandi del giocatore» (pronomi/anafora, ANNULLA/ANCORA/TRASCRIZIONE) — e inserti
  nei capitoli esistenti: descrizioni a varietà (`è una di`/`è in sequenza`), inventario
  iniziale (`Il giocatore ha …`), copula plurale su stati/contatori (`Le vite sono un
  contatore`/`partono da`), verbi intransitivi (`comando senza oggetto`) e sinonimi di
  verbo (`… è come prendi`), tick silenziosi, movimento NPC (`va`/`cambia stanza`),
  aggettivi con prefisso-preposizione (`è incisa`). Riepilogo e parole riservate estesi.

---

## [0.28.1] - 2026-06-14
### Revisione totale del linguaggio — Lotto 3 (performance, documentazione, pulizia) 🧹
Patch di chiusura della revisione: nessun cambio di grammatica (la spec EBNF resta
`grammatica-0.28.0.md`), nessuna nuova feature. Suite invariate (**582** linguaggio
+ **43** collaudo).

- **Perf — cache dei parser LALR.** Costruire la tabella LALR costa ~40 ms;
  `costruisci_parser` ora riusa i parser già costruiti, indicizzati per
  (grammatica, propagate_positions). Una ricostruzione identica passa da ~44 ms a
  ~0,1 ms (utile a CLI e IDE che rianalizzano lo stesso file più volte). Sicuro: un
  parser Lark è riusabile e senza stato fra le `.parse()`; un `GrammarError` non
  viene cachato (la guardia anti-ambiguità resta valida).
- **Dedup `guarda` / ingresso in stanza.** `guarda_logica_default` ora delega a
  `gioco.mostra_stanza` (fonte unica): prima ne duplicava la logica ma **ometteva
  le uscite**; ora `guarda` mostra anche le uscite, coerente con l'ingresso.
- **cp1252-safety.** Sostituito l'unico `…` (U+2026) in un `print` di runtime
  (l'aiuto) con `...`: non più a rischio `UnicodeEncodeError` su console Windows
  legacy.
- **README allineato a 0.28.1** (stato, tabella versioni, conteggi test, roadmap;
  era fermo a v0.18.0). **Commenti datati ripuliti**: «PARSING v0.2», conteggi-test
  fissi nei commenti del compilatore, riferimenti al «robot dinamico B1.2 — sessione
  successiva» (accantonato) in `collaudo.py` e banner di stato in
  `documentazione/progettazione-collaudo.md`.

---

## [0.28.0] - 2026-06-14
### Revisione totale del linguaggio — Lotto 2 (robustezza) 🧱
Secondo lotto della revisione di solidità. Una sola modifica di grammatica (D) +
due rafforzamenti del runtime + rinforzo della rete di test. Tutto verificato
eseguendo il motore; nessuna regressione (la suite collaudo ha intercettato in
corsa una regressione su `nello`, poi corretta — vedi sotto).

- **D — Aggettivi-proprietà che iniziano con una preposizione.** `La lapide è
  incisa.` veniva rifiutato con un errore fuorviante («entità sconosciuta «cisa»»)
  perché il lexer staccava `in` (PREP_LUOGO) dall'inizio dell'aggettivo. Ora
  **`PREP_LUOGO` è una regex con confine destro** (`(?![a-zA-ZÀ-ÿ0-9'])`) sulle
  forme semplici; le forme con apostrofo (`nell'`/`sull'`) ne sono esenti. Poiché
  `nel` non si scompone più in `nel`+`lo`, l'insieme articolato è ora elencato per
  intero (`nello`, `nei`, …). `è incisa`/`sulfurea`/`insanguinata`/`informe` ora
  compilano; le posizioni (`in cella`, `nell'atrio`, `nello scriptorium`, `sullo
  scaffale`) restano invariate. **Regressione intercettata dal collaudatore**: la
  prima versione del confine rompeva `è nello scriptorium` (demo «Il Relitto») →
  corretta completando l'insieme articolato.
- **E — Turno atomico.** Un'eccezione a metà di una conseguenza veniva inghiottita
  e il turno avanzava su uno stato mutato a metà (con tanto di istantanea ANNULLA).
  Ora l'eccezione risale a `elabora_comando`, che **ripristina l'istantanea
  pre-turno** (rollback) e tratta il turno come no-op: niente stato incoerente,
  niente avanzamento di turno/eventi/demoni, niente passo di ANNULLA spurio.
- **D-dialogo — Conversazione annullabile come unità.** Le conseguenze `e adesso …`
  nelle opzioni di dialogo mutavano il mondo ma non erano annullabili (l'ingresso in
  dialogo scartava l'istantanea). Ora l'istantanea pre-dialogo è messa da parte
  all'ingresso (`Mondo._snap_dialogo`) e registrata all'uscita: **un solo ANNULLA
  riporta a prima di `parla con …`**, con tutte le conseguenze delle scelte.
- **G — Rete di test rinforzata.** (1) L'anti-drift della spec EBNF ora verifica che
  ogni regola sia **DEFINITA nei blocchi ```ebnf** della spec, non solo citata in
  prosa (prima era un match per sottostringa sull'intero file). (2) Il collaudatore
  ha ora test dedicati per la **vittoria via evento** (`Al turno N: … vinci`) e
  **via demone** (`Quando … vinci`), rami prima coperti solo dalle demo.
- **Test**: linguaggio **+28 asserzioni** (D, E, D-dialogo, anti-drift più forte) →
  **582** (era 549 a inizio revisione); collaudo **+10** → **43** (era 33). Demo
  `vincibile-staticamente`. Spec EBNF **`grammatica-0.28.0.md`** (§13); puntatore
  `_SPEC_EBNF` 0.27.0 → 0.28.0. Versioni allineate a **0.28.0**.

---

## [0.27.0] - 2026-06-14
### Revisione totale del linguaggio — Lotto 1 (correttezza) 🛡️
Sessione di **revisione di solidità** prima del manuale (caccia a difetti/debiti, non
nuove feature). Quattro correzioni di correttezza, ciascuna verificata eseguendo il
motore e coperta da un test dedicato. Nessuna regressione.

- **A — Copula plurale `sono` su stati e contatori.** Prima `Le vite sono un
  contatore.` / `Le luci sono uno stato.` venivano **rifiutati** (scanner e
  grammatica accettavano solo `è`), benché i nomi di stato/contatore siano spesso
  plurali (`le vite`, `i punti`, `le munizioni`) — un'asimmetria con stanze/oggetti,
  che la copula plurale la accettano dalla 0.18.0. Ora `def_stato`,
  `def_stato_valore` e `def_contatore` usano `_copula`; il valore iniziale accetta
  `partono` oltre a `parte` (`Le vite partono da 3.`). Aggiornati i due `_RE_DEF_*`
  dello scanner. **Unica modifica di grammatica**; LALR(1) 0-ambiguo (VARIABILE
  resta disgiunto da ENTITA). Riservata aggiunta: `partono`.
- **B — `accesa`↔`spenta` opposte di default.** Il motore le trattava già come
  coppia per la luce (`c_e_luce`/fonte di luce, confronto per radice), ma senza la
  coppia precaricata in `Mondo.opposti` una conseguenza `e adesso la torcia è
  spenta` lasciava l'oggetto **sia `accesa` sia `spenta`** → `se la torcia è accesa`
  restava vera a luce spenta. Precaricata accanto ad `aperta↔chiusa`.
- **C — `lascia` bloccato al buio.** Al buio `prendi`/`metti`/`esamina` erano
  bloccati ma `lascia` no (asimmetria fra canali). Ora `lascia_logica_default`
  rispetta `c_e_luce()`; una fonte di luce accesa in mano rende comunque la stanza
  illuminata, quindi posarla per fare luce resta possibile.
- **M4 — Iniziale maiuscola senza rovinare i nomi propri.** `str.capitalize()`
  minuscolava il resto del nome (`La Guardia Reale` → `La guardia reale`) in
  intestazioni di stanza, nomi NPC, uscite e annunci di movimento. Nuovo helper
  `utils.prima_maiuscola` (maiuscola solo sull'iniziale); sostituite tutte e 7 le
  occorrenze di `.capitalize()` su `nome_visualizzato`.
- **Test**: **+13 asserzioni** (5 test nuovi: copula plurale stati/contatori,
  `partono`, opposte accesa/spenta, `lascia` al buio, `prima_maiuscola`); corpus
  della guardia anti-ambiguità esteso con le forme plurali. Suite del linguaggio a
  **562** (era 549); collaudatore invariato a **33**; demo `vincibile-staticamente`.
  Spec EBNF **`grammatica-0.27.0.md`** (§10); puntatore `_SPEC_EBNF` 0.26.0 → 0.27.0.
  Versioni allineate a **0.27.0** (incluso l'header di `libreria_azioni.py`, rimasto
  indietro a 0.24.0).

> **Nota.** Questa release apre la revisione totale post-Asse-A. I lotti successivi
> (robustezza del turno atomico, aggettivi con prefisso-preposizione `è incisa`,
> rete di test/anti-drift, README a v0.27.0, performance) sono in valutazione con
> l'autore.

---

## [0.26.0] - 2026-06-14
### Sinonimi di verbo (Asse A — A6) 🗣️
Sesta e ultima voce dell'**Asse A** di `progettazione-oltre-0.18.md`: con questa il
linguaggio chiude il gruppo «Il mondo vivo» (A4+A5+A6).

- **Sinonimo di verbo**: `"ghermisci" è come prendi.` (`def_sinonimo`,
  `TESTO_QUOTATO "è" "come" VERBO "."`) — rimappa una parola-nuova (quotata, come
  i verbi custom e gli alias) a un **verbo di libreria**. A differenza di un verbo
  personalizzato (che richiede una regola `Invece di` per ogni oggetto), il
  sinonimo eredita tutto il comportamento del bersaglio: il parser dei comandi lo
  **riscrive nel canonico** prima di ogni trattamento, così funzionano regole
  `Invece di prendi …`, anafora e logica di default.
- **Modello**: `Mondo.sinonimi_verbo` (parola → verbo canonico). Serve l'input del
  giocatore; nelle regole d'autore vale il canonico (come per gli alias di oggetto).
  Il bersaglio dev'essere un verbo noto (`VERBI_VALIDI`): altrimenti il sinonimo è
  morto e si emette un **warning non bloccante** (e non viene registrato).
- **LALR(1) 0-ambiguo**: `def_sinonimo` è distinta da `def_verbo` sul lookahead
  `come` vs `un` (dopo `"…" è`). Riservata aggiunta: `come`.
- **Test**: **+12 asserzioni** (6 test: registrazione, comportamento identico al
  verbo bersaglio, attivazione delle regole del canonico, coesistenza col verbo
  originale, warning su bersaglio ignoto, più sinonimi). Suite del linguaggio a
  **549** (era 537); collaudatore invariato a **33**; demo `vincibile-staticamente`.
  Spec EBNF **`grammatica-0.26.0.md`** (§12); puntatore `_SPEC_EBNF` 0.25.0 → 0.26.0.
  Versioni allineate a **0.26.0**.

> **Asse A completato.** Con A6 il linguaggio FAVELLA chiude l'Asse A di
> `progettazione-oltre-0.18.md` (A1–A9). Prossimo passo della roadmap: il
> **manuale completo** rigenerato sul linguaggio finale.

---

## [0.25.0] - 2026-06-14
### Movimento degli NPC (Asse A — A5) 🚶
Quinta voce dell'**Asse A** di `progettazione-oltre-0.18.md`. I personaggi erano
statici: il mondo sembrava un museo. I demoni (Livello 8) fornivano già il
*quando*; mancava la conseguenza di *movimento*.

- **Due conseguenze nuove** (classe `ConseguenzaMovimentoPNG`), usabili in regole,
  eventi, demoni e opzioni di dialogo:
  - **Deterministica**: `la guardia va nel corridoio` (`cons_png_va`,
    `ENTITA "va" PREP_LUOGO ENTITA`) — destinazione fissa, validata come stanza
    esistente a compile-time.
  - **Casuale**: `il gatto cambia stanza` (`cons_png_cambia`,
    `ENTITA "cambia" "stanza"`) — una stanza **adiacente** a caso fra le uscite,
    pescata da `mondo.rng` (riproducibile e ANNULLA-safe, come le varianti A2).
    Senza uscite, l'NPC resta dov'è.
- **Annunci**: se la mossa coinvolge la stanza del giocatore, il motore lo segnala
  — uscita «La guardia se ne va verso nord.» (con la direzione se la destinazione
  è adiacente) / ingresso «Il gatto arriva.». Le conseguenze restano **pure**:
  accodano in `Mondo.annunci`, e il loop di gioco (`_stampa_annunci`) svuota la
  coda dopo ogni blocco di conseguenze (eventi/demoni a fine turno, regole del
  giocatore, scelte di dialogo). `annunci` è stato di sessione (escluso da ANNULLA).
- **Scelta di design LALR-safe**: la forma casuale **non** usa `va in una stanza
  adiacente` (collide col lessico su `PREP_LUOGO` `in`, romperebbe l'invariante
  0-conflitti); `cambia stanza` è l'equivalente naturale e privo di collisioni.
  Riservate aggiunte: `va`, `cambia`. **LALR(1) 0-ambiguo** (dopo ENTITA il
  lookahead `va`/`cambia` vs `_copula`).
- **Linter**: `_lint_oggetti_orfani` riconosce un NPC introdotto da un movimento
  deterministico (niente falso «mai collocato»).
- **Test**: **+17 asserzioni** (10 test: parsing delle due forme, movimento
  deterministico e casuale-riproducibile, annunci di uscita/ingresso, nessun
  annuncio fuori scena, movimento via evento e via regola del giocatore, no-op
  senza uscite, destinazione non-stanza = errore). Suite del linguaggio a **537**
  (era 520); collaudatore invariato a **33**; le demo restano `vincibile-
  staticamente`. Spec EBNF **`grammatica-0.25.0.md`** (§11); puntatore `_SPEC_EBNF`
  0.24.0 → 0.25.0. Versioni allineate a **0.25.0**.

---

## [0.24.0] - 2026-06-14
### Buio e luce come primitiva (Asse A — A4) 🔦
Quarta voce dell'**Asse A** di `progettazione-oltre-0.18.md` (la prima del gruppo
«Il mondo vivo»). Il pattern «stanza buia finché non hai una luce», universale
nell'interactive fiction, diventa una primitiva del motore invece di un esercizio
di regole.

- **Stanza al buio**: `La cantina è buia.` — `buia` è una **proprietà speciale**
  della stanza (come `prendibile`), riconosciuta nel transformer per **radice**
  (`bui-` → buia/buio/buie), che imposta `Stanza.buia`. **Nessuna nuova regola di
  grammatica** per questa forma.
- **Fonte di luce**: `La torcia illumina.` — nuova regola di capacità
  **`def_illumina`** (`ENTITA "illumina" "."`), additiva e order-independent
  (crea-su-riferimento), che imposta `Oggetto.illumina`. Riservate aggiunte:
  `buia`, `buio`, `illumina`.
- **Visibilità centralizzata**: `Mondo.c_e_luce()` — vero se la stanza non è buia
  **oppure** è raggiungibile una fonte `illumina` **accesa** (`illumina` e non
  «spenta», folding per radice `spent-`: l'interazione con le opposte accesa/spenta
  è automatica; una torcia senza stato illumina sempre). Riusa
  `oggetti_raggiungibili()`: una fonte in un **contenitore chiuso** non illumina;
  una in mano o che brilla a terra sì.
- **Runtime**: in una stanza buia senza luce, `guarda`/`mostra_stanza` stampano
  «È buio pesto.» (niente descrizione/oggetti/uscite) ed `esamina`/`prendi`/`metti`
  rispondono «È troppo buio per vederci.». Le **uscite restano percorribili** (si
  cammina alla cieca). Le regole d'autore (`Invece di esamina X`) mantengono la
  precedenza sulla logica di default: si può rendere qualcosa percepibile al buio.
- **LALR(1) 0-ambiguo** per costruzione (`def_illumina` distinta dopo ENTITA sul
  lookahead `illumina`). Spec EBNF aggiornata: **`grammatica-0.24.0.md`** (§10);
  puntatore test `_SPEC_EBNF` da 0.22.0 → 0.24.0.
- **Test**: **+28 asserzioni** (15 test dedicati: buio blocca esamina/prendi,
  luce in mano / a terra rischiara, spenta non illumina, contenitore chiuso vs
  aperto, demone che spegne la luce, uscite percorribili, regola d'autore
  prioritaria, concordanza `buio`/`buia`, order-independence). Suite del linguaggio
  a **520** (era 492); collaudatore invariato a **33**; le demo restano
  `vincibile-staticamente`. Versioni allineate a **0.24.0** (header core, suite,
  `Mondo.__str__`, sidecar `VERSIONE_MOTORE`).

---

## [0.23.0] - 2026-06-13
### Il collaudatore automatico di storie — `collaudo.py` (B1.1) 🤖
Prima voce dell'**Asse B** di `progettazione-oltre-0.18.md`: «il differenziatore».
Verificare che una storia sia **vincibile** e che il contenuto sia
**raggiungibile** senza playthrough manuali. Questa release implementa il
**Livello 1 — analisi statica** (la «catena della vittoria»); il robot dinamico
(BFS sullo spazio degli stati) è la fase B1.2, successiva. Spec completa in
`documentazione/progettazione-collaudo.md`.

- **Nuovo modulo `collaudo.py`**, *consumatore* del Mondo compilato: **non tocca
  la grammatica né il loop di gioco** (la grammatica resta `grammatica-0.22.0.md`).
  - `analizza_vincibilita(mondo)` → report **strutturato (dict)** riusabile dal
    sidecar/IDE; `rendi_report_testuale(report)` → resa leggibile per la CLI.
  - CLI: `python collaudo.py storia.fav`.
- **Catena della vittoria (a ritroso)**: raccoglie ogni conseguenza «vinci»
  (in regole, eventi, demoni, opzioni di dialogo) e risale i prerequisiti fino
  allo stato iniziale, scomponendo le condizioni in atomi (possesso, proprietà,
  stato, contatore, posizione) e trovando, per ciascuno, **quale conseguenza —
  o quale azione standard (`prendi`) o movimento (`collega`) — lo rende vero**.
  Esito: `vincibile-staticamente` / `ostruzione-possibile` / `nessuna-vittoria`.
- **Diagnostica**: riusa il **linter del compilatore** (`analisi_statica`) per
  stanze isolate, oggetti orfani, regole morte e stati/contatori inutilizzati —
  niente reinvenzione; aggiunge le **regole potenzialmente irraggiungibili**
  (condizione mai soddisfacibile), controllo distinto dal «regola morta».
- **Limite onesto dichiarato nel report**: l'analisi dà condizioni *necessarie*
  ed *euristiche* (le strutture e/oppure/non sono appiattite, l'aritmetica dei
  contatori è approssimata), **non una prova** di vincibilità: quella spetta al
  robot della fase B1.2.
- **Test**: nuova suite **`test_collaudo.py`** (33 asserzioni) — catena su una
  storia vincibile, rilevamenti su una storia rotta, ostruzione su una vittoria
  irraggiungibile, e verifica end-to-end sulle tre demo reali (La Casa, Il
  Relitto Silente, Salerno-Reggio), tutte `vincibile-staticamente`.

Suite del linguaggio invariata a **492 asserzioni** verdi (nessuna regressione:
collaudo è additivo). Versione-ombrello del progetto a **0.23.0**; la grammatica
del sorgente resta `grammatica-0.22.0.md`.

---

## [0.22.0] - 2026-06-13
### Varietà nelle risposte: descrizioni alternate 🎲
Una descrizione può ora avere **più varianti**, così il mondo non si ripete
identico a ogni sguardo — la cosa che più «data» un gioco testuale. Terza voce
dell'Asse A di `progettazione-oltre-0.18.md`. Suite del linguaggio: **492
asserzioni** (era 484), tutte verdi; invariante LALR(1) 0-ambiguo intatto.

- **Due politiche dichiarabili**:
  - `La descrizione del mare è una di: "…", "…", "…".` — **casuale**, senza
    ripetere mai due volte di fila la stessa variante.
  - `La descrizione del faro è in sequenza: "…", "…".` — **rotazione**: le
    varianti si susseguono e l'ultima resta (descrizioni che «si consumano»).
- Vale sia per la descrizione di base sia per le varianti condizionali (`se …`),
  e i segnaposto `[var]` continuano a funzionare dentro ogni variante.
- **Casualità riproducibile**: il mondo ha un generatore con **seme fisso**
  (`Mondo.rng`, `SEME_CASUALE_DEFAULT`). Le partite sono deterministiche e —
  punto chiave — **ANNULLA riavvolge anche la casualità** (il generatore e gli
  indici delle varianti sono catturati dalle istantanee di stato). Pronto per il
  futuro giocatore-robot (B1).

**Modifica di grammatica** (la prima dalla 0.19.0; 0.20.0 e 0.21.0 erano solo
runtime): `def_descrizione` delega a `descr_valore`
(`descr_singola`/`descr_casuale`/`descr_sequenza`). Nuova classe
`strutture.VariantiDescrizione`. Riservata aggiunta: `sequenza`. Spec EBNF
**`grammatica-0.22.0.md`** (puntatore test 0.19.0→0.22.0). Validazione segnaposto,
linter e serializzazione IDE aggiornati per ispezionare ogni variante.

---

## [0.21.0] - 2026-06-13
### Comandi di servizio: ANNULLA, ANCORA, TRASCRIZIONE ↩️
Le tre comodità standard dell'interactive fiction dal 1985 (Infocom). Seconda
voce dell'Asse A di `progettazione-oltre-0.18.md`. **Solo runtime: grammatica
del sorgente invariata** (spec EBNF resta `grammatica-0.19.0.md`). Suite del
linguaggio: **484 asserzioni** (era 474), tutte verdi.

- **ANNULLA** (anche `disfa`): disfa l'ultimo turno. Implementato con istantanee
  profonde dello stato del mondo prima di ogni turno (`Mondo.cattura_stato` /
  `ripristina_stato`): un «time-machine» fedele che riavvolge posizioni,
  inventario, stati, contatori, turni ed eventi/demoni — niente replay. Pila
  fino a `_MAX_ANNULLA` (100) turni. «Non c'è niente da annullare.» quando vuota.
- **ANCORA** (anche `ripeti`, `g`): ripete l'ultimo comando che ha consumato un
  turno (`Mondo.ultimo_comando`).
- **TRASCRIZIONE**: avvia/ferma il salvataggio della partita su
  `trascrizione-favella.txt` (comandi del giocatore + output del motore). È una
  funzione della sessione da riga di comando (un `_Tee` su `sys.stdout` nel loop
  di `gioca`); non disponibile nei driver headless/web.

I comandi di servizio NON consumano un turno. `aiuto` ora li elenca, insieme ai
pronomi (0.20.0). Versioni core e suite a **0.21.0**.

---

## [0.20.0] - 2026-06-13
### Pronomi e anafora 🗣️
Il giocatore può ora usare i **pronomi** per riferirsi all'ultimo oggetto
nominato — la singola cosa che più fa sembrare «sveglio» un parser italiano.
Prima voce dell'Asse A del documento `progettazione-oltre-0.18.md` (era marcata
⭐ priorità massima). **Solo runtime: la grammatica del sorgente NON cambia**
(la spec EBNF resta `grammatica-0.19.0.md`), quindi l'invariante LALR(1) non è
nemmeno sfiorato. Suite del linguaggio: **474 asserzioni** (era 467), tutte verdi.

- **Clitici suffissi**: `esamina la torcia` → `prendila`; `aprilo`, `esaminale`,
  `usali`. Il clitico si stacca dal verbo se il resto è un comando noto.
- **Pronomi tonici / nudi**: `prendi quella`, `apri quello`, `usa lo`.
- **Concordanza di genere e numero**: il riferito è indicizzato per
  `m_sing`/`f_sing`/`m_plur`/`f_plur` (dedotto dall'articolo del nome). Un
  pronome del genere sbagliato non trova riferente: «Cosa vorresti prendere?».
- **Riferito = ultima azione *o* ultimo nominato**: vale sia l'oggetto su cui hai
  appena agito (`esamina la torcia`), sia un oggetto elencato dalla stanza
  (`entri… → prendila`).
- **Riferito non più raggiungibile**: se l'oggetto è stato preso da altri o
  lasciato indietro, «Non la vedi più.».

Implementazione in `gioco.py` (`_risolvi_anafora`) + `strutture.Mondo`
(`ultimo_riferito`, `registra_riferito`/`registra_riferiti_da_stanza`) +
`utils.chiave_genere_numero`. Versioni core e suite a **0.20.0**.

---

## [0.19.0] - 2026-06-13
### Lezioni dallo stress-test di genere 🚗
Tre integrazioni al linguaggio nate costruendo un genere fuori dall'asse del
design originale — un **simulatore di guida testuale** («Salerno-Reggio
Calabria», in `esempi/demo/salerno-reggio/`). I punti d'attrito incontrati sono
diventati primitive. Suite del linguaggio: **467 asserzioni** (era 446), tutte
verdi; invariante LALR(1) 0-ambiguo intatto (guardia estesa ai tre costrutti);
`analizza_file` invariata.

- **A7 — Verbi intransitivi.** `"accelera" è un comando senza oggetto.` dichiara
  un comando che il giocatore digita da solo, gestito da una regola GLOBALE
  `Invece di accelera: …` (con condizioni e conseguenze, incluso `vinci`/`perdi`;
  vale anche multi-parola). La dichiarazione si sdoppia in `verbo_con_oggetto`
  (storico) e `verbo_senza_oggetto`; in `carica_azioni` i verbi custom si dividono
  fra `_personalizzata` (transitivi) e `_personalizzata_intransitiva`.
- **A8 — Inventario iniziale.** `Il giocatore ha la torcia.` mette l'oggetto in
  inventario all'avvio (`def_giocatore_inventario`, applicato in `valida_post`,
  order-independent). Un oggetto per frase; oggetto inesistente = errore bloccante.
- **A9 — «Tick» silenziosi.** La battuta `dire "…"` di eventi e demoni è ora
  **opzionale**, purché ci sia almeno una conseguenza:
  `Ogni 3 turni: diminuisci il carburante.` muta lo stato senza stampare nulla
  (regola inline `_esito_temporale`).

Nuove riservate: `senza`, `oggetto`. Spec EBNF `documentazione/grammatica-0.19.0.md`.
Versioni allineate a **0.19.0** (header core, suite, `VERSIONE_MOTORE`). La demo
di guida è inclusa in due tempi: la sfida (fattibilità sul motore 0.18.0) e la
riscrittura idiomatica resa possibile da A7/A8/A9.

---

## [Manutenzione] - 2026-06-11
### Pulizia interna del motore 🧹
Nessun cambiamento al linguaggio. Suite sempre a **446 test** verdi.
- **Versione in un punto solo:** nuova costante `VERSIONE_MOTORE` in
  `strutture.py`; il sidecar e il report di compilazione (`Mondo.__str__`) la
  importano invece di cablare il numero in proprio.
- **Deduplicato il preprocessore:** `espandi_inclusioni` ora accetta un
  `sorgente_radice` opzionale (il buffer in memoria dell'IDE) e la copia
  parallela `_espandi_inclusioni_seedable` è diventata un semplice alias.
- **Diagnostica dei crash:** un errore interno del compilatore ora stampa lo
  stack trace completo (prima solo il messaggio), per individuare il punto
  esatto del bug.

---

## [Export HTML] - 2026-06-05
### Esporta il gioco come pagina HTML autoportante 📦
Nuova funzione `esporta_html` nel compilatore (op `game.exportHtml` del
sidecar): impacchetta una storia `.fav` in **un singolo file HTML giocabile nel
browser**, con il motore Python eseguito via **Pyodide** (nessuna installazione
per chi gioca).
- Sorgente espanso (inclusioni risolte) e moduli del motore incapsulati nel
  JSON dei dati; il driver Python vive nel JSON, non in un template literal
  (robusto rispetto a backtick e `${}` nei testi delle storie).
- Robusto al bundle congelato di PyInstaller (`_MEIPASS`): i sorgenti del
  motore vengono letti dal bundle quando il sidecar gira impacchettato.

---

## [Manuale] - 2026-06-04
### Manuale d'autore completo — PDF tipografico 📖
Riscritto da zero il **Manuale di Programmazione** (`documentazione/manuale/`),
allineato alla **v0.18.0** e focalizzato esclusivamente sul linguaggio. 17
capitoli (dalle stanze ai personaggi, ai demoni, ai moduli) più appendici, con
**ogni costrutto illustrato da esempi reali** presi parola per parola da «La Casa
di Via Stradivari» (`esempi/materiale-didattico/`).
- Composto con **Typst**: copertina di marca, dedica, indice, colophon, e un
  evidenziatore di sintassi `.fav` dedicato. Sorgente modulare (un file per
  capitolo) + `build.ps1` + `README`.
- Font di marca (Sora, Source Code Pro) inclusi sotto licenza SIL OFL 1.1.
- Sostituisce il vecchio `manuale.md` (datato ≈0.0.9.2), ora rimosso.

---

## [0.18.0] - 2026-06-03
### Consolidamento del linguaggio — «linguaggio al massimo» 🏁
Sessione dedicata a **colmare ogni buco e asimmetria** emersi scrivendo le demo,
senza più workaround: il linguaggio è ora completo ed eccellente allo stato
attuale delle conoscenze. Grammatica sempre **LALR(1) 0-ambigua**. Suite da 386 a
**446 test** verdi.

**Correzioni di limiti/asimmetrie (A):**
- **A1 — Le regole a DUE oggetti valutano il `se`.** `usa X PREP Y` ora sceglie,
  fra le regole che combaciano, la prima **condizionale soddisfatta**, poi la
  prima **semplice** (esatto come le regole a un oggetto), con fallback
  prep-tollerante. Prima il `se` era ignorato: vinceva sempre la prima dichiarata.
- **A2 — Genitivo `dei`** nelle descrizioni: `La descrizione dei pilastri è "…"`.
- **A3 — Accenti NFC.** Sorgente e input del giocatore sono normalizzati in forma
  NFC: i nomi accentati (`comò`) si risolvono in modo affidabile anche se digitati
  in forma decomposta. Cade la convenzione «niente accenti nei nomi».
- **A4 — Preposizioni d'azione articolate.** `usa la batteria sul pannello`,
  `metti la spada nella teca`: niente più la stonatura `su il`/`su la`.
- **A5 — Copula plurale `sono`.** `Le tacche sono una cosa`, `Le tacche sono
  vergini`, `se le tacche sono segnate`: l'italiano corretto sui nomi plurali (era
  obbligatorio scrivere `Le tacche È una cosa`).

**Nuovi costrutti di design (B):**
- **B1 — `se il giocatore è in [stanza]`** (+ negazione).
- **B2 — Teletrasporto:** `e adesso il giocatore è in [stanza]` (mostra la nuova
  stanza; destinazione validata a compile-time).
- **B3 — Testo d'esito personalizzato:** `… e adesso vinci "Sei libero!"` (anche
  `perdi`/`termina`), al posto del banner fisso.
- **B4 — Confronto `al massimo N`** (≤) sui contatori, simmetrico ad `almeno` (≥).
- **B5 — Disuguaglianza numerica `non è N`** (≠) sui contatori.
- **B6 — Verbi personalizzati multi-parola:** `"fai scattare" è un comando.`
  (terminale chiuso `VERBO_MULTI` + longest-match a runtime).
- **B7 — Negazione di un gruppo:** `non ( A e B )`.

**Consolidamento:** versioni allineate a **0.18.0** (moduli core, suite, sidecar,
`Mondo.__str__`); spec EBNF `documentazione/grammatica-0.18.0.md`; demo
naturalizzate (`su il`→`sul`). Sidecar `VERSIONE_MOTORE` → 0.18.0. Dettaglio in
`documentazione/0.18.0.md`.

## [0.17.0] - 2026-06-03
### Robustezza d'ordine + audit dei Livelli 1-8 🧱
Due lavori della sequenza «linguaggio al massimo»: rendere il linguaggio
**indipendente dall'ordine** delle frasi e una **rassegna** dei livelli 1-8.

**Robustezza d'ordine.** Finora una frase che *usa* un'entità doveva venire DOPO
la sua definizione: `La gemma è nella scatola.` falliva se `La scatola è un
contenitore.` arrivava dopo. Ora la risoluzione delle entità per nome è
**differita a fine compilazione** (`valida_post`, a mondo completo), così l'ordine
non conta più. Vale per:
- **posizioni** (`X è in/nella/sul Y`), incluse le collocazioni in contenitori/supporti;
- **proprietà** (`X è chiusa`);
- **descrizioni** (`La descrizione di X è "…"`);
- **conseguenze** (`… e adesso la chiave è in inventario`) che citano entità definite dopo;
- **bersaglio delle regole** (`Invece di apri la porta: …` con `la porta` dichiarata dopo).

Gli errori veri restano: una destinazione/bersaglio **mai** definito fallisce
ancora la compilazione (solo il *momento* del controllo è cambiato, non l'esito).
È una modifica **semantica**: la grammatica è invariata (spec
`documentazione/grammatica-0.16.0.md` resta valida).

**Audit — due bug corretti:**
1. **No-op a partita conclusa.** Dopo `vinci`/`perdi`/`termina`, un ulteriore
   comando non avanza più il turno né fa scattare eventi/demoni (prima, un
   chiamante che ignorava il valore di ritorno poteva far ripartire gli eventi).
2. **Linter cieco ai demoni.** Le analisi statiche «variabile inutilizzata» e
   «oggetto orfano» non guardavano dentro i demoni (Livello 8): una variabile o un
   oggetto usati *solo* in un demone venivano falsamente segnalati. Ora
   `_tutte_le_condizioni`/`_tutte_le_conseguenze`/`_tutti_i_testi` includono i demoni.

- Suite linguaggio: **386 asserzioni** (era 364), tutte verdi; 11 nuovi test
  (8 di robustezza d'ordine, 1 no-op fine partita, 2 linter+demoni). `analizza_file`
  invariata. Sidecar `VERSIONE_MOTORE` → 0.17.0. Dettaglio in
  `documentazione/0.17.0.md`.

## [0.16.0] - 2026-06-03
### Valore iniziale configurabile dei contatori 🔢
Finora un contatore partiva **sempre da 0**: per dargli un valore di partenza
(forza, vita, mana iniziali per una storia in stile GDR) bisognava alzarlo a mano
con una conseguenza. Da questa versione basta una frase:

    La forza è un contatore.
    La forza parte da 3.

- **Additivo e order-independent.** La frase `parte da N` imposta il valore; può
  comparire prima o dopo `è un contatore.` (la dichiarazione usa `setdefault` e non
  sovrascrive). Richiede comunque che il contatore sia dichiarato nel file.
- **Grammatica.** Nuova produzione `def_contatore_iniziale` (`VARIABILE "parte"
  "da" NUMERO "."`): inizia con VARIABILE, il lookahead `parte` vs `è` la distingue
  dagli altri costrutti su variabile → **LALR(1) 0-ambiguo**. Nuova riservata: `da`.
- **Capacità di trasporto invariata.** Conferma del modello "moltiplicatore" del
  Livello 7 (`Il giocatore può portare N oggetti.` + `Lo zaino dà N spazi.`):
  inventario piatto, nessun contenitore-zaino, nessuno slot "indossato".
- Suite linguaggio: **364 asserzioni** (era 360), tutte verdi; guardia
  anti-ambiguità estesa. Spec EBNF `documentazione/grammatica-0.16.0.md`. Sidecar
  `VERSIONE_MOTORE` → 0.16.0. Dettaglio in `documentazione/0.16.0.md`.

## [0.15.0] - 2026-06-03
### Roadmap del Linguaggio — Livello 8: REATTIVITÀ / DEMONI 👁️
L'ultima capacità mancante del linguaggio: gli **eventi condizionali** (i
«demoni»). Finora un *if-then* in FAVELLA era sempre ancorato a qualcosa — a un
verbo del giocatore (`Invece di …`) o a un turno fisso (`Al turno N` / `Ogni N
turni`, timer **senza** `se`). Mancava la sentinella **autonoma**: qualcosa che
sorveglia una condizione a ogni turno e scatta da sola quando si avvera.

Due forme nuove, entrambe **additive** e **LALR(1) 0-ambigue** per costruzione:

- **A livello** — `Ogni turno se [condizione]: dire "…" e adesso […].`
  Scatta a **ogni** turno in cui la condizione è vera (effetti continui: veleno,
  fame, un allarme che pulsa). Si distingue da `Ogni N turni` sul primo token dopo
  «Ogni» (un numero = timer, la parola «turno» = demone).
- **Sul fronte di salita** — `Quando [condizione] (diventa vera)?: dire "…" e adesso […].`
  Scatta **una sola volta**, nel turno in cui la condizione passa da falsa a vera
  (soglie, scadenze, punti di non ritorno). La chiusura `diventa vera` è
  **opzionale**: `Quando X:` e `Quando X diventa vera:` sono sinonimi.

L'esempio prima impossibile, ora nativo:

    La tensione è un contatore.
    Ogni 1 turno: dire "La tensione cresce." e adesso aumenta la tensione di 2.
    Quando la tensione è almeno 8: dire "Il portale ti risucchia." e adesso perdi.

- **Riusano tutto il già esistente**: l'albero `condizione` completo
  (proprietà/stati/contatori + AND/OR/NOT/parentesi) e la coda di conseguenze
  `e adesso …`.
- **Anti-loop per costruzione**: i demoni sono valutati **una volta per turno**,
  in un solo passaggio in ordine di dichiarazione, **dopo** gli eventi a tempo. Un
  demone può innescare a cascata i demoni *successivi* nello stesso passaggio, ma
  nessuno viene ri-valutato → loop infiniti impossibili.
- **Fronte di salita corretto**: ogni demone `Quando` ricorda il valore precedente
  (`Demone.era_vera`), inizializzato a fine compilazione sul mondo iniziale → una
  condizione già vera alla partenza non genera un falso fronte.
- **Byte-stabile**: classe `Demone` e lista `Mondo.demoni` distinte dagli eventi a
  tempo (la serializzazione degli eventi resta intatta). Nuove riservate: `quando`,
  `vera` (`diventa` era già riservata). `analizza_file` invariata.
- Suite linguaggio: **360 asserzioni** (era 344), tutte verdi; guardia
  anti-ambiguità estesa a entrambe le forme. Spec EBNF
  `documentazione/grammatica-0.15.0.md`. Sidecar `VERSIONE_MOTORE` → 0.15.0.
  Dettaglio in `documentazione/0.15.0.md`.

## [0.14.0] - 2026-06-03
### Concordanza di genere/numero sulle proprietà di stato 🇮🇹
In un linguaggio d'autore italiano, `aperto` e `aperta` devono valere uguale.
Finora le proprietà erano confrontate **alla lettera**: `il portale è aperto` NON
rimuoveva `chiusa`, così il contenitore restava chiuso pur dicendo «si apre».

Da questa versione il motore confronta le proprietà di stato per **RADICE**,
ignorando la desinenza regolare `-o/-a/-i/-e`:

    aperto = aperta = aperti = aperte   ->  apert
    chiuso = chiusa                     ->  chius
    spento = spenta                     ->  spent
    bloccato = bloccata                 ->  bloccat

Il folding (nuova `utils.radice_proprieta`) si applica nei **quattro punti** che
contano: condizioni (`se X è aperto` combacia con `aperta`), conseguenze opposte
(`è aperto` rimuove `chiusa`/`chiuso`), apertura dei contenitori
(`Mondo.contenitore_aperto`) e il linter dei refusi. Le coppie opposte dichiarate
al maschile valgono anche al femminile e viceversa (`acceso/spento` ⇄ `accesa/spenta`).

- **Le proprietà restano scritte come le ha messe l'autore** (display/IDE/serializzazione
  invariati): la normalizzazione è solo interna al confronto.
- **I refusi veri restano segnalati**: cambiano la radice (`chuisa` ≠ `chiusa`), quindi
  il linter li intercetta ancora.
- Pochi termini invariabili (colori come `rosa`, `viola`, `blu`) sono esclusi dal troncamento.
- **Grammatica invariata** rispetto a 0.13.0 (modifica solo semantica): la spec EBNF
  `documentazione/grammatica-0.13.0.md` resta valida.
- Suite linguaggio: **344 asserzioni** (era 334), tutte verdi. `analizza_file` invariata.
- Sidecar `VERSIONE_MOTORE` → 0.14.0. Dettaglio in `documentazione/0.14.0.md`.

## [0.13.0] - 2026-06-02
### Roadmap del Linguaggio — Livello 7: CAPACITÀ DI TRASPORTO 🎒
Primo costrutto del **Livello 7**. Aggiunge un limite **opzionale** di oggetti
trasportabili, configurabile dall'autore e **additivo**:

    Il giocatore può portare 5 oggetti.     # capacità base
    Lo zaino dà 15 spazi.                    # bonus mentre lo zaino è nell'inventario

La capacità attuale è `base + somma dei bonus degli oggetti portati`
(`Mondo.capacita_attuale()`); l'azione `prendi` rifiuta un oggetto se
l'inventario è pieno («Hai le mani troppo piene…»). **Senza dichiarazione
l'inventario resta illimitato** (default storico invariato): la feature non è
vincolante. L'azione `inventario` mostra «(usati/max)» quando una capacità è
dichiarata.

**Grammatica** (LALR(1) 0-ambiguo, per costruzione): due regole nuove —
`def_giocatore_capacita` (`"Il giocatore può portare" NUMERO "oggetti"`,
distinta da `def_giocatore` sul lookahead `può` vs `comincia/inizia/parte`) e
`def_capacita_oggetto` (`ENTITA "dà" NUMERO "spazi"`, unico costrutto `ENTITA "dà"`).
Nuove parole riservate: `può`, `portare`, `oggetti`, `dà`, `spazi`.

**Modello**: `Mondo.capacita_base` (None = illimitata), `Oggetto.bonus_capacita`.
L'IDE espone `carryUsed`/`carryMax` nello snapshot (`world.snapshot`); l'inspector
mostra «Inventario (n/max)».

Suite: **334 asserzioni** (era 321), tutte verdi; la guardia anti-ambiguità copre
i nuovi costrutti (1 albero / 0 conflitti LALR). Spec EBNF aggiornata in
**`documentazione/grammatica-0.13.0.md`**. Header core (compilatore/strutture/gioco/
libreria_azioni/suite) + `Mondo.__str__` a **v0.13.0**. Doc: `documentazione/0.13.0.md`.

---

## [0.11.3] - 2026-05-31
### Roadmap del Linguaggio — Livello 6: SPEC EBNF FORMALE VERSIONATA 📐
Terza patch del Livello 6 (verso `0.12.0`). Aggiunge il documento tecnico
**`documentazione/grammatica-0.12.0.md`**: la specifica formale versionata della
grammatica di FAVELLA 1 — scheletro statico in EBNF (Lark) + modello dei
**terminali chiusi generati per-file** (`ENTITA`/`VARIABILE`/`DIREZIONE`),
priorità lessicali (`PROPRIETA`, `NUMERO`, `_PREP_DESCR`) e invariante LALR(1).
Non è il manuale d'autore: descrive il linguaggio dal lato compilatore.

**Guardia anti-drift**: nuovi test verificano che la spec citi tutte le regole
`def_/cond_/cons_` della grammatica reale (`_GRAMMAR_TEMPLATE`) e documenti i
terminali chiusi — così la spec non potrà divergere dal codice senza far fallire
la suite.

Suite: **321 asserzioni** (era 314), tutte verdi. Header `test_linguaggio.py` a
**v0.11.3** (il compilatore non cambia in questa patch).

---

## [0.11.2] - 2026-05-31
### Roadmap del Linguaggio — Livello 6: MODULI / IMPORT MULTI-.FAV 📦
Seconda patch del Livello 6 (verso `0.12.0`). Introduce gli **import multi-file**
come **preprocessore (Passata 0)** testuale: la direttiva

    Includi "file.fav".

viene espansa in un unico sorgente **prima** delle due passate, quindi **non
raggiunge mai il parser** → invariante LALR(1) 0-ambiguo intatto per costruzione.

Il preprocessore (`compilatore.espandi_inclusioni`) gestisce:
- **Path relativi** al file che include (anche in sottocartelle).
- **Deduplica** — lo stesso file incluso più volte (diamanti) è espanso una sola volta.
- **Rilevamento dei cicli** — un'inclusione circolare è un **errore bloccante**.
- **File incluso mancante** — errore bloccante con il nome del file.
- **Source map** riga-espansa → (file, riga): gli errori di sintassi e le
  diagnosi d'entità sono **attribuiti al file e alla riga originali**.
- Il path quotato è *vocabolario nuovo tra virgolette* (come alias/verbi); le
  direttive dentro stringhe/commenti non vengono interpretate.

Suite: **314 asserzioni** (era 302), tutte verdi; guardia anti-ambiguità
invariata. Superficie pubblica `analizza_file()` intatta. Header `compilatore.py`
e `test_linguaggio.py` a **v0.11.2**.

---

## [0.11.1] - 2026-05-31
### Roadmap del Linguaggio — Livello 6 «Maturità toolchain»: LINTER SEMANTICO 🔍
Prima patch del Livello 6 (verso la release `0.12.0`). Introduce un **linter
semantico** nel compilatore: analisi statica **non bloccante** sul mondo
compilato, che emette avvisi sul canale `warnings` già esistente. **Nessuna
modifica alla grammatica** → invariante LALR(1) 0-ambiguo intatto per costruzione.

Quattro controlli (in `FavellaTransformer.analisi_statica`, eseguita in coda a
`valida_post`):
- **Stanze irraggiungibili** — reachability (BFS) dal punto di partenza sulle
  uscite (`collega`); una stanza non raggiunta è segnalata.
- **Oggetti orfani** — oggetti (NPC/contenitori/supporti inclusi) mai collocati
  e mai introdotti da una conseguenza di spostamento.
- **Regole morte** — regole oscurate da una precedente con identica firma
  (verbo, bersaglio, secondario, preposizione) che scatta sempre; criterio
  conservativo allineato all'ordine delle fasi del runtime (zero falsi positivi).
- **Stati/contatori inutilizzati** — variabili dichiarate ma mai lette in una
  condizione, conseguenza o interpolazione `[var]`.

Suite: **302 asserzioni** (era 287), tutte verdi; guardia anti-ambiguità
invariata. Superficie pubblica `analizza_file()` intatta. Header `compilatore.py`
e `test_linguaggio.py` a **v0.11.1**.

---

## [0.11.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 5b «NPC e dialoghi ramificati» COMPLETATO 🗣️
Release minore che consolida le patch `0.10.1` → `0.10.4` e aggiunge al linguaggio
un **sistema di dialogo completo da interactive fiction**. In sintesi (dettaglio
per-patch sotto e nel documento tecnico `documentazione/0.11.0.md`):

- **NPC** (`0.10.1`): `Il mercante è un personaggio.`, `parla con X`, conversazione
  modale con battute e opzioni numerate (scelta per numero o testo).
- **Ramificazione** (`0.10.2`): `l'opzione "…" conduce al nodo "…"` — alberi di
  dialogo con cicli e ritorni.
- **Conseguenze sulle scelte** (`0.10.3`): `… e adesso …` — una scelta dà oggetti,
  muta stati/contatori, può vincere/perdere la partita.
- **Opzioni condizionali** (`0.10.4`): `l'opzione "…" se [condizione] …` — scelte
  che compaiono solo a requisiti soddisfatti.

Le battute e le opzioni passano per l'interpolazione `[var]` (Livello 5); le
interazioni di dialogo non consumano un turno di gioco.

**Principio LALR-safe del livello**: etichette dei nodi e testi delle opzioni sono
*sempre quotati* (vocabolario nuovo, come alias/verbi del Livello 4), quindi non
entrano in contesa con i terminali chiusi; si sono evitati di proposito `porta` e
`parla` come keyword (collidono con nomi-oggetto comuni). Vincoli mantenuti:
grammatica **LALR(1) non ambigua per costruzione**, guardia permanente (1 albero /
0 conflitti) estesa a ogni costrutto di dialogo, superficie pubblica
`analizza_file()` invariata. Suite del linguaggio: **287 asserzioni**, tutte verdi
(erano 247 a inizio livello). Header core e `Mondo.__str__` a **v0.11.0**.

> **Prossimo**: Livello 6 (Maturità linguaggio/toolchain) verso **v0.12.0** —
> linter semantico, moduli/import multi-`.fav`, spec EBNF formale versionata.

---

## [0.10.4] - 2026-05-31
### Aggiunto (Roadmap Livello 5b «NPC e dialoghi ramificati» — verso 0.11.0)
- **Opzioni di dialogo condizionali** (`[Livello 5b]`). Una scelta può essere
  subordinata a una condizione e comparire **solo se è vera**:
  - `Al nodo "saluto" l'opzione "Ecco la chiave!" se il giocatore ha la chiave
    conduce al nodo "grazie".`
  - Le condizioni sono quelle complete del linguaggio (possesso, proprietà, stati,
    contatori, `e`/`oppure`/`non`). Una scelta non disponibile non viene mostrata
    né numerata; la numerazione segue sempre le sole opzioni disponibili.
- **Grammatica**: clausola `( "se" condizione )?` tra il testo dell'opzione e
  l'esito in `def_opzione`. Dopo il testo, il lookahead `se` la distingue da
  `conduce`/`chiude` → **LALR(1) 0-ambiguo**. Il transformer estrae per-tipo
  condizione, esito e conseguenze (tutti opzionali e in qualsiasi combinazione).
  Guardia anti-ambiguità estesa con un'opzione che combina `se` + `conduce` +
  conseguenza nello stesso costrutto.
- **Suite del linguaggio**: **287 asserzioni** (erano 281). Header core a **v0.10.4**.
- Con questa patch il sistema di dialogo è **completo** (ramificazione +
  conseguenze + condizioni): pronto per la release **v0.11.0**.

---

## [0.10.3] - 2026-05-31
### Aggiunto (Roadmap Livello 5b «NPC e dialoghi ramificati» — verso 0.11.0)
- **Conseguenze sulle scelte di dialogo** (`[Livello 5b]`). Un'opzione può ora
  cambiare lo stato del mondo, con la clausola `e adesso …` riusata da regole ed
  eventi (Livello 3):
  - `Al nodo "saluto" l'opzione "Sì!" conduce al nodo "fine" e adesso la gemma è
    in inventario e adesso aumenta l'oro di 5.`
  - `Al nodo "fine" l'opzione "Addio." chiude il dialogo e adesso vinci.`
  - Le conseguenze valgono sia con `conduce` sia con `chiude`; una scelta può dare
    oggetti, mutare stati/contatori e perfino **vincere/perdere** la partita.
    Vengono eseguite *prima* della transizione, così la battuta del nodo d'arrivo
    riflette già il nuovo stato (interpolazione `[var]`).
- **Grammatica**: coda `( "e" "adesso" conseguenza … )?` in `def_opzione`,
  identica a quella di regole/eventi. Nessun nuovo terminale → **LALR(1)
  0-ambiguo**. Le conseguenze sono validate a compile-time come le altre. Guardia
  estesa con conseguenze su un'opzione (mutazione + fine partita).
- **Suite del linguaggio**: **281 asserzioni** (erano 274). Header core a **v0.10.3**.

---

## [0.10.2] - 2026-05-31
### Aggiunto (Roadmap Livello 5b «NPC e dialoghi ramificati» — verso 0.11.0)
- **Ramificazione dei dialoghi** (`[Livello 5b]`). Un'opzione può ora **condurre a
  un altro nodo**, non solo chiudere la conversazione:
  - `Al nodo "saluto" l'opzione "Chi sei?" conduce al nodo "presentazione".`
  - `Al nodo "saluto" l'opzione "Addio." chiude il dialogo.`
  - A runtime, scegliere un'opzione con transizione mostra la battuta e le opzioni
    del nodo di arrivo; si possono creare cicli (tornare a un nodo precedente).
- **Grammatica**: l'opzione ha un **esito** (`opzione_esito`): `conduce al nodo
  "X"` oppure `chiude il dialogo`. Dopo il testo dell'opzione il lookahead
  `conduce` vs `chiude` distingue le alternative → **LALR(1) 0-ambiguo**. Nuova
  parola riservata `conduce` (si evita `porta`, che è un nome-oggetto comune).
- **Validazione**: un'opzione che conduce a un nodo **inesistente** genera un
  avviso non bloccante (ramificazione morta). Guardia anti-ambiguità estesa con
  un dialogo a più nodi e una transizione.
- **Suite del linguaggio**: **274 asserzioni** (erano 267). Header core a **v0.10.2**.

---

## [0.10.1] - 2026-05-31
### Aggiunto (Roadmap Livello 5b «NPC e dialoghi ramificati» — verso 0.11.0)
- **NPC e dialoghi, fondazione** (`[Livello 5b]`). Prima patch del sistema di
  dialogo: personaggi e conversazione modale minima.
  - **Personaggi**: `Il mercante è un personaggio.` introduce un NPC (un oggetto
    speciale che vive in una stanza ed è raggiungibile).
  - **Nodo d'ingresso**: `Il dialogo del mercante comincia con "saluto".`
  - **Battuta**: `Il mercante al nodo "saluto" dice "Benvenuto, viaggiatore!".`
  - **Opzione di uscita**: `Al nodo "saluto" l'opzione "Addio." chiude il dialogo.`
  - **Runtime**: `parla con X` avvia una conversazione modale; la battuta dell'NPC
    e le opzioni numerate vengono mostrate; il giocatore sceglie per **numero** o
    per **testo**; `esci`/`addio`/`basta` chiudono la conversazione (non il gioco).
    Le interazioni di dialogo **non consumano un turno** di gioco. Le battute e le
    opzioni passano per l'interpolazione `[var]` (Livello 5).
- **Principio LALR-safe**: etichette dei nodi e testi delle opzioni sono *sempre
  quotati* (vocabolario nuovo, come alias/verbi del Livello 4) → non entrano in
  contesa con i terminali chiusi. Si evitano di proposito `porta`/`parla` come
  keyword di grammatica (collidono con nomi-oggetto comuni: «la porta»). Guardia
  anti-ambiguità estesa con un NPC e un dialogo completo: **1 albero / 0 conflitti**.
- **Suite del linguaggio**: **267 asserzioni** (erano 247). Header core a **v0.10.1**.

---

## [0.10.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 5 «Espressività narrativa» COMPLETATO
Release minore che consolida le patch `0.9.1` → `0.9.4` e porta a compimento la
promessa di copertina del progetto — *«il codice è prosa»* — sul versante della
resa narrativa. In sintesi (dettaglio per-patch sotto e nel documento tecnico
`documentazione/0.10.0.md`):

- **Interpolazione di testo dinamico** (`0.9.1`): segnaposto `[punteggio]`,
  `[semaforo]`, `[chiave]` nelle stringhe d'autore, risolti a render-time.
- **Regole globali senza oggetto** (`0.9.2`): `Invece di guarda se il punteggio è
  almeno 3: …` — risolve il limite noto del Livello 3, sbloccando verifiche
  globali su stati e contatori.
- **Descrizioni condizionali** (`0.9.3`): `La descrizione della torcia se il
  semaforo è verde è "…".`, con varianti in ordine e fallback alla base.
- **Concordanza grammaticale italiana minima** (`0.9.4`): genere/numero inferiti
  dall'articolo del nome; articoli concordati negli elenchi di output.

Vincoli mantenuti per tutto il livello: grammatica **LALR(1) non ambigua per
costruzione** (guardia permanente 1 albero / 0 conflitti, estesa a ogni nuovo
costrutto) e superficie pubblica `analizza_file()` invariata. La 0.9.3 ha inoltre
**corretto un'ambiguità latente preesistente** di `def_descrizione` (terminale
unico filtrato `_PREP_DESCR`), rendendo le descrizioni *genuinamente* 0-ambigue.
Suite del linguaggio: **247 asserzioni**, tutte verdi (erano 192 a inizio livello).
Header dei moduli core e `Mondo.__str__` allineati a **v0.10.0**.

> **Ambito della release**: NPC e dialoghi ramificati — la seconda metà del
> Livello 5 — sono volutamente rinviati a una **v0.11.0** dedicata (Livello 5b),
> dove l'alta complessità della macchina a stati dei dialoghi potrà essere
> affrontata con il margine per rinviare i costrutti che non superano puliti il
> gate anti-ambiguità.

---

## [0.9.4] - 2026-05-31
### Aggiunto (Roadmap Livello 5 «Espressività narrativa» — verso 0.10.0)
- **Concordanza grammaticale italiana (minima)** (`[Livello 5]`). Genere e numero
  vengono **inferiti dall'articolo che l'autore già scrive** nel nome (`La torcia`
  → femminile singolare, `Il tavolo` → maschile singolare, `Le chiavi` → femminile
  plurale): nessuna nuova sintassi.
  - L'elenco degli oggetti in una stanza usa ora l'**articolo indeterminativo
    concordato** (o il partitivo al plurale): *«Puoi vedere qui: una torcia, un
    tavolo, uno specchio, delle chiavi.»* — al posto del nome grezzo con l'articolo
    determinativo maiuscolo.
  - Gestiti i casi della fonologia italiana: `uno`/`gli` davanti a *s* impura, *z*,
    *gn*, *ps*…; `un'` femminile davanti a vocale; partitivi `dei`/`degli`/`delle`.
  - Nuovi helper `utils.genere_numero()` / `utils.frase_indeterminativa()` e
    `Oggetto.concordanza()`. Un nome senza articolo riconoscibile resta invariato
    (non si inventano articoli: meglio nessuno che uno sbagliato); `l'…` è ambiguo
    nel genere e ripiega sul maschile.
- **Grammatica invariata**: è tutta logica di *render* + inferenza dai metadati,
  nessun impatto su parsing o ambiguità.
- **Suite del linguaggio**: **247 asserzioni** (erano 225). Header core a **v0.9.4**.

---

## [0.9.3] - 2026-05-31
### Aggiunto (Roadmap Livello 5 «Espressività narrativa» — verso 0.10.0)
- **Descrizioni condizionali** (`[Livello 5]`). La descrizione di una stanza o di
  un oggetto può ora variare in base allo stato del mondo, con una clausola `se`:
  - `La descrizione della torcia è "Una torcia spenta.".` (base/fallback)
  - `La descrizione della torcia se il semaforo è verde è "Una torcia che brilla.".`
  - Più varianti per la stessa entità sono valutate **in ordine di dichiarazione**:
    vince la prima la cui condizione è vera; se nessuna lo è, vale la descrizione
    di base. Le condizioni sono quelle complete del linguaggio (stati, contatori,
    proprietà, possesso, `e`/`oppure`/`non`).
  - Si combinano con l'interpolazione `[var]` (0.9.1): una variante può contenere
    segnaposto.
- **Grammatica**: `def_descrizione` accetta una clausola `( "se" condizione )?`
  opzionale tra l'entità e `"è"` (lookahead netto `se` vs `è` → LALR(1) 0-ambiguo).
  Nuovi `Stanza.descrizione_attuale(mondo)` / `Oggetto.descrizione_attuale(mondo)`.

### Corretto
- **Ambiguità latente preesistente di `def_descrizione`** (`[Livello 5]`). Le
  preposizioni articolate (`del`/`della`/…) erano terminali anonimi inline: il
  lexer dinamico poteva spezzare `della` in `del` + `la` (con `la` assorbito
  dall'articolo opzionale di `ENTITA`), rendendo `def_descrizione` formalmente
  ambiguo (mascherato finora dal determinismo di LALR e mai esercitato dalla
  guardia). Ora sono un **terminale unico filtrato** `_PREP_DESCR` (maximal-munch,
  come già `PREP_LUOGO`): la grammatica delle descrizioni è **genuinamente
  0-ambigua**. La guardia anti-ambiguità include ora una descrizione condizionale.

### Note
- **Suite del linguaggio**: **225 asserzioni** (erano 216). Header core a **v0.9.3**.

---

## [0.9.2] - 2026-05-31
### Aggiunto (Roadmap Livello 5 «Espressività narrativa» — verso 0.10.0)
- **Regole globali senza oggetto** (`[Livello 5]`) — risolve il limite noto del
  Livello 3. Una regola `Invece di` può ora **omettere il bersaglio** e scattare
  sul solo verbo, valutando la sua condizione:
  - `Invece di guarda se il punteggio è almeno 3: dire "Una luce pulsa.".`
  - Sblocca le **verifiche globali su stati e contatori**, finora agganciabili
    solo a regole su oggetto o agli eventi a turni.
  - **Precedenza**: una regola specifica (con bersaglio) vince sempre su una
    globale; le globali scattano solo se nessuna specifica si è attivata, e
    valgono anche per le azioni senza oggetto (`guarda`, `aiuto`, `inventario`).
  - Una globale senza condizione scatta sempre (sostituisce il comportamento di
    default del verbo).
- **Grammatica**: il bersaglio di `def_regola` è ora opzionale, incapsulato nella
  sottoregola `regola_target`. Questo mantiene la grammatica **LALR(1) 0-ambigua**
  (dopo `VERBO` il lookahead distingue nettamente `ENTITA`/`DIREZIONE` dal `se`/`:`)
  e permette al transformer di non confondere il bersaglio con la risposta quando
  il primo manca. Guardia anti-ambiguità estesa con una regola globale.
- **Limite residuo** (minore): per un verbo che richiede un oggetto, una regola
  globale non scatta se il giocatore digita il verbo *senza* oggetto (l'azione
  chiede prima l'oggetto). Le globali danno il meglio con verbi senza oggetto.
- **Suite del linguaggio**: **216 asserzioni** (erano 204). Header core a **v0.9.2**.

---

## [0.9.1] - 2026-05-31
### Aggiunto (Roadmap Livello 5 «Espressività narrativa» — verso 0.10.0)
- **Interpolazione di testo dinamico** (`[Livello 5]`) — *prima patch del livello*.
  Le stringhe d'autore possono ora contenere **segnaposto** `[nome]` che vengono
  sostituiti, al momento della stampa, con il valore corrente del mondo:
  - **Stati e contatori**: `dire "Hai [punteggio] punti."` → il numero corrente;
    `"Il semaforo è [semaforo]."` → la parola-stato attuale (uno stato non ancora
    impostato rende stringa vuota).
  - **Oggetti**: `[chiave]` → il nome visualizzato dell'oggetto.
  - Vale per **descrizioni** (di stanze e oggetti), **risposte delle regole** e
    **messaggi degli eventi a turni**: ogni testo d'autore passa per
    `utils.rendi_testo(mondo, testo)`.
  - Un segnaposto che non corrisponde a nessuno stato/contatore/oggetto resta
    **invariato** a runtime (letterale `[nome]`) e genera un **avviso non
    bloccante** a compile-time (possibile refuso).
- **Vincoli invariati**: l'interpolazione vive *dentro* le virgolette
  (`TESTO_QUOTATO`), quindi è del tutto invisibile alla grammatica: **nessun
  rischio di ambiguità**. Guardia LALR (1 albero / 0 conflitti) estesa con un
  costrutto che usa segnaposto. Superficie pubblica `analizza_file()` invariata.
- **Suite del linguaggio**: **204 asserzioni** (erano 192), tutte verdi. Header dei
  moduli core allineati a **v0.9.1**.

---

## [0.9.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 4 «Estendibilità vocabolario e topologia» COMPLETATO
Release minore che consolida le patch 0.8.1 → 0.8.5. L'autore può ora **estendere
il vocabolario e la topologia** del mondo, finora in parte cablati nel motore. In
sintesi (dettaglio per-patch sotto e in `documentazione/0.9.0.md`):
- **Alias/sinonimi di oggetti** (`0.8.1`): `La torcia si chiama anche "lanterna".`
- **Verbi personalizzati** (`M1`, `0.8.2`): `"spingi" è un comando.`
- **Direzioni estese data-driven** (`L1`, `0.8.3`): `Alto e basso sono direzioni
  opposte.` con fonte unica per le direzioni (prima cablate in 4 punti).
- **Contenitori e supporti** (`M1`, `0.8.4`–`0.8.5`): `La scatola è un
  contenitore.`, `La gemma è nella scatola.`, verbo `metti`, visibilità a catena.

Vincoli mantenuti per tutto il livello: grammatica **LALR(1) non ambigua per
costruzione** (guardia permanente: 1 albero / 0 conflitti, estesa a ogni nuovo
costrutto) e superficie pubblica `analizza_file()` invariata. Header dei moduli
core allineati a **v0.9.0** (`compilatore`, `strutture`, `gioco`,
`libreria_azioni`, suite). Suite del linguaggio: **192 asserzioni**, tutte verdi
(erano 133 a inizio livello).

> Nota di design: il *vocabolario nuovo* (alias e verbi) si introduce **tra
> virgolette**, perché non è ancora un token noto e così non intacca l'invariante
> dei nomi come simboli chiusi (Livello 2.5). Le direzioni custom usano invece un
> terminale `DIREZIONE` generato per-file (regex con `\b`, priorità alta) per
> vincere il prefix-clash con le keyword, senza toccare la disambiguazione `e`=est.

---

## [0.8.5] - 2026-05-31
### Aggiunto (Roadmap Livello 4 — verso 0.9.0)
- **Contenitori e supporti** (`[M1]`) — *runtime*. La meccanica di gioco completa
  il modello introdotto in 0.8.4:
  - **Visibilità a catena**: un oggetto è raggiungibile se è nella stanza,
    nell'inventario, o dentro/sopra un contenitore/supporto a sua volta
    raggiungibile. Un **contenitore chiuso** (`è chiusa`) nasconde il contenuto;
    aprirlo lo rivela. I supporti sono sempre accessibili.
  - **Nuovo verbo `metti`** (`metti`, `poni`, `inserisci`, `infila`, `appoggia`…):
    `metti la gemma in la scatola`, `metti la tazza sul tavolo`. Rifiuta i
    contenitori chiusi e gli oggetti che non sono contenitori/supporti.
  - **`esamina`** di un contenitore aperto/supporto ne elenca il contenuto
    (`Dentro vedi: …` / `Sopra vedi: …`); chiuso, dice «È chiuso.».
  - **`prendi`** funziona anche su oggetti dentro contenitori aperti / sui supporti.
  - Le **conseguenze di spostamento** accettano ora un contenitore/supporto come
    destinazione: `… e adesso la gemma è nella scatola.`
- `strutture.py`: `Mondo.oggetto_raggiungibile()`, `oggetti_raggiungibili()`,
  `contenitore_aperto()`, `rimuovi_da_posizione()` (centralizza la rimozione da
  stanza/inventario/contenitore); `ConseguenzaSpostamento` gestisce le
  destinazioni contenitore/supporto.
- `libreria_azioni.py`: `esamina`/`prendi` riscritte sulla raggiungibilità; nuova
  azione `mettere` con la sua logica di default; helper `_elenca_contenuto`.
- `compilatore.py`: `_valida_conseguenze` accetta destinazioni contenitore/supporto.
- `gioco.py`: lo scope di `risolvi_nome_oggetto` usa `oggetti_raggiungibili()`;
  `mettere` escluso dalla ristampa automatica della stanza.
- `test_linguaggio.py`: sei nuovi test runtime (scope contenitore aperto,
  chiuso↔apertura, metti in contenitore/su supporto, rifiuto chiuso, conseguenza
  di spostamento in contenitore). Suite a **192 asserzioni** (era 174).

---

## [0.8.4] - 2026-05-31
### Aggiunto (Roadmap Livello 4 — verso 0.9.0)
- **Contenitori e supporti** (`[M1]`) — *modello e grammatica* (il runtime arriva
  in 0.8.5). Si dichiarano oggetti capaci di contenere o reggere altri oggetti, e
  si possono collocare oggetti al loro interno/sopra fin dalla definizione:
  ```
  Una scatola è un contenitore.
  La scatola è in cella.
  Una gemma è una cosa.
  La gemma è nella scatola.

  Un tavolo è un supporto.
  La tazza è sul tavolo.
  ```
  Un contenitore tiene gli oggetti *dentro* (visibili solo se aperto, semantica a
  runtime in 0.8.5); un supporto li regge *sopra* (sempre visibili). Collocare un
  oggetto dentro qualcosa che non è né contenitore né supporto è un **errore
  bloccante** chiaro.
- `strutture.py`: `Oggetto.is_contenitore`, `Oggetto.is_supporto`,
  `Oggetto.contenuto: Set[str]`. L'oggetto collocato ha `posizione` = id del
  contenitore/supporto (la catena fino alla stanza sarà risolta dal runtime).
- `compilatore.py`: scanner `_RE_DEF_CONTENITORE`/`_RE_DEF_SUPPORTO` (un
  contenitore/supporto è a tutti gli effetti un oggetto); regole `def_contenitore`
  e `def_supporto` (distinte da `def_proprieta` sul token `un`, come
  `def_contatore`); `def_posizione` accetta come luogo anche un contenitore/
  supporto; parole riservate `contenitore`, `supporto`.
- `test_linguaggio.py`: sei nuovi test (dichiarazione contenitore/supporto,
  collocazione dentro/sopra, errore su non-contenitore, scanner); corpus della
  guardia esteso con contenitore, supporto e una collocazione. Suite a **174
  asserzioni** (era 162).

---

## [0.8.3] - 2026-05-31
### Aggiunto / Modificato (Roadmap Livello 4 — verso 0.9.0)
- **Direzioni estese, data-driven** (`[L1]`). Le direzioni del mondo (finora
  cablate in 4 punti del codice) hanno ora un'**unica fonte di verità** e sono
  **estendibili dall'autore**:
  ```
  Alto e basso sono direzioni opposte.
  La torre collega basso a cantina.
  ```
  Le direzioni personalizzate si dichiarano sempre **in coppia opposta**, così
  l'auto-ritorno della connessione è garantito (qui `cantina` torna a `torre` con
  `alto`). Funzionano sia nelle connessioni sia come comando di movimento a
  runtime. Il nome di una direzione non può coincidere con una parola riservata o
  un'entità: è un **errore bloccante** con messaggio chiaro.
- Miglioria collaterale: nelle regole il bersaglio-direzione è ora
  **canonicalizzato** (`Invece di vai n` equivale a `vai nord`); le direzioni
  sono riconosciute **case-insensitive**.
- `utils.py`: `DIREZIONI_BASE` e `DIREZIONI_OPPOSTE_BASE` come **fonte unica**.
- `strutture.py`: `Mondo.direzioni` (forma → canonica) e `opposte_direzioni`
  (canonica → opposta), precaricate dalle basi; `dichiara_direzione_opposta()`,
  `direzione_canonica()`, `opposta_di()`.
- `compilatore.py`: scanner Passata 1 `_RE_DEF_DIREZIONI`
  (`TabellaSimboli.coppie_direzioni`); regola `def_direzioni`; il terminale
  **`DIREZIONE` è generato per-file** (base + custom) come regex con `\b` e
  priorità `.2` — vince il longest-match contro le keyword di cui una direzione
  custom condivide il prefisso (es. `alto` vs `al` di «Al turno»), senza intaccare
  l'invariante `e`=est / congiunzione (il lexer contestuale non le mette mai nello
  stesso stato). `def_connessione` e `def_regola` consultano le mappe del mondo
  invece dei dict cablati. `valida_direzioni_dichiarate()` blocca i conflitti.
  Parola riservata `direzioni`.
- `gioco.py`: rimosso il dict cablato `DIREZIONI_VALIDI`; movimento e
  `risolvi_nome_oggetto` usano `mondo.direzioni`.
- `test_linguaggio.py`: cinque nuovi test (connessione+auto-ritorno custom,
  movimento runtime, canonicalizzazione abbreviazione, conflitto bloccante,
  scanner); corpus della guardia esteso con una `def_direzioni` e una connessione
  che la usa; le chiamate della guardia passano ora le direzioni dichiarate. Suite
  a **162 asserzioni** (era 151).

---

## [0.8.2] - 2026-05-31
### Aggiunto (Roadmap Livello 4 — verso 0.9.0)
- **Verbi personalizzati** (`[M1]`): l'autore può introdurre nuove parole-comando
  che il giocatore potrà digitare e usare nelle regole `Invece di`.
  ```
  "spingi" è un comando.
  Invece di spingi la pietra: dire "La pietra rotola via.".
  ```
  Il verbo è una **stringa quotata** monoparola (coerente con gli alias: il
  vocabolario nuovo si introduce tra virgolette). Una regola che usa un verbo
  dichiarato non è più segnalata come "morta". A runtime il comando attiva la
  regola corrispondente; se nessuna regola si applica, il motore risponde con un
  messaggio neutro (`Non succede nulla di particolare.`) anziché "Non capisco
  questo verbo.". Come gli altri verbi, un comando custom agisce su un oggetto.
- `strutture.py`: `Mondo.verbi_personalizzati: Set[str]` + `dichiara_verbo()`;
  `carica_azioni()` instrada i verbi custom a un'azione generica `_personalizzata`
  (priva di logica di default; `setdefault` → non scavalca i verbi di libreria).
- `compilatore.py`: regola `def_verbo` (`TESTO_QUOTATO "è" "un" "comando" "."`),
  unica dichiarazione che inizia con `TESTO_QUOTATO` → 0 conflitti LALR; parola
  riservata `comando`; un comando multiparola genera un *warning* ed è ignorato;
  il check dei verbi delle regole ora accetta anche i verbi personalizzati.
- `gioco.py`: un'azione con `logica_di_default is None` (verbo custom senza regola)
  stampa il messaggio neutro; `_personalizzata` escluso dalla ristampa stanza.
- `test_linguaggio.py`: quattro nuovi test (dichiarazione+niente warning, runtime
  con regola, runtime senza regola, multiparola); corpus della guardia esteso con
  un `def_verbo` e una regola che lo usa. Suite a **151 asserzioni** (era 142).

---

## [0.8.1] - 2026-05-31
### Aggiunto (Roadmap Livello 4 — verso 0.9.0)
- **Alias/sinonimi di oggetti**: l'autore può dare a un oggetto un nome
  alternativo con cui il giocatore potrà riferirlo.
  ```
  La torcia si chiama anche "lanterna".
  ```
  Il sinonimo è una **stringa quotata** (può essere multiparola, es.
  `"vecchia lanterna"`); a runtime il parser dei comandi lo risolve all'oggetto
  canonico (corrispondenza esatta e parziale). Il nome proprio dell'oggetto ha
  sempre la precedenza. Gli alias servono l'input del **giocatore**: nelle regole
  d'autore (`Invece di …`) vale il nome canonico.
- `strutture.py`: `Mondo.alias: Dict[str, str]` (alias normalizzato → id canonico)
  + `dichiara_alias()`. Header e report a v0.8.1.
- `compilatore.py`: regola `def_alias`
  (`ENTITA "si" "chiama" "anche" TESTO_QUOTATO "."`); si distingue dalle altre
  dichiarazioni che iniziano con `ENTITA` grazie al keyword `si`, senza conflitti
  LALR. Parole riservate `si`/`chiama`/`anche`. Validazione non bloccante: alias
  verso oggetto inesistente o verso una non-entità-oggetto → *warning*.
- `gioco.py`: `risolvi_nome_oggetto` consulta `mondo.alias` (esatto e parziale).
- `test_linguaggio.py`: quattro nuovi test (risoluzione esatta, multiparola,
  parziale, warning su bersaglio non-oggetto); corpus della guardia esteso con
  una `def_alias`. Suite a **142 asserzioni** (era 133); guardia anti-ambiguità
  (1 albero / 0 conflitti LALR) verde.

---

## [0.8.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 3 «Stato di gioco e meccaniche» COMPLETATO
Release minore che consolida le patch 0.7.1 → 0.7.5. Il linguaggio FAVELLA passa
da descrittore di mondi statici a motore di **avventure complete**, con stato
astratto e meccaniche temporali. In sintesi (dettaglio per-patch sotto e in
`documentazione/0.8.0.md`):
- **Proprietà opposte dichiarabili** (`M5`): `Accesa e spenta sono opposte.`
- **Fine partita**: conseguenze `vinci` / `perdi` / `termina`.
- **Stato astratto** (`G3`): **stati** enum-like (`Il semaforo è uno stato.` →
  `… è rosso`, `se … è verde`) e **contatori** numerici (`Il punteggio è un
  contatore.`, `aumenta … di N`, `diventa N`, confronti `almeno`/`più di`/`meno di`).
- **Eventi a turni**: `Al turno N: …`, `Ogni N turni: …`.

Vincoli mantenuti per tutto il livello: grammatica **LALR(1) non ambigua per
costruzione** (guardia permanente: 1 albero / 0 conflitti) e superficie pubblica
`analizza_file()` invariata. Header dei moduli core allineati a **v0.8.0**
(`compilatore`, `strutture`, `gioco`, `libreria_azioni`, suite). Suite del
linguaggio: **133 asserzioni**, tutte verdi (erano 65 a inizio livello).

> Nota architetturale chiave: stati e contatori sono una **terza classe di
> simboli chiusi** (terminale `VARIABILE`) disgiunta da `ENTITA`/`PROPRIETA`,
> raccolta in Passata 1. È questa separazione a garantire **zero ambiguità** tra
> i costrutti su variabili e quelli su oggetti.

---

## [0.7.5] - 2026-05-31
### Aggiunto (Roadmap Livello 3 — verso 0.8.0)
- **Eventi a turni**: costrutti temporali a livello di mondo.
  - `Al turno 3: dire "..." e adesso ...` — scatta **una sola volta** al turno N.
  - `Ogni 5 turni: dire "..." e adesso ...` — scatta a **ogni multiplo** di N.
  Riusano la stessa coda di conseguenze delle regole (incluse fine partita,
  stati e contatori), così si può far perdere allo scadere del tempo o
  incrementare un contatore a ogni turno.
- `strutture.py`: classe `Evento` (`scatta_a()`, `esegui_conseguenze()`),
  `Mondo.eventi` + `turno_corrente` + `aggiungi_evento()`.
- `gioco.py`: contatore dei turni nel loop. `elabora_comando` è ora un wrapper
  che, dopo un comando reale, chiama `avanza_turno_e_processa(mondo)` (avanza il
  turno e attiva gli eventi scattati, terminando se un evento chiude la partita);
  la logica del comando è in `_esegui_comando`. Header allineato a v0.7.5.
  Policy: ogni comando non vuoto e diverso da `esci` conta come un turno.
- `compilatore.py`: regola `def_evento` (forme `evento_al`/`evento_ogni`), parole
  riservate `al`/`turno`/`turni`/`ogni`; validazione conseguenze condivisa
  (`_valida_conseguenze`, usata anche da `def_regola`); un numero di turni < 1 è
  un warning e l'evento è ignorato. Suite a **133 asserzioni** (era 119), con
  test d'integrazione del loop e guardia anti-ambiguità estesa agli eventi.

---

## [0.7.4] - 2026-05-31
### Aggiunto (Roadmap Livello 3 — verso 0.8.0)
- **Contatori numerici** (completano `[G3]`), sulla stessa classe di simboli
  degli stati (`VARIABILE`):
  - dichiarazione: `Il punteggio è un contatore.` (valore iniziale 0)
  - mutazioni: `e adesso aumenta il punteggio` (+1), `... aumenta il punteggio di 5`,
    `... diminuisci il punteggio (di N)`, `... il punteggio diventa 10`
  - confronti: `se il punteggio è almeno 3` (≥), `... è più di 2` (>),
    `... è meno di 5` (<), `... è 0` (=)
- `strutture.py`: `CondizioneContatore` (operatori `==`/`>=`/`>`/`<`),
  `ConseguenzaContatore` (modi `aumenta`/`diminuisci`/`diventa`),
  `Mondo.dichiara_contatore()`. `compilatore.py`: scanner `è un contatore`,
  terminale `NUMERO` (priorità alta su `PROPRIETA`, che include le cifre),
  regole `def_contatore`, `cond_contatore_*`, `cons_aumenta`/`cons_diminuisci`/
  `cons_contatore_set`; parole riservate `contatore`/`almeno`/`più`/`meno`/
  `aumenta`/`diminuisci`/`diventa`. I confronti dopo `VARIABILE è` si
  distinguono dal valore-stato per il lookahead (NUMERO/`almeno`/`più`/`meno`
  vs PROPRIETA) → nessuna ambiguità. Suite a **119 asserzioni** (era 102).

> **Limite noto** (non risolto in questo livello): una regola `Invece di [verbo] …`
> richiede sempre un **oggetto bersaglio**; non esistono ancora regole senza
> oggetto del tipo `Invece di guarda se il punteggio è almeno 3: …`. Le verifiche
> globali su contatori/stati vanno per ora agganciate a una regola su oggetto
> (o agli eventi a turni, 0.7.5).

---

## [0.7.3] - 2026-05-31
### Aggiunto (Roadmap Livello 3 — verso 0.8.0)
- **Stato astratto del mondo** (criticità `[G3]`): gli **stati**, variabili globali
  con nome non legate ad alcun oggetto. Uno stato contiene una *parola-stato*
  (modello enum-like, più potente di un booleano):
  - dichiarazione: `Il semaforo è uno stato.`
  - valore iniziale: `Il semaforo è rosso.`
  - condizione: `... se il semaforo è verde` (e negazione `... non è verde`)
  - conseguenza: `... e adesso il semaforo è verde.`
- Architettura: gli stati sono una **terza classe di simboli chiusi** (terminale
  `VARIABILE`), raccolta in Passata 1 e **disgiunta** da `ENTITA`/`PROPRIETA`.
  LALR distingue i costrutti su stato da quelli su oggetto al primo token →
  **zero ambiguità** anche con parole-stato omonime a proprietà di oggetti.
- `strutture.py`: `CondizioneVariabile`, `ConseguenzaVariabile`, `Mondo.variabili`
  + `dichiara_variabile()`. `compilatore.py`: scanner `è uno stato`, terminale
  `VARIABILE` iniettato per-file, regole `def_stato`/`def_stato_valore`/
  `cond_variabile(_neg)`/`cons_variabile`; parola riservata `stato`. Corretto un
  bug latente: il terminale "vuoto" ora è `[^\s\S]` (larghezza 1) invece di `(?!)`
  (zero-width, rifiutato da Lark). Suite a **102 asserzioni** (era 84), guardia
  anti-ambiguità estesa agli stati.

---

## [0.7.2] - 2026-05-31
### Aggiunto (Roadmap Livello 3 — verso 0.8.0)
- **Condizioni di fine partita**: nuove conseguenze `vinci` / `perdi` / `termina`,
  usabili in coda a una regola (`... dire "..." e adesso vinci.`). Impostano lo
  stato globale della partita; il messaggio narrativo è quello della clausola
  `dire`. Combinabili con altre conseguenze nella stessa regola
  (es. `... e adesso la porta è aperta e adesso vinci.`).
- `strutture.py`: nuova `ConseguenzaFinePartita` (esiti `vinta`/`persa`/`terminata`)
  e `Mondo.stato_partita` (default `in_corso`).
- `gioco.py`: il loop interattivo controlla `partita_finita(mondo)` dopo ogni
  conseguenza e termina con il banner di esito. Header allineato a v0.7.2.
- Grammatica: tre nuove alternative di `conseguenza`, parole riservate
  `vinci`/`perdi`/`termina`. Validazione conseguenze resa robusta alle
  conseguenze prive di oggetto. Guardia anti-ambiguità estesa (corpus con
  `vinci`). Suite a **84 asserzioni** (era 72).

---

## [0.7.1] - 2026-05-31
### Aggiunto (Roadmap Livello 3 — Stato di gioco e meccaniche, in lavorazione verso 0.8.0)
- **Proprietà opposte dichiarabili** (generalizza la criticità `[M5]`): l'autore può
  dichiarare coppie di proprietà mutuamente esclusive con la frase
  `Accesa e spenta sono opposte.`. Assegnare una proprietà a un oggetto rimuove
  automaticamente tutte le sue opposte. La coppia `aperta`↔`chiusa`, prima
  cablata in `ConseguenzaProprieta.esegui`, è ora una semplice **coppia
  precaricata di default** (retro-compatibilità totale con le storie esistenti).
- Nuova regola di grammatica `def_opposti` (`PROPRIETA "e" PROPRIETA "sono" "opposte" "."`),
  nuove parole riservate `sono`/`opposte`. La guardia anti-ambiguità (1 albero / 0
  conflitti LALR) copre il nuovo costrutto. Suite a **72 asserzioni** (era 65).

Dettaglio tecnico cumulativo del livello: `documentazione/0.8.0.md`.

---

## [0.2.1] - 2026-05-21
### Risolto (Criticità Gravissime)
- **Normalizzazione dell'input dell'utente:** Risolto il bug gravissimo che impediva la risoluzione degli oggetti in scope quando digitati con articoli (es. `prendi la keycard` falliva mentre `prendi keycard` funzionava). Ora l'input dell'utente viene normalizzato tramite `normalizza_nome` prima del confronto in `risolvi_nome_oggetto`.
- **Risoluzione movimenti con direzioni abbreviate:** 
  - Risolto il blocco della navigazione quando le connessioni erano definite con abbreviazioni nel file `.fav` (es. `collega n a il corridoio`). Ora vengono normalizzate a compile-time a nomi interi (`nord`, `sud`, etc.).
  - Abilitato il supporto per direzioni abbreviate inserite con il verbo `vai` (es. `vai n` o `vai s` ora si risolvono correttamente a `nord` e `sud`).

---

## [0.3.0] - 2026-05-21
### Risolto (Criticità Gravi)
- **Conservazione del nome visualizzato originale:** Ristrutturazione delle classi `Oggetto` e `Stanza` in `strutture.py` e della logica del transformer in `compilatore.py` per preservare la capitalizzazione e gli articoli originali scritti dall'autore (es. `"Una keycard magnetica"`, `"La cella di contenimento"`), mantenendo gli ID normalizzati in minuscolo solo per la logica interna del gioco. Aggiornato l'interprete in `gioco.py` e le azioni in `libreria_azioni.py` per visualizzare questi bellissimi nomi originali.
- **Corrispondenza flessibile delle preposizioni nelle regole a due oggetti:** Implementazione di una logica di tolleranza e fallback in `gioco.py` (`elabora_comando`, FASE 0): se non si trova una corrispondenza esatta con la preposizione specificata nella regola (es. `usa chiave su porta`), il motore tenta un fallback tollerante ignorando la preposizione (es. accettando `usa chiave con porta`) a patto che i due oggetti coincidano univocamente con la regola.

---

## [0.4.0] - 2026-05-21
### Aggiunto & Ottimizzato (Criticità Medie)
- **Rendering asincrono e ottimizzato della mappa:** Spostato il calcolo pesante delle posizioni dei nodi del grafo (`nx.spring_layout`) all'interno di un thread secondario dedicato (`LayoutWorker` ereditato da `QThread`) in `favella_studio.py`. In questo modo si previene efficacemente il congelamento (UI freeze) dell'intera interfaccia utente di PySide6 durante la compilazione di storie di grandi dimensioni. Lo sfondo della figura Matplotlib si armonizza ora con la Dark Mode.
- **Design System Premium "Cyber-Scrittore" (Dark Mode):** Sviluppato e applicato un foglio di stile QSS completo, scuro e moderno (`CYBER_STYLESHEET`) per tutta l'interfaccia dell'IDE. Coinvolge menu, toolbar, splitter, schede (tab), barre di scorrimento, bottoni e dialoghi `QMessageBox`, curando la tipografia monospazio e i feedback di hover.
- **Marker visivi degli errori di sintassi nell'editor:** Integrato un sistema dinamico che, al fallimento della compilazione di Lark, estrae tramite regex la riga d'errore dal log, evidenzia con uno sfondo rosso scuro soffuso (`#4a1515`) la riga esatta nell'editor sfruttando `QTextEdit.ExtraSelection` e posiziona automaticamente il cursore per agevolare il debug.

### Risolto (Criticità Lievi)
- **Generazione di righe vuote superflue nella console:** Ottimizzato l'intercettore di standard output in `GameSession` filtrando le stringhe che, dopo la rimozione dei caratteri di spaziatura finali (`.rstrip()`), risultano vuote, risolvendo il problema dei doppi a capo fastidiosi nella console dell'IDE.
- **Feedback visivo se il gioco non è avviato:** Aggiornata la gestione dell'input in `on_console_input` di `FavellaStudio` per visualizzare un messaggio informativo elegante e colorato direttamente nella console di gioco se l'utente tenta di inviare comandi quando non c'è una sessione attiva.

---

## [0.5.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 1: Consolidamento e Robustezza
Primo passo della roadmap evolutiva del linguaggio FAVELLA: mettere in sicurezza
i costrutti esistenti prima di estenderli. L'obiettivo è impedire all'autore di
scrivere una storia "rotta" senza ricevere alcun feedback. Nessuna funzionalità
narrativa nuova, ma fondamenta molto più solide e diagnostica d'autore.

### Risolto (Criticità Gravissime)
- **[GG1] Posizione iniziale esplicita del giocatore.** Introdotta la primitiva di linguaggio `Il giocatore comincia in [stanza].` (accetta anche *inizia* / *parte*). Prima la stanza di partenza era implicitamente la prima nell'ordine di parsing (`list(stanze.keys())[0]`), fragile e non controllabile dall'autore. Ora `Mondo.posizione_iniziale` è dichiarabile; in sua assenza resta il fallback alla prima stanza. Una stanza di partenza inesistente è un **errore bloccante**.
- **[GG2] Rilevamento refusi nelle proprietà.** Una condizione `se [oggetto] è [proprietà]` che controlla una proprietà mai assegnata a quell'oggetto (né come stato iniziale né tramite conseguenza) emette ora un **avviso di possibile refuso** (es. `chuisa` per `chiusa`), invece di fallire silenziosamente lasciando il puzzle morto.
- **[GG3] Validazione dei verbi delle regole.** Il verbo di ogni regola `Invece di` viene confrontato a compile-time con il vocabolario noto al motore (`VERBI_VALIDI`). Un verbo sconosciuto (regola che non si attiverebbe mai) genera ora un **avviso esplicito**.

### Aggiunto & Migliorato
- **[G1] Disambiguazione esplicita della grammatica.** Aggiunte priorità di regola (`def_*.2` vs `def_proprieta.1`): la scelta del parser Earley sulle frasi formalmente ambigue (`X è una cosa` vs proprietà) è ora deterministica e documentata, non più affidata al tie-break interno di Lark.
- **Suite di test del linguaggio (`test_linguaggio.py`).** 12 test / 28 asserzioni che "congelano" disambiguazione, posizione iniziale, validazioni e parsing della storia di esempio. Garanzia anti-regressione (`python test_linguaggio.py`).
- **[M6] Escape nelle stringhe.** `TESTO_QUOTATO` supporta ora `\"` e `\\`: è finalmente possibile inserire virgolette dentro le battute (`dire "Lui disse \"ciao\"."`).
- **Avvisi non bloccanti.** Nuovo canale diagnostico: gli avvisi (`[FAVELLA 1] Avvisi`) informano l'autore senza interrompere la compilazione, distinti dagli errori fatali.

### Risolto (Criticità Lievi)
- **[L2] Normalizzazione tipografica.** Apostrofi e virgolette "curve" (`'` `'` `"` `"`), tipiche del copia-incolla da editor di testo, vengono convertite nelle versioni dritte attese dalla grammatica, evitando errori di sintassi oscuri.
- **[L5] Rimosso il refuso di versione "v0.8"** nel report di `Mondo.__str__`; allineati gli header di versione di tutti i moduli core a `v0.5.0`.

---

## [0.6.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 2: Logica Composita
Le regole `Invece di` passano da un singolo trigger a vere espressioni logiche.
Questo sblocca i puzzle multi-stato senza dover duplicare le regole.

### Aggiunto (Criticità Gravi)
- **[G2] Condizioni booleane composite.** Le condizioni supportano ora `e` (AND) e `oppure` (OR), con precedenza `OR < AND < atomo` e raggruppamento tramite parentesi. Esempio: `se la porta è chiusa e il giocatore ha la chiave`. (Si usa `oppure` e non `o`, che resta l'abbreviazione di *ovest*.)
- **[M3] Negazione infissa.** Nuove forme negate, idiomatiche in italiano: `se il giocatore non ha [oggetto]` e `se [oggetto] non è [proprietà]`. Internamente generano una `CondizioneNot`.
- **[G2] Conseguenze multiple.** Una regola può applicare più conseguenze in sequenza: `... e adesso la porta è aperta e adesso la chiave è nel nulla` (accettata anche la forma breve `e adesso X e Y`). `Regola.conseguenza` (singola) diventa `Regola.conseguenze` (lista) con il nuovo metodo `esegui_conseguenze()`.

### Modifiche Architetturali
- Nuove classi in `strutture.py`: `CondizioneAnd`, `CondizioneOr`, `CondizioneNot` (gerarchia `Condizione` polimorfica, valutazione ricorsiva).
- Grammatica delle condizioni stratificata (`cond_or` / `cond_and` / `cond_base`) con priorità di regola: le forme negate (`.2`) battono quelle affermative, impedendo che il token `non` venga assorbito dentro `entita` invertendo la semantica.
- Il rilevamento refusi `[GG2]` ora attraversa ricorsivamente le condizioni composite (`_atomi_proprieta`) per trovare i refusi annidati dentro AND/OR/NOT.
- Suite `test_linguaggio.py` estesa: **44 asserzioni** (era 28), inclusi AND/OR, negazioni, conseguenze multiple ed end-to-end.

---

## [0.6.1] - 2026-05-31
### Roadmap del Linguaggio — Livello 2.5 (Disambiguazione strutturale): Fondamenta
Primo commit incrementale verso la **risoluzione definitiva dell'ambiguità grammaticale [G1]** (target `v0.7.0`). La causa radice è il terminale aperto `entita: WORD+`, che rende la grammatica formalmente ambigua: oggi ogni dichiarazione genera più alberi di parsing (misurato: da 1 a 7 nodi `_ambig` per frase) e il parser Earley "indovina" tramite priorità di regola — deterministico ma fragile. La cura, decisa al massimo livello di robustezza, è un compilatore a **due passate** con `ENTITA` come token *chiuso* risolto da una symbol-table + parser **LALR(1)**, unambiguo per costruzione.

Questo commit introduce le **fondamenta isolate** (ancora non cablate nel parsing, che cambierà in `0.6.2`):

### Aggiunto
- **Passata 1 — scanner della symbol-table** (`costruisci_symbol_table` in `compilatore.py`). Estrae dal sorgente i nomi di tutte le stanze e gli oggetti *dichiarati* (`è una stanza`, `è una cosa`, `collega … a …`) senza eseguire il parsing completo; robusto ai punti dentro le stringhe e ai commenti. Restituisce una `TabellaSimboli` con i nomi già normalizzati (supporta i nomi multiparola, es. `cella di contenimento`).
- **Set di parole riservate esplicito** (`PAROLE_RISERVATE`): vocabolario strutturale del linguaggio, base per la futura risoluzione delle entità e per la documentazione d'autore.
- **`utils.normalizza_tipografia`**: estratta la normalizzazione di apostrofi/virgolette tipografiche `[L2]` in un helper condiviso (usato sia da `analizza_file` sia dallo scanner). `utils.ARTICOLI`: lista unica degli articoli, ora condivisa con `normalizza_nome` (eliminata la duplicazione).
- Suite `test_linguaggio.py`: **54 asserzioni** (era 44), con 10 nuovi controlli su scanner e parole riservate.

---

## [0.6.2] - 2026-05-31
### Roadmap del Linguaggio — Livello 2.5 (Disambiguazione strutturale): Il refactor del cuore
Il compilatore passa da single-pass **Earley** (grammatica formalmente ambigua, salvata solo da priorità di regola) a **due passate + LALR(1)**, unambiguo per costruzione. L'ambiguità `[G1]` è eliminata **alla radice**, non più mitigata.

### Modifiche Architetturali
- **Terminale `ENTITA` chiuso, generato per-file.** Sparisce `entita: WORD+` (la causa radice). Le entità sono ora un terminale risolto per **longest-match** contro la symbol-table della Passata 1 (con articolo iniziale opzionale, nomi multiparola come `cella di contenimento`). Le parole-chiave non possono più collidere coi nomi.
- **Migrazione a `parser='lalr'`.** Il parser si costruisce per-file da `costruisci_parser(simboli)`; un'eventuale ambiguità emergerebbe come `GrammarError` a build-time anziché come scelta silenziosa a runtime. Più veloce di Earley.
- **Proprietà coniate = terminale `PROPRIETA` separato**, di **una sola parola** e a priorità lessicale bassa: non può inghiottire i keyword che la seguono (`e`, `oppure`, `:`). *Conseguenza author-facing:* le proprietà di stato sono ora monoparola (i nomi multiparola restano supportati per le entità). Nessuna storia/test esistente ne è impattato.
- **`è prendibile` unificato in `def_proprieta`** come proprietà speciale: rimossa la regola `def_prendibile`, che era l'unica collisione lessicale residua. La grammatica è ora **0-ambigua** anche sotto Earley, non solo risolta da LALR.
- **Rimosse tutte le priorità-cerotto `.2`/`.1`**: con i nomi come token chiusi non servono più (né per le definizioni base né per le forme negate delle condizioni).

### Aggiunto
- **Guardia anti-ambiguità permanente** in `test_linguaggio.py`: un corpus che in `v0.6.0` generava da 1 a 7 alberi per frase ora ne produce **esattamente uno** (0 nodi `_ambig`), e si verifica che **LALR(1) si costruisca senza conflitti**. Rete di sicurezza definitiva contro le regressioni di `[G1]`.
- Suite a **58 asserzioni** (era 54).

---

## [0.7.0] - 2026-05-31
### Roadmap del Linguaggio — Livello 2.5: Disambiguazione strutturale COMPLETATA
Rilascio che chiude il Livello 2.5: la grammatica di FAVELLA è ora **non ambigua per costruzione** (parser LALR(1), nomi come token chiusi). La criticità `[G1]` — la grammatica formalmente ambigua salvata solo dal tie-break di Earley — è **risolta in via definitiva**, non più mitigata. Questo rilascio raccoglie le fondamenta (`0.6.1`) e il refactor del cuore (`0.6.2`) e vi aggiunge la rifinitura della diagnostica d'autore.

### Aggiunto
- **Errori d'autore mirati per le entità non dichiarate.** Sfruttando i nomi come token chiusi, un riferimento a un'entità mai dichiarata non produce più un parse error criptico ma un messaggio chiaro: *«Entità sconosciuta: "porta" non è mai stata dichiarata. Dichiarala prima dell'uso…»*. In caso di refuso vicino a un nome noto, viene proposta la **correzione** (es. `chave` → *«Forse intendevi: chiave?»*) tramite `difflib`. Un vero errore di sintassi (es. punto mancante) continua a ricevere il messaggio generico, senza falsi positivi.

### Documentazione
- Nuova sezione **«Parole riservate»** e nota sulle **proprietà monoparola** nel manuale autore (`documentazione/manuale/manuale.md`).
- `documentazione/0.7.0.md`: dettaglio tecnico del Livello 2.5 (due passate, ENTITA chiuso, LALR, guardia).

### Riepilogo del Livello 2.5 (0.6.1 → 0.6.2 → 0.7.0)
- Compilatore a **due passate**: Passata 1 = symbol-table dei nomi; Passata 2 = parsing LALR(1) con `ENTITA` chiuso (longest-match).
- Eliminato `entita: WORD+` e **tutte** le priorità-cerotto `.2`/`.1`.
- Proprietà coniate = terminale `PROPRIETA` separato, **monoparola** (i nomi multiparola restano per le entità).
- **Guardia anti-ambiguità permanente**: corpus a 1 albero (0 `_ambig`) + LALR senza conflitti.
- Suite del linguaggio a **65 asserzioni** (era 44 a inizio livello), tutte verdi.
- Allineati a `v0.7.0` gli header dei moduli core del linguaggio (`compilatore`, `strutture`, `test_linguaggio`) e il report di `Mondo.__str__`.
