# favella_server.py
# ==============================================================================
# Sidecar di Favella Studio — ponte JSON-RPC fra l'IDE (Electron/React) e il
# motore FAVELLA (Python). Comunica via NDJSON (un oggetto JSON per riga) su
# stdin/stdout. Importa il motore esistente con import PIATTI (stesso contesto
# dei test e della CLI): non riscrive nulla, lo avvolge.
#
# DISCIPLINA STDOUT (critica): i frame di protocollo vanno SOLO su `_REAL_OUT`,
# lo stdout reale salvato allo startup. [1.4.0 / L-7] Il motore di gioco non
# stampa più: ciò che dice al giocatore sono eventi, raccolti con
# raccogli_uscita(mondo) e restituiti all'IDE come testo ('output') e come
# eventi tipizzati ('events'). Il dispatcher continua comunque a far girare ogni
# chiamata dentro redirect_stdout(StringIO()): il compilatore da riga di comando
# (analizza_file) scrive ancora le sue diagnostiche, e nessuna riga vagante deve
# poter corrompere il framing.
#
# Avvio: python favella_server.py   (lo lancia il processo main di Electron)
# ==============================================================================

import sys
import io
import json
from favella_utils import QUADRA_APERTA, QUADRA_CHIUSA
import traceback
import contextlib

# --- Stdout reale catturato PRIMA di qualunque possibile print del motore. -----
_REAL_OUT = sys.stdout

# Forza UTF-8 su stdin/stdout (su Windows il default può non esserlo): i testi
# FAVELLA sono pieni di accenti e l'IDE parla UTF-8.
try:
    sys.stdin.reconfigure(encoding="utf-8")
    _REAL_OUT.reconfigure(encoding="utf-8")
except Exception:
    pass

# --- Import del motore (import piatti, come test_linguaggio.py e gioco.py). ----
# Avvolti in try così, se manca una dipendenza (es. lark), il sidecar risponde
# comunque al protocollo con un errore diagnostico invece di morire muto.
_ENGINE_IMPORT_ERROR = None
try:
    from compilatore import (analizza_file, analizza_file_strutturato,
                             compila_mondo, VERBI_VALIDI, PAROLE_RISERVATE)
    # [1.4.0 / L-7] Gli strumenti per gli editor visuali e l'esportazione hanno
    # moduli propri, fuori dal nucleo del compilatore.
    from strumenti_ide import (analizza_outline, analizza_regole, analizza_variabili,
                               analizza_relazioni, analizza_dialoghi, analizza_parole,
                               analizza_presentazione,
                               riordina_sorgente, riordina_storia, rinomina_entita,
                               riferimenti_entita, sorgenti_vive, serializza_frase,
                               diagnostiche, mondo_in_sola_lettura, stile_di)
    from esportazione import esporta_html
    # [1.6.0] Analisi statica di vincibilità (grafo della vittoria), riusata dall'IDE.
    import collaudo
    from favella_utils import DIREZIONI_BASE, rendi_testo, raccogli_uscita
    from libreria_azioni import LIBRERIA_AZIONI
    from gioco import (elabora_comando, mostra_stanza, intestazione, pulsanti, apri_partita,
                       riga_di_stato)
    from strutture import Mondo, VERSIONE_MOTORE
except Exception as _e:  # pragma: no cover - solo ambiente rotto
    _ENGINE_IMPORT_ERROR = f"{type(_e).__name__}: {_e}"
    VERSIONE_MOTORE = "sconosciuta"  # il motore non è importabile
VERSIONE_SIDECAR = "0.16.0"  # Studio 1.5: contesto d'analisi in cache, arrivi/argomenti/presentazione (world.story), stile dell'autore nel serializzatore


# ==============================================================================
# Utilità di esecuzione "muta" del motore
# ==============================================================================

@contextlib.contextmanager
def _cattura_stdout():
    """Esegue il blocco col motore che stampa dentro un buffer, restituito al
    chiamante. Il protocollo NDJSON resta intatto su _REAL_OUT."""
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        yield buf


# ==============================================================================
# Metodi RPC
# ==============================================================================

def rpc_ping(_params):
    return {"pong": True}


def rpc_engine_version(_params):
    return {
        "engine": VERSIONE_MOTORE,
        "sidecar": VERSIONE_SIDECAR,
        "python": sys.version.split()[0],
    }


def rpc_engine_lexicon(_params):
    """Vocabolario del linguaggio per il tokenizer Monarch di Monaco: deriva dal
    motore così l'highlighting resta sempre in sync col linguaggio reale."""
    direzioni = sorted({forma for forme in DIREZIONI_BASE.values() for forma in forme}
                       | set(DIREZIONI_BASE.keys()))
    return {
        "verbs": sorted(VERBI_VALIDI),
        "reserved": sorted(PAROLE_RISERVATE),
        "directions": direzioni,
    }


def rpc_compile(params):
    """[Fase 2] Compila un file .fav e restituisce diagnostiche strutturate per
    l'IDE. 'path' è il file radice; 'source' (opzionale) è il buffer live non
    ancora salvato — se presente, si compila quel testo e gli 'Includi' sono
    risolti dal disco relativamente alla cartella di 'path'. La cattura di stdout
    del dispatcher protegge comunque il canale di protocollo."""
    percorso = params.get("path")
    if not percorso:
        raise ValueError("Parametro 'path' mancante per 'compile'.")
    sorgente = params.get("source")  # None ⇒ legge da disco
    # [Studio 1.5] Dal contesto in cache (strumenti_ide._contesto): la stessa
    # compilazione serve poi a tutti i pannelli, finché il testo non cambia.
    return diagnostiche(percorso, sorgente)


# ==============================================================================
# Sessione di gioco (Fase 3) — wrappa elabora_comando sotto cattura stdout
# ------------------------------------------------------------------------------
# Il motore è già headless: elabora_comando(mondo, cmd) prende una stringa, NON
# chiama input(), e i dialoghi sono guidati a turni (le scelte sono stringhe). La
# sessione qui sotto compila un Mondo giocabile, lo tiene vivo e instrada i
# comandi, restituendo all'IDE il testo della console e un'istantanea di stato
# (fine partita, dialogo in corso con le opzioni, stanza, turno).
# ==============================================================================

class _SessioneGioco:
    """Una partita in corso: il Mondo compilato più il percorso/sorgente da cui è
    nato (per il reset, che rigioca lo stesso testo). [Fase 5] Tiene la 'history':
    uno snapshot per turno (più il comando che l'ha prodotto) per il debugger
    passo-passo dell'IDE, che ne calcola i diff."""
    def __init__(self, mondo, path, source, sources=None):
        self.mondo = mondo
        self.path = path
        self.source = source
        # [Studio 1.1] I buffer degli altri file della storia (gli 'Includi') com'erano
        # all'avvio: il reset rigioca esattamente quel testo, non quello su disco.
        self.sources = sources
        self.running = True
        self.history = []


# Il sidecar è monoutente: una sola partita attiva alla volta.
_SESSIONE = None


def _registra_turno(sess, command):
    """[Fase 5] Aggiunge alla history uno snapshot dello stato col comando che lo
    ha prodotto (None per lo stato iniziale). L'IDE calcola i diff fra snapshot
    consecutivi. _snapshot_mondo è definito più sotto: la risoluzione avviene a
    runtime, quando il modulo è già caricato per intero."""
    sess.history.append({
        "turn": getattr(sess.mondo, "turno_corrente", 0),
        "command": command,
        "snapshot": _snapshot_mondo(sess.mondo),
    })


def _stato_partita(mondo):
    """Istantanea read-only dello stato di gioco per l'IDE: fine partita (con
    esito), eventuale dialogo in corso con le opzioni ATTUALMENTE proponibili
    (filtrate per condizione, già rese con l'interpolazione [var]), stanza e
    turno correnti. Difensiva: non deve mai sollevare verso il protocollo."""
    stato = getattr(mondo, "stato_partita", "in_corso")
    in_dialogo = mondo.in_dialogo()
    opzioni = []
    if in_dialogo:
        nodo = mondo.dialogo_nodi.get(mondo.nodo_dialogo)
        if nodo is not None:
            disponibili = [o for o in nodo.opzioni if o.disponibile(mondo)]
            opzioni = [{"index": i, "text": rendi_testo(mondo, o.testo)}
                       for i, o in enumerate(disponibili, 1)]
    stanza = mondo.trova_stanza(mondo.posizione_giocatore)
    return {
        "gameOver": stato != "in_corso",
        "outcome": None if stato == "in_corso" else stato,  # vinta|persa|terminata
        "inDialogue": in_dialogo,
        "dialogueOptions": opzioni,
        "room": stanza.nome_visualizzato if stanza else None,
        "turn": getattr(mondo, "turno_corrente", 0),
        # [Studio 1.2.3 / motore 1.5] 'La riga di stato è "…".', già resa (None se la
        # storia non ne ha una). Il motore la manda anche come evento 'stato', che il
        # testo della console non contiene: qui la si legge senza toccare la partita.
        "statusLine": _riga_di_stato(mondo),
    }


def _riga_di_stato(mondo):
    try:
        return riga_di_stato(mondo)
    except Exception:  # pragma: no cover - la riga di stato è un di più, mai un guasto
        return None


def _pulsanti(mondo):
    """[Studio 0.10 / motore 1.4] Ciò che un'interfaccia a pulsanti può proporre
    adesso (gioco.pulsanti), pronto per JSON. Non cambia niente del mondo. Se per
    qualunque motivo non si può calcolare, la partita va avanti senza pulsanti."""
    try:
        return pulsanti(mondo)
    except Exception:  # pragma: no cover - i pulsanti sono un di più, mai un guasto
        return None


def _intro(mondo):
    """Apertura della console: banner + descrizione della stanza iniziale, come
    raccolta di eventi (vedi favella_utils.raccogli_uscita)."""
    with raccogli_uscita(mondo) as uscita:
        # [1.5.0 / L18] L'apertura comune (il punto di partenza dei salvataggi
        # dopo la prima stanza).
        apri_partita(mondo, "Scrivi un comando, oppure 'esci' per terminare.")
    return uscita


def _esegui(mondo, comando):
    """[1.4.0 / L-7] Un comando alla partita: (continua, uscita con gli eventi)."""
    with raccogli_uscita(mondo) as uscita:
        continua = elabora_comando(mondo, comando)
    return continua, uscita


def rpc_session_start(params):
    """[Fase 3] Compila il file/buffer e avvia una nuova partita. 'path' è il file
    radice; 'source' (opzionale) è il buffer live non salvato. Su fallimento di
    compilazione, restituisce ok=False con le diagnostiche d'autore (dal canale
    strutturato), così l'IDE può spiegare perché non si può giocare."""
    global _SESSIONE
    percorso = params.get("path")
    if not percorso:
        raise ValueError("Parametro 'path' mancante per 'session.start'.")
    sorgente = params.get("source")

    mondo = compila_mondo(percorso, sorgente)
    if mondo is None:
        _SESSIONE = None
        diag = analizza_file_strutturato(percorso, sorgente=sorgente)
        return {"ok": False, "output": "", "running": False, "state": None,
                "errors": diag.get("errors", [])}

    mondo.carica_azioni(LIBRERIA_AZIONI)
    mondo.imposta_posizione_iniziale()
    if not mondo.posizione_giocatore:
        _SESSIONE = None
        return {"ok": False, "output": "", "running": False, "state": None,
                "errors": [{"message": "Nessuna stanza definita: impossibile "
                                       "avviare il gioco.", "severity": "error"}]}

    _SESSIONE = _SessioneGioco(mondo, percorso, sorgente, params.get("sources"))
    _registra_turno(_SESSIONE, None)  # [Fase 5] stato iniziale nella history
    uscita = _intro(mondo)
    return {"ok": True, "output": uscita.testo(), "events": uscita.come_dizionari(),
            "running": True, "state": _stato_partita(mondo),
            "buttons": _pulsanti(mondo)}


def rpc_session_send(params):
    """[Fase 3] Invia un comando alla partita attiva. Ciò che il motore dice è
    restituito come testo della console ('output') e, dalla 1.4.0, come eventi
    tipizzati ('events'); 'running' diventa False quando il giocatore esce o la
    partita finisce."""
    if _SESSIONE is None:
        raise ValueError("Nessuna partita attiva: avvia prima con 'session.start'.")
    comando = params.get("command", "")
    continua, uscita = _esegui(_SESSIONE.mondo, comando)
    _SESSIONE.running = bool(continua)
    _registra_turno(_SESSIONE, comando)  # [Fase 5] snapshot post-comando
    return {"ok": True, "output": uscita.testo(), "events": uscita.come_dizionari(),
            "running": _SESSIONE.running, "state": _stato_partita(_SESSIONE.mondo),
            "buttons": _pulsanti(_SESSIONE.mondo)}


def rpc_session_reset(_params):
    """[Fase 3] Riavvia la partita rigiocando lo STESSO sorgente da cui è nata
    (le eventuali modifiche live dell'editor non rientrano: il riavvio è una
    rigiocata pulita dello stesso mondo)."""
    if _SESSIONE is None:
        raise ValueError("Nessuna partita da riavviare.")
    params = {"path": _SESSIONE.path, "source": _SESSIONE.source,
              "sources": _SESSIONE.sources}
    with sorgenti_vive(_SESSIONE.sources):
        return rpc_session_start(params)


def rpc_session_save(_params):
    """[Salvataggio partite] Esporta il salvataggio come COMMAND-LOG: la sequenza
    dei comandi giocati più il riferimento alla storia (path + sorgente). FAVELLA è
    deterministico, quindi rigiocare i comandi riproduce esattamente lo stato. Il
    salvataggio è minuscolo e non serializza il Mondo."""
    if _SESSIONE is None:
        raise ValueError("Nessuna partita da salvare.")
    comandi = [h["command"] for h in _SESSIONE.history if h["command"] is not None]
    return {
        "version": 2,
        "path": _SESSIONE.path,
        "source": _SESSIONE.source,
        # [Studio 1.5] I buffer degli altri file della storia com'erano all'avvio (una
        # storia a più file non ancora salvata si ricarica uguale) e l'IMPRONTA dello
        # stato: al caricamento dice se la storia, nel frattempo, è cambiata. Dalla
        # 1.6.3 l'impronta vede anche le relazioni e le scorte dei contabili.
        "sources": _SESSIONE.sources,
        "fingerprint": _impronta(_SESSIONE.mondo),
        "engine": VERSIONE_MOTORE,
        "commands": comandi,
        "turn": getattr(_SESSIONE.mondo, "turno_corrente", 0),
    }


def _impronta(mondo):
    """L'impronta dello stato della partita (Mondo.impronta_stato), o None."""
    try:
        return mondo.impronta_stato()
    except Exception:  # pragma: no cover - l'impronta è un controllo in più
        return None


def rpc_session_load(params):
    """[Salvataggio partite] Carica un salvataggio command-log: ricompila il mondo
    (dal path/sorgente salvati) e RI-ESEGUE i comandi, restituendo il transcript
    completo (così la console mostra la partita fino al punto salvato). Su errore
    di compilazione restituisce ok=False con le diagnostiche."""
    global _SESSIONE
    save = params.get("save") or {}
    path = save.get("path")
    if not path:
        raise ValueError("Salvataggio non valido: manca 'path'.")
    source = save.get("source")
    comandi = save.get("commands") or []
    sorgenti = save.get("sources") if isinstance(save.get("sources"), dict) else None

    with sorgenti_vive(sorgenti):
        res = rpc_session_start({"path": path, "source": source, "sources": sorgenti})
    if not res.get("ok"):
        return res  # compilazione fallita: ok=False + errors

    pezzi = [res["output"]]
    eventi = list(res.get("events") or [])
    for cmd in comandi:
        continua, uscita = _esegui(_SESSIONE.mondo, cmd)
        _SESSIONE.running = bool(continua)
        _registra_turno(_SESSIONE, cmd)
        pezzi.append(f"\n> {cmd}\n{uscita.testo()}")
        # [Studio 1.5] Il comando rigiocato ha il suo tipo: non si confonde con un testo
        # dell'autore che comincia con «>».
        eventi.append({"tipo": "comando", "testo": cmd, "stacco": True})
        eventi.extend(uscita.come_dizionari())

    # [Studio 1.5] Se il salvataggio porta l'impronta, la partita rigiocata deve
    # arrivare allo stesso stato: altrimenti la storia è cambiata da allora (o il
    # motore), e chi gioca lo deve sapere invece di trovarsi in un punto diverso.
    attesa = save.get("fingerprint")
    diversa = bool(attesa) and _impronta(_SESSIONE.mondo) != attesa
    return {"ok": True, "output": "".join(pezzi), "events": eventi,
            "running": _SESSIONE.running,
            "state": _stato_partita(_SESSIONE.mondo), "buttons": _pulsanti(_SESSIONE.mondo),
            "diverged": diversa}


# ==============================================================================
# Mappa del mondo e ispettore di stato (Fase 4) — world.graph / world.snapshot
# ------------------------------------------------------------------------------
# world.graph: topologia STATICA (stanze = nodi, uscite = archi direzionati), per
#   disegnare la mappa. Dal mondo della partita attiva, oppure compilando un
#   file/buffer su richiesta (anteprima senza giocare).
# world.snapshot: stato LIVE della partita in corso (posizione, turno, esito,
#   variabili, inventario, oggetti con posizione e proprietà), per l'inspector.
# ==============================================================================

def _grafo_mondo(mondo):
    """Topologia del mondo per la Mappa: stanze (nodi) e uscite (archi
    direzionati 'from -> to' con la direzione). La stanza di partenza è marcata."""
    start = mondo.posizione_iniziale if mondo.posizione_iniziale in mondo.stanze \
        else next(iter(mondo.stanze), None)
    rooms = [{"id": rid, "name": getattr(st, "nome_visualizzato", rid),
              "isStart": rid == start}
             for rid, st in mondo.stanze.items()]
    edges = []
    # [Studio 1.2.3 / motore 1.5] Un'uscita che vale solo mentre una condizione è vera.
    condizionate = getattr(mondo, "condizioni_uscite", None) or {}
    for rid, st in mondo.stanze.items():
        for direzione, dest in getattr(st, "uscite", {}).items():
            # [1.6.0 / Q2] 'senza ritorno': la direzione ha un'opposta, ma la
            # destinazione non torna indietro di lì (arco a senso unico in mappa).
            opposta = mondo.opposta_di(direzione)
            one_way = bool(opposta) and mondo.stanze.get(dest) is not None and \
                mondo.stanze[dest].uscite.get(opposta) != rid
            edges.append({"from": rid, "to": dest, "direction": direzione,
                          "conditional": (rid, direzione) in condizionate,
                          "oneWay": one_way})
    return {"ok": True, "rooms": rooms, "edges": edges, "errors": []}


def _snapshot_mondo(mondo):
    """Stato live del mondo per l'Inspector. Difensivo via getattr: non solleva."""
    def _luogo(oid, ogg):
        # (id, etichetta) del luogo dell'oggetto: inventario, stanza o contenitore.
        if oid in getattr(mondo, "inventario", set()):
            return "inventario", "Inventario"
        pos = getattr(ogg, "posizione", None)
        if pos and pos in mondo.stanze:
            return pos, mondo.stanze[pos].nome_visualizzato
        if pos and pos in mondo.oggetti:
            return pos, mondo.oggetti[pos].nome_visualizzato
        return None, None

    def _tipo(ogg):
        if getattr(ogg, "is_personaggio", False):
            return "personaggio"
        if getattr(ogg, "is_contenitore", False):
            return "contenitore"
        if getattr(ogg, "is_supporto", False):
            return "supporto"
        return "oggetto"

    variabili = []
    for nome, val in getattr(mondo, "variabili", {}).items():
        # I contatori hanno valore int (lo 0 iniziale); gli stati str/None.
        tipo = "contatore" if isinstance(val, int) and not isinstance(val, bool) else "stato"
        variabili.append({"name": nome, "value": val, "kind": tipo})
    # [Studio 1.2.3 / motore 1.5] Gli stati calcolati ('La protezione è attiva quando …'):
    # il valore della prima condizione vera, in sola lettura.
    for nome in getattr(mondo, "stati_calcolati", None) or {}:
        try:
            val = mondo.valore_variabile(nome)
        except Exception:  # pragma: no cover - difensivo come il resto dello snapshot
            val = None
        variabili.append({"name": nome, "value": val, "kind": "stato", "computed": True})

    inventario = [{"id": oid, "name": mondo.oggetti[oid].nome_visualizzato}
                  for oid in getattr(mondo, "inventario", set()) if oid in mondo.oggetti]

    oggetti = []
    for oid, ogg in mondo.oggetti.items():
        pid, plabel = _luogo(oid, ogg)
        oggetti.append({
            "id": oid,
            "name": getattr(ogg, "nome_visualizzato", oid),
            "positionId": pid,
            "positionLabel": plabel,
            "properties": sorted(getattr(ogg, "proprieta", set())),
            "kind": _tipo(ogg),
        })

    # [Livello 7] Capacità di trasporto (None = illimitata): usati / massimo.
    carry_max = mondo.capacita_attuale() if hasattr(mondo, "capacita_attuale") else None
    cur = mondo.posizione_giocatore
    return {
        "currentRoom": cur,
        "currentRoomName": mondo.stanze[cur].nome_visualizzato if cur in mondo.stanze else None,
        "turn": getattr(mondo, "turno_corrente", 0),
        "status": getattr(mondo, "stato_partita", "in_corso"),
        "inDialogue": mondo.in_dialogo(),
        # [1.2.2] Anche ciò che sta negli zaini portati pesa sulla capienza.
        "carryUsed": (mondo.numero_oggetti_portati() if hasattr(mondo, "numero_oggetti_portati")
                      else len(getattr(mondo, "inventario", set()))),
        "carryMax": carry_max,
        "variables": sorted(variabili, key=lambda v: v["name"]),
        "inventory": sorted(inventario, key=lambda i: i["name"]),
        "objects": sorted(oggetti, key=lambda o: o["name"]),
    }


def rpc_world_graph(params):
    """[Fase 4] Topologia del mondo per la Mappa. Senza 'path' usa il mondo della
    partita attiva; con 'path' (+ 'source' opzionale) compila il file/buffer per
    un'anteprima della mappa senza dover giocare."""
    percorso = params.get("path")
    if percorso:
        # [Studio 1.5] La mappa si disegna dal Mondo del contesto in cache: non lo
        # cambia, lo legge soltanto (vedi strumenti_ide.mondo_in_sola_lettura).
        mondo = mondo_in_sola_lettura(percorso, params.get("source"))
        if mondo is None:
            diag = diagnostiche(percorso, params.get("source"))
            return {"ok": False, "rooms": [], "edges": [],
                    "errors": diag.get("errors", [])}
    elif _SESSIONE is not None:
        mondo = _SESSIONE.mondo
    else:
        return {"ok": False, "rooms": [], "edges": [],
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return _grafo_mondo(mondo)


def rpc_world_snapshot(_params):
    """[Fase 4] Stato live della partita attiva per l'Inspector."""
    if _SESSIONE is None:
        raise ValueError("Nessuna partita attiva: lo stato live richiede 'session.start'.")
    return _snapshot_mondo(_SESSIONE.mondo)


def rpc_world_outline(params):
    """[Fase 6a] Modello editabile di stanze e oggetti con lo span sorgente di ogni
    frase, per gli editor visuali (round-trip testo↔visuale). Senza 'path' usa la
    storia della partita attiva; con 'path' (+ 'source') legge il file/buffer."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "rooms": [], "objects": [],
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_outline(percorso, sorgente)


def rpc_world_rules(params):
    """[Fase 6c] Modello editabile di REGOLE ed EVENTI con lo span sorgente di ogni
    frase, per l'editor visuale di logica. Stessa risoluzione di world.outline:
    senza 'path' usa la partita attiva; con 'path' (+ 'source') legge il buffer."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "rules": [], "events": [], "demons": [],
                "menu": {"verbs": [], "objects": [], "rooms": [],
                         "directions": [], "states": [], "counters": []},
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_regole(percorso, sorgente)


def rpc_world_variables(params):
    """[Stati & contatori] Modello editabile di STATI e CONTATORI con lo span
    sorgente delle frasi (dichiarazione, valore iniziale, commento dei valori), per
    il pannello «Stati & Contatori». Stessa risoluzione di world.outline: senza
    'path' usa la partita attiva; con 'path' (+ 'source') legge il buffer."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "states": [], "counters": [],
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_variabili(percorso, sorgente)


def rpc_world_relations(params):
    """[B3] Modello editabile delle RELAZIONI di prima classe con lo span sorgente
    (dichiarazione + coppie asserite), per il pannello «Relazioni». Stessa risoluzione
    di world.outline: senza 'path' usa la partita attiva; con 'path' (+ 'source') legge
    il buffer live."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "relations": [], "members": [],
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_relazioni(percorso, sorgente)


def rpc_world_dialogues(params):
    """[Fase 6b] Modello editabile di NPC e DIALOGHI con lo span sorgente di ogni
    frase, per l'editor visuale dei dialoghi. Stessa risoluzione di world.outline:
    senza 'path' usa la partita attiva; con 'path' (+ 'source') legge il buffer."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "npcs": [], "nodes": [],
                "menu": {"npcs": [], "nodeLabels": [], "objects": [], "rooms": [],
                         "directions": [], "states": [], "counters": [],
                         "stateValues": {}},
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_dialoghi(percorso, sorgente)


def rpc_world_words(params):
    """[Studio 1.0 / motore 1.4] Modello editabile di PAROLE e COMANDI: verbi
    d'autore, sinonimi (con «(voluto)») e modo dei comandi del giocatore, ciascuno
    con lo span sorgente. Stessa risoluzione di world.outline."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "mode": "entrambi", "modeSpan": None, "verbs": [],
                "synonyms": [],
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_parole(percorso, sorgente)


def rpc_world_story(params):
    """[Studio 1.5] Modello editabile della PRESENTAZIONE e delle impostazioni della
    storia: titolo, autore, prologo, IFID, riga di stato, messaggi del motore
    ridefiniti, testi con un nome, «le uscite nominano solo le stanze visitate» e «i
    demoni guardano la fine del turno», ciascuno con lo span sorgente. Stessa
    risoluzione di world.outline."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    if not percorso:
        return {"ok": False, "title": None, "author": None, "prologue": None, "ifid": None,
                "statusLine": None, "messages": [], "messageKeys": [], "texts": [],
                "anonymousExits": {"on": False, "span": None},
                "demonsEndOfTurn": {"on": False, "span": None},
                "errors": [{"message": "Nessun mondo: apri un .fav o avvia una "
                                       "partita.", "severity": "error"}]}
    return analizza_presentazione(percorso, sorgente)


import re as _re

def _ids_da_avvisi(avvisi, prefisso, validi):
    """[1.6.0] Estrae gli id fra apici dagli avvisi del linter ('Stanza 'x'
    irraggiungibile…', 'Oggetto 'y' mai collocato…'), scartando quelli non più nel
    mondo. Così l'overlay della mappa evidenzia ESATTAMENTE ciò che il report elenca."""
    out = []
    for w in avvisi or []:
        m = _re.search(prefisso + r"\s+'([^']+)'", str(w))
        if m and m.group(1) in validi and m.group(1) not in out:
            out.append(m.group(1))
    return out


def rpc_world_winnability(params):
    """[1.6.0] Grafo di VINCIBILITÀ: l'analisi statica del motore
    (collaudo.analizza_vincibilita) sulla storia compilata. È una VISTA (non tocca il
    .fav): catena della vittoria, stanze irraggiungibili, oggetti orfani, finali
    irraggiungibili. Oltre al report grezzo, deriva gli id (stanze/oggetti) per
    evidenziarli sull'overlay della mappa, coerenti con le liste del linter. Stessa
    risoluzione di world.outline: senza 'path' usa la partita attiva."""
    percorso = params.get("path")
    if not percorso and _SESSIONE is not None:
        percorso = _SESSIONE.path
        sorgente = _SESSIONE.source
    else:
        sorgente = params.get("source")
    vuoto = {"ok": False, "report": None, "rooms": [], "start": None,
             "reachableRooms": [], "unreachableRooms": [], "orphanObjects": []}
    if not percorso:
        return {**vuoto, "errors": [{"message": "Nessun mondo: apri un .fav o avvia "
                                                "una partita.", "severity": "error"}]}
    mondo = compila_mondo(percorso, sorgente)
    if mondo is None:
        diag = analizza_file_strutturato(percorso, sorgente=sorgente)
        return {**vuoto, "errors": diag.get("errors", [])}
    try:
        report = collaudo.analizza_vincibilita(mondo)
    except Exception as e:  # difensivo: l'analisi non deve mai rompere il protocollo
        return {**vuoto, "errors": [{"message": "Analisi di vincibilità non riuscita: "
                                                f"{type(e).__name__}: {e}", "severity": "error"}]}
    rooms = [{"id": rid, "name": getattr(st, "nome_visualizzato", rid)}
             for rid, st in mondo.stanze.items()]
    linter = report.get("linter", {})
    unreachable = _ids_da_avvisi(linter.get("stanze_isolate"), "Stanza", mondo.stanze)
    orphans = _ids_da_avvisi(linter.get("oggetti_orfani"), "Oggetto", mondo.oggetti)
    senza = set(unreachable)
    reachable = [rid for rid in mondo.stanze if rid not in senza]
    return {"ok": True, "report": report, "rooms": rooms,
            "start": report.get("partenza"),
            "reachableRooms": reachable, "unreachableRooms": unreachable,
            "orphanObjects": orphans, "errors": []}


def rpc_source_reorder(params):
    """[Autoformat / blocco C] Riordino canonico del sorgente di un file singolo.
    Richiede 'path' (+ 'source' per il buffer live). Ritorna {ok, text} o
    {ok:False, reason}."""
    percorso = params.get("path")
    if not percorso:
        return {"ok": False, "reason": "Apri un file .fav per riordinarlo."}
    return riordina_sorgente(percorso, params.get("source"))


def rpc_story_reorder(params):
    """[Studio 1.1] Riordino canonico di TUTTA la storia (ogni file, Includi
    compresi). Richiede 'path' (il file principale) e, per il buffer non salvato,
    'source' e 'sources'. Ritorna {ok, files:[{path, text, changed}], reason}: non
    scrive niente, il chiamante applica i testi che vuole."""
    percorso = params.get("path")
    if not percorso:
        return {"ok": False, "files": [], "reason": "Apri un file .fav per riordinarlo."}
    return riordina_storia(percorso, params.get("source"))


def rpc_entity_rename(params):
    """[Studio 1.1] Rinomina una stanza o un oggetto in tutte le frasi che lo
    citano. 'name' è il nome di ora, 'newName' quello nuovo (con l'articolo).
    Ritorna {ok, files:[{path, text}], replaced, mentions, reason}."""
    percorso = params.get("path")
    if not percorso:
        raise ValueError("Parametro 'path' mancante per 'entity.rename'.")
    return rinomina_entita(percorso, params.get("source"),
                           params.get("name", ""), params.get("newName", ""))


def rpc_entity_references(params):
    """[Studio 1.1] Le frasi che citano una stanza o un oggetto: ciò che
    un'eliminazione porterebbe via. Ritorna {ok, id, kind, name, items, reason}."""
    percorso = params.get("path")
    if not percorso:
        raise ValueError("Parametro 'path' mancante per 'entity.references'.")
    return riferimenti_entita(percorso, params.get("source"), params.get("name", ""))


def rpc_game_export_html(params):
    """[Fase 7 / packaging] Esporta la storia come HTML autoportante (motore +
    storia appiattita, giocabile nel browser via Pyodide). Ritorna {ok, html,
    title} o {ok:False, reason}."""
    percorso = params.get("path")
    if not percorso:
        return {"ok": False, "reason": "Apri un file .fav per esportarlo."}
    return esporta_html(percorso, params.get("source"))


def rpc_outline_serialize(params):
    """[Fase 6a] Genera la frase .fav canonica da una specifica strutturata
    (op + campi), per il round-trip in SCRITTURA degli editor visuali. L'IDE
    inserisce/sostituisce il testo restituito nel buffer usando gli span di
    world.outline. Vedi serializza_frase per le op supportate.

    [Studio 1.5] Con 'path' (+ 'source', e i buffer in 'sources') la frase si scrive
    nello STILE della storia: stati e contatori col loro articolo («aumenta la sete»,
    non «aumenta sete») e i luoghi con la preposizione che usa l'autore («il giocatore
    è sulla plancia»). Lo stile viene dal contesto in cache, quindi non costa una
    compilazione in più. Senza 'path' si scrive la forma neutra, valida lo stesso."""
    percorso = params.get("path")
    if percorso:
        try:
            nomi, luoghi = stile_di(percorso, params.get("source"))
        except Exception:  # pragma: no cover - lo stile è un di più, mai un guasto
            nomi, luoghi = {}, {}
        return serializza_frase(params, nomi, luoghi)
    return serializza_frase(params)


def rpc_session_history(_params):
    """[Fase 5] History della partita attiva per il debugger passo-passo: uno
    snapshot per turno con il comando che l'ha prodotto. L'IDE calcola i diff fra
    snapshot consecutivi. Lista vuota se nessuna partita è attiva."""
    if _SESSIONE is None:
        return {"entries": []}
    return {"entries": _SESSIONE.history}


# Tabella di dispatch. Le fasi successive aggiungono qui debug.* (passo-passo).
_METODI = {
    "ping": rpc_ping,
    "engine.version": rpc_engine_version,
    "engine.lexicon": rpc_engine_lexicon,
    "compile": rpc_compile,
    "session.start": rpc_session_start,
    "session.send": rpc_session_send,
    "session.reset": rpc_session_reset,
    "world.graph": rpc_world_graph,
    "world.snapshot": rpc_world_snapshot,
    "world.outline": rpc_world_outline,
    "world.rules": rpc_world_rules,
    "world.variables": rpc_world_variables,
    "world.relations": rpc_world_relations,
    "world.dialogues": rpc_world_dialogues,
    "world.words": rpc_world_words,
    "world.story": rpc_world_story,
    "world.winnability": rpc_world_winnability,
    "source.reorder": rpc_source_reorder,
    "story.reorder": rpc_story_reorder,
    "entity.rename": rpc_entity_rename,
    "entity.references": rpc_entity_references,
    "game.exportHtml": rpc_game_export_html,
    "outline.serialize": rpc_outline_serialize,
    "session.history": rpc_session_history,
    "session.save": rpc_session_save,
    "session.load": rpc_session_load,
}



def _testi_per_studio(valore):
    """[Studio 1.5] Nei modelli dei pannelli le quadre letterali tornano come le scrive
    l'autore («\\[5\\]»): il motore le tiene come due caratteri privati, che nei campi di
    Studio comparivano come simboli strani."""
    if isinstance(valore, str):
        if QUADRA_APERTA in valore or QUADRA_CHIUSA in valore:
            return valore.replace(QUADRA_APERTA, "\\[").replace(QUADRA_CHIUSA, "\\]")
        return valore
    if isinstance(valore, list):
        return [_testi_per_studio(x) for x in valore]
    if isinstance(valore, dict):
        return {k: _testi_per_studio(x) for k, x in valore.items()}
    return valore


for _nome in ("world.outline", "world.rules", "world.variables", "world.relations",
              "world.dialogues", "world.words", "world.story"):
    _METODI[_nome] = (lambda f: lambda params: _testi_per_studio(f(params)))(_METODI[_nome])


# ==============================================================================
# Loop di protocollo NDJSON (JSON-RPC 2.0 ridotto)
# ==============================================================================

def _scrivi(oggetto):
    """Scrive un frame NDJSON sullo stdout REALE e fa flush immediato."""
    _REAL_OUT.write(json.dumps(oggetto, ensure_ascii=False, separators=(",", ":")))
    _REAL_OUT.write("\n")
    _REAL_OUT.flush()


def _risposta_ok(id_, result):
    return {"jsonrpc": "2.0", "id": id_, "result": result}


def _risposta_errore(id_, codice, messaggio, dati=None):
    err = {"code": codice, "message": messaggio}
    if dati is not None:
        err["data"] = dati
    return {"jsonrpc": "2.0", "id": id_, "error": err}


def _gestisci_richiesta(richiesta):
    """Dispatch di una singola richiesta già deserializzata. Restituisce il dict
    di risposta, oppure None per le notifiche (senza id)."""
    id_ = richiesta.get("id")
    metodo = richiesta.get("method")

    if _ENGINE_IMPORT_ERROR is not None:
        return _risposta_errore(id_, -32000,
                                "Motore FAVELLA non caricato",
                                _ENGINE_IMPORT_ERROR)

    funzione = _METODI.get(metodo)
    if funzione is None:
        return _risposta_errore(id_, -32601, f"Metodo sconosciuto: {metodo}")

    params = richiesta.get("params") or {}
    try:
        # Ogni chiamata al motore gira con stdout deviato: anche se il metodo non
        # lo prevede, è una rete di sicurezza contro print() inattesi.
        # [Studio 1.1] 'sources' = i buffer non salvati dei file della storia: per la
        # durata della chiamata il motore li legge al posto del disco.
        with _cattura_stdout(), sorgenti_vive(params.get("sources")):
            result = funzione(params)
        if id_ is None:
            return None  # notifica: nessuna risposta
        return _risposta_ok(id_, result)
    except Exception as e:
        return _risposta_errore(id_, -32603, f"{type(e).__name__}: {e}",
                                {"traceback": traceback.format_exc()})


def main():
    # Annuncio di pronto (notifica): l'IDE sa che il sidecar è vivo. Se il motore
    # non si è caricato, lo comunica subito così l'UI può mostrarlo.
    _scrivi({
        "jsonrpc": "2.0",
        "method": "server/ready",
        "params": {
            "sidecar": VERSIONE_SIDECAR,
            "engineLoaded": _ENGINE_IMPORT_ERROR is None,
            "engineError": _ENGINE_IMPORT_ERROR,
        },
    })

    for linea in sys.stdin:
        linea = linea.strip()
        if not linea:
            continue
        try:
            richiesta = json.loads(linea)
        except json.JSONDecodeError as e:
            _scrivi(_risposta_errore(None, -32700, f"JSON non valido: {e}"))
            continue

        risposta = _gestisci_richiesta(richiesta)
        if risposta is not None:
            _scrivi(risposta)


if __name__ == "__main__":
    main()
