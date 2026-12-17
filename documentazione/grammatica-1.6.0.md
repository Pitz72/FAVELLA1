# FAVELLA 1 — Specifica formale della grammatica (v1.6.0)

> **Novità v1.6.0 (ottobre 2026) — le frontiere nuove.** Tutte additive: le frasi
> valide in 1.5 restano valide e col medesimo significato; il testo che il motore
> scrive per le storie che non usano le frasi nuove è identico (verificato sulle
> dieci storie ufficiali, Il Relitto Silente compreso). Costrutti nuovi (vedi §29):
> **`def_invariante`** (`La sete resta sempre fra 0 e 100.`), l'invariante di clamp
> dichiarata che il motore applica dopo ogni scrittura del contatore; `senza ritorno`
> (connessione a senso unico); le **relazioni di prima classe** (B3); le **procedure
> nominate** (C1); e gli **oggetti contabili** (B1) con la concordanza dichiarata
> (`La pozione, plurale «pozioni», è contabile.`), la prima frontiera che tocca il
> loop di gioco (quantità, prendi/lascia/consuma N, elenchi concordati).
> Le sezioni §29 e §30 sono il riferimento preciso delle aggiunte 1.6.0; il resto del
> documento resta la base 1.5.0. La 1.6.1, la 1.6.2 e la 1.6.3 correggono il motore senza
> toccare la grammatica: questa è la specifica in vigore anche per la 1.6.3.



> Documento **tecnico** versionato. Fissa lo *scheletro statico* della grammatica
> di FAVELLA 1 e il modello dei *terminali chiusi generati per-file*. **Non** è il
> manuale d'autore: descrive il linguaggio dal punto di vista del compilatore.
>
> Fonte di verità del codice: `compilatore._GRAMMAR_TEMPLATE`.
> Un test della suite (`test_spec_ebnf_allineata_alla_grammatica`) verifica che
> questa spec resti allineata ai nomi di regola della grammatica reale.
>
> **Versione.** Dalla v0.18.0 grammatica, compilatore e motore condividono **una
> sola linea di versione**: questa specifica avanza in lockstep col motore.
> Versione corrente: **1.5.0** (grammatica e motore).
>
> **Novità v1.5.0 — le lezioni del remake de «Il Relitto Silente» e le idee
> rimaste.** Frasi nuove, tutte additive: le frasi valide in 1.4 restano valide e
> significano la stessa cosa; il testo che il motore scrive per le storie che non
> usano le frasi nuove è identico (verificato su undici storie ufficiali, Il
> Viaggiatore compreso, comando per comando). Regole nuove: **`def_stato_calcolato`**
> (`La protezione è attiva quando …`), **`def_testo`** (`Il testo "nome" è "…".`),
> **`def_tempo_libero`** (`"esamina" non fa passare il tempo.`), **`def_arrivo`**
> (`Quando il giocatore entra in X …: …`), **`def_riga_stato`**, **`def_ifid`**,
> **`def_demoni_fine_turno`** (`I demoni guardano la fine del turno.`);
> **`uscita_condizionata`** in coda a `def_connessione` (`… collega est a la gola se
> …; altrimenti "…"`); **`altri_verbi`** e **`prima_volta`** in `def_regola`
> (`Invece di usa oppure accendi il faro per la prima volta: …`); `prima_volta` anche
> in `demone_quando`; **`poi_dire`** e **`basta`** nella coda degli esiti (`e poi dire
> "…"`, `e basta`, solo nelle regole `Prima di`); le conseguenze **`cons_giocatore_va`**
> (`il giocatore va in X`), **`cons_giocatore_ritrova`** (`il giocatore si ritrova in
> X`) e **`cons_segnala`** (`segnala "gemito"`); `def_alias` con `si chiamano anche` e
> più nomi; `(voluto)` dopo `è uno stato` / `è un contatore`. Il resto è motore e
> strumenti: correzioni (salvataggi, caricamento, scanner, testi condizionali,
> linter), `[se]` annidati, la tipografia italiana nei testi, l'interfaccia per gli
> ospiti, i fatti nei pulsanti, i collaudi con le attese. Keyword aggiunte: `chiamano`,
> `quando` (in `def_stato_calcolato`), `testo`, `fa`, `passare`, `tempo`, `riga`,
> `ifid`, `demoni`, `guardano`, `fine`, `del`, `entra`, `oppure` (fra i verbi), `per`,
> `prima`, `volta`, `poi`, `basta`, `ritrova`, `segnala`, `voluto` (dopo una
> dichiarazione di stato). Riservate: `basta`, `poi`, `volta`, `ritrova`, `segnala`,
> `chiamano`, `entra`, `ifid`; vietate come nome intero: `basta`, `poi`, `segnala`.
> Vedi §28.
>
> **Novità v1.4.0 — i pulsanti-verbo e l'architettura (L-7).** Una sola frase
> nuova, additiva: **`def_comandi`** (`I comandi si scrivono.` / `I comandi si
> scelgono con i pulsanti.` / `I comandi si scrivono oppure si scelgono con i
> pulsanti.`) dice come il giocatore dà i comandi nelle pagine che mostrano i
> pulsanti-verbo (pagina esportata, sito); senza la frase valgono entrambi i
> modi. Il resto non tocca la grammatica: il motore non scrive più con `print()`
> ma emette un **flusso di eventi** tipizzati; `gioco.pulsanti()` dice quali
> verbi, oggetti, uscite e risposte proporre; `compilatore.py` è diviso in
> nucleo, `strumenti_ide.py` ed `esportazione.py`. Nessuna frase valida in 1.3
> cambia significato e il testo che il motore scrive è identico. Keyword
> aggiunte: `comandi`, `scrivono`, `scelgono`, `pulsanti` (non riservate). Vedi §23.
>
> **Novità v1.3.0 — tutte le criticità dell'analisi.** Estensioni additive: le
> frasi valide in 1.2 restano valide. Regole nuove: condizioni sulla posizione di
> oggetti e personaggi (`cond_posizione_oggetto`, `cond_png_ha`); conseguenze
> `cons_proprieta_via` (`non è più`), `cons_collega`/`cons_scollega`,
> `cons_png_riceve`, `cons_moltiplica`/`cons_dividi`/`cons_modulo`/`cons_limita`;
> dichiarazioni `def_di_scena`, `def_anche_in`, `def_uscite_anonime`, `def_png_ha`,
> `def_argomento`, `def_titolo`, `def_autore`, `def_prologo`, `def_messaggio`;
> `demone_dopo` (`N turni dopo che …`); `def_regola` con fase (`Invece`/`Prima`/
> `Dopo`), ramo `altrimenti` e bersagli per `categoria`; `e adesso` sulla prima
> conseguenza; numeri negativi e in lettere; `PREP_AZIONE` con `a`/`da`/`sopra`…;
> parole chiave con confine e senza maiuscole. Il resto è runtime: turni che non
> passano sui comandi non capiti, verbi e direzioni nuovi, parser del giocatore,
> italiano dei messaggi, testi condizionali. Keyword aggiunte: `scena`, `anche`,
> `uscite`, `nominano`, `solo`, `stanze`, `visitate`, `ha` (dopo un nome), `Se`,
> `chiedi`, `ad`, `titolo`, `autore`, `prologo`, `messaggio`, `dopo`, `che`,
> `Prima`, `Dopo`, `altrimenti`, `qualcosa`, `moltiplica`, `dividi`, `riduci`,
> `modulo`, `per`, `resta`, `oggetto`, `spazio`. Vedi §22.
>
> **Motore 1.2.2 — le quattro criticità gravissime.** Nessuna modifica di
> grammatica. Le regole `Invece di` scritte col verbo principale di un'azione
> valgono per tutti i suoi sinonimi; `guarda X`/`osserva X` esaminano X; due
> personaggi con battute allo stesso nodo di dialogo sono un errore; il possesso
> e la capienza tengono conto di ciò che sta negli oggetti portati. Vedi §21.
>
> **Novità v1.2.0 — salvare, collaudare giocando, sinonimi per ogni verbo.**
> Una sola modifica di grammatica, additiva: `def_sinonimo` accetta come bersaglio
> anche un verbo dichiarato dall'autore, e fra virgolette un comando di più parole
> (`"lancia il cibo" è come "getta il cibo".`). Il resto è runtime e strumenti:
> i comandi di servizio **SALVA** e **CARICA** (§20), il collaudo dinamico
> (`favella1 esplora`, `favella1 collaudo --finali`) e, nel collaudo statico,
> l'avviso sulle scorte che non crescono mai. Nessuna frase valida in 1.1 cambia
> significato. Keyword aggiunte: nessuna. Vedi §20.
>
> **Novità v1.1.0 — il posto iniziale degli oggetti.** Prima estensione dopo la
> milestone, piccola e additiva: nessuna frase valida in 1.0 cambia significato.
> Nuova regola **`def_posto`** (`"Il" "posto" _PREP_DESCR ENTITA "è" TESTO_QUOTATO "."`):
> `Il posto della mappa è "Su un mobile, una MAPPA piegata della provincia.".`
> Risolve un difetto di scrittura ricorrente: l'autore che descrive un oggetto
> dentro la prosa della stanza lo vede «restare descritto» anche dopo che il
> giocatore l'ha preso. Keyword aggiunta: `posto`. Vedi §18.
> La 1.1.0 corregge anche la semantica documentata del demone `Quando` (§6) e
> fissa il comportamento osservato scrivendo Il Viaggiatore (§19), con un avviso
> nuovo sulla capienza dell'inventario.
>
> **🏁 Milestone v1.0.0 — il linguaggio è completo e definitivo.** La 1.0.0 **non
> introduce alcuna modifica di grammatica** rispetto alla 0.34.0: è il *traguardo*
> che dichiara chiuso il linguaggio FAVELLA 1. Sono completi i Livelli 1–8, il
> Consolidamento (0.18.0), l'intero Asse A «Il mondo vivo» (0.19.0→0.26.0), la
> revisione totale di solidità (0.27.0→0.28.1) e tutte le espansioni del piano di
> completamento: Cassetto A (0.30.0), Tema 1 «i contatori si parlano» (0.31.0),
> Tema 2 «casualità d'autore» (0.32.0), Tema 4 «il mondo che cambia in scena»
> (0.33.0) e Tema 3 «lo stato che parla allo stato» (0.34.0). I Temi 5a/5b
> (quantità con plurali, template di entità) restano **deliberatamente fuori**: la
> semplicità d'autore è una feature. Da qui in avanti l'evoluzione è di
> *ecosistema* (distribuzione, libreria di moduli, galleria), non di linguaggio.
>
> **Novità v0.34.0 — «Tema 3: lo stato che parla allo stato» (Cassetto B, pesato).**
> Un solo potere nuovo, piccolo e mirato: l'**indirezione fra stati**. Fino alla
> 0.33.0 uno «stato» si assegnava/confrontava sempre contro un valore **letterale**
> (`il corteggiato è Anna`), mai contro il **contenuto di un altro stato**. La 0.34.0
> aggiunge le due forme simmetriche:
> - **copia** — conseguenza **`cons_variabile_copia`** (`VARIABILE "diventa" VARIABILE`):
>   `e adesso il corteggiato diventa il preferito.` copia il valore CORRENTE di
>   `preferito` in `corteggiato`. Forma NUDA, 0-ambigua: dopo `"diventa"` il
>   lookahead `VARIABILE` è disgiunto da `"uno"` (`cons_scelta_stato`) e da
>   `{NUMERO,"[","un"}` (`cons_contatore_set`); nessun `diventa PROPRIETA` compete.
> - **confronto** — condizioni **`cond_variabile_uguali`** / **`cond_variabile_uguali_neg`**
>   (`VARIABILE "è" "come" VARIABILE`): `se il corteggiato è come il preferito: …`.
>   Qui il marcatore **`come`** è OBBLIGATORIO: senza, `VARIABILE è VARIABILE`
>   collide con `VARIABILE è PROPRIETA` (`cond_variabile`) — un nome di stato è
>   anche una WORD, quindi un confronto-con-letterale lecito. La keyword `come`
>   separa i due casi in modo strutturale → LALR(1) 0-ambiguo, confermato dalla
>   guardia Earley.
>
> **Riservato agli STATI.** La forma nuda `diventa <stato>` / `è come <stato>` vale
> solo fra due **stati** (valori simbolici). La copia/confronto fra **contatori**
> usa già il valore fra parentesi `[nome]` (Tema 1a/1b, §14), più espressivo (entra
> nell'aritmetica e nei confronti d'ordine). Un mismatch stato↔contatore — o l'uso
> della forma nuda fra due contatori — è un **errore d'autore gentile**, intercettato
> in `valida_post` (validazione DIFFERITA: lo stato a destra può essere dichiarato
> dopo). **ANNULLA-safe** per costruzione: la copia muta `Mondo.variabili`, già
> catturato dalle istantanee pre-turno; il confronto è puro; niente RNG. Riservata
> aggiunta: nessuna (`come` era già keyword di `def_sinonimo`). Vedi §17.
>
> **Tema 5a (quantità/scorte): NO-GO.** Pesato e non realizzato: la «versione
> ridotta sui contatori» non richiede codice (una scorta è già un contatore col
> Tema 1: `le pozioni è un contatore`, `diminuisci le pozioni`, `se le pozioni è
> almeno 1`); la versione piena apre plurali/concordanza, fuori dallo spirito di
> FAVELLA. Resta un idioma documentato, non una primitiva. Tema 5b (template):
> sconsigliato/forse mai.
>
> **Novità v0.33.0 — «Tema 4: il mondo che cambia in scena» (Cassetto A/B).**
> Due «non si può» dal lato della *messa in scena*, indipendenti, entrambi
> superficie su infrastruttura già esistente:
> - **4a — buio COMMUTABILE** (conseguenza **`cons_stanza_buio`**,
>   `ENTITA "diventa" PROPRIETA`). Fino alla 0.32.0 il buio di stanza
>   (`Stanza.buia`, §10) nasceva **statico**: solo `La cantina è buia.`
>   all'avvio, mai mutabile a runtime (le conseguenze agivano su oggetti, non su
>   stanze). Ora `e adesso la radura diventa buia.` spegne la luce e
>   `e adesso la radura diventa illuminata.` (o `chiara`) la riaccende — il
>   *battito* del ciclo giorno/notte di ogni survival. La PROPRIETA è classificata
>   nel transformer riusando il **folding di concordanza per radice**: `bui-`
>   (buia/buio/buie) → buio; `illuminat-`/`chiar-` → luce; ogni altra proprietà è
>   un errore d'autore gentile. **Nodo LALR risolto:** la regola parte da `ENTITA`
>   come spostamento/proprietà/movimento, ma dopo l'entità il lookahead `"diventa"`
>   è **disgiunto** da `_copula`/`"va"`/`"cambia"`; e `ENTITA` è un terminale chiuso
>   **disgiunto** da `VARIABILE`, quindi non collide con `VARIABILE "diventa" …`
>   (`cons_contatore_set` / `cons_scelta_stato`) → LALR(1) 0-ambiguo. È **ANNULLA-safe**
>   per costruzione: `Stanza.buia` è stato del mondo, catturato dalle istantanee
>   pre-turno (niente RNG). Vedi §16.
> - **4b — battuta di nodo CONDIZIONALE** (regola **`def_battuta`** estesa con una
>   clausola `( "se" condizione )?` opzionale). Asimmetria sanata: le descrizioni di
>   oggetti/stanze avevano già le varianti `se` («più varianti, prima vera vince»,
>   §9), la battuta di un nodo di dialogo no. Ora
>   `Anna al nodo "x" dice "Ciao." se il doppiogioco è palese.` convive con la
>   battuta incondizionata `Anna al nodo "x" dice "Salve."` (fallback). Le battute
>   condizionali si **accumulano** in una lista ordinata sul nodo
>   (`NodoDialogo.battute_condizionali`); a render-time vince la prima la cui
>   condizione è vera, altrimenti la base — riuso diretto del meccanismo delle
>   descrizioni (`battuta_attuale` ↔ `_descrizione_attuale`). **Nodo LALR risolto:**
>   dopo il secondo `TESTO_QUOTATO` il lookahead `"se"` vs `"."` è disgiunto →
>   LALR(1) 0-ambiguo. Vedi §16.
>
> **4c — creazione di oggetti** è stata **pesata e rimandata**: `usa X su Y` sposta
> oggetti già esistenti (anche dal «nulla»), ma creare un oggetto *non dichiarato*
> sfida il terminale chiuso `ENTITA`. Il pattern «dichiara l'oggetto, mettilo nel
> nulla, poi rivelalo» resta sufficiente e più semplice; 4c non entra in 0.33.0.
>
> **Novità v0.32.0 — «Tema 2 (resto): casualità d'autore non-numerica»
> (Cassetto B).** La 0.31.0 aveva già esposto l'estrazione *numerica* (l'operando
> `un numero fra A e B`). La 0.32.0 completa la casualità d'autore con i due
> costrutti **non numerici**, entrambi appoggiati allo stesso `Mondo.rng` seedato
> e ANNULLA-safe (già usato da A2/A5 e dall'estrazione numerica):
> - **2b — scelta casuale fra VALORI DI STATO.** Una nuova conseguenza
>   **`cons_scelta_stato`** (`VARIABILE "diventa" "uno" "fra" PROPRIETA ( ","
>   PROPRIETA )*`) assegna a uno «stato» un valore *simbolico* pescato a caso da
>   un elenco: `e adesso il meteo diventa uno fra sereno, pioggia, nebbia.`. È la
>   casualità *simbolica*, distinta dall'estrazione *numerica* di 0.31.0 (i valori
>   sono parole-stato, non interi). **Nodo LALR risolto:** condivide il prefisso
>   `VARIABILE "diventa"` con `cons_contatore_set` (`VARIABILE "diventa" operando`),
>   ma dopo `diventa` il lookahead `"uno"` (scelta di stato) è **disgiunto** da
>   `FIRST(operando) = {NUMERO, "[", "un"}` — `"uno" ≠ "un"`, distinti per
>   maximal-munch del lexer — quindi un solo token di lookahead decide → LALR(1)
>   0-ambiguo.
> - **2c — condizione PROBABILISTICA.** Un nuovo atomo **`cond_probabilita`**
>   (`"càpita" "(" NUMERO "su" NUMERO ")"`) è vero con probabilità N/M, pescata da
>   `Mondo.rng`: `Ogni turno se càpita (1 su 4): …`. È l'**unico** `cond_base`
>   senza un operando (VARIABILE/ENTITA/`"il"`) a sinistra: parte da una **keyword
>   dedicata** (`càpita`), il cui token è disgiunto da ogni altro FIRST di
>   `cond_base`, quindi si integra in `?cond_base` senza conflitti. Le parentesi
>   tonde sono già terminali (gruppo booleano `( … )`); `su` è un literal anonimo
>   risolto dal lexer contestuale (mai valido nello stesso stato di `PREP_AZIONE`).
>   Riservata aggiunta: **`càpita`**.
>
> Entrambi i costrutti sono **ANNULLA-safe**: `Mondo.rng` è stato del mondo,
> catturato dalle istantanee pre-turno (`cattura_stato`), perciò l'undo riavvolge
> anche il caso (ri-pescando lo stesso esito). Una condizione probabilistica
> valutata da un demone `Ogni turno se …` ri-pesca **a ogni turno** (il
> comportamento voluto): valutarla avanza l'RNG (è impura), ma l'avanzamento è
> dentro l'istantanea del turno e quindi annullabile. Vedi §15.
>
> **Novità v0.31.0 — «Tema 1: i contatori si parlano» (Cassetto B).** Fino alla
> 0.30.0 un contatore era una **cella isolata**: si faceva aritmetica e confronti
> solo contro **costanti letterali**, mai fra celle. La 0.31.0 introduce
> l'**operando-quantità**, ciò che produce un intero al momento dell'uso, in tre
> forme: un `NUMERO` letterale (storico), il **valore di un contatore** scritto
> fra parentesi quadre `[forza]` (come l'interpolazione `[nome]` dei testi:
> `[x]` = «il valore corrente di x»), e un'**estrazione casuale**
> `un numero fra A e B`. Due nuove regole inline: **`operando`** (per le
> *quantità*: `aumenta/diminuisci … di operando`, `… diventa operando`; tutte e
> tre le forme) e **`operando_confronto`** (per i *confronti* fra contatori:
> `NUMERO` o `[VARIABILE]`, **niente** estrazione casuale — una soglia ri-pescata
> a ogni valutazione non avrebbe senso). Le sei regole `cond_contatore_*` e le tre
> conseguenze di contatore (`cons_aumenta`, `cons_diminuisci`, `cons_contatore_set`)
> delegano ora il loro termine numerico all'operando. Questo abilita **Tema 1a**
> (`diminuisci la vita del lich di [forza]`), **Tema 1b** (`se la vita è meno di
> [soglia]: …`, confronto grandezza↔grandezza) e l'**estrazione casuale d'autore**
> (`il dado diventa un numero fra 1 e 6`), che riusa l'RNG seedato del mondo
> (`Mondo.rng`, già ANNULLA-safe per A2/A5). **Nodo LALR risolto:** le tre forme
> dell'operando partono da token disgiunti (`NUMERO | "[" | "un"`), così
> `è più di 3` (NUMERO) e `è più di [forza]` (VARIABILE) convivono con un solo
> token di lookahead → LALR(1) 0-ambiguo. Le parentesi quadre, fin qui viste solo
> dentro `TESTO_QUOTATO`, diventano due token letterali che **non collidono con
> nulla** (fuori dalle stringhe non comparivano). Scelta di progetto: il
> letterale resta **nudo** (`di 3`), il riferimento a contatore è **fra parentesi**
> (`di [forza]`) — i `[…]` marcano «valore dinamico», esattamente come
> nell'interpolazione. **Scartato (1c):** il «valore successivo» di uno stato
> ordinato (`sali di una marcia`); le N regole esplicite restano più leggibili di
> un nuovo concetto di «scala» (vedi `espansione-oltre-0.29.md`). Vedi §14.
>
> **Novità v0.30.0 — «Cassetto A: robustezza, diagnostica e due simmetrie».**
> Una sola modifica di grammatica: **`dire "…"` diventa OPZIONALE anche nelle
> regole** (`def_regola`), per simmetria con i «tick silenziosi» di eventi e
> demoni (A9). Una regola che muta solo lo stato può ora omettere il testo
> (`Invece di riposa: aumenta la forza.`). `def_regola` riusa lo stesso inline
> **`_esito_temporale`** già usato da `def_evento`/`def_demone`: prima alternativa
> `dire "…" [e adesso …]`, seconda alternativa solo conseguenze. Nessun nome di
> regola cambia; LALR(1) 0-ambiguo (dopo `:` il lookahead distingue `dire` dal
> primo token di una conseguenza, identico a eventi/demoni). Le altre voci del
> Cassetto A **non toccano l'EBNF**: **A1** intercetta in Passata 1 i nomi con
> caratteri non ammessi (es. `/`, che chiuderebbe il letterale regex del terminale
> generato) con un errore d'autore localizzato invece di un `GrammarError` grezzo;
> **A4** dà un avviso mirato quando il bersaglio di `è come` è una direzione
> (l'idioma corretto resta `A e B sono direzioni opposte.`). L'indagine **A2**
> (punto dentro le virgolette) è stata **rimandata** per rischio di falsi positivi
> (la Passata 1 è tollerante per design). Vedi §13.
>
> **Novità v0.28.0 — «Revisione totale, Lotto 2» (robustezza).** Una sola
> modifica di grammatica: **`PREP_LUOGO` diventa una regex con confine destro** e
> insieme articolato COMPLETO, così una preposizione non si stacca più dall'inizio
> di un aggettivo-stato monoparola (`La lapide è incisa.` non è più letto `in`+
> `cisa`; idem `sulfurea`). Le forme con apostrofo (`nell'`, `sull'`) non portano il
> confine. Poiché `nel` non si scompone più in `nel`+`lo`, le forme articolate sono
> ora elencate per intero (`nello`, `nei`, …). Nessun nome di regola cambia. Le
> altre voci del Lotto 2 sono **runtime**: turno atomico su eccezione in una
> conseguenza (rollback all'istantanea pre-turno) e conversazione annullabile come
> unità (ANNULLA riporta a prima di `parla con …`). Vedi §13 (terminali).
>
> **Novità v0.27.0 — «Revisione totale, Lotto 1» (correttezza).** Una sola
> modifica di grammatica: la **copula plurale** si estende a stati e contatori,
> i cui nomi sono spesso plurali (`Le vite sono un contatore.`, `Le luci sono uno
> stato.`, `Le luci sono accese.`, `Le vite partono da 3.`). `def_stato`,
> `def_stato_valore` e `def_contatore` usano ora `_copula` (era `"è"`);
> `def_contatore_iniziale` accetta `"parte" | "partono"`. Riservata aggiunta:
> `partono`. LALR(1) 0-ambiguo (VARIABILE resta disgiunto da ENTITA). Le altre
> voci del Lotto 1 sono **runtime/semantica** e non toccano l'EBNF: `accesa↔spenta`
> opposte di default, `lascia` bloccato al buio, iniziale-maiuscola che preserva i
> nomi propri. Vedi §10.
>
> **Novità v0.26.0 — «A6: sinonimi di verbo».** `"ghermisci" è come prendi.`
> rimappa una parola-nuova (quotata) a un verbo di libreria: a runtime il parser la
> riscrive nel canonico, così si comporta identicamente senza una regola per ogni
> oggetto. Nuova regola **`def_sinonimo`** (`TESTO_QUOTATO "è" "come" VERBO "."`),
> distinta da `def_verbo` sul lookahead `come` vs `un`. Riservata aggiunta: `come`.
> Vedi §12.
>
> **Nota sulle release 0.20.0, 0.21.0 e 0.23.0.** Sono state **senza modifiche di
> grammatica**: A1 pronomi e anafora (0.20.0, parser dei comandi del giocatore), A3
> comandi di servizio ANNULLA/ANCORA/TRASCRIZIONE (0.21.0, runtime), e il
> collaudatore statico `collaudo.py` (0.23.0, strumento esterno). Non compaiono in
> questa EBNF perché non sono sintassi d'autore.
>
> **Novità v0.25.0 — «A5: movimento degli NPC».** Un personaggio (o altro oggetto)
> può cambiare stanza, così il mondo non sembra un museo. Due conseguenze nuove
> nella regola `conseguenza`: **`cons_png_va`** (`ENTITA "va" PREP_LUOGO ENTITA`,
> deterministica: `la guardia va nel corridoio`) e **`cons_png_cambia`**
> (`ENTITA "cambia" "stanza"`, casuale: `il gatto cambia stanza`, una stanza
> adiacente a caso pescata da `mondo.rng`). Se la mossa coinvolge la stanza del
> giocatore, il motore lo annuncia. Riservate aggiunte: `va`, `cambia`. La forma
> casuale **non** usa `va in una stanza adiacente` (collide col lexer su `PREP_LUOGO`
> `in`): `cambia stanza` è l'equivalente LALR-safe. Vedi §11.
>
> **Novità v0.24.0 — «A4: buio e luce».** Una stanza può essere dichiarata **al
> buio** (`La cantina è buia.`) e un oggetto può essere una **fonte di luce**
> (`La torcia illumina.`). In una stanza buia priva di una fonte di luce accesa
> raggiungibile il motore mostra «È buio pesto.» e blocca esamina/prendi/metti (le
> uscite restano percorribili). Una sola novità di grammatica: la regola di
> capacità **`def_illumina`** (`ENTITA "illumina" "."`). Il buio della stanza NON
> ha una regola dedicata: `buia` è una **proprietà speciale** riconosciuta nel
> transformer (per radice `bui-`), come `prendibile`. Vedi §10.
>
> **Novità v0.22.0 — «A2: varietà nelle risposte»:** una descrizione può avere
> **più varianti**, con due politiche. `La descrizione del mare è una di: "…", "…".`
> (casuale, mai due volte di fila la stessa) e `La descrizione del faro è in
> sequenza: "…", "…".` (rotazione, l'ultima resta). La regola `def_descrizione`
> delega il valore a `descr_valore` (`descr_singola` | `descr_casuale` |
> `descr_sequenza`). La casualità usa un generatore del mondo con **seme fisso**
> (riproducibile; lo stato è catturato da ANNULLA). Vedi §9.
>
> **Novità v0.19.0 — «Lezioni dallo stress-test di genere»** (vedi §8):
> - **A7** **Verbi intransitivi**: `"accelera" è un comando senza oggetto.`
>   (`verbo_con_oggetto` / `verbo_senza_oggetto`).
> - **A8** **Inventario iniziale del giocatore**: `Il giocatore ha la torcia.`
>   (`def_giocatore_inventario`).
> - **A9** **Esito temporale senza testo** («tick» silenzioso): `dire "…"`
>   opzionale in eventi e demoni (regola inline `_esito_temporale`).

## 1. Modello di compilazione (due passate + preprocessore)

La compilazione di un file `.fav` avviene in tre fasi:

- **Passata 0 — Preprocessore degli import** (`espandi_inclusioni`): espande le
  direttive `Includi "file.fav".` in un unico sorgente, **prima** del parsing.
  La direttiva non raggiunge mai il parser, quindi non incide sulla grammatica.
  In questa fase il sorgente è normalizzato in forma **NFC** (A3, 0.18.0) e nella
  tipografia (apostrofi/virgolette curve → dritte).
- **Passata 1 — Scanner / symbol table** (`costruisci_symbol_table`): raccoglie i
  nomi dichiarati di stanze e oggetti (**ENTITÀ**), di stati e contatori
  (**VARIABILE**) e le coppie di direzioni personalizzate. Riconosce sia la copula
  `è` sia `sono` (A5). Estrae i verbi multi-parola per il terminale `VERBO_MULTI`
  (lo scanner `"…" è un comando` intercetta anche la coda `senza oggetto`).
- **Passata 2 — Parsing LALR(1)** (`costruisci_parser` + `FavellaTransformer`): la
  grammatica concreta viene generata per-file sostituendo i terminali chiusi, poi
  un parser **LALR(1)** produce l'AST, trasformato nell'oggetto `Mondo`.

**Invariante fondamentale:** la grammatica è **LALR(1), non ambigua per
costruzione**. I nomi (ENTITÀ/VARIABILE/DIREZIONE) sono *terminali chiusi*
(alternanza dei soli simboli dichiarati). Ogni eventuale conflitto emerge a
build-time come `GrammarError`, mai come scelta silenziosa a runtime.

## 2. Scheletro statico (EBNF)

Le `__ENTITA__`, `__VARIABILE__`, `__DIREZIONE_ALT__` sono **segnaposto**
sostituiti per-file con le regex dei simboli noti (vedi §3). La sintassi è quella
di Lark (EBNF con azioni `-> nome`).

```ebnf
    start: dichiarazione+

    ?dichiarazione: def_stanza
                  | def_oggetto
                  | def_verbo
                  | def_descrizione
                  | def_posizione
                  | def_posto
                  | def_proprieta
                  | def_opposti
                  | def_alias
                  | def_connessione
                  | def_regola
                  | def_giocatore
                  | def_stato
                  | def_stato_valore
                  | def_contatore
                  | def_contatore_iniziale
                  | def_contenitore
                  | def_supporto
                  | def_personaggio
                  | def_dialogo_inizio
                  | def_battuta
                  | def_opzione
                  | def_direzioni
                  | def_evento
                  | def_demone
                  | def_giocatore_capacita
                  | def_giocatore_inventario
                  | def_capacita_oggetto
                  | def_illumina
                  | def_sinonimo
                  | def_di_scena          // [1.3.0 / M-8]
                  | def_anche_in          // [1.3.0 / M-8]
                  | def_uscite_anonime    // [1.3.0 / M-8]
                  | def_png_ha            // [1.3.0 / M-10]
                  | def_argomento         // [1.3.0 / M-10]
                  | def_titolo            // [1.3.0 / M-6]
                  | def_autore
                  | def_prologo
                  | def_messaggio
                  | def_comandi           // [1.4.0]
                  | def_stato_calcolato   // [1.5.0 / C2]
                  | def_testo             // [1.5.0 / C9]
                  | def_tempo_libero      // [1.5.0 / C10]
                  | def_arrivo            // [1.5.0 / C12]
                  | def_riga_stato        // [1.5.0]
                  | def_ifid              // [1.5.0]
                  | def_demoni_fine_turno // [1.5.0 / D]

    // --- COPULA FLESSIBILE NEL NUMERO (A5) ---
    _copula: "è" | "sono"

    // --- DEFINIZIONI BASE ---
    def_stanza: ENTITA _copula "una" "stanza" "."
    def_oggetto: ENTITA _copula "una" "cosa" "."
    def_contenitore: ENTITA _copula "un" "contenitore" "."
    def_supporto: ENTITA _copula "un" "supporto" "."
    def_personaggio: ENTITA _copula "un" "personaggio" "."
    // [A7] Un comando può essere TRANSITIVO (storico) o INTRANSITIVO ('senza
    // oggetto'). Dopo "comando" il lookahead "." vs "senza" distingue → 0-ambiguo.
    def_verbo: TESTO_QUOTATO "è" "un" "comando" "senza" "oggetto" "." -> verbo_senza_oggetto
             | TESTO_QUOTATO "è" "un" "comando" "."                   -> verbo_con_oggetto
    // [A6] Sinonimo di verbo: '"ghermisci" è come prendi.'. Inizia con
    // TESTO_QUOTATO come def_verbo; dopo '"…" è' il lookahead "come" vs "un"
    // distingue → LALR(1) 0-ambiguo.
    def_sinonimo: TESTO_QUOTATO "è" "come" VERBO voluto? "."
                | TESTO_QUOTATO "è" "come" TESTO_QUOTATO voluto? "."   // [1.2.0]
    // [1.4.1] «(voluto)»: il cambio di significato di un verbo del motore è inteso.
    voluto: "(" "voluto" ")"
    // [A2] Il valore della descrizione è delegato a descr_valore: stringa singola
    // (storico) o varianti casuali / in sequenza. Dopo "è" il lookahead
    // TESTO_QUOTATO | "una" | "in" distingue le tre forme → LALR(1) 0-ambiguo.
    def_descrizione: "La" "descrizione" _PREP_DESCR ENTITA ( "se" condizione )? "è" descr_valore "."
    descr_valore: TESTO_QUOTATO                                            -> descr_singola
                | "una" "di" ":" TESTO_QUOTATO ( "," TESTO_QUOTATO )*      -> descr_casuale
                | "in" "sequenza" ":" TESTO_QUOTATO ( "," TESTO_QUOTATO )* -> descr_sequenza
    def_posizione: ENTITA _copula PREP_LUOGO ENTITA "."
    // [1.1.0] Posto iniziale di un oggetto. Inizia con "Il" come def_giocatore e
    // def_dialogo_inizio: il lookahead "posto" vs "giocatore"/"dialogo" decide.
    def_posto: "Il" "posto" _PREP_DESCR ENTITA "è" TESTO_QUOTATO "."
    def_proprieta: ENTITA _copula PROPRIETA "."
    // [A4] Fonte di luce: 'La torcia illumina.'. Capacità (come 'dà N spazi'):
    // inizia con ENTITA, dopo cui il lookahead "illumina" distingue da
    // è/sono/si/collega/dà/al → LALR(1) 0-ambiguo. Il buio della stanza
    // ('La cantina è buia.') è una proprietà speciale (def_proprieta), non una regola.
    def_illumina: ENTITA "illumina" "."
    def_opposti: PROPRIETA "e" PROPRIETA "sono" "opposte" "."
    // [1.5.0 / L12] 'si chiamano anche' e più nomi in una riga.
    def_alias: ENTITA "si" ( "chiama" | "chiamano" ) "anche" TESTO_QUOTATO ( ( "," | "e" ) TESTO_QUOTATO )* "."
    // [1.5.0 / C13] Un'uscita con una condizione (e il testo per chi prova a passare).
    def_connessione: ENTITA "collega" DIREZIONE "a" ENTITA uscita_condizionata? "."
    uscita_condizionata: "se" condizione ( ( ";" | "," )? "altrimenti" TESTO_QUOTATO )?
    def_giocatore: "Il" "giocatore" ( "comincia" | "inizia" | "parte" ) PREP_LUOGO ENTITA "."

    // --- CAPACITÀ DI TRASPORTO (Livello 7) E INVENTARIO INIZIALE (A8) ---
    // [1.3.0 / L-1] Singolare e numeri in lettere (senza un/uno/una).
    def_giocatore_capacita: "Il" "giocatore" "può" "portare" _numero ( "oggetti" | "oggetto" ) "."
    // [A8] Inventario iniziale: dopo 'Il giocatore' il lookahead "ha" distingue da
    // "comincia/inizia/parte" (posizione) e "può" (capacità) → 0-ambiguo.
    def_giocatore_inventario: "Il" "giocatore" "ha" ENTITA "."
    def_capacita_oggetto: ENTITA "dà" _numero ( "spazi" | "spazio" ) "."
    _numero: NUMERO | NUMERO_PAROLA

    // --- [1.3.0 / M-8] SCENA E TOPOLOGIA ---
    // Dopo 'ENTITA è' il lookahead "di"/"anche" è disgiunto da PROPRIETA (keyword
    // a priorità più alta), PREP_LUOGO e "una"/"un"/"uno" → LALR(1) 0-ambiguo.
    def_di_scena: ENTITA _copula "di" "scena" "."
    def_anche_in: ENTITA _copula "anche" PREP_LUOGO ENTITA "."
    // Inizia con "Le": un'ENTITA che comincia con 'Le' vince per lunghezza.
    def_uscite_anonime: "Le" "uscite" "nominano" "solo" "le" "stanze" "visitate" "."

    // --- [1.3.0 / M-10] PERSONAGGI CHE TENGONO OGGETTI, ARGOMENTI ---
    // Dopo ENTITA il lookahead "ha" è disgiunto da è/sono/si/collega/dà/illumina/al.
    def_png_ha: ENTITA "ha" ENTITA "."
    // Inizia con "Se" maiuscolo: nessun'altra dichiarazione comincia così.
    def_argomento: "Se" "chiedi" a_chi? ENTITA "di" argomento_chiavi ( "se" condizione )? ":" _esito_temporale "."
    a_chi: PREP_AZIONE | "ad"
    argomento_chiavi: TESTO_QUOTATO ( "oppure" TESTO_QUOTATO )*

    // --- [1.3.0 / M-6] PRESENTAZIONE DELLA STORIA ---
    def_titolo: "Il" "titolo" "è" TESTO_QUOTATO "."
    def_autore: _L_APOSTROFO "autore" "è" TESTO_QUOTATO "."
    def_prologo: "Il" "prologo" "è" TESTO_QUOTATO "."
    def_messaggio: "Il" "messaggio" TESTO_QUOTATO "è" TESTO_QUOTATO "."
    _L_APOSTROFO: /[Ll]'/

    // --- [1.4.0] PULSANTI-VERBO: come il giocatore dà i comandi ---
    def_comandi: "I" "comandi" "si" modo_comandi "."
    modo_comandi: "scrivono"                                                 -> modo_testo
                | "scelgono" "con" "i" "pulsanti"                            -> modo_pulsanti
                | "scrivono" "oppure" "si" "scelgono" "con" "i" "pulsanti"   -> modo_entrambi

    // --- [1.5.0] TESTI CON UN NOME, TEMPO, RIGA DI STATO, IFID, DEMONI ---
    def_testo: "Il" "testo" TESTO_QUOTATO "è" TESTO_QUOTATO "."
    def_tempo_libero: TESTO_QUOTATO "non" "fa" "passare" "il" "tempo" "."
    def_riga_stato: "La" "riga" "di" "stato" "è" TESTO_QUOTATO "."
    def_ifid: _L_APOSTROFO "ifid" "è" TESTO_QUOTATO "."
    def_demoni_fine_turno: "I" "demoni" "guardano" "la" "fine" "del" "turno" "."

    // --- STATO ASTRATTO (stati e contatori) ---
    // [0.27.0/A] _copula (è|sono) e "parte"|"partono": i nomi di stato/contatore
    // sono spesso plurali ('le vite', 'i punti', 'le munizioni').
    // [1.5.0 / L4] «(voluto)»: lo legge l'interfaccia, non la storia.
    def_stato: VARIABILE _copula "uno" "stato" voluto? "."
    def_stato_valore: VARIABILE _copula PROPRIETA "."
    // [1.5.0 / C2] Stato calcolato: dopo PROPRIETA il lookahead "quando" vs ".".
    def_stato_calcolato: VARIABILE _copula PROPRIETA "quando" condizione "."
    def_contatore: VARIABILE _copula "un" "contatore" voluto? "."
    def_contatore_iniziale: VARIABILE ( "parte" | "partono" ) "da" _numero "."

    // --- TOPOLOGIA: DIREZIONI PERSONALIZZATE ---
    def_direzioni: DIREZIONE "e" DIREZIONE "sono" "direzioni" "opposte" "."

    // --- ESITO TEMPORALE (A9): battuta opzionale + conseguenze ---
    // Regola INLINE condivisa da eventi e demoni: o 'dire "…"' con conseguenze in
    // coda, OPPURE una o più conseguenze SENZA testo (tick silenzioso). Dopo ':'
    // il lookahead "dire" vs primo-token-di-conseguenza distingue → 0-ambiguo.
    // [1.3.0 / M-1] 'e adesso' (o 'adesso') anche davanti alla prima conseguenza.
    // [1.5.0 / C5, C1] 'e poi dire "…"' e 'e basta' nella stessa ripetizione delle
    // conseguenze (dopo "e": "adesso" | FIRST(conseguenza) | "poi" | "basta").
    _esito_temporale: "dire" TESTO_QUOTATO _coda_dire?
                    | ( "e"? "adesso" )? conseguenza ( "e" _seguito )*
    _coda_dire: "e" "adesso" conseguenza ( "e" _seguito )*
              | "e" _chiusura ( "e" _seguito )*
    _seguito: "adesso"? conseguenza
            | _chiusura
    _chiusura: poi_dire | basta
    poi_dire: "poi" "dire" TESTO_QUOTATO
    basta: "basta"

    // --- EVENTI A TURNI ---
    def_evento: "Al" "turno" _numero ":" _esito_temporale "." -> evento_al
              | "Ogni" _numero ( "turno" | "turni" ) ":" _esito_temporale "." -> evento_ogni

    // --- DEMONI / EVENTI CONDIZIONALI (Livello 8) ---
    def_demone: "Ogni" "turno" "se" condizione ":" _esito_temporale "." -> demone_ogni
              | "Quando" condizione ( "diventa" "vera" )? prima_volta? ":" _esito_temporale "." -> demone_quando
              // [1.3.0 / M-7] Timer che parte da un fatto (N turni dopo il fronte di salita).
              | _numero ( "turno" | "turni" ) "dopo" "che" condizione ":" _esito_temporale "." -> demone_dopo

    // --- NPC E DIALOGHI ---
    // [1.5.0 / C12] L'arrivo: dopo 'Quando il giocatore' il lookahead "entra".
    def_arrivo: "Quando" "il" "giocatore" "entra" PREP_LUOGO ENTITA prima_volta? ( "se" condizione )? ":" _esito_temporale "."
    def_dialogo_inizio: "Il" "dialogo" _PREP_DESCR ENTITA "comincia" "con" TESTO_QUOTATO "."
    // [0.33.0 / Tema 4b] Battuta CONDIZIONALE: clausola 'se' opzionale dopo il
    // testo (parità con def_descrizione). Dopo il 2° TESTO_QUOTATO il lookahead
    // "se" vs "." è disgiunto → 0-ambiguo. Più battute per lo stesso nodo si
    // accumulano: a render-time vince la prima vera, le incondizionate fanno da
    // fallback (NodoDialogo.battute_condizionali). Vedi §16.
    def_battuta: ENTITA "al" "nodo" TESTO_QUOTATO "dice" TESTO_QUOTATO ( "se" condizione )? "."
    def_opzione: "Al" "nodo" TESTO_QUOTATO "l'" "opzione" TESTO_QUOTATO ( "se" condizione )? opzione_esito ( "e" "adesso" conseguenza ( "e" "adesso"? conseguenza )* )? "."
    opzione_esito: "conduce" "al" "nodo" TESTO_QUOTATO -> esito_conduce
                 | "chiude" "il" "dialogo"             -> esito_chiude

    // --- REGOLE (INVECE DI) ---
    // [1.3.0 / M-9] Tre fasi (Invece/Prima/Dopo), ramo 'altrimenti', categorie.
    // [1.5.0 / L10, C3] Più verbi ('oppure') e 'per la prima volta'.
    def_regola: fase_regola "di" ( VERBO_MULTI | VERBO ) altri_verbi? regola_target? prima_volta? ( "se" condizione )? ":" _esito_temporale ramo_altrimenti? "."
    altri_verbi: ( "oppure" ( VERBO_MULTI | VERBO ) )+
    prima_volta: "per" "la" "prima" "volta"
    fase_regola: "Invece" -> fase_invece
               | "Prima"  -> fase_prima
               | "Dopo"   -> fase_dopo
    ramo_altrimenti: ";"? "altrimenti" ":"? _esito_temporale
    regola_target: ( ENTITA | DIREZIONE | categoria ) ( PREP_AZIONE ( ENTITA | categoria ) )?
    categoria: "qualcosa" ( "di" PROPRIETA )?

    // --- CONDIZIONI (logica booleana: OR < AND < atomo) ---
    ?condizione: cond_or
    ?cond_or: cond_and ( "oppure" cond_and )+ -> make_or
            | cond_and
    ?cond_and: cond_base ( "e" cond_base )+ -> make_and
             | cond_base
    ?cond_base: cond_possesso
              | cond_possesso_neg
              | cond_posizione_giocatore
              | cond_posizione_giocatore_neg
              | cond_proprieta
              | cond_proprieta_neg
              | cond_variabile
              | cond_variabile_neg
              | cond_variabile_uguali
              | cond_variabile_uguali_neg
              | cond_contatore_eq
              | cond_contatore_neq
              | cond_contatore_gte
              | cond_contatore_gt
              | cond_contatore_lt
              | cond_contatore_lte
              | cond_probabilita
              | cond_posizione_oggetto        // [1.3.0 / G-6]
              | cond_posizione_oggetto_neg
              | cond_png_ha                   // [1.3.0 / M-10]
              | cond_png_ha_neg
              | cond_non_gruppo
              | "(" cond_or ")"
    cond_possesso: "il" "giocatore" "ha" ENTITA
    cond_possesso_neg: "il" "giocatore" "non" "ha" ENTITA
    cond_posizione_giocatore: "il" "giocatore" _copula PREP_LUOGO ENTITA
    cond_posizione_giocatore_neg: "il" "giocatore" "non" _copula PREP_LUOGO ENTITA
    cond_proprieta: ENTITA _copula PROPRIETA
    cond_proprieta_neg: ENTITA "non" _copula PROPRIETA
    cond_variabile: VARIABILE "è" PROPRIETA
    cond_variabile_neg: VARIABILE "non" "è" PROPRIETA
    // [0.34.0 / Tema 3] Confronto stato↔stato per INDIREZIONE: 'X è come Y' (Y è un
    // altro STATO). Il marcatore "come" è OBBLIGATORIO: senza, 'VARIABILE è VARIABILE'
    // collide con 'VARIABILE è PROPRIETA' (cond_variabile), perché ogni nome di stato
    // è anche una WORD/valore-letterale lecito → ambiguità reale. La keyword "come"
    // separa i due casi in modo STRUTTURALE: dopo 'VARIABILE è'/'non è' è disgiunta
    // da PROPRIETA, da {NUMERO,"["} (operando_confronto) e dalle keyword almeno/più/
    // meno/al → LALR(1) 0-ambiguo. ("come" è già riservata da def_sinonimo, in un
    // contesto sinistro distinto: TESTO_QUOTATO, non VARIABILE.)
    cond_variabile_uguali: VARIABILE "è" "come" VARIABILE
    cond_variabile_uguali_neg: VARIABILE "non" "è" "come" VARIABILE
    // [0.31.0 / Tema 1b] Il termine di confronto è un operando_confronto: NUMERO
    // letterale OPPURE il valore di un contatore '[forza]' → confronti
    // grandezza↔grandezza. FIRST(operando_confronto) = {NUMERO, "["} resta
    // disgiunto da PROPRIETA (cond_variabile) e dalle keyword almeno/più/meno/al.
    cond_contatore_eq: VARIABILE "è" operando_confronto
    cond_contatore_neq: VARIABILE "non" "è" operando_confronto
    cond_contatore_gte: VARIABILE "è" "almeno" operando_confronto
    cond_contatore_gt: VARIABILE "è" "più" "di" operando_confronto
    cond_contatore_lt: VARIABILE "è" "meno" "di" operando_confronto
    cond_contatore_lte: VARIABILE "è" "al" "massimo" operando_confronto
    // [0.32.0 / Tema 2c] Condizione PROBABILISTICA: vera con probabilità N/M,
    // pescata da Mondo.rng. Unico cond_base senza operando a sinistra: keyword
    // dedicata "càpita" → 0-ambiguo.
    cond_probabilita: "càpita" "(" NUMERO "su" NUMERO ")"
    cond_non_gruppo: "non" "(" cond_or ")"
    // [1.3.0 / G-6] Dove stanno oggetti e personaggi. Dopo 'ENTITA è' il lookahead
    // PREP_LUOGO è disgiunto da PROPRIETA → 0-ambiguo. 'se il gatto è qui' è
    // cond_proprieta con la proprietà speciale 'qui' (vedi §22): come parola
    // chiave, 'qui' vincerebbe su ogni proprietà nello stato dopo la copula.
    cond_posizione_oggetto: ENTITA _copula PREP_LUOGO ENTITA
    cond_posizione_oggetto_neg: ENTITA "non" _copula PREP_LUOGO ENTITA
    // [1.3.0 / M-10] Dopo ENTITA il lookahead "ha" / "non" "ha" è disgiunto da _copula.
    cond_png_ha: ENTITA "ha" ENTITA
    cond_png_ha_neg: ENTITA "non" "ha" ENTITA

    // --- CONSEGUENZE (clausola 'e adesso') ---
    ?conseguenza: ENTITA _copula PREP_LUOGO ENTITA -> cons_spostamento
                | ENTITA _copula PROPRIETA          -> cons_proprieta
                // [1.3.0 / M-2] Togliere una proprietà: 'il panno non è più bagnato'.
                | ENTITA "non" _copula "più" PROPRIETA -> cons_proprieta_via
                // [1.3.0 / M-8] Uscite che cambiano in partita.
                | ENTITA "collega" DIREZIONE "a" ENTITA -> cons_collega
                | ENTITA "non" "collega" "più" DIREZIONE -> cons_scollega
                // [1.3.0 / M-10] L'oggetto passa a un personaggio.
                | ENTITA "ha" ENTITA               -> cons_png_riceve
                | "il" "giocatore" _copula PREP_LUOGO ENTITA -> cons_giocatore_sposta
                // [1.5.0 / C4] 'va in' mostra sempre la stanza, 'si ritrova in' mai.
                | "il" "giocatore" "va" PREP_LUOGO ENTITA -> cons_giocatore_va
                | "il" "giocatore" "si" "ritrova" PREP_LUOGO ENTITA -> cons_giocatore_ritrova
                // [1.5.0 / N6] Un segnale per l'ospite.
                | "segnala" TESTO_QUOTATO -> cons_segnala
                | ENTITA "va" PREP_LUOGO ENTITA  -> cons_png_va
                | ENTITA "cambia" "stanza"       -> cons_png_cambia
                // [0.33.0 / Tema 4a] Buio COMMUTABILE di una stanza: 'la radura
                // diventa buia' / '… diventa illuminata'. Dopo ENTITA il lookahead
                // "diventa" è disgiunto da _copula/"va"/"cambia"; ENTITA è disgiunto
                // da VARIABILE → non collide con 'VARIABILE "diventa" …'. La PROPRIETA
                // (buia/illuminata/chiara) è classificata nel transformer per radice.
                | ENTITA "diventa" PROPRIETA     -> cons_stanza_buio
                | VARIABILE "è" PROPRIETA        -> cons_variabile
                // [0.32.0 / Tema 2b] Scelta casuale fra VALORI DI STATO: 'il meteo
                // diventa uno fra sereno, pioggia, nebbia'. Condivide il prefisso
                // VARIABILE "diventa" con cons_contatore_set; dopo "diventa" il
                // lookahead "uno" (qui) vs {NUMERO,"[","un"} (operando) decide →
                // 0-ambiguo ("uno" ≠ "un").
                | VARIABILE "diventa" "uno" "fra" PROPRIETA ( "," PROPRIETA )* -> cons_scelta_stato
                // [0.34.0 / Tema 3] Copia stato↔stato per INDIREZIONE: 'il
                // corteggiato diventa il preferito' (Y è un altro STATO). Forma
                // NUDA: dopo "diventa" il lookahead VARIABILE è disgiunto da "uno"
                // (cons_scelta_stato) e da FIRST(operando)={NUMERO,"[","un"}
                // (cons_contatore_set) → 0-ambiguo. Niente marcatore perché non c'è
                // alcun 'diventa PROPRIETA' che competa (a differenza del confronto).
                | VARIABILE "diventa" VARIABILE  -> cons_variabile_copia
                // [0.31.0 / Tema 1a + casualità] La QUANTITÀ è un operando (NUMERO,
                // valore di contatore [forza], o 'un numero fra A e B').
                | "aumenta" VARIABILE ( "di" operando )?    -> cons_aumenta
                | "diminuisci" VARIABILE ( "di" operando )? -> cons_diminuisci
                | VARIABILE "diventa" operando   -> cons_contatore_set
                // [1.3.0 / M-7] Moltiplicazione, divisione intera, resto, limiti.
                | "moltiplica" VARIABILE "per" operando -> cons_moltiplica
                | "dividi" VARIABILE "per" operando     -> cons_dividi
                | "riduci" VARIABILE "modulo" operando  -> cons_modulo
                | VARIABILE "resta" "fra" operando "e" operando -> cons_limita
                | "vinci" TESTO_QUOTATO?         -> cons_vinci
                | "perdi" TESTO_QUOTATO?         -> cons_perdi
                | "termina" TESTO_QUOTATO?       -> cons_termina

    // --- OPERANDO-QUANTITÀ (Tema 1a + estrazione casuale, 0.31.0) ---
    // Ciò che produce un intero al momento dell'uso. Le tre forme partono da
    // token disgiunti (NUMERO | "[" | "un") → LALR(1) 0-ambiguo. La forma
    // "[" VARIABILE "]" rispecchia l'interpolazione [nome] dei testi.
    operando: NUMERO                                  -> operando_numero
            | "[" VARIABILE "]"                        -> operando_variabile
            | "un" "numero" "fra" NUMERO "e" NUMERO    -> operando_casuale
    // Operando dei CONFRONTI fra contatori: solo letterale o valore di contatore
    // (niente estrazione casuale in una condizione).
    operando_confronto: NUMERO                 -> operando_numero
                      | "[" VARIABILE "]"       -> operando_variabile
```

## 3. Terminali

### 3.1 Terminali fissi

```ebnf
    // [0.28.0/D] regex con CONFINE DESTRO sulle forme semplici (insieme articolato
    // completo): 'in'/'nel'/'sul'… non si staccano più dall'inizio di un aggettivo
    // monoparola ('è incisa' ≠ 'in'+'cisa'). Apostrofo (nell'/sull') senza confine.
    PREP_LUOGO: /nell'|sull'|(?:in|nel|nello|nella|nei|negli|nelle|sul|sullo|sulla|sui|sugli|sulle)(?![a-zA-ZÀ-ÿ0-9'])/i
    // [1.3.0 / G-7] Con confine destro e con termine, provenienza e luoghi impropri.
    PREP_AZIONE: /(?:sull'|nell'|all'|dall')|(?:sullo|sulla|sugli|sulle|sul|sui|su|contro|con|nello|nella|negli|nelle|nel|nei|in|allo|alla|agli|alle|al|ai|a|dallo|dalla|dagli|dalle|dal|dai|da|sopra|sotto|dentro|dietro|verso)(?![a-zA-ZÀ-ÿ0-9'])/i
    _PREP_DESCR: "di" | "del" | "dei" | "della" | "dell'" | "degli" | "delle"
    VERBO: WORD
    WORD: /[a-zA-ZÀ-ÿ0-9']+/
    NUMERO.2: /-?[0-9]+/                         // [1.3.0 / M-7] anche negativi
    // [1.3.0 / L-1] Numeri in lettere (senza un/uno/una), solo in _numero.
    NUMERO_PAROLA.1: /(?:zero|due|tre|…|venti|trenta|…|cento)(?![a-zA-ZÀ-ÿ0-9'])/i
    PROPRIETA.-1: /[a-zA-ZÀ-ÿ0-9']+/
    // [1.3.0 / G-1] Ogni parola chiave X delle regole diventa un terminale filtrato
    // con confine destro e senza maiuscole: _KW_X: /(?:x)(?![a-zA-ZÀ-ÿ0-9'])/i
    TESTO_QUOTATO: /"(\\.|[^"\\])*"/
```

Note di disambiguazione lessicale:

- **`PROPRIETA`** è un aggettivo di stato coniato, **monoparola**, a priorità
  **bassa** (`.-1`): i keyword strutturali vincono sempre la contesa lessicale.
- **`NUMERO`** ha priorità **alta** (`.2`): un token tutto-cifre si risolve a
  numero (contatori e capacità), non a proprietà.
- **`PREP_AZIONE`** (A4, 0.18.0) include le forme articolate, simmetriche a
  `PREP_LUOGO`. La sovrapposizione fra i due terminali è innocua: non sono mai
  validi nello stesso stato LALR.
- **`_PREP_DESCR`** (A2, 0.18.0) include `dei`. È un terminale unico filtrato
  (maximal-munch).

### 3.2 Terminali CHIUSI generati per-file

Sostituiti in Passata 2 dai simboli raccolti in Passata 1
(`costruisci_grammatica`):

```ebnf
    DIREZIONE.2: /(?:__DIREZIONE_ALT__)\b/i
    VERBO_MULTI.3: /(?:__VERBI_MULTI__)\b/i
    ENTITA: /__ENTITA__/i
    VARIABILE: /__VARIABILE__/i
```

- **`ENTITA`** — alternanza chiusa dei nomi di stanze e oggetti dichiarati (più
  gli pseudo-simboli `inventario` e `nulla`). Articolo iniziale **opzionale**,
  confine di parola finale `\b`, ordinamento per lunghezza decrescente
  (longest-match). Supporta nomi **multiparola**.
- **`VARIABILE`** — alternanza chiusa degli «stati»/contatori dichiarati,
  **disgiunta** da `ENTITA`. [1.3.0] Contiene sempre `turno` (§22.6).
- **`DIREZIONE`** — forme di base più le direzioni personalizzate dichiarate.
- **`VERBO_MULTI`** (0.18.0 / B6) — alternanza chiusa dei verbi personalizzati
  **multi-parola** dichiarati, con spazi flessibili (`\s+`) e priorità **alta**
  (`.3`). Vale anche per i verbi multi-parola dichiarati **intransitivi** (A7).
- Un terminale chiuso **vuoto** diventa la regex `[^\s\S]` (non matcha mai).

```ebnf
    %import common.WS
    %ignore WS
    COMMENT: /#[^\n]*/
    %ignore COMMENT
```

## 4. Lessico ausiliario (fuori grammatica)

Alcuni elementi vivono **dentro** `TESTO_QUOTATO` e sono perciò invisibili alla
grammatica (zero rischio di ambiguità): l'interpolazione `[nome]`, la direttiva
`Includi "file.fav".`, e la parola-comando dei verbi personalizzati (mono e
multi-parola, transitivi e intransitivi).

## 5. Vincoli di stabilità

- La grammatica resta **LALR(1) 0-ambigua**; una guardia permanente nella suite
  verifica «1 albero / 0 conflitti» a ogni costrutto.
- Il *vocabolario nuovo* (alias, verbi, etichette di nodo, testi delle opzioni,
  path di import) si introduce **sempre tra virgolette**.

## 6. Semantica dei demoni (Livello 8)

I demoni sono due produzioni che riusano `condizione` e l'esito temporale,
valutati a **fine turno** dopo gli eventi a tempo.

- **`demone_ogni` — `Ogni turno se [cond]: …`** (a **livello**): scatta a ogni
  turno in cui la condizione è vera.
- **`demone_quando` — `Quando [cond] (diventa vera)?: …`** (sul **fronte di
  salita**): scatta nel turno in cui la condizione passa da falsa a vera, e
  **ogni volta** che lo rifà. Se la condizione torna falsa e poi di nuovo vera
  (il giocatore esce da una stanza e ci rientra), il demone riscatta. Per un
  evento una tantum va guardato con uno stato:
  `Quando il giocatore è nell'orto e la visita è nuova: … e adesso la visita è fatta.`
  `Demone.era_vera` è inizializzato quando la partita comincia (dalla 1.3.0 in
  `imposta_posizione_iniziale`, col giocatore già al suo posto; prima a fine
  compilazione, quando `se il giocatore è in <partenza>` risultava falsa e il
  demone scattava al primo turno), quindi una condizione già vera alla partenza
  non produce un fronte.
- **`demone_dopo` — `N turni dopo che [cond]: …`** (1.3.0): il fronte di salita
  apre un conto alla rovescia; scatta N turni dopo, una volta. Vedi §22.6. *(Fino alla 1.0.0 questa spec
  diceva «una sola volta»: era sbagliata, il codice ha sempre fatto così. Test:
  `test_quando_riscatta_a_ogni_fronte`.)*

## 7. Consolidamento v0.18.0 — semantica delle integrazioni

(Invariato rispetto alla 0.18.0: regole a 2 oggetti con `se`, posizione/
teletrasporto del giocatore, testo d'esito, verbi multi-parola. Vedi
`grammatica-0.18.0.md`.)

## 8. Lezioni dallo stress-test di genere — semantica v0.19.0

Tre integrazioni nate costruendo un **simulatore di guida testuale** (un genere
fuori dall'asse del design originale): i punti d'attrito sono diventati primitive.

- **A7 (verbi intransitivi).** `dichiara_verbo(verbo, intransitivo=True)` popola
  `Mondo.verbi_intransitivi` (sottoinsieme di `verbi_personalizzati`). In
  `carica_azioni` i verbi custom si dividono: i **transitivi** vanno all'azione
  `_personalizzata`, gli **intransitivi** a `_personalizzata_intransitiva`. A
  runtime un verbo intransitivo raggiunge la **fase delle regole globali**, dove
  una `Invece di accelera: …` senza bersaglio lo gestisce. Vale anche multi-parola.
- **A8 (inventario iniziale).** `def_giocatore_inventario` registra l'oggetto in
  `_pending_inventario_iniziale`; in `valida_post` l'oggetto è messo in
  `Mondo.inventario`. Oggetto inesistente = errore bloccante. Un oggetto per frase.
- **A9 (esito temporale senza testo).** La regola inline `_esito_temporale`
  rende opzionale la battuta `dire "…"` di eventi e demoni, a patto che ci sia
  almeno una conseguenza. Il runtime stampa la battuta solo se non vuota.

Riservate aggiunte da questo ciclo: `senza`, `oggetto` (A7).

## 9. Varietà nelle risposte — semantica v0.22.0 (A2)

`def_descrizione` delega il valore a **`descr_valore`**, che ha tre forme alias:

- **`descr_singola`** (`"…"`): una stringa, comportamento storico.
- **`descr_casuale`** (`una di: "a", "b", …`) e **`descr_sequenza`**
  (`in sequenza: "a", "b", …`): il transformer costruisce una
  **`VariantiDescrizione(testi, politica)`** (`strutture.py`).

A render-time, `strutture._descrizione_attuale` risolve una `VariantiDescrizione`
chiamando `.scegli(mondo)`: **sequenza** avanza un indice interno (sull'ultima
resta); **casuale** pesca da `mondo.rng` (`random.Random(SEME_CASUALE_DEFAULT)`)
evitando di ripetere subito l'ultima variante. `mondo.rng` e gli indici sono
**stato del mondo**: catturati e ripristinati dalle istantanee di **ANNULLA**.
Riservata aggiunta: `sequenza`.

## 10. Buio e luce — semantica v0.24.0 (A4)

Il pattern «stanza buia finché non hai una luce», universale nell'IF, è una
primitiva del motore.

- **Stanza al buio.** `La cantina è buia.` non ha una regola di grammatica
  dedicata: `buia` è una **proprietà speciale**, riconosciuta nel transformer
  (`_applica_proprieta`) per **radice** (`bui-` → buia/buio/buie), che imposta
  `Stanza.buia = True`. È l'unica proprietà ammessa su una stanza (ogni altra
  resta un errore). Il buio è **statico** (la stanza non si «illumina» da sé): la
  luce nel mondo cambia accendendo/spegnendo le fonti, non la stanza. *(Così fino
  alla 0.32.0: dalla 0.33.0 una conseguenza lo commuta, `la radura diventa buia`,
  §16.)*
- **Fonte di luce.** `La torcia illumina.` è la regola di capacità **`def_illumina`**
  (`ENTITA "illumina" "."`), additiva e order-independent (crea-su-riferimento),
  che imposta `Oggetto.illumina = True`. Riservate aggiunte: `buia`, `buio`,
  `illumina`.
- **Visibilità.** `Mondo.c_e_luce()` (in `strutture.py`) è vero se la stanza
  corrente non è buia **oppure** è raggiungibile una fonte `illumina` accesa.
  «Accesa» = `illumina` **e** non «spenta» (folding per radice `spent-`, così
  l'interazione con le opposte accesa/spenta è automatica; una torcia senza stato
  illumina sempre). La raggiungibilità riusa `oggetti_raggiungibili()`: una fonte
  dentro un **contenitore chiuso** non illumina; una in mano (inventario) o una
  che brilla a terra nella stanza sì.
- **Runtime.** In una stanza buia senza luce, `mostra_stanza`/`guarda` stampano
  «È buio pesto.» (niente descrizione, oggetti, uscite) ed `esamina`/`prendi`/
  `metti` rispondono «È troppo buio per vederci.». Le **uscite restano
  percorribili** (il movimento funziona alla cieca). Le regole d'autore
  (`Invece di esamina X`) hanno la precedenza sulla logica di default: un autore
  può rendere qualcosa percepibile anche al buio. **Grammatica LALR(1) 0-ambigua**
  per costruzione (`def_illumina` distinta dopo ENTITA sul lookahead `illumina`).

## 11. Movimento degli NPC — semantica v0.25.0 (A5)

I personaggi (Livello 5b) erano statici: i demoni (Livello 8) forniscono già il
*quando*, mancava la conseguenza di *movimento*. Due conseguenze nuove (classe
`ConseguenzaMovimentoPNG`), usabili in regole, eventi, demoni e opzioni di dialogo:

- **`cons_png_va`** — `la guardia va nel corridoio` (deterministica): sposta il
  personaggio nella stanza indicata (validata a compile-time come esistente).
- **`cons_png_cambia`** — `il gatto cambia stanza` (casuale): lo sposta in una
  stanza **adiacente** scelta a caso fra le uscite della stanza in cui si trova,
  usando `mondo.rng` (riproducibile e ANNULLA-safe, come le varianti A2). Senza
  uscite, il personaggio resta dov'è.
- **Annunci.** Se la mossa coinvolge la stanza del giocatore — l'NPC ne **esce**
  («La guardia se ne va verso nord.», con la direzione se la destinazione è
  adiacente; «… se ne va.» altrimenti) o vi **entra** («Il gatto arriva.») — il
  motore accoda un messaggio in `Mondo.annunci`. Le conseguenze restano **pure**
  (non stampano): il loop di gioco svuota la coda (`_stampa_annunci`) dopo ogni
  blocco di conseguenze (eventi/demoni a fine turno, regole, scelte di dialogo).
  `annunci` è stato di sessione, escluso dalle istantanee di ANNULLA.
- **LALR-safe.** Entrambe iniziano con `ENTITA`; dopo l'entità il lookahead
  distingue `_copula` (spostamento/proprietà) da `va` e `cambia`. La forma casuale
  evita di proposito `va in una stanza adiacente`, che collide col lessico su
  `PREP_LUOGO` `in`: `cambia stanza` è l'equivalente privo di collisioni.
  Riservate aggiunte: `va`, `cambia`.

## 12. Sinonimi di verbo — semantica v0.26.0 (A6)

`"ghermisci" è come prendi.` (`def_sinonimo`) registra in `Mondo.sinonimi_verbo`
una mappa parola-nuova → verbo di libreria. A differenza di un verbo personalizzato
(`"spingi" è un comando.`, che richiede una regola `Invece di` per ogni oggetto),
un sinonimo **rimappa** al verbo di libreria: il parser dei comandi (`gioco._esegui_comando`)
riscrive la parola-comando in testa nel canonico **prima** di ogni altro
trattamento, così il sinonimo eredita tutto — regole `Invece di prendi …`, anafora,
logica di default. Come per gli alias di oggetto, il sinonimo serve **l'input del
giocatore**; nelle regole d'autore vale il verbo canonico. Il bersaglio dev'essere
un verbo noto al motore (`VERBI_VALIDI`), altrimenti il sinonimo è morto (warning
non bloccante). Riservata aggiunta: `come`. La parola-nuova è **monoparola** a
runtime (in testa al comando). **Grammatica LALR(1) 0-ambigua** (`def_sinonimo`
distinta da `def_verbo` sul lookahead `come` vs `un`).

## 13. Cassetto A — robustezza e diagnostica v0.30.0

Quattro rifiniture a basso rischio, una sola delle quali tocca l'EBNF.

- **A1 — nomi non validi (Passata 1).** Ogni nome dichiarato (entità, stato,
  contatore, direzione personalizzata, verbo multiparola) diventa un terminale
  CHIUSO generato per-file, incassato in un letterale regex `/…/`. Un carattere
  come `/` lo chiude in anticipo e corrompe l'intera grammatica: in passato
  l'autore vedeva un `GrammarError` interno e incomprensibile, su una riga della
  grammatica *generata*. `valida_nomi_dichiarati` lo intercetta **prima** di
  costruire il parser, con un errore d'autore localizzato (riga, colonna,
  carattere incriminato) e codice diagnostico `nome-non-valido`. Alfabeto
  ammesso nei nomi: lettere (anche accentate, `À-ÿ`), cifre, spazi e l'apostrofo
  — lo stesso del terminale `WORD`.

- **A2 — punto dentro le virgolette: RIMANDATO.** Lo scanner di Passata 1 svuota
  le stringhe quotate (`_RE_QUOTATO`); un punto-fine-frase scritto *dentro* le
  virgolette viene rimosso con la stringa, fondendo due frasi e facendo cadere
  l'errore su una riga lontana. Una diagnostica proattiva non è perseguibile
  senza falsi positivi: la continuazione legittima `dire "X."` seguita a capo da
  `e adesso …` è **indistinguibile**, in Passata 1, dall'errore — distinguere
  richiederebbe il parser, che la Passata 1 deliberatamente non è. La regola
  d'autore «il punto va fuori dalle virgolette» resta documentata nel manuale.

- **A3 — `dire` opzionale nelle regole.** Unica modifica di grammatica (vedi
  §2): `def_regola` riusa l'inline `_esito_temporale`. Il transformer estraeva
  già la risposta per tipo (stringa opzionale, default `""`), quindi i metodi
  restano invariati; a runtime una regola con risposta vuota NON stampa una riga
  vuota (guardia `if regola.risposta:`, come per eventi e demoni).

- **A4 — idioma di direzione.** `"sinistra" è come est.` non rimappa una
  direzione: `è come` (`def_sinonimo`) vale **solo per i verbi**. Decisione:
  mantenere l'idioma esistente — più pulito — `Sinistra e destra sono direzioni
  opposte.` (`def_direzioni`), e **migliorare l'avviso**: quando il bersaglio di
  `è come` è una forma di direzione, il warning lo dice esplicitamente e indica
  l'idioma corretto, invece del generico «non è un verbo noto». Nessuna modifica
  di grammatica.

## 14. Tema 1 — i contatori si parlano (operando-quantità) v0.31.0

Fino alla 0.30.0 i contatori erano **celle isolate**: aritmetica e confronti
solo contro **costanti letterali**. La 0.31.0 li fa parlare introducendo
l'**operando**, l'unità che produce un intero al momento dell'uso.

- **Modello.** Un `Operando` (in `strutture.py`) ha un solo metodo,
  `valore(mondo) -> int`. Tre concretizzazioni:
  - **`OperandoNumero`** (`di 3`) — un intero letterale.
  - **`OperandoVariabile`** (`di [forza]`) — il valore corrente di un contatore;
    un contatore mai impostato, o uno «stato» non numerico, vale **0** (stessa
    tolleranza di `CondizioneContatore`). La forma `[x]` rispecchia
    l'interpolazione `[x]` dei testi: in entrambi i casi significa «il valore
    corrente di x».
  - **`OperandoCasuale`** (`di un numero fra 2 e 6`) — un'estrazione uniforme
    nell'intervallo **chiuso** `[min, max]`, pescata da `mondo.rng` (il
    generatore seedato del mondo, `random.Random(SEME_CASUALE_DEFAULT)`). Estremi
    invertiti (`fra 6 e 2`) riordinati. Essendo `mondo.rng` **stato del mondo**,
    le istantanee di **ANNULLA** lo catturano e lo ripristinano: rigiocando la
    stessa azione si riottiene la stessa estrazione (come per A2/A5).

- **Quantità (Tema 1a).** Le tre conseguenze di contatore prendono un `operando`
  (regola `operando`, tutte e tre le forme): `cons_aumenta`/`cons_diminuisci`
  (`… di operando`, default `OperandoNumero(1)` se `di` è assente) e
  `cons_contatore_set` (`… diventa operando`). `ConseguenzaContatore.esegui`
  risolve `self.valore.valore(mondo)` al momento dell'applicazione.

- **Confronti (Tema 1b).** Le sei `cond_contatore_*` prendono un
  `operando_confronto` (`NUMERO` o `[VARIABILE]`, **niente** estrazione casuale).
  `CondizioneContatore.valuta` risolve la soglia `self.valore.valore(mondo)` a
  ogni valutazione: il confronto è **dinamico** (se la cella di destra cambia, il
  confronto cambia). Abilita le relazioni *relative* (gelosie, soglie mobili,
  danno ∝ statistica) che prima richiedevano batterie di demoni a soglia.

- **Grammatica e disambiguazione.** Le tre forme dell'operando iniziano con
  token **disgiunti** (`NUMERO`, `"["`, `"un"`): un solo token di lookahead
  sceglie l'alternativa, quindi `è più di 3` (NUMERO) e `è più di [forza]`
  (VARIABILE) convivono senza conflitti. Le parentesi quadre `[` `]`, prima
  presenti solo **dentro** `TESTO_QUOTATO` (invisibili alla grammatica), sono ora
  due terminali letterali anonimi: non collidono con nulla perché fuori dalle
  stringhe non comparivano. **LALR(1) 0-ambiguo** per costruzione (guardia
  permanente estesa ai nuovi costrutti).

- **Diagnostica.** Un contatore citato **solo** come operando (`di [bonus]`, o
  come termine di confronto `è più di [bonus]`) è considerato **usato** dal
  linter (`_variabili_in_operando` alimenta sia il raccoglitore delle condizioni
  sia quello delle conseguenze): non genera più un falso «dichiarato ma mai
  usato». Il VARIABILE è un terminale **chiuso**, quindi un nome non dichiarato
  non parsa affatto (errore d'autore precoce, non un riferimento morto).

- **Serializzazione (IDE).** `_operando_to_json` espone il letterale come **int
  semplice** (forma storica, retrocompatibile) e le forme dinamiche come oggetto:
  `{"kind":"var","name":…}` e `{"kind":"rand","min":…,"max":…}`.

- **Scartato — 1c «valore successivo».** Il cambio di marcia (`sali di una
  marcia`) avrebbe richiesto un concetto di «scala ordinata» di stati. Valutato e
  **non fatto**: le N regole esplicite (`Quando la marcia è prima: …`) sono più
  leggibili di un nuovo concetto, e il principio 6 (la semplicità è una feature)
  pesa di più del risparmio. Vedi `espansione-oltre-0.29.md`.

## 15. Tema 2 (resto) — casualità d'autore non-numerica v0.32.0

La 0.31.0 aveva esposto la sola casualità *numerica* (l'operando `un numero fra A
e B`). La 0.32.0 completa il Tema 2 con i due costrutti **non numerici**, che
condividono la stessa infrastruttura: `Mondo.rng`, il generatore con seme fisso
(`SEME_CASUALE_DEFAULT`) catturato dalle istantanee di ANNULLA, già in uso per le
varianti di descrizione (A2) e il movimento NPC casuale (A5).

- **2b — scelta casuale fra valori di stato (`cons_scelta_stato`).**
  `il meteo diventa uno fra sereno, pioggia, nebbia` costruisce una
  **`ConseguenzaSceltaStato(nome, valori)`** (`strutture.py`); a runtime `esegui`
  assegna `mondo.variabili[nome] = mondo.rng.choice(valori)`. È casualità
  **simbolica** — i valori sono parole-stato (PROPRIETA), non interi — e perciò
  **distinta** dall'estrazione numerica dell'operando (`un numero fra A e B`):
  l'una assegna un valore di *stato*, l'altra produce una *quantità*. L'elenco ha
  sempre ≥1 elemento (la grammatica richiede una PROPRIETA dopo `fra`); con un
  solo valore la scelta è deterministica. La forma **non** sostituisce
  `ConseguenzaVariabile` (`il meteo è sereno`, valore fisso): la affianca.

- **2c — condizione probabilistica (`cond_probabilita`).** `càpita (N su M)`
  costruisce una **`CondizioneProbabilita(N, M)`**; `valuta` ritorna
  `mondo.rng.randint(1, M) <= N`, cioè vera con probabilità **N/M** (estremi
  inclusi: `M su M` è sempre vera, `0 su M` mai). È pensata per i demoni
  (`Ogni turno se càpita (1 su 4): …`), ma è un `cond_base` a tutti gli effetti:
  componibile con `e`/`oppure`/`non` e usabile in regole, opzioni e descrizioni
  condizionali. **Impurità dichiarata:** valutarla *avanza* l'RNG — inevitabile
  per una pesca — quindi va usata con consapevolezza in condizioni valutate più
  volte nello stesso turno; per i demoni `Ogni turno se` è esattamente il
  comportamento voluto (un imprevisto a turno).

- **ANNULLA-safe.** `Mondo.rng` è stato del mondo (non è fra i `_CAMPI_VOLATILI`):
  l'istantanea pre-turno lo `deepcopy`a, e l'undo lo ripristina. Conseguenza:
  disfare un turno **riavvolge anche il caso**, e ripetere l'azione/turno ottiene
  lo stesso esito (verificato dai test `*_annulla_safe`). Vale per 2b come per 2c,
  esattamente come per l'estrazione numerica di 0.31.0 e per A2/A5.

- **Grammatica e disambiguazione.** Entrambi i costrutti restano **LALR(1)
  0-ambigui** (guardia permanente estesa). 2b condivide il prefisso
  `VARIABILE "diventa"` con `cons_contatore_set` ma se ne stacca al token
  successivo (`"uno"` vs `FIRST(operando) = {NUMERO, "[", "un"}`; `uno ≠ un` per
  maximal-munch). 2c parte dalla keyword dedicata `càpita`, disgiunta da ogni
  altro FIRST di `cond_base`; le `(` `)` sono terminali già esistenti e `su` è un
  literal anonimo (lexer contestuale). Riservata aggiunta: **`càpita`**.

- **Serializzazione (IDE).** `_conseq_to_json` espone la scelta come
  `{"op":"pick","name":…,"values":[…]}`; `_cond_to_json` espone la probabilità
  come `{"op":"chance","num":N,"den":M}`. Il linter conta lo stato assegnato solo
  via `cons_scelta_stato` come **usato** (niente falso «dichiarato ma mai usato»).

## 16. Tema 4 — il mondo che cambia in scena v0.33.0

Due limiti dal lato della *messa in scena*, indipendenti, entrambi superficie su
infrastruttura già esistente. (4c — creazione di oggetti — è stata pesata e
rimandata: vedi la nota in testa al documento.)

- **4a — buio commutabile (`cons_stanza_buio`).** Il buio di stanza
  (`Stanza.buia`, §10) nasceva **statico**: solo `La cantina è buia.` all'avvio.
  La conseguenza `ENTITA "diventa" PROPRIETA` lo rende **dinamico**:
  `e adesso la radura diventa buia.` spegne la luce, `… diventa illuminata.` (o
  `chiara`) la riaccende. Il transformer `cons_stanza_buio` classifica la PROPRIETA
  per **radice** riusando il folding di concordanza (`utils.radice_proprieta`):
  `bui-` → buio (`buia`/`buio`/`buie`), `illuminat-`/`chiar-` → luce; ogni altra
  proprietà è un **errore d'autore gentile** («usa 'buia' oppure
  'illuminata'/'chiara'»). Costruisce una **`ConseguenzaBuioStanza(id_stanza, buio)`**
  (`strutture.py`); a runtime `esegui` imposta `stanza.buia = buio`. La validità del
  **bersaglio come stanza** è verificata in `_valida_conseguenze` (differita: la
  stanza può essere dichiarata dopo); un oggetto/personaggio con lo stesso nome dà
  un errore localizzato. **ANNULLA-safe** senza RNG: `Stanza.buia` è stato del mondo,
  catturato/ripristinato dalle istantanee pre-turno (verificato da un test dedicato).
  La logica di visibilità (`Mondo.c_e_luce()`, fonti `illumina`) resta invariata: il
  buio commutato interagisce con le torce come quello statico.

- **4b — battuta di nodo condizionale (`def_battuta` esteso).** Le descrizioni di
  oggetti/stanze avevano già le varianti `se` («prima vera vince», §9); la battuta
  di un nodo di dialogo no — un'**asimmetria**. La regola guadagna una clausola
  `( "se" condizione )?` opzionale dopo il testo. `NodoDialogo` accumula le battute
  condizionali in **`battute_condizionali`** (lista ordinata di `(Condizione, testo)`),
  mentre `battuta` resta la **base** incondizionata (fallback; più incondizionate →
  l'ultima vince, come le descrizioni). A render-time `NodoDialogo.battuta_attuale(mondo)`
  ritorna la prima battuta condizionale vera, altrimenti la base — riuso esatto del
  meccanismo di `_descrizione_attuale`. Il loop di gioco (`gioco._mostra_nodo`) chiama
  `battuta_attuale`. Le condizioni referenziano stati/contatori/entità via terminali
  **chiusi** (VARIABILE/ENTITA), perciò sono **auto-validate** (un nome non dichiarato
  non parserebbe). I segnaposto `[nome]` nelle battute condizionali sono ispezionati
  dal linter (`_raccogli_testi`). La serializzazione IDE espone ancora la sola battuta
  base (`"line": nodo.battuta`): le varianti condizionali sono d'autore, non prodotte
  dai costruttori visuali — round-trip fuori ambito, come per le opzioni avanzate.

- **Grammatica e disambiguazione.** Entrambi restano **LALR(1) 0-ambigui** (guardia
  permanente estesa). 4a: dopo `ENTITA` il lookahead `"diventa"` è disgiunto da
  `_copula`/`"va"`/`"cambia"`, e `ENTITA` è disgiunto da `VARIABILE` (le forme
  `VARIABILE "diventa" …` partono da un terminale diverso). 4b: dopo il secondo
  `TESTO_QUOTATO` il lookahead `"se"` vs `"."` è disgiunto. Nessun terminale nuovo,
  nessuna parola riservata aggiunta (`diventa`/`se` erano già riservate).

## 17. Tema 3 — lo stato che parla allo stato (indirezione) v0.34.0

Un solo potere nuovo, deliberatamente piccolo: assegnare/confrontare uno «stato»
contro il **contenuto di un altro stato**, non più solo contro un valore letterale.
Caso d'uso reale (il tester Pietro, «La Talpa»: impersonare un personaggio; dating
A2: ricordare/copiare una scelta). Pesato con prudenza — l'indirezione è mezzo passo
verso le variabili dei linguaggi veri — e tenuto **minimo e marcato**.

- **Copia (`cons_variabile_copia`).** `VARIABILE "diventa" VARIABILE`:
  `e adesso il corteggiato diventa il preferito.` Il transformer normalizza i due
  nomi e costruisce **`ConseguenzaVariabileCopia(nome, sorgente)`** (`strutture.py`);
  a runtime `esegui` fa `mondo.variabili[nome] = mondo.variabili.get(sorgente)` (una
  sorgente non impostata propaga `None`). Forma **nuda**, senza marcatore: dopo
  `"diventa"` non c'è alcun `diventa PROPRIETA` che competa, quindi `VARIABILE` è
  l'unico parse possibile → 0-ambiguo.

- **Confronto (`cond_variabile_uguali` / `cond_variabile_uguali_neg`).**
  `VARIABILE "è" "come" VARIABILE` (e `… "non" "è" "come" …`):
  `se il corteggiato è come il preferito: …`. Costruisce
  **`CondizioneVariabileUguali(nome, altro)`**; `valuta` confronta i due valori
  correnti (`mondo.variabili.get(nome) == mondo.variabili.get(altro)`; due stati
  non impostati sono considerati uguali). La negazione avvolge in `CondizioneNot`.
  Il marcatore **`come`** è strutturalmente necessario (vedi sotto).

- **Perché `come` solo nel confronto.** Il termine a destra è un `VARIABILE`, che è
  ANCHE una WORD: nel **confronto** `VARIABILE "è" VARIABILE` collide con
  `VARIABILE "è" PROPRIETA` (`cond_variabile`, confronto con un letterale) — ogni
  nome di stato è un valore-letterale lecito, quindi l'ambiguità è **reale** (ogni
  uso del costrutto la innescherebbe), non un caso limite. La keyword-letterale
  `come` (priorità sul WORD/PROPRIETA) la elimina alla radice. Nella **copia**
  l'ambiguità non esiste (nessun `diventa PROPRIETA`), perciò la forma resta nuda e
  più naturale. `come` era già riservata da `def_sinonimo` (`"x" è come prendi`), in
  un contesto sinistro distinto (`TESTO_QUOTATO`, non `VARIABILE`): nessuna collisione.

- **Riservato agli stati; diagnostica.** La forma nuda vale solo fra due **stati**.
  La copia/confronto fra **contatori** ha già il valore fra parentesi `[nome]`
  (§14), più espressivo. La coerenza di tipo è verificata in `valida_post`
  (DIFFERITA: lo stato a destra può essere dichiarato dopo): un nome è un contatore
  se il suo valore nel mondo è un intero, altrimenti uno stato. Un **mismatch**
  stato↔contatore — o l'uso della forma nuda fra due contatori — produce un errore
  d'autore gentile che indirizza alla forma corretta (`[nome]` per i contatori). Il
  linter conta ENTRAMBI i nomi (bersaglio e sorgente/termine) come **usati**, così
  nessuno dei due risulta falsamente «dichiarato ma mai usato».

- **ANNULLA-safe.** La copia muta `Mondo.variabili`, già parte delle istantanee
  pre-turno; il confronto è puro; niente RNG. L'undo riavvolge fedelmente.

- **Serializzazione (IDE).** `_conseq_to_json` espone la copia come
  `{"op":"varCopy","name":…,"from":…}`; `_cond_to_json` espone il confronto come
  `{"op":"varEq","name":…,"other":…}` (la negazione via `{"op":"not",…}`). I
  decompilatori `_serializza_conseguenza`/`_serializza_condizione` ricostruiscono
  `X diventa Y` e `X è come Y` (negato: `X non è come Y`).

## 18. Il posto iniziale degli oggetti v1.1.0

È l'equivalente dell'*initial appearance* di Inform 7, ridotto all'osso.

- **Sintassi.** `Il posto della mappa è "Su un mobile, una MAPPA piegata della provincia.".`
  La preposizione articolata è la stessa di `def_descrizione` (`_PREP_DESCR`); il
  testo è una stringa singola, con i segnaposto `[nome]` come ogni testo d'autore.
  Nessuna clausola `se` e nessuna variante: il posto descrive *come si trova*
  l'oggetto all'inizio, non uno stato che cambia.

- **Semantica.** Il transformer registra la frase in `Oggetto.posto` (differita a
  `valida_post`, quindi l'ordine delle frasi non conta). A runtime `mostra_stanza`
  stampa, dopo la descrizione della stanza, i posti di tutti gli oggetti della
  stanza per cui `Oggetto.al_suo_posto()` è vero; quegli oggetti
  **non** compaiono in «Puoi vedere qui». Le frasi sono raccolte in **un solo
  capoverso**, nell'ordine di collocazione: per questo ciascuna va scritta
  autonoma («Sul sedile, un DIARIO…», non «Accanto, un DIARIO…»), perché deve
  reggere anche quando le altre sono sparite. `al_suo_posto()` vale finché
  `Oggetto.spostato` è falso: il segno diventa vero alla prima chiamata di
  `Mondo.rimuovi_da_posizione` (prendere, una conseguenza di spostamento, il
  movimento di un personaggio) e non torna più falso. Un oggetto preso e poi
  lasciato, anche nello stesso punto, ricompare nell'elenco generico: la frase
  d'autore non descriverebbe più il vero stato delle cose.

- **Validazione.** Posto per un'entità inesistente o per una **stanza**: errore
  bloccante. Più posti per lo stesso oggetto: avviso, vale l'ultimo. Posto per un
  oggetto che non comincia *direttamente* in una stanza (in un contenitore, su un
  supporto, in inventario, nel nulla): avviso, la frase non sarebbe mai mostrata.
  Il testo del posto passa per il controllo dei segnaposto come le descrizioni.
  Dopo l'inventario iniziale il segno `spostato` viene azzerato per tutti gli
  oggetti: conta solo ciò che accade in gioco.

- **ANNULLA-safe.** `posto` e `spostato` sono attributi dell'oggetto, già compresi
  nelle istantanee pre-turno: annullare una presa riporta la frase in scena.

- **Riservata.** `posto` entra fra le parole riservate: un'entità non può
  chiamarsi solo «posto» (nomi composti come «posto di blocco» restano leciti).
  *(Dichiarata dalla 1.1.0, applicata davvero dalla 1.3.0: `NOMI_VIETATI`, §22.3.)*

## 19. Consolidamento v1.1.0 — semantica verificata con Il Viaggiatore

Nessuna regola di grammatica nuova. Scrivere *Il Viaggiatore* (39 luoghi, 13
personaggi, 6 finali) ha messo alla prova il motore su una storia lunga; qui si
fissa ciò che è emerso, così che la spec descriva il motore com'è.

- **`Quando` riscatta a ogni fronte.** Vedi §6: il demone scatta ogni volta che
  la condizione passa da falsa a vera, non una volta per partita. Un evento una
  tantum si guarda con uno stato.

- **Precedenza delle regole `Invece di`.** Una regola con bersaglio
  (`Invece di getta il cibo: …`) vince sempre su quella generica sullo stesso
  verbo (`Invece di getta: …`), in qualunque ordine siano scritte. Fra regole
  senza bersaglio vince la prima dichiarata.

- **Il parser viene prima delle regole.** Se il giocatore nomina un oggetto che
  non è raggiungibile, il motore risponde «Non vedo…» senza valutare le regole:
  una regola su un oggetto lontano non scatta mai.

- **`"x" è come <verbo>` vale per i verbi della libreria.** Per un verbo
  dichiarato dall'autore (`"getta" è un comando.`) il sinonimo non ne eredita le
  regole: ogni variante va dichiarata come comando a sé (`"lancia il cibo"`).

- **`è in inventario` e la capienza.** La conseguenza `e adesso X è in inventario`
  non controlla `Il giocatore può portare N oggetti` (lo fa solo il prendere del
  giocatore): l'inventario può superare la capienza. Il comportamento resta
  quello della 1.0; dalla 1.1.0 il compilatore lo segnala con un **avviso**, una
  volta per oggetto, quando la storia dichiara una capienza.
  Test: `test_capienza_avviso_su_spostamento_in_inventario`.

- **Descrizioni e battute con `se`.** Vince la prima variante la cui condizione è
  vera, nell'ordine di scrittura; quella senza condizione fa da ripiego.

- **Opzioni di dialogo.** Si scelgono per numero o per testo, anche parziale.

- **ANCORA e ANNULLA.** Fino alla 1.2.0 `Mondo.ultimo_comando` era stato *di
  sessione*, fuori dalle istantanee: dopo `prendi X`, `annulla`, il comando
  `ancora` ripeteva proprio `prendi X`. **Dalla 1.2.1** è stato del mondo, dentro
  le istantanee: ANNULLA lo riporta al valore di prima del turno disfatto, e
  `ancora` ripete il comando che lo precedeva (o dice che non c'è nulla da
  ripetere). La grammatica non cambia: la spec resta questa. `ultimo_comando` si
  aggiorna solo quando un comando consuma un turno fuori dialogo (lo stesso
  momento in cui si registra l'istantanea di ANNULLA): i comandi di dialogo e
  quelli di servizio non lo toccano.
  Test: `test_ancora_dopo_annulla_ripete_il_comando_disfatto`.

- **Determinismo.** Tutto il caso passa da `Mondo.rng`, con seme fisso alla
  compilazione (`SEME_CASUALE_DEFAULT`): la stessa sequenza di comandi riproduce
  lo stesso stato, anche fra sistemi operativi diversi.

- **Limite del collaudo statico.** `favella1 collaudo` non modella le scorte
  (contatori che salgono e scendono, come acqua o cibo): un vicolo cieco per
  risorse esaurite non viene visto.

## 20. Salvare, collaudare giocando, sinonimi per ogni verbo v1.2.0

Le quattro proposte nate da *Il Viaggiatore*, in un'unica versione. Una sola tocca
la grammatica.

- **Sinonimi dei verbi d'autore (grammatica).** `def_sinonimo` ha una seconda
  forma, `TESTO_QUOTATO "è" "come" TESTO_QUOTATO "."`. Il bersaglio può essere un
  verbo della libreria (come prima), un comando dichiarato dall'autore
  (`"lancia" è come getta.`) o, fra virgolette, un comando di più parole
  (`"butta via il cibo" è come "getta il cibo".`). Se il bersaglio non è un verbo
  di libreria la decisione è differita a `valida_post` (`_pending_sinonimi`),
  così il comando può essere dichiarato anche dopo il sinonimo; se non esiste
  nemmeno lì resta l'avviso di sempre. A runtime i sinonimi di più parole
  partecipano al riconoscimento per prefisso più lungo
  (`_match_verbo_multiparola`), poi il sinonimo è riscritto nel suo bersaglio
  prima di ogni altro trattamento: regole `Invece di`, anafora e logica di
  default si comportano come per il verbo originale.

- **SALVA / CARICA (runtime).** `salva [nome]` e `carica [nome]` (anche
  `salvare`, `caricare`, `ripristina`; nome predefinito `partita`) sono comandi
  di servizio come ANNULLA: non consumano un turno, non entrano nella sequenza
  salvata e valgono anche durante una conversazione. Non vengono intercettati se
  l'autore ha dichiarato quel verbo (`"carica" è un comando.` per un fucile).
  - *Cosa si salva.* Non il mondo (sarebbe `pickle`, fragile fra versioni e
    pericoloso con file altrui) ma la **sequenza effettiva dei comandi**
    (`Mondo._registro_comandi`): i turni disfatti con ANNULLA ne escono (la pila
    `_pos_registro`, allineata a `_storia_stati`, ricorda dove tagliare; una
    conversazione è un solo passo, come per ANNULLA), ANCORA vi entra col comando
    che ripete. In più: `ultimo_comando`, il turno, l'impronta della storia e
    l'**impronta SHA-256 dello stato** (`Mondo.impronta_stato()`: luogo, turno,
    esito, dialogo, inventario, variabili, oggetti con posizione, proprietà,
    `spostato` e contenuto, stanze buie, `era_vera` dei demoni, stato di `rng`).
    Il file è JSON (`formato: "favella-salvataggio"`, `versione: 1`).
  - *Come si carica.* `imposta_posizione_iniziale` fotografa il mondo a partita
    non cominciata (`_stato_iniziale`, `_impronta_iniziale`). CARICA controlla
    che il salvataggio sia di questa storia (impronta iniziale), riparte da
    quella fotografia e rigioca la sequenza: la testa senza istantanee
    (`_senza_istantanee`, niente copia profonda a ogni turno), gli ultimi
    `CODA_ANNULLA` = 40 comandi con le istantanee accese, così ANNULLA funziona
    anche subito dopo. La coda comincia sempre fuori da una conversazione. Poi
    ripristina `ultimo_comando` e confronta l'impronta: se differisce (storia
    cambiata dopo il salvataggio) lo dice. Se il rigioco si interrompe, la
    partita in corso resta com'era.
  - *Dove.* `mondo.archivio_salvataggi` (un oggetto con `scrivi(nome, testo)` e
    `leggi(nome)`) se l'host ne fornisce uno; altrimenti file `<nome>.salvataggio`
    nella cartella di lavoro (terminale, playground locale) oppure, sotto Pyodide,
    il `localStorage` del browser con la chiave `favella-salvataggio:<impronta>:<nome>`
    (sito, esportazione HTML).
  - *Determinismo.* Il metodo regge perché il motore è deterministico (§19): il
    caso passa da `Mondo.rng`, seme fisso. Collaudo: 12 partite del Viaggiatore
    fino a 128 comandi, con ANNULLA e ANCORA, ricaricate in un'istanza nuova:
    impronta identica e risposte identiche nei comandi successivi.

- **Collaudo dinamico (strumento).** Nuovo modulo `esploratore.py`, fuori dal
  runtime. `favella1 esplora storia.fav` gioca partite a caso con quattro
  «caratteri» (curioso, maldestro, chiacchierone, frettoloso) che esplorano,
  sbagliano a scrivere, chiedono cose che non ci sono, annullano. Segnala
  ECCEZIONE, ERRORE, SEGNAPOSTO, INVISIBILE, USCITA (gravi: codice d'uscita 1),
  NEGATIVO, CAPIENZA, SILENZIO e gli stalli, con i comandi per riprodurre ogni
  anomalia; misura la copertura di luoghi, nodi di dialogo e oggetti.
  `favella1 collaudo storia.fav --finali` elenca le conseguenze di fine partita
  dichiarate e dice quali sono state raggiunte e da quale partita. `--percorso
  FILE` (ripetibile) gioca per intero una sequenza scritta a mano e fa partire
  l'esploratore anche da ogni stanza nuova che tocca. Stesso seme, stesse partite.

- **Scorte che non crescono (collaudo statico).** La risalita della catena della
  vittoria ora tiene conto del **verso**: «è almeno N» lo produce solo chi fa
  crescere il contatore (`aumenta`, `diventa`), «è meno di N» solo chi lo fa
  calare. Nuova sezione del report, `scorte`: una condizione di regola, demone o
  opzione chiede un contatore almeno N, all'avvio è sotto la soglia e nessuna
  conseguenza lo fa crescere. Il caso «basta all'avvio ma si consuma» non si
  segnala: spesso è voluto (la vita di un nemico).

## 21. Le quattro criticità gravissime (motore 1.2.2)

Nessuna regola di grammatica nuova: il motore 1.2.2 corregge quattro punti in cui
faceva, in silenzio, altro da ciò che l'autore aveva scritto (criticità GS-1…GS-4
di `analisi-critica-1.2.1.md`). Dove una regola scattava già, scatta identica.

- **Regole e sinonimi di libreria (GS-1).** Ogni azione della libreria ha un
  **verbo principale**, il primo dei suoi nomi (`LIBRERIA_AZIONI`): `esamina`,
  `prendi`, `lascia`, `metti`, `usa`, `apri`, `mangia`, `sposta`, `vai`, `guarda`,
  `inventario`, `aiuto`. La ricerca della regola (`gioco._cerca_regola`, con le
  fasi di precedenza di §7: due oggetti, condizionali, semplici, globali) avviene
  in due passate. Nella prima valgono le regole scritte con la parola digitata o
  col nome dell'azione (il comportamento fino alla 1.2.1). Solo se nessuna si
  applica, nella seconda valgono quelle scritte col verbo principale. Così
  `Invece di prendi la mela` vale per `raccogli`, `afferra`, `prendere la mela`;
  `Invece di raccogli la mela`, se c'è, vince su di essa per `raccogli`; `Invece di
  leggi il libro` resta legata a `leggi`. Le azioni dei verbi d'autore
  (`_personalizzata`) non hanno verbo principale: due comandi d'autore non
  diventano sinonimi. L'azione «usare» della 1.2.1 è divisa in `usare`, `aprire`,
  `mangiare`, `spostare`, con la stessa logica di default. Il sinonimo `"x" è come
  y.` resta come in §12 e §20; se `x` è già un verbo di libreria l'avviso dice se
  la dichiarazione non serve (stessa azione) o se ne cambia il significato.

- **Verbi in due azioni (GS-2).** Un verbo può comparire in due azioni della
  libreria solo se una richiede un oggetto e l'altra no (un test lo verifica):
  oggi `guarda` e `osserva`, in «esaminare» e in «guarda». `Mondo.azione_del_verbo`
  sceglie in base all'argomento del comando. Con un oggetto presente vale
  «esaminare». Senza argomento, con `intorno`/`attorno`/`qui`/`qua`/`tutto`, o con
  un argomento che non nomina un oggetto presente (`guarda adesso`, `guarda nord`),
  vale «guarda» (la stanza), come prima. Un nome ambiguo fa la domanda «Quale
  intendi?».

- **Nodi di dialogo (GS-3).** Le etichette dei nodi sono globali (§16). Se due
  personaggi scrivono battute allo stesso nodo, `valida_post` dà un **errore** che
  nomina il nodo e i personaggi: prima battute e opzioni si fondevano in silenzio.
  Resta lecito un nodo comune raggiunto da più dialoghi, se le sue battute sono di
  un solo personaggio.

- **Possesso e capienza (GS-4).** Il giocatore **possiede** ciò che ha addosso
  (`Mondo.giocatore_possiede`): l'inventario e, a ogni livello, il contenuto dei
  contenitori e dei supporti portati, anche chiusi. È la semantica di `se il
  giocatore ha X`. La capienza (`Il giocatore può portare N oggetti.`) conta tutti
  gli oggetti addosso (`numero_oggetti_portati`):
  - `prendi` chiede un posto libero, come prima, e che dopo la presa tutto stia
    nella capienza, contando il contenuto dell'oggetto preso e il suo bonus (uno
    zaino che «dà N spazi» copre ciò che contiene). Tirare fuori un oggetto da uno
    zaino portato non chiede posto (`Mondo.puo_prendere`).
  - `metti X in Y`, con Y portato e X da terra, chiede posto per X e il suo
    contenuto.
  - `lascia X` vale anche per ciò che sta negli oggetti portati.
  - `inventario` conta tutto e mostra, rientrato, il contenuto dei supporti e dei
    contenitori aperti portati.

  Le conseguenze d'autore (`e adesso X è in inventario`) continuano a ignorare la
  capienza (§19).

- **Libreria per mondo.** `Mondo.carica_azioni` lavora su una **copia** della
  libreria: fino alla 1.2.1 le azioni dei verbi d'autore finivano nel dizionario
  globale e passavano alle storie caricate dopo nello stesso processo.

## 22. Tutte le criticità dell'analisi (1.3.0)

La 1.3.0 risolve le criticità gravi, medie e lievi di `analisi-critica-1.2.1.md`
(le gravissime erano già corrette nella 1.2.2, §21). Le frasi valide in 1.2
restano valide e, salvo i punti segnati **cambia**, significano la stessa cosa.

### 22.1 Sessione, turni e demoni (G-5, G-8, G-9, L-3, L-4)

- **Turni.** Un comando che il parser non capisce (verbo ignoto, oggetto che non
  c'è, nome ambiguo, domanda «Cosa vuoi prendere?») o che non riguarda il mondo
  (AIUTO) **non fa passare il tempo**: niente turno, eventi, demoni né istantanea
  di ANNULLA (`Mondo._turno_libero`). **Cambia**: fino alla 1.2.2 ogni refuso
  costava un turno.
- **Uscire.** `esci` è un movimento se nella stanza c'è un'uscita `fuori`;
  altrimenti chiede conferma («Vuoi davvero chiudere la partita? (sì/no)»).
  `ricomincia` chiede conferma. A partita finita ANNULLA, RICOMINCIA e CARICA la
  riaprono; FINE chiude; ogni altro comando ricorda queste possibilità.
- **Demoni `Quando` (G-9).** Il valore di partenza della condizione si registra in
  `imposta_posizione_iniziale`, con il giocatore già al suo posto: `Quando il
  giocatore è in <partenza>` non scatta più al primo turno. La preparazione non
  consuma il generatore casuale (L-4).
- **SALVA/CARICA (L-3)** non intercettano più `carica il carro` o `ripristina il
  generatore` quando il resto del comando nomina un oggetto.

### 22.2 Lessico e diagnostica (G-1, G-2, L-9)

- Ogni parola chiave delle regole è un terminale regex con **confine destro** e
  **senza distinzione di maiuscole** (`_KW_<PAROLA>`): `unta` non si spezza in
  `un`+`ta`, `alto` in `al`+`to`; `invece di` e `Invece di` valgono uguale.
- Gli errori di sintassi sono **tutti** riportati in una compilazione (recupero:
  la frase sbagliata si svuota e si riparte, al massimo 20 volte), in italiano,
  con i terminali descritti a parole e consigli mirati (`o` al posto di `oppure`,
  il punto dentro le virgolette, una proprietà di due parole…).

### 22.3 Invarianti e moduli (G-3, M-11)

- Sono **errori**: un nome vietato (`giocatore`, `posto`, `inventario`, `turno`…,
  `NOMI_VIETATI`), un nome usato per due cose di tipo diverso, un oggetto
  collocato in due posti (anche un personaggio che «ha» un oggetto già collocato).
  Sono **avvisi**: due descrizioni o due valori iniziali diversi, una stanza nata
  solo da `collega` e vuota (con il nome giusto suggerito).
- `Includi la libreria "verbi".` include un modulo della libreria standard senza
  copiarlo; senza `Il giocatore comincia` e con più file, un avviso dice da dove
  partirà la partita.

### 22.4 Verbi e parser del giocatore (G-4, G-7, M-4, M-5)

- **Verbi nuovi della libreria.** `apri`/`chiudi` (oggetti `apribile`),
  `accendi`/`spegni` (`accendibile`), `mangia` (`commestibile`), `bevi`
  (`bevibile`), `aspetta`/`attendi`/`z`, `x` (esamina), `l` (guarda); con risposta
  neutra `tocca`, `spingi`, `tira`, `premi`, `gira`, `rompi`, `colpisci`,
  `indossa`, `togli`, `dai`/`offri`, `mostra`, `annusa`, `ascolta`. I verbi nuovi
  **cedono** (`Azione.cede`): un verbo omonimo dichiarato dall'autore vince. Le
  proprietà `apribile`, `accendibile`, `commestibile`, `bevibile` sono opt-in come
  `prendibile`. L'azione di default che riesce chiama `_riuscita` (vedi 22.7).
- **Direzioni.** `su`, `giù`/`giu`, `nordest`, `nordovest`, `sudest`, `sudovest`
  (anche col trattino), con le opposte; `Su e giù sono direzioni opposte.` è
  lecita. `entra`, `sali`, `scendi`, `esci X` muovono verso `dentro`, `su`, `giù`,
  `fuori` se l'autore non li ha dichiarati come verbi.
- **Preposizioni (G-7).** `PREP_AZIONE` e il parser del giocatore accettano anche
  `a`, `al`…, `da`, `dal`…, `sopra`, `sotto`, `dentro`, `dietro`, `verso`:
  `Invece di dai la mela alla guardia`, `prendi la mela dal tavolo` (controlla da
  dove), `lascia X su Y` (vale `metti`). Le apostrofate (`sull'altare`) si
  staccano dal nome.
- **Divisione degli argomenti** (`gioco._dividi_argomenti`): se tutto il testo
  nomina qualcosa non si divide (`la tazza con il manico`); altrimenti la prima
  preposizione per cui le due metà nominano qualcosa; poi la prima per cui la
  sinistra nomina qualcosa; infine la prima delle preposizioni storiche. Un
  oggetto introdotto da preposizione vale come oggetto (`guarda nel cassetto`).
- **Ricerca per parole.** Ogni parola scritta (articoli e «di» esclusi) deve
  essere una parola del nome o l'inizio di una parola di almeno tre lettere.
  **Cambia**: `ave` non trova più «chiave».
- **Disambiguazione.** «Quale intendi: la chiave rossa o la chiave blu?» (nomi
  della storia, ordine della storia); la risposta (parole o numero d'ordine)
  completa il comando in sospeso; una risposta che non nomina un candidato è un
  comando nuovo. `prendi` preferisce ciò che non si ha già, `lascia`/`metti` ciò
  che si ha.
- **Tutto ed elenchi.** `prendi tutto`, `lascia tutto`, `metti tutto nella cassa`,
  `prendi tutto dal tavolo`, `prendi la chiave e la torcia`: un comando per
  oggetto, **un solo turno**.
- **La stanza** elenca il contenuto dei supporti e dei contenitori aperti
  («Sul tavolo: una mela.»). La frase di posto (§18) resta per i soli oggetti che
  cominciano direttamente in una stanza.
- **Italiano (M-4).** A metà frase il nome ha l'articolo minuscolo e le
  preposizioni si contraggono («Hai messo la chiave nello zaino.»); pronomi e
  aggettivi si accordano («Non puoi prenderla.», «È chiusa.»); le domande usano
  l'infinito («Cosa vuoi prendere?», «Dove vuoi andare?», «Spingi che cosa?» per
  un verbo d'autore). Un segnaposto d'oggetto è minuscolo a metà frase e maiuscolo
  a inizio frase o se scritto con la maiuscola (`[Mela]`), così come il valore di
  uno stato (`[Meteo]` → «Sereno»).

### 22.5 Il modello del mondo (G-6, M-2, M-8, M-10)

- **`cond_posizione_oggetto`**: `se la guardia è in cucina` (la stanza in cui si
  trova, attraverso contenitori, supporti e personaggi), `se la chiave è nella
  scatola` (a qualunque livello), `se la mela è in inventario` (il giocatore la
  possiede), `se X è nel nulla`; con la negazione. `se il gatto è qui` è
  `cond_proprieta` con la proprietà speciale `qui`: come parola chiave, `qui`
  vincerebbe su ogni proprietà nello stato LALR condiviso dopo la copula (`Lo
  stato di Peppe è qui.`).
- **`cons_proprieta_via`** (`X non è più P`) toglie la proprietà per radice.
  `prendibile` si legge e si assegna come una proprietà (è il campo
  `Oggetto.prendibile`).
- **`cons_collega` / `cons_scollega`**: le uscite cambiano in partita, con il
  ritorno (e la sua chiusura, se riportava qui). Le stanze devono essere
  dichiarate; lo scanner di Passata 1 ignora un `collega` in una frase con i due
  punti. Il linter e il collaudo contano le uscite aperte dalle conseguenze.
- **`def_di_scena`**: l'oggetto si esamina ma non compare in «Puoi vedere qui» né
  in `prendi tutto`. **`def_anche_in`**: presente anche in altre stanze (solo
  stanze; avviso se è prendibile). **`def_uscite_anonime`**: la riga «Uscite:»
  tace il nome delle stanze non ancora visitate (`Mondo.stanze_visitate`).
- **`def_png_ha` / `cond_png_ha` / `cons_png_riceve`**: un personaggio tiene
  oggetti (`posizione` = il personaggio); non sono alla portata del giocatore;
  esaminare il personaggio dice «Ha con sé: …»; il personaggio li porta con sé.
- **`def_argomento`**: `Se chiedi alla guardia di "chiave" oppure "custode" [se
  …]: dire "…" [e adesso …].`; il giocatore scrive `chiedi alla guardia della
  chiave`, `domanda ad Anna di Bea`, `chiedi della chiave` (se c'è un solo
  personaggio). Vince il primo argomento, nell'ordine della storia, la cui
  condizione è vera e le cui parole combaciano.

### 22.6 Testi, numeri e tempo (M-1, M-6, M-7)

- `_esito_temporale` accetta `e adesso` o `adesso` anche davanti alla prima
  conseguenza (`…: e adesso la mela è rossa.`).
- In `TESTO_QUOTATO`: `\n` va a capo; `\[` e `\]` sono parentesi quadre letterali
  (arrivano al motore come `U+E000`/`U+E001`). Segnaposto sempre disponibili:
  `[turno]`, `[luogo]`. Testo condizionale `[se COND]…[altrimenti]…[fine]` (non
  annidato; COND si scrive come dopo un `se`, senza `[contatore]`): le condizioni
  sono compilate in `valida_post` con un parser della sola regola `condizione`
  (`costruisci_parser_condizioni`) e conservate in `Mondo.condizioni_testo`.
- `def_titolo`, `def_autore`, `def_prologo`: `gioco.intestazione` apre la partita
  (terminale, IDE, playground, pagina esportata). `def_messaggio` ridefinisce i
  messaggi del motore elencati in `favella_utils.MESSAGGI_MOTORE` (chiave
  sconosciuta = errore con l'elenco delle valide); `[oggetto]` e `[cosa]`.
- `NUMERO` accetta i negativi; `NUMERO_PAROLA` (zero, due…venti, trenta…cento;
  non un/uno/una) vale dove si scrive un numero di turni, spazi, oggetti o il
  valore iniziale (`_numero`); `oggetto`/`spazio` al singolare (L-1).
- `cons_moltiplica`, `cons_dividi` (intera, verso lo zero; per zero non cambia),
  `cons_modulo` (resto fra 0 e N-1), `cons_limita` (`X resta fra A e B`).
- **Il turno.** `turno` è sempre nel terminale `VARIABILE` e si legge come un
  contatore (`se il turno è almeno 10`, `[turno]`); dichiararlo o assegnarlo è un
  errore.
- **`demone_dopo`**: `N turni dopo che COND: …`. Il fronte di salita apre un conto
  alla rovescia di N turni (`Demone.conto`); scatta una volta quando arriva a
  zero; un nuovo fronte durante il conto non lo riapre.

### 22.7 Regole (M-9)

- `def_regola` ha una **fase** (`fase_regola`): `Invece di` (sostituisce
  l'azione), `Prima di` (scatta, poi l'azione prosegue, a meno che la regola non
  chiuda la partita o sposti il giocatore), `Dopo di` (scatta dopo che la logica di
  default è riuscita: `Mondo._azione_riuscita`, impostata da `_riuscita`). Il nodo
  dell'albero resta `def_regola`.
- **`ramo_altrimenti`** (`[;] altrimenti [:] esito`): vale quando la condizione è
  falsa, con la precedenza delle regole semplici. Ogni condizione è valutata al più
  una volta per ricerca (`càpita` non pesca due volte).
- **`categoria`**: `qualcosa` (ogni oggetto) o `qualcosa di P` (ogni oggetto con
  la proprietà P, per radice), anche come secondo oggetto. Precedenza: oggetti
  precisi (due oggetti, poi uno), poi categorie, poi regole globali.
- Le regole `vai <direzione>` seguono le stesse fasi; una regola `Invece di vai`
  che sposta il giocatore, come sempre, non ristampa la stanza.

### 22.8 Linter, istantanee, salvataggi (M-3, L-2, L-5, L-6, L-7)

- Il linter conta le proprietà assegnate da **tutte** le conseguenze (eventi,
  demoni, opzioni, argomenti, rami `altrimenti`) e dai verbi della libreria
  (apribile → aperta/chiusa, accendibile → accesa/spenta); controlla i segnaposto
  in **tutti** i testi (anche demoni, dialoghi, argomenti, `vinci "…"`); un testo
  fra parentesi con punteggiatura (`[Apri gli occhi.]`) non è un segnaposto.
- **Concordanza (L-2).** `radice_proprieta` toglie `-io/-ia/-ie` (se restano
  almeno tre lettere) e l'`h` di `-ch`/`-gh`: bianco/bianchi, vecchio/vecchie,
  lungo/lunghe concordano.
- **Istantanee (L-5).** `Mondo._CAMPI_STATICI` (regole, eventi, dialoghi,
  argomenti, vocabolario, messaggi…) restano fuori da `cattura_stato`.
- **Salvataggi (L-6).** Il salvataggio registra il nome della storia (titolo o
  file). Se l'impronta iniziale è cambiata ma il nome è lo stesso, la partita si
  rigioca sulla nuova versione con un avviso. L'impronta dello stato cresce solo
  per le storie che usano uscite dinamiche, `prendibile` dinamico, stanze
  visitate o timer (`Mondo._stato_esteso`).
- **Copie del motore (L-7).** Un test verifica che i moduli copiati in
  `landingpage/public/favella-engine/engine/` siano identici ai sorgenti.

## 23. I pulsanti-verbo e l'architettura del motore (1.4.0)

La 1.4.0 chiude l'ultima parte di L-7 (`analisi-critica-1.2.1.md`) e realizza
l'idea dei pulsanti-verbo (§8.4 dell'analisi). Una frase nuova; il resto è
motore e strumenti. Le frasi valide in 1.3 restano valide e significano la
stessa cosa; il testo che il motore scrive è identico, byte per byte.

### 23.1 La frase `I comandi si …`

```
I comandi si scrivono.                                   → solo il campo di testo
I comandi si scelgono con i pulsanti.                    → solo i pulsanti
I comandi si scrivono oppure si scelgono con i pulsanti. → entrambi (predefinito)
```

- Vale nelle pagine che mostrano i pulsanti (la pagina esportata con
  `favella1 esporta`, le cassette-gioco del sito). Il terminale resta a testo.
- Senza la frase valgono **entrambi** i modi: il giocatore può scrivere e può
  toccare, e nascondere i pulsanti se non li vuole.
- Due frasi con modi diversi: vale l'ultima, con un avviso.
- Si distingue dalle altre dichiarazioni sul primo token `I` e, dopo `si`, sul
  lookahead `scrivono`/`scelgono`; dopo `scrivono`, `.` o `oppure`. Un nome che
  comincia con «I comandi» (un oggetto `I comandi della nave`) vince per
  lunghezza, come per `Le uscite nominano…` (§22.5). LALR(1) 0-ambiguo (guardia
  nella suite). Le parole nuove non sono riservate.
- `Mondo.modo_comandi` ∈ {`entrambi`, `pulsanti`, `testo`}; dato statico (fuori
  dalle istantanee).

### 23.2 Che cosa propongono i pulsanti (`gioco.pulsanti`)

`pulsanti(mondo)` restituisce, in JSON, ciò che un'interfaccia può proporre
adesso: `modo`, `fase`, `scelte`, `oggetti`, `verbi`, `uscite`, `servizio`. Il
comando si compone come `verbo + " " + primo.testo [+ " " + secondo.testo]`: le
frasi arrivano già scritte in italiano (`alla guardia`, `nella cassa`, `sul
tavolo`) e passano da `elabora_comando` come se il giocatore le avesse scritte.
Regole, turni, ANNULLA e salvataggi non cambiano.

I criteri:

1. **Si filtra solo con ciò che il giocatore sa già**: che cosa porta, che
   cosa vede, chi è un personaggio. Mai con ciò che scoprirebbe provando:
   «Prendi» propone anche ciò che non si lascia prendere (non le persone, a
   meno che una regola ne parli); «Lascia», «Dai» e «Mostra» solo ciò che si
   porta; «Dai» e «Mostra» a un personaggio (o a ciò che una regola nomina come
   secondo oggetto); «Metti» dentro i contenitori e sopra i supporti (`sul
   tavolo`), mai dentro un personaggio. Un primo oggetto compare solo se esiste
   un secondo diverso da lui, quando il secondo è obbligatorio.
2. **Ciò che l'autore ha inventato resta suo.** I verbi d'autore di parole
   nuove e gli argomenti di conversazione, con il campo di testo accanto,
   compaiono solo dopo che il giocatore li ha trovati scrivendo
   (`Mondo.verbi_scoperti`, `Mondo.argomenti_scoperti`: memoria del giocatore,
   che ANNULLA non cancella). Con i soli pulsanti compaiono da subito: non c'è
   altro modo di usarli. Un verbo d'autore che usa una parola della libreria
   (`"accendi" è un comando.`) non è un segreto: ha il suo pulsante, al posto
   di quello della libreria.
3. **Verbi della libreria**: `esamina`, `prendi`, `lascia`, `usa` sempre; gli
   altri quando la storia ne dà un motivo (oggetti apribili o chiusi,
   accendibili o luminosi, commestibili, bevibili; contenitori e supporti) o
   una regola scritta per quel verbo, con le sue preposizioni. `Parla con`
   se la storia ha dialoghi; `Chiedi a` con gli argomenti la cui condizione è
   vera ora (valutata senza consumare il caso).
4. **Fasi**: in un dialogo le opzioni (e «Chiudi la conversazione»), davanti a
   una domanda di conferma «Sì»/«No», davanti a un nome ambiguo i candidati, a
   partita finita «Annulla», «Ricomincia», «Carica». Al buio si vede solo ciò
   che si porta, e le uscite solo con i soli pulsanti (senza il nome della
   stanza); con i soli pulsanti compaiono anche le direzioni che una regola
   `vai` rende percorribili qui e ora.

Verifica: con i soli pulsanti, sulle dieci storie ufficiali, ogni comando
scritto che cambia il mondo nelle partite dell'esploratore ha fra i pulsanti un
equivalente che porta allo stesso identico stato (impronta SHA-256). Restano
fuori solo i comandi a più oggetti (`prendi tutto`, `prendi la chiave e la
torcia`), che con i pulsanti si fanno un oggetto alla volta. Ogni frase
composta con i pulsanti è capita dal parser (un test della suite lo verifica su
tre storie, in entrambi i modi).

### 23.3 L'uscita del motore come flusso di eventi (L-7)

Il motore non scrive più con `print()`: ogni cosa che dice al giocatore è un
`Evento(tipo, testo, stacco, dati)` consegnato a `mondo.uscita`
(`favella_utils.scrivi`). Tipi: `intestazione`, `stanza` (dati: `id`), `testo`,
`elenco`, `domanda`, `dialogo`, `opzione` (dati: `numero`, `scelta`),
`sistema`, `fine` (dati: `esito`), `errore`. `stacco` è la riga vuota prima.

- Senza un'uscita dell'host (`mondo.uscita is None`) gli eventi vanno sul
  flusso standard corrente, esattamente come prima: CLI, TRASCRIZIONE e test che
  leggono stdout non cambiano.
- Gli host raccolgono gli eventi con `raccogli_uscita(mondo)`; `testo()` li
  rimette in fila come il terminale. IDE (sidecar: campo `events`), playground,
  esploratore, pagina esportata e sito non dirottano più stdout.
- CARICA rigioca la partita con un'`UscitaMuta`.
- `mondo.uscita` è fuori dalle istantanee e dall'impronta.

### 23.4 Il compilatore diviso (L-7)

`compilatore.py` è il nucleo: grammatica, transformer, validazione, `Includi`,
`analizza_file`, `analizza_file_strutturato`, `compila_mondo`. Gli strumenti
stanno in `strumenti_ide.py` (analisi per gli editor visuali, riordino,
serializzatore) ed `esportazione.py` (la pagina HTML). I vecchi import
(`from compilatore import esporta_html`) funzionano ancora (import pigro). Il
motore nel browser carica sempre gli stessi 5 moduli, e un test verifica che gli
elenchi di quei moduli coincidano ovunque (PyInstaller, sito, esperimento,
validatore dei checkpoint).

## 24. Quattro difetti trovati giocando (1.4.1)

La 1.4.1 non cambia il linguaggio, salvo una forma facoltativa, e corregge quattro
difetti che *Il Viaggiatore* aveva trovato nel motore (vedi il `CHANGELOG`).

### 24.1 `(voluto)` — un cambio di significato inteso

Quando un sinonimo d'autore rimappa una parola che il motore già conosce
(`"colpisci" è come attacca.`) il compilatore avvisa che quella parola «farà
invece» un'altra cosa. Se l'autore lo vuole, lo dice nella stessa frase:

```ebnf
def_sinonimo: TESTO_QUOTATO "è" "come" VERBO voluto? "."
            | TESTO_QUOTATO "è" "come" TESTO_QUOTATO voluto? "."
voluto: "(" "voluto" ")"
```

`"colpisci" è come attacca (voluto).` vale esattamente come senza marcatore, ma non
dà l'avviso. «voluto» è una parola della grammatica solo dopo la parentesi: non è
riservata altrove e nessun nome di storia cambia. L'avviso di chi non lo scrive
dice che cosa faceva la parola: `fa come 'prendi'` se il suo primo nome è un altro
verbo, `è l'azione 'colpire'` se è la parola stessa (prima nominava il verbo che si
stava rimappando). Il marcatore non silenzia l'altro avviso, «la dichiarazione non
serve» (parola già sinonimo dello stesso verbo): quello non riguarda l'intenzione.

### 24.2 Movimento, posa, direzioni

- Una mossa verso un'uscita che non c'è (`ovest`, `sali`, `entra`…) non fa passare
  il tempo: come un comando non capito (§22), non scatta niente, non entra nella
  sequenza salvabile, non lascia un'istantanea per ANNULLA. Le regole d'autore
  `Invece di vai …` non cambiano.
- `lascia` risponde con la sola frase («Lasciato: la mela.»), come `prendi`: non
  ristampa più la stanza.
- Una direzione dopo un verbo che vuole una cosa (`accendi su`, `apri nord`) dà
  «Non vedi nulla del genere qui.», come `esamina nord`; prima sollevava un errore
  interno in `apri`, `chiudi`, `accendi`, `spegni`, `mangia`, `bevi`.

## 25. «Usa X su Y» in più modi (1.4.2)

La grammatica non cambia: cambia ciò che il parser dei comandi del giocatore riconduce
alla frase a due oggetti (§22), in modo additivo.

- `usa X per [aprire|chiudere|accendere|spegnere|sbloccare|forzare|attivare|azionare|
  rompere] Y`, `usa X per Y` e `usa X ed apri Y` (anche gli altri verbi) valgono
  `usa X su Y`. Se tutto il testo dopo `usa` nomina già una cosa («il pezzo per il
  motore») non si divide.
- `apri Y con X` (e `chiudi`, `accendi`, `spegni`): quando nessuna regola dell'autore
  si applica a `apri`, si cerca la regola `usa X su Y` con quegli stessi oggetti; se la
  si trova (e la sua condizione regge) è quella che scatta. Altrimenti, come prima.
- La risposta a «Con cosa vuoi usarla?» completa il comando in sospeso: `botola`,
  `la botola`, `sulla botola` valgono `usa X su botola`. Una risposta che comincia
  con un verbo o una direzione, o che non nomina una cosa, è un comando nuovo; la
  domanda non resta in sospeso oltre il comando successivo.
- `look` è un nome dell'azione «guarda».


## 26. Tre difetti chiusi (1.4.3)

La grammatica non cambia. Cambiano tre comportamenti del motore, che erano difetti.

- **Una regola scattata fa sempre un turno.** Il «turno libero» (un comando non
  capito, §22; una mossa senza uscita, §24.2) non vale più se nello stesso comando è
  scattata una regola dell'autore (`Mondo._regola_scattata`, impostato da
  `gioco._applica_regola`, letto da `gioco._senza_turno` e da
  `libreria_azioni._tempo_fermo`). Caso tipico: `Prima di vai nord: … e adesso …` verso
  un nord che non c'è. Nella 1.4.1 e nella 1.4.2 la regola cambiava il mondo, ma il
  turno era libero: ANNULLA non la disfaceva e SALVA/CARICA ne perdeva l'effetto.
- **`usa` con una direzione** (`usa la chiave su nord`, `usa nord sulla chiave`, e le
  forme della §25 che ci arrivano) dà «Non vedi nulla del genere qui.», come gli altri
  verbi della §24.2, invece di un errore interno. Come un oggetto che non c'è, non fa
  passare il tempo; lo stesso vale ora per `apri nord`, `accendi su`…
- **«Con cosa vuoi usarla?» non è un turno**, come «Cosa vuoi esaminare?»: l'azione
  si compie, e il turno passa, quando arriva la risposta. Nella sequenza salvabile entra
  il comando completo, col nome in minuscolo (`usa la chiave su botola`).
- **Un salvataggio di un'altra versione del motore** che, ricaricato, non dà la
  stessa impronta: `carica_da_dati` lo dice nominando la versione salvata
  (`dati["motore"]`), invece di attribuire la differenza alla storia.


## 27. La riga degli errori (1.4.4)

La grammatica e il gioco non cambiano. Cambia la riga che il compilatore indica per gli
errori **semantici**, quelli che nascono dopo l'analisi della frase e non portano con sé
la posizione (per esempio una proprietà data a una stanza, `La soffitta è sopra.`).

`analizza_file_strutturato` cerca nel testo i nomi citati nel messaggio (fra apici, «»
o virgolette). Fino alla 1.4.3 vinceva la prima riga che conteneva il primo nome, anche
come pezzo di un'altra parola e anche in un commento. Dalla 1.4.4:

- un nome conta solo come **parola intera** (`(?<!\w)nome(?!\w)`, senza distinguere
  maiuscole e minuscole);
- le righe di **commento** (`#`) non contano;
- vince la riga che cita **più nomi** del messaggio; a parità, quella che **comincia**
  con uno di loro (la frase sbagliata comincia col suo soggetto); a parità ancora, la
  prima.

Gli errori di sintassi avevano già la posizione esatta dal parser e non cambiano.


## 28. Le lezioni del Relitto e le idee rimaste (1.5.0)

La 1.5.0 raccoglie le lezioni del remake de «Il Relitto Silente» (venti lezioni e sei
reperti, verificati sul codice e con storie di prova) e le idee di evoluzione ancora
aperte nella documentazione di lavoro (`analisi-critica-1.2.1.md` §7–§8). Il piano, con i
motivi di ogni scelta, è in `documentazione/piano-1.5.0.md`.

**Compatibilità.** Le frasi valide in 1.4 restano valide e significano la stessa cosa.
Il testo che il motore scrive per una storia che non usa le frasi nuove è identico: la
prova è stata fatta su undici storie ufficiali (La Casa, Il Relitto Silente, Salerno-Reggio,
Notte di gara, La notte lunga, Cuori al caffè, La cripta del lich, I tre sigilli, Il faro,
Il giardino murato, Il Viaggiatore), confrontando impronta e testo a ogni comando con la
1.4.4 (23.477 comandi, nessuna differenza). Cambiano soltanto, perché erano difetti, i
punti segnati **cambia** qui sotto.

### 28.1 Correzioni (pacchetto A)

- **L18 — il punto di partenza dei salvataggi.** `imposta_posizione_iniziale` segna la
  stanza di partenza come vista (se non è al buio) prima di fissare il punto di partenza;
  `gioco.apri_partita` (§28.5) lo fissa dopo l'apertura. **Cambia**: con `Le uscite
  nominano solo le stanze visitate` un salvataggio fatto dopo la prima stanza non si
  carica più dicendo, a torto, che la storia è cambiata. Le impronte di partenza della 1.4
  restano accettate (`Mondo._impronte_accettate`): i vecchi salvataggi si caricano.
- **L19 — caricare non segna la stanza.** Dopo CARICA la stanza (o la battuta del dialogo)
  si mostra con `gioco.mostra_situazione`, su un ramo della partita poi disfatto: nessuna
  stanza segnata come vista, nessuna variante pescata, nessun pronome. **Cambia**: prima una
  stanza raggiunta in silenzio diventava vista solo nella partita caricata. RICOMINCIA fa lo
  stesso quando il punto di partenza è stato fissato dopo l'apertura; ANNULLA resta com'era.
- **N1 — le opzioni di dialogo con `collega`.** Lo scanner della prima passata salta le
  frasi che cominciano con `Al nodo` (le opzioni non hanno i due punti). Prima compilavano
  con un errore «nome non valido» alla riga 1.
- **N2 — testi condizionali sbilanciati.** Un `[se …]` senza `[fine]`, un `[fine]` o un
  `[altrimenti]` fuori posto, due `[altrimenti]` nello stesso blocco sono errori di
  compilazione. **Cambia**: prima la storia compilava e il giocatore leggeva i marcatori.
- **N3 — il linter conta le condizioni dei testi.** Uno stato letto solo in un `[se …]`
  non risulta più «dichiarato ma mai usato».
- **L3 — avviso: in inventario ma non prendibile.** Un oggetto che una conseguenza (di una
  regola, un evento, un demone, un argomento, un arrivo, un'opzione) mette in inventario,
  o con cui il giocatore comincia, e che non è prendibile né lo diventa, né ha una regola
  `Invece di lascia/prendi` sua: avviso «non potrà riprenderlo».
- **L4 — avviso: scritto e mai letto.** Il linter separa le letture (condizioni, anche dei
  testi; segnaposto; quantità; sorgenti di una copia) dalle scritture. Uno stato o un
  contatore che si scrive e non si legge mai ha il suo avviso; `(voluto)` in fondo alla
  dichiarazione lo zittisce (lo legge l'interfaccia). `voluto` è una parola della
  grammatica solo dopo la parentesi.

### 28.2 Il linguaggio (pacchetto C)

- **C1 — `e basta` (vincoli).** Solo nelle regole `Prima di`, in coda a un ramo. Una regola
  con un ramo che ferma è un **vincolo**: prima della precedenza delle regole (oggetti,
  categorie, globali), `gioco._cerca_vincolo` scorre i vincoli del verbo nell'ordine in cui
  sono scritti, qualunque sia il bersaglio, e il primo il cui ramo applicabile ferma scatta
  e chiude il comando (il turno passa, come per ogni regola). Sul movimento,
  `_cerca_vincolo_movimento` guarda i vincoli `Prima di vai <direzione>` e `Prima di vai`
  senza direzione. Un ramo che non ferma vale come una normale `Prima di`. Altrove `e basta`
  è un errore con la spiegazione.
- **C2 — stati calcolati.** `VARIABILE (è|sono) PROPRIETA quando COND.`: lo scanner
  raccoglie il nome fra le VARIABILE (frasi senza i due punti che non cominciano con
  `Quando`); `Mondo.stati_calcolati[nome]` è l'elenco (valore, condizione); il valore è
  quello della prima condizione vera, altrimenti nessuno (`Mondo.valore_variabile`).
  Si leggono come ogni stato (condizioni, `[nome]`, `[se …]`, copie). Errori: assegnarli,
  dichiararli anche con `è uno stato`/un valore, un ciclo fra stati calcolati.
- **C3 — `per la prima volta`.** Sulle regole (dopo il bersaglio) è una condizione in più,
  vera finché il ramo principale non è scattato una volta (`Regola.vale`); con `altrimenti`,
  dalla seconda volta vale quel ramo. Una frase su più verbi ha una memoria sola. Su
  `Quando` (e sugli arrivi) vuol dire «una volta sola in tutta la partita». La memoria è
  `Mondo.prime_volte` (coppie tipo/indice): stato del mondo, in ANNULLA e nei salvataggi, e
  nell'impronta solo per le storie che la usano (`_stato_esteso`). Su `Ogni turno se` e `N
  turni dopo che` è un errore.
- **C4 — spostare il giocatore.** `il giocatore va in X` mostra sempre la stanza d'arrivo;
  `il giocatore si ritrova in X` mai; `il giocatore è in X` come sempre (la mostra dopo una
  regola su un oggetto, non dopo una regola `vai`, un demone, un evento, un'opzione). La
  stanza si mostra dopo i testi e le conseguenze (`gioco._dopo_lo_spostamento`), e dopo gli
  arrivi.
- **C5 — `e poi dire "…"`.** Un testo dopo tutte le conseguenze, che legge i valori nuovi:
  nelle regole (per ramo), negli eventi, nei demoni, negli argomenti, negli arrivi. Viene
  dopo gli annunci, prima della fine della partita e della stanza d'arrivo. Uno solo per
  ramo, dopo l'ultima conseguenza.
- **C6 — `si chiamano anche` e più nomi** separati da virgole (e `e` prima dell'ultimo).
- **C7 — la tipografia.** `normalizza_tipografia` conserva `’ ‘ “ ”` dentro le stringhe fra
  virgolette dritte; fuori dalle stringhe (e dentro le stringhe delimitate da virgolette
  curve, come prima) raddrizza. `normalizza_apostrofi` vale dove la tipografia non deve
  contare: nomi, segnaposto, condizioni dei testi, etichette dei nodi, verbi, sinonimi,
  chiavi dei messaggi, e il comando del giocatore («l’ancora» scritto dal telefono vale
  «l'ancora»). Nessuna storia ufficiale aveva caratteri curvi nelle stringhe.
- **C8 — `[se]` annidati.** `favella_utils.struttura_condizionale` legge i blocchi a pila,
  a ogni profondità; `rendi_testo` tiene il ramo giusto di ciascuno. Un blocco la cui
  condizione il compilatore non conosce resta com'è scritto.
- **C9 — testi con un nome e regole su più verbi.** `Il testo "nome" è "…".` si richiama con
  `[nome]` in qualunque testo e si rende a sua volta (segnaposto e `[se]` compresi, fino a
  dieci livelli). Un nome di testo che è anche uno stato, un oggetto o un segnaposto del
  motore è un errore. `Invece di usa oppure accendi …` diventa una regola per verbo, con le
  stesse condizioni, conseguenze e memoria della prima volta (`Regola.gruppo`,
  `Regola.verbi_frase`).
- **C10 — `"verbo" non fa passare il tempo.`** Vale per i verbi della libreria che non
  cambiano il mondo (esamina, guarda, inventario, ascolta, annusa, tocca) con tutti i loro
  sinonimi, e per i verbi d'autore (`Mondo.azioni_senza_tempo`). Un comando di quel verbo
  non fa passare il turno se nessuna regola scattata ha conseguenze o memoria della prima
  volta: entra nella sequenza salvabile (guardare può pescare una variante), non in ANNULLA,
  e non fa scattare eventi né demoni. Per un verbo che cambia il mondo è un errore.
  Parlare con un personaggio non consuma turni (era già così).
- **C11 — `segnala "nome"`.** Conseguenza senza effetti sul mondo: accoda un segnale
  (`Mondo.segnali`), che il motore manda come evento `segnale` (dati: `nome`). Il terminale
  non lo scrive (`favella_utils.EVENTI_SILENZIOSI`).
- **C12 — gli arrivi.** `Quando il giocatore entra in X [per la prima volta] [se COND]: …`
  scatta, nell'ordine della storia, quando il giocatore arriva in X (un movimento, una
  regola, un demone, un evento, un'opzione), prima della descrizione; se chiude la partita
  la stanza non si stampa. Un arrivo che sposta il giocatore fa scattare gli arrivi della
  nuova stanza (fino a cinque passaggi). Diverso dal demone `Quando il giocatore è in X`.
- **C13 — uscite con una condizione.** `Mondo.condizioni_uscite[(stanza, direzione)] =
  (condizione, testo)`, per le due direzioni. L'uscita resta in `Stanza.uscite` (la
  raggiungibilità e la mappa la vedono); mentre la condizione è falsa non compare nella riga
  «Uscite» (`Mondo.uscite_visibili`), nei pulsanti, nei movimenti casuali dei personaggi, e
  non si passa: con il testo lo si legge (ed è un turno), senza è come un'uscita che non c'è.
  La condizione si valuta senza consumare il caso. Una conseguenza `collega` o `non collega
  più` sulla stessa uscita toglie la condizione. Lo scanner toglie la condizione dal nome
  della stanza.

### 28.3 La semantica dei demoni (pacchetto D)

`I demoni guardano la fine del turno.` accende due comportamenti
(`Mondo.fronti_a_fine_turno`):

- **D1** — dopo il passaggio dei demoni, i fronti (`Quando` e l'apertura dei conti di `N
  turni dopo che`) che nel turno non sono scattati si rivalutano sullo stato di fine turno,
  finché nessuno scatta più; ogni demone scatta al più una volta per turno; le condizioni
  con `càpita` non si rivalutano (`gioco._rivaluta_fronti`).
- **D2** — quando un dialogo si chiude, si valutano i soli fronti (senza turno e senza
  eventi a tempo).

Senza la frase i demoni fanno come sempre (§6). La frase esiste perché, accese per tutti,
le due regole avrebbero cambiato storie già scritte: con D2 Cuori al caffè e Il Viaggiatore
alla chiusura dei dialoghi, e D1 potrebbe anticipare un fronte in 173 coppie di demoni di
Il Viaggiatore.

### 28.4 Riga di stato e IFID

- `La riga di stato è "…".` — dopo l'apertura e dopo ogni comando il motore emette un
  evento `stato` con il testo interpolato (`gioco.riga_di_stato`, che non consuma il caso).
  La pagina esportata e le cassette del sito lo mostrano in una barra; il terminale lo mette
  davanti al prompt. Senza la frase non cambia niente.
- `L'IFID è "…".` — l'identificatore della storia (Treaty of Babel), da 8 a 63 lettere
  maiuscole, cifre e trattini; `favella1 ifid` ne genera uno. La pagina esportata lo scrive
  nei metadati (`<meta property="ifiction:ifid">`).

### 28.5 Ospiti e strumenti (pacchetto B)

- **L'interfaccia per gli ospiti (N4)**, in `gioco.py`: `apri_partita(mondo, invito="",
  con_intestazione=True)` (intestazione, prima stanza, riga di stato, poi il punto di
  partenza), `fissa_punto_di_partenza(mondo)`, `nuova_partita(mondo_base, seme=None)`
  (copia, seme, apertura: restituisce mondo ed eventi), `prova(mondo, comando)` (un comando su
  un ramo disfatto: impronta, testo, eventi, esito, turno), `mostra_situazione(mondo)`,
  `riga_di_stato(mondo)`. Il ramo copre da sé ogni campo volatile e ogni campo nuovo. Il
  terminale, il playground, il sidecar di Studio, l'esploratore, la pagina esportata e le
  cassette del sito usano `apri_partita`.
- **I fatti nei pulsanti (L20).** `pulsanti()` ha la chiave `fatti`: per le cose in vista i
  verbi con una regola sulla cosa sola (`per_cosa`), quelli con una regola a due cose
  (`in_coppia`), i verbi senza cosa (`senza_cosa`), gli effetti (`effetti`: le proprietà, per
  radice, che le regole di un verbo danno alla cosa). Il verbo è quello del pulsante. Il
  motore non filtra: scegliere resta all'ospite (§23.2).
- **Il collaudo (L15).** `favella1 trascrivi storia percorso [-o] [--seme] [--traccia
  NOME]`; `favella1 collaudo storia --percorsi … [--traccia NOME] [--riprese]` gioca i
  percorsi e controlla le attese scritte in commento (`# atteso: esito …`, `stanza …`,
  `NOME op VALORE`, una condizione di FAVELLA, `finale «…»`, `compare «…»`, `mai «…»`; in
  testa valgono alla fine, fra i comandi in quel punto); `--riprese` lascia e riprende ogni
  oggetto portato a ogni cambio di stanza. L'esploratore prova anche i verbi equivalenti
  della stessa azione sugli stessi oggetti (anomalia `SINONIMO`).
- **Studio.** `analizza_regole` riporta `verbs`, `firstTime`, `thenSay`, `stops` (e per
  `otherwise`); una frase su più verbi è una regola sola; il serializzatore riscrive le
  frasi nuove e conserva la tipografia; l'outline segnala le uscite con una condizione e
  riporta tutti gli alias di una frase.

---

## §29 — v1.6.0: le frontiere nuove

Questa sezione raccoglie le aggiunte della 1.6.0. Ogni regola è additiva: non
cambia né la forma né il significato delle frasi 1.5. I blocchi ```ebnf qui sotto
sono normativi quanto quelli delle sezioni precedenti (l'anti-drift li verifica).

### §29.1 — Invariante di clamp dichiarata (`def_invariante`) [Q1]

Fino alla 1.5 l'unico modo di tenere un contatore dentro un intervallo era la
**conseguenza** `X resta fra A e B` (`cons_limita`), da richiamare a mano dopo
ogni modifica: dimenticarla lasciava il contatore uscire dall'intervallo. La 1.6
aggiunge una **dichiarazione-invariante** che il motore applica da solo dopo
*ogni* scrittura del contatore.

```ebnf
def_invariante: VARIABILE "resta" "sempre" "fra" operando_confronto "e" operando_confronto "."
```

Esempi:

```favella
La sete resta sempre fra 0 e 100.
Il vigore resta sempre fra 0 e [soglia].
```

**Semantica.**

- Si dichiara una volta sola per un **contatore** (un `VARIABILE` il cui valore è
  intero). Gli estremi sono `operando_confronto`: un numero letterale oppure il
  valore corrente di un altro contatore `[soglia]`. Non è ammessa l'estrazione
  casuale `un numero fra A e B`: un limite ri-pescato a ogni scrittura non avrebbe
  senso per un'invariante.
- Dopo **ogni** scrittura del contatore (`aumenta`, `diminuisci`, `diventa`,
  `moltiplica`, `dividi`, `riduci … modulo`, copia `X diventa [Y]`/`X diventa Y`,
  `cons_limita`), e sul **valore iniziale** (`parte da N`), il motore riporta il
  contatore dentro `[min, max]`. Se l'autore inverte gli estremi li riordina.
  Gli estremi dinamici `[soglia]` sono risolti al momento della scrittura.
- Lo stato dell'invariante vive nel mondo (`mondo.invarianti_clamp`): è catturato
  dalle istantanee, quindi **ANNULLA** riavvolge anche i clamp.
- Errori d'autore gentili (bloccanti): l'invariante su uno **stato** simbolico
  (non un contatore); un estremo `[x]` che cita un nome che non è un contatore.

**Disambiguazione LALR(1).** `def_invariante` comincia con `VARIABILE`, come
`def_stato*`/`def_contatore*`; dopo `VARIABILE` il lookahead `"resta"` è disgiunto
da copula/`"parte"`/`"partono"`. La parola `"sempre"` distingue la dichiarazione
(top-level) dalla conseguenza `cons_limita` (`VARIABILE "resta" "fra" …`, solo
dopo `:`): i due `"resta"` vivono in stati LALR distinti, quindi non confliggono.
Keyword riservata aggiunta: `sempre`.

**Round-trip Studio.** `analizza_variabili` riporta su ogni contatore il campo
`clamp` (`{min, max, span}`, con `min`/`max` nella forma-operando JSON: un intero
o `{kind:"var", name}`); `serializza_frase` ha l'op `clamp_decl {name, min, max}`
→ `X resta sempre fra A e B.`.

### §29.2 — Connessione a senso unico (`senza ritorno`) [Q2]

`A collega D a B` è sempre **bidirezionale**: il motore aggiunge l'uscita di
ritorno `B → A` nella direzione opposta (garantendo che si possa sempre tornare
indietro). La 1.6 aggiunge un suffisso opzionale che la sopprime.

```ebnf
def_connessione: ENTITA "collega" DIREZIONE "a" ENTITA uscita_condizionata? senza_ritorno? "."
senza_ritorno: "senza" "ritorno"
```

Esempi:

```favella
La botola collega giù a il pozzo senza ritorno.
La soglia collega nord a l'abisso se il sigillo è rotto senza ritorno.
```

**Semantica.**

- Senza il suffisso: comportamento 1.5 invariato (auto-ritorno nella direzione
  opposta, se la direzione ne ha una; le direzioni custom `Su e giù sono direzioni
  opposte.` continuano a funzionare).
- Con `senza ritorno`: viene creata **solo** l'uscita `A → B`. Se la direzione ha
  un'opposta, l'uscita di ritorno **non** viene aggiunta. Una eventuale uscita
  condizionata vale allora nella sola direzione A → B.
- Il suffisso sta in **ultima** posizione, dopo l'eventuale `se …[; altrimenti
  "…"]`. Lo scanner di Passata 1 lo toglie dal nome della stanza di destinazione
  (`… a la gola senza ritorno` dichiara la stanza `gola`, non `gola senza ritorno`).
- Le **conseguenze** `collega`/`non collega più` restano come in 1.5 (il `collega`
  in conseguenza mantiene l'auto-ritorno): `senza ritorno` è solo della
  dichiarazione.

**Disambiguazione LALR(1).** Dopo la seconda `ENTITA` (o dopo il testo
dell'`altrimenti`, o dopo la `condizione`) il lookahead `"senza"` è disgiunto da
`"se"`/`";"`/`","`/`"altrimenti"`/`"."`. `"senza"` è già riservata (`comando senza
oggetto`); `"ritorno"` è la keyword nuova (riservata).

**Round-trip Studio.** `analizza_outline` marca ogni uscita esplicita con `oneWay`
(vero quando la direzione ha un'opposta ma la destinazione non torna indietro di
lì); `favella_server.rpc_world_graph` riporta `oneWay` sugli archi; `serializza_frase`
accetta `{op:"connection", …, oneWay:true}` → `… senza ritorno.`.

### §29.3 — Relazioni di prima classe (B3) [relations]

Ispirate alle *relations* di Inform 7, mai avute in FAVELLA. Una relazione binaria
**nominata** collega due parti (entità o il giocatore) con una locuzione d'uso
('si fida di', 'apre'). In questa prima versione è **d'autore e interrogabile**,
non azionabile dal giocatore.

```ebnf
def_relazione: TESTO_QUOTATO "è" "una" "relazione" arieta reciprocita? "."
arieta: "uno" "a" "uno"     -> arieta_uno_uno
      | "uno" "a" "molti"   -> arieta_uno_molti
      | "molti" "a" "molti" -> arieta_molti_molti
reciprocita: "ed" "è" ( "reciproca" | "reciproco" )

def_relazione_fatto: "il" "giocatore" RELAZIONE _rel_prep? rel_ogg "." -> fatto_rel_gioc
                   | ENTITA RELAZIONE _rel_prep? rel_ogg "."            -> fatto_rel_ent

rel_ogg: "il" "giocatore" -> rel_giocatore
       | "giocatore"       -> rel_giocatore
       | ENTITA            -> rel_entita
       | "qualcuno"         -> rel_qualcuno
       | "qualcosa"         -> rel_qualcosa

cond_relazione: "il" "giocatore" RELAZIONE _rel_prep? rel_ogg -> cond_rel_gioc
              | ENTITA RELAZIONE _rel_prep? rel_ogg            -> cond_rel_ent
              | "qualcuno" RELAZIONE _rel_prep? rel_ogg         -> cond_rel_qualcuno
              | "qualcosa" RELAZIONE _rel_prep? rel_ogg         -> cond_rel_qualcosa
cond_relazione_neg: "il" "giocatore" "non" RELAZIONE "più"? _rel_prep? rel_ogg -> cond_rel_gioc_neg
                  | ENTITA "non" RELAZIONE "più"? _rel_prep? rel_ogg            -> cond_rel_ent_neg
                  | "qualcuno" "non" RELAZIONE "più"? _rel_prep? rel_ogg         -> cond_rel_qualcuno_neg
                  | "qualcosa" "non" RELAZIONE "più"? _rel_prep? rel_ogg         -> cond_rel_qualcosa_neg

cons_relazione_aggiungi: "il" "giocatore" RELAZIONE _rel_prep? rel_ogg              -> cons_rel_gioc_agg
                       | ENTITA RELAZIONE _rel_prep? rel_ogg                        -> cons_rel_ent_agg
cons_relazione_togli: "il" "giocatore" "non" RELAZIONE "più"? _rel_prep? rel_ogg    -> cons_rel_gioc_tog
                    | ENTITA "non" RELAZIONE "più"? _rel_prep? rel_ogg              -> cons_rel_ent_tog
```

(Le due conseguenze vivono fra le alternative di `?conseguenza`; qui hanno un nome
di comodo per l'anti-drift.)

**Meccanica dei terminali.** La locuzione dichiarata è spezzata dallo scanner di
Passata 1 in **base** (ciò che il terminale CHIUSO `RELAZIONE` incassa, come
`VERBO_MULTI`) e **preposizione finale** (`di`/`a`/…): 'si fida di' → base
'si fida' + prep 'di'; 'apre' → base 'apre', nessuna prep. In uso la preposizione
si legge a parte (`_rel_prep`, filtrata) e si articola con l'articolo
dell'oggetto: 'di' + 'il giocatore' → 'del giocatore'; 'di' + 'la cella' →
'della cella' (ma anche la forma piana 'di la cella' è accettata).

**Operandi.** Il giocatore (`il giocatore`, o `giocatore` nudo dopo una prep.
articolata), un'ENTITA, e — **solo nelle interrogazioni** — i quantificatori
esistenziali `qualcuno`/`qualcosa` (nelle asserzioni/conseguenze il transformer li
rifiuta con un errore gentile). I soggetti sono **inlinati** (non un nonterminale
riducibile) proprio perché condividano il prefisso con le altre regole su `il
giocatore`/ENTITA e divergano sul token dopo il soggetto (o dopo `non`): RELAZIONE
vs copula/`ha`/`collega`/… → LALR(1) 0-ambiguo.

**Semantica.**

- **Dichiarazione** (una volta): nome-locuzione + arietà (`uno a uno`, `uno a
  molti`, `molti a molti`) + `ed è reciproca` opzionale. La reciprocità asserisce
  anche la coppia inversa; l'arietà sfratta le coppie in conflitto quando se ne
  aggiunge una (uno-a-uno: una per lato; uno-a-molti: un solo soggetto per ogni
  oggetto). È raccolta in Passata 1 e pre-popolata nel mondo (come le direzioni),
  quindi un fatto può precederla.
- **Asserzione d'autore** (top-level) e **conseguenza** (`e adesso …`): aggiunge
  (`il giocatore si fida di Saverio`) o toglie (`… non si fida più di Saverio`)
  una coppia.
- **Interrogazione** (`se …`): coppia precisa, oppure esistenziale con
  `qualcuno`/`qualcosa` su un lato, anche negata (`non si fida di`).
- Lo stato (le coppie) vive nel mondo → catturato dalle istantanee: **ANNULLA**
  riavvolge le relazioni.

**Interpolazione a corredo.** Il segnaposto `[chi <locuzione> <membro>]` nei testi
rende l'elenco (concordato, con la «e» finale) dei soggetti in relazione con quel
membro: `"Si fidano di te: [chi si fida del giocatore]."` → «Saverio e Vito».
Vuoto → «nessuno». Il compilatore lo risolve riusando il parser delle condizioni su
`qualcuno <resto>` e lo conserva in `mondo.liste_relazione` (chiave normalizzata →
(relazione, membro)); `favella_utils.rendi_testo` ricalcola l'elenco a ogni resa
dalle coppie correnti. Un `[chi …]` che non è una relazione interrogabile (p.es. il
letterario «[chi va là]») resta un segnaposto normale, non è un errore.

**Round-trip Studio.** `analizza_regole` espone le relazioni dichiarate in
`menu.relations` e le condizioni/conseguenze di relazione come JSON `{op:
"relation", a, b, aName, bName, rel, base, prep, remove?}`; il serializzatore le
riscrive (`_serializza_condizione`/`_serializza_conseguenza`), e `serializza_frase`
ha le op `relation_decl` e `relation_fact`.

**Cosa resta aperto (estensioni, non in questa versione).** Il quantificatore
`ogni` nelle asserzioni (`Il passe-partout apre ogni porta`) e le relazioni
azionabili dal giocatore. Il modello (`Relazione` con `soggetti_di`/`oggetti_di`,
arietà, reciprocità) è già pronto per reggerle.

### §29.4 — Procedure nominate (C1)

Una sequenza NOMINATA di conseguenze, dichiarata una volta e richiamabile come
conseguenza. Senza parametri in questa prima versione.

```ebnf
def_procedura: "Definisci" TESTO_QUOTATO "come" ":" conseguenza ( "e" "adesso"? conseguenza )* "."
cons_procedura: "esegui" PROCEDURA
```

(`cons_procedura` è un'alternativa di `?conseguenza`; qui ha un nome di comodo per
l'anti-drift.)

Esempi:

```favella
Definisci "far passare la notte" come: aumenta la sete di 10 e adesso aumenta la stanchezza di 5 e adesso la lampada è spenta.
Invece di dormi: dire "Ti addormenti." e adesso esegui far passare la notte.
```

**Semantica.**

- La dichiarazione nomina (fra virgolette, come un verbo) una lista di
  **conseguenze**; non contiene `dire` (una procedura cambia lo stato, il testo lo
  dice la regola che la richiama). Lo scanner di Passata 1 raccoglie i nomi →
  terminale CHIUSO `PROCEDURA` (come `VERBO_MULTI`).
- L'invocazione `esegui <nome>` usa il nome **bare** (il terminale chiuso lo
  riconosce senza ambiguità) ed esegue in ordine le conseguenze del corpo; il corpo
  e le sue conseguenze sono statici (catturati fuori dall'istantanea; lo stato che
  cambiano è ANNULLA-safe come sempre).
- Una procedura può richiamarne un'altra (o se stessa): una guardia di profondità
  (50) evita i cicli infiniti, ignorando silenziosamente l'invocazione oltre il
  limite.
- Parole riservate nuove: `definisci`, `esegui` (`come` era già riservata).

**Disambiguazione LALR(1).** `def_procedura` parte dalla riservata `Definisci`
(nessun'altra dichiarazione) e `cons_procedura` dalla riservata `esegui` (nessun'altra
conseguenza) → 0-ambiguo.

**Round-trip Studio.** `analizza_regole.menu.procedures` elenca i nomi; una
conseguenza-invocazione è il JSON `{op:"callProc", name}` (riscritta in `esegui
<nome>`); `serializza_frase` ha l'op `procedure_def {name, consequences[]}`.

### §29.5 — Cosa resta aperto per una prossima versione

Queste frontiere sono state VALUTATE ma lasciate fuori dalla 1.6.0 per scelta di
scope (additività e rischio):

- **B3 estensioni**: il quantificatore `ogni` nelle asserzioni (`apre ogni porta`)
  e le relazioni **azionabili dal giocatore** (oggi solo d'autore e interrogabili).
  Il modello `Relazione` è già pronto a reggerle.

**B1 — oggetti contabili** è stato REALIZZATO: vedi §30.

## §30 — v1.6.0: oggetti contabili (B1)

Una cosa tenuta in **più copie**, con la concordanza **dichiarata** (non indovinata):
l'autore dà il plurale una volta, il motore non pluralizza mai da sé (è la scelta che
tiene fuori il NO-GO dei plurali automatici, Temi 5a/5b). È la prima frontiera che
tocca il **loop di gioco**: perché sia osservabile in partita servono le quantità
(inventario, stanze, contenitori), il prendere/lasciare/consumare N copie, la
concordanza negli elenchi e nelle condizioni.

### §30.1 — Dichiarazione

```ebnf
def_contabile: ENTITA "," "plurale" TESTO_QUOTATO "," _copula "contabile" "."
```

Esempi:

```favella
La pozione, plurale "pozioni", è contabile.
La freccia, plurale "frecce", è contabile.
```

**Semantica.** L'oggetto (il singolare, es. `pozione`) diventa **contabile** e
registra la sua forma **plurale** dichiarata (`pozioni`), usata negli elenchi
concordati. Un contabile è una **cosa semplice**: non può essere anche contenitore,
supporto, personaggio o fonte di luce (errore d'autore gentile). Lo scanner di
Passata 1 raccoglie singolare e plurale; la forma plurale entra fra le **ENTITA** e
`mondo.plurali` la riconduce all'id canonico (`trova_oggetto`/`canonizza`), così ogni
riferimento al plurale — nelle frasi d'autore e nell'input del giocatore (un alias) —
trova lo stesso oggetto. Parole riservate nuove: `plurale`, `contabile`.

**Disambiguazione LALR(1).** `def_contabile` comincia con `ENTITA`, come molte
dichiarazioni; dopo l'entità il lookahead `","` è **nuovo** e disgiunto da ogni altro
continuatore top-level (`è`/`sono`, `collega`, `ha`, `dà`, `illumina`, RELAZIONE) →
LALR(1) 0-ambiguo, confermato dalla guardia Earley.

### §30.2 — Quantità iniziali

```ebnf
def_giocatore_scorta: "Il" "giocatore" "ha" _numero ENTITA "."
def_scorta_luogo: "Ci" ( "sono" | "è" ) _numero ENTITA PREP_LUOGO ENTITA "."
```

Esempi:

```favella
Il giocatore ha 3 pozioni.
Ci sono 5 frecce in la faretra.
Ci sono 2 pozioni in la gola.
```

**Semantica.** Le quantità vivono su `Oggetto.quantita` (mappa *luogo → copie*, con
luogo = `"inventario"`, un id di stanza, o un id di contenitore/supporto): è la fonte
di verità del contabile. I marker di presenza standard (`inventario`, `stanza.oggetti`,
`contenuto`) restano **sincronizzati**, così la visibilità e la raggiungibilità
esistenti valgono senza modifiche. Una collocazione **standard** di un contabile (`La
pozione è in cella.`, `Il giocatore ha la pozione.`) vale **1 copia**; le frasi di
quantità FISSANO il numero in un luogo. Le quantità sono catturate dalle istantanee →
**ANNULLA** le riavvolge. Errori gentili: quantità su un oggetto non contabile; luogo
che non è una stanza né un contenitore/supporto. `def_giocatore_scorta` condivide il
prefisso `Il giocatore ha` con `def_giocatore_inventario` (dopo `ha`, il lookahead
`_numero` è disgiunto da `ENTITA`); `def_scorta_luogo` parte dalla keyword nuova `Ci`.
Riservata nuova: `Ci`.

### §30.3 — Nel loop di gioco: prendere, lasciare, consumare

Non è sintassi d'autore (sono comandi del **giocatore**), ma è la parte osservabile:

- `prendi 2 pozioni`, `prendi una pozione` (default **1**), `prendi tutte le pozioni`
  (tutte le copie raggiungibili), `lascia 2 pozioni`, `consuma una pozione`. Il numero
  (cifre, numero in lettere, `una`/`un`/`uno` = 1, `tutte`/`tutti`/`tutto` = tutte) si
  stacca in testa all'argomento per i verbi prendi/lascia/consuma; il nome ripulito
  prosegue nel flusso normale (le regole d'autore su quel verbo scattano comunque).
- La capienza conta un contabile come **un posto** (il suo id), a prescindere dalle
  copie. Prendere divide lo stack fra luogo e inventario; lasciare posa nella stanza
  corrente; consumare fa sparire le copie dall'inventario.
- **`consuma`** è un verbo di libreria nuovo (cede a un `"consuma" è un comando.`
  d'autore). Scelta deliberata: non collide con alcuna keyword della grammatica né
  con un verbo di libreria esistente (nelle storie «consuma» compariva solo nei
  commenti). I cambi di quantità da *regola d'autore* (una conseguenza che decrementa
  una scorta) non sono in questa prima versione: restano un'estensione.

**Concordanza negli elenchi** (`favella_utils.conteggio`): la stanza, l'inventario e
il contenuto dei contenitori mostrano le copie col numero e la forma dichiarata —
`Puoi vedere qui: 3 pozioni.`, `1 pozione` (solo `n == 1` usa il singolare).

### §30.4 — Condizioni e interpolazione

```ebnf
cond_pq_eq: "il" "giocatore" "ha" _numero ENTITA
cond_pq_gte: "il" "giocatore" "ha" "almeno" _numero ENTITA
cond_pq_gt: "il" "giocatore" "ha" "più" "di" _numero ENTITA
cond_pq_lt: "il" "giocatore" "ha" "meno" "di" _numero ENTITA
cond_scorta_finita: "non" "restano" "più"? ENTITA
```

Esempi:

```favella
Invece di bevi se il giocatore ha almeno 2 pozioni: dire "Ne hai [quante pozioni]."
Invece di bevi se non restano pozioni: dire "Niente pozioni."
```

**Semantica.** Le `cond_pq_*` confrontano le copie **in inventario** con una soglia
(`==`, `>=`, `>`, `<`); `cond_scorta_finita` è il caso «scorta esaurita» (copie
possedute `== 0`). Condividono il prefisso `il giocatore ha` con `cond_possesso`: dopo
`ha`, i lookahead `_numero`/`almeno`/`più`/`meno`/`ENTITA` sono disgiunti → LALR(1)
0-ambiguo. **Scelta di forma documentata:** la condizione «scorta esaurita» NON si
scrive `le pozioni sono finite` perché un aggettivo nudo dopo la copula collide con
`cond_proprieta` (`ENTITA _copula PROPRIETA`) — due letture complete della stessa
frase, ambigue per la guardia Earley anche se LALR le risolve per priorità. La forma
`non restano … ENTITA` parte dalla keyword `non` (come `cond_non_gruppo`, che però
prosegue con `(`), quindi è 0-ambigua in entrambi i parser. L'interpolazione `[quante
pozioni]` (anche `[quanti …]`) rende il numero di copie possedute. Le condizioni di
scorta valgono solo per un oggetto contabile (errore gentile altrimenti).

**Round-trip Studio.** `analizza_regole` espone i contabili in `menu.objects[]`
(`countable`, `plural`) e le condizioni di scorta come JSON `{op:"stock", id, name,
cmp, value}` (`name` = forma plurale); `_serializza_condizione` le riscrive; e
`serializza_frase` ha le op `countable_decl {name, plural}`, `stock_player {name, n}`,
`stock_place {name, n, prep?, place}`.
