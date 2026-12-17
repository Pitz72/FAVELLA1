# strumenti_ide.py
# Strumenti d'autore di FAVELLA 1 (v1.6.3), costruiti sopra il nucleo del
# compilatore: ciò che serve agli editor visuali di Favella Studio e al riordino
# del sorgente.
#
# [1.4.0 / L-7] Fino alla 1.3.0 queste funzioni stavano in compilatore.py. Sono
# state spostate qui senza cambiarle:
#   - analizza_outline, analizza_regole, analizza_variabili, analizza_dialoghi:
#     la metà in LETTURA degli editor visuali (il modello editabile, con lo span
#     di ogni frase nel sorgente);
#   - riordina_sorgente: il riordino canonico del file (formattatore);
#   - serializza_frase: la metà in SCRITTURA (la frase .fav canonica).
# `from compilatore import analizza_regole` continua a funzionare (import pigro).

import os
import re
from collections import OrderedDict
from lark import Token, Tree
from strutture import (
    QUI, descrizione_display, VariantiDescrizione,
    CondizioneAnd, CondizioneContatore, CondizioneNot, CondizioneOr, CondizionePngHa,
    CondizionePosizioneGiocatore, CondizionePosizioneOggetto, CondizionePossesso,
    CondizioneProbabilita, CondizioneProprieta, CondizioneVariabile,
    CondizioneVariabileUguali,
    ConseguenzaBuioStanza, ConseguenzaCollegamento, ConseguenzaContatore,
    ConseguenzaFinePartita, ConseguenzaLimita, ConseguenzaMovimentoPNG, ConseguenzaPngRiceve,
    ConseguenzaProprieta, ConseguenzaSceltaStato, ConseguenzaSpostamento,
    ConseguenzaSpostamentoGiocatore, ConseguenzaTogliProprieta, ConseguenzaVariabile,
    ConseguenzaVariabileCopia, ConseguenzaSegnala,
    OperandoCasuale, OperandoNumero, OperandoVariabile,
    CondizioneRelazione, ConseguenzaRelazioneAggiungi, ConseguenzaRelazioneTogli,
    REL_GIOCATORE, REL_QUALCUNO, REL_QUALCOSA, ConseguenzaProcedura,
    CondizioneScorta,
)
from favella_utils import con_preposizione, normalizza_nome, _scomponi_articolo, QUADRA_APERTA, QUADRA_CHIUSA
from compilatore import (
    VERBI_VALIDI, costruisci_symbol_table, costruisci_parser, valida_direzioni_dichiarate,
    espandi_inclusioni, _espandi_inclusioni_seedable, analizza_file_strutturato,
    compila_mondo, normalizza_apostrofi,
)


# ==============================================================================
# [Studio 1.5] IL CONTESTO D'ANALISI, CONDIVISO E IN CACHE
# ------------------------------------------------------------------------------
# Ogni strumento di questo modulo ha bisogno delle stesse tre cose: le
# DIAGNOSTICHE (analizza_file_strutturato), il MONDO compilato (compila_mondo) e
# l'ALBERO del parser con le posizioni di ogni frase. Fino a Studio 1.4 ciascuno
# se le rifaceva da capo: dopo una modifica dai pannelli Studio rilegge sette
# modelli, cioè la stessa storia compilata una ventina di volte (su una storia
# grande, secondi di attesa a ogni clic).
#
# Ora le calcola una volta sola _contesto() e le tiene in una piccola cache, con
# per chiave il TESTO ESPANSO della storia (gli «Includi» già risolti, dai buffer
# non salvati se ci sono) insieme alla mappa delle righe: stessa storia, stesso
# contesto, qualunque strumento lo chieda. Espandere gli «Includi» costa poco
# (letture di file) e basta a sapere se la storia è cambiata.
#
# Il Mondo del contesto è CONDIVISO fra gli strumenti: va solo LETTO. Chi deve
# giocarlo o cambiarlo (una partita, l'analisi di vincibilità) compila il suo con
# compila_mondo, come prima. Il nucleo (compilatore.py) non è toccato.
# ==============================================================================

def _ha_senza_ritorno(nodo):
    """La frase «collega» porta «senza ritorno»."""
    return any(isinstance(c, Tree) and c.data == "senza_ritorno" for c in getattr(nodo, "children", []))


class _Frase:
    """Una frase di primo livello: il tipo ('def_regola', 'def_stanza'…), lo span
    {file, line, endLine} nel sorgente ORIGINALE, il nodo dell'albero e — calcolati
    solo quando servono — i token raggruppati per tipo. Si legge anche come
    dizionario (f["data"], f["span"], f["tok"]), come le frasi di Studio 1.4."""
    __slots__ = ("data", "span", "nodo", "riga", "_tok")

    def __init__(self, data, span, nodo, riga):
        self.data = data
        self.span = span
        self.nodo = nodo
        self.riga = riga      # riga nel testo ESPANSO (per l'ordine fra file diversi)
        self._tok = None

    @property
    def tok(self):
        if self._tok is None:
            self._tok = _tokens_per_tipo(self.nodo)
        return self._tok

    def __getitem__(self, chiave):
        return getattr(self, chiave)

    def entita(self, indice=0):
        """L'id (nome normalizzato) dell'ENTITA all'indice dato, o None."""
        ents = self.tok.get("ENTITA", [])
        return normalizza_nome(str(ents[indice])) if len(ents) > indice else None


class _Contesto:
    """Tutto ciò che si sa di una storia in un certo momento: vedi qui sopra."""

    def __init__(self, percorso, diag, mondo, albero, testo, mappa):
        self.percorso = percorso
        self.diag = diag
        self.mondo = mondo            # None se la storia non compila
        self.albero = albero          # None se le posizioni non sono disponibili
        self.testo = testo or ""
        self.mappa = mappa or []
        self._frasi = None
        self._per_tipo = None
        self._per_entita = {}
        self._nomi_variabili = None
        self._luoghi = None

    @property
    def ok(self):
        return self.mondo is not None

    @property
    def luoghi(self):
        """{id → «sulla plancia»}: per ogni stanza (o contenitore, o supporto) il
        modo in cui l'autore dice che una cosa è lì, preso dalla preposizione di
        luogo che più spesso lo precede nel testo. Serve a riscrivere «il giocatore
        è sulla plancia» come l'ha scritto lui, e non «in plancia»."""
        if self._luoghi is None:
            conti = {}
            if self.albero is not None:
                for f in self.frasi:
                    prima = None
                    for tok in f.nodo.scan_values(lambda v: isinstance(v, Token)):
                        if tok.type == "ENTITA" and prima is not None and prima.type == "PREP_LUOGO":
                            eid = normalizza_nome(str(tok))
                            prep = str(prima).lower()
                            nome = " ".join(str(tok).split())
                            art, _nucleo = _scomponi_articolo(nome)
                            if art:
                                nome = nome[:1].lower() + nome[1:]
                            frase = prep + ("" if prep.endswith("'") else " ") + nome
                            per_id = conti.setdefault(eid, {})
                            per_id[frase] = per_id.get(frase, 0) + 1
                        prima = tok
            # La forma più usata; a pari merito, la prima incontrata (dict ordinato).
            self._luoghi = {eid: max(forme.items(), key=lambda kv: kv[1])[0]
                            for eid, forme in conti.items()}
        return self._luoghi

    @property
    def nomi_variabili(self):
        """{id → nome come lo scrive l'autore, a metà frase}: «la sete», «i punti».
        Il Mondo tiene stati e contatori per nome normalizzato (senza articolo); per
        riscrivere «aumenta la sete» e non «aumenta sete» si legge l'articolo dalla
        frase che li dichiara."""
        if self._nomi_variabili is None:
            nomi = {}
            for tipo in ("def_stato", "def_contatore", "def_stato_calcolato",
                         "def_stato_valore", "def_contatore_iniziale", "def_invariante"):
                for f in self.di_tipo(tipo):
                    vlist = f.tok.get("VARIABILE", [])
                    if not vlist:
                        continue
                    grezzo = " ".join(str(vlist[0]).split())
                    vid = normalizza_nome(grezzo)
                    if vid in nomi:
                        continue
                    art, _nucleo = _scomponi_articolo(grezzo)
                    if art:
                        nomi[vid] = grezzo[:1].lower() + grezzo[1:]
            self._nomi_variabili = nomi
        return self._nomi_variabili

    def riga_originale(self, linea_espansa):
        """(file, riga) originali dalla mappa delle righe: una frase del testo
        espanso può vivere in un file incluso. Fuori mappa: il file radice."""
        if (self.mappa and isinstance(linea_espansa, int)
                and 1 <= linea_espansa <= len(self.mappa)):
            return self.mappa[linea_espansa - 1]
        return self.percorso, linea_espansa

    def span(self, riga, fine=None, col=None, col_fine=None):
        """{file, line, endLine[, col, endCol]} di una frase (None se la riga è ignota).
        [Studio 1.5] Con le colonne (1-based, la fine esclusa, il punto compreso) Studio
        cambia SOLO la frase, anche quando sulla stessa riga ce n'è un'altra o un
        commento: prima riscriveva la riga intera e portava via il resto."""
        if riga is None:
            return None
        f_o, r_o = self.riga_originale(riga)
        _f2, r_fine = self.riga_originale(fine) if fine is not None else (f_o, r_o)
        span = {"file": f_o, "line": r_o, "endLine": r_fine}
        if isinstance(col, int) and isinstance(col_fine, int):
            span["col"] = col
            span["endCol"] = col_fine
        return span

    @property
    def frasi(self):
        if self._frasi is None:
            frasi = []
            if self.albero is not None:
                for nodo in self.albero.children:
                    if not isinstance(nodo, Tree):
                        continue
                    meta = getattr(nodo, "meta", None)
                    riga = getattr(meta, "line", None) if meta else None
                    fine = getattr(meta, "end_line", riga) if meta else None
                    col = getattr(meta, "column", None) if meta else None
                    col_fine = getattr(meta, "end_column", None) if meta else None
                    frasi.append(_Frase(nodo.data, self.span(riga, fine, col, col_fine), nodo, riga))
            self._frasi = frasi
        return self._frasi

    def di_tipo(self, *tipi):
        """Le frasi dei tipi dati, nell'ordine del testo."""
        if self._per_tipo is None:
            per_tipo = {}
            for f in self.frasi:
                per_tipo.setdefault(f.data, []).append(f)
            self._per_tipo = per_tipo
        if len(tipi) == 1:
            return self._per_tipo.get(tipi[0], [])
        scelte = [f for t in tipi for f in self._per_tipo.get(t, [])]
        scelte.sort(key=lambda f: (f.riga is None, f.riga or 0))
        return scelte

    def per_entita(self, tipo, indice=0):
        """{id entità → [frasi]} per le frasi di un tipo, sull'ENTITA all'indice
        dato: l'indice che toglie i cicli «per ogni oggetto, tutte le frasi»."""
        chiave = (tipo, indice)
        if chiave not in self._per_entita:
            mappa = {}
            for f in self.di_tipo(tipo):
                eid = f.entita(indice)
                if eid is not None:
                    mappa.setdefault(eid, []).append(f)
            self._per_entita[chiave] = mappa
        return self._per_entita[chiave]

    def prima(self, tipo, id_entita, indice=0):
        """Lo span della prima frase di quel tipo su quell'entità (None se manca)."""
        frasi = self.per_entita(tipo, indice).get(id_entita)
        return frasi[0].span if frasi else None

    def ultima(self, tipo, id_entita, indice=0):
        """Lo span dell'ULTIMA frase di quel tipo su quell'entità: per i valori in cui
        vince l'ultima scritta (il motore la usa), è quella da cambiare."""
        frasi = self.per_entita(tipo, indice).get(id_entita)
        return frasi[-1].span if frasi else None


_CACHE_CONTESTI: "OrderedDict" = OrderedDict()
_CACHE_CONTESTI_MAX = 4


def svuota_cache_contesti():
    """Dimentica i contesti in cache (lo usano i test)."""
    _CACHE_CONTESTI.clear()


def _contesto(percorso_file, sorgente=None):
    """Il contesto d'analisi della storia: dalla cache, se il testo espanso (e la
    mappa delle righe) non è cambiato; altrimenti calcolato e messo in cache.
    Non solleva: se qualcosa va storto restituisce un contesto senza Mondo, con le
    diagnostiche del compilatore."""
    chiave = None
    testo, mappa = "", []
    try:
        if sorgente is not None:
            testo, mappa, inc_errori = _espandi_inclusioni_seedable(percorso_file, sorgente)
        else:
            testo, mappa, inc_errori = espandi_inclusioni(percorso_file)
        if not inc_errori:
            chiave = (os.path.normcase(os.path.abspath(percorso_file)), testo,
                      tuple(tuple(v) for v in mappa))
    except Exception:
        chiave = None
    if chiave is not None:
        trovato = _CACHE_CONTESTI.get(chiave)
        if trovato is not None:
            _CACHE_CONTESTI.move_to_end(chiave)
            return trovato

    diag = analizza_file_strutturato(percorso_file, sorgente=sorgente)
    mondo = compila_mondo(percorso_file, sorgente) if diag.get("ok") else None
    albero = None
    if mondo is not None:
        try:
            simboli = costruisci_symbol_table(testo)
            _cp, nomi_dir, _de = valida_direzioni_dichiarate(simboli.coppie_direzioni, simboli)
            parser = costruisci_parser(simboli.tutti, simboli.variabili, nomi_dir,
                                       propagate_positions=True,
                                       verbi_multi=simboli.verbi_multi,
                                       relazioni=simboli.relazioni, procedure=simboli.procedure)
            albero = parser.parse(testo)
        except Exception:
            albero = None   # il Mondo c'è, le posizioni no: modelli senza span
    ctx = _Contesto(percorso_file, diag, mondo, albero, testo, mappa)
    if chiave is not None:
        _CACHE_CONTESTI[chiave] = ctx
        _CACHE_CONTESTI.move_to_end(chiave)
        while len(_CACHE_CONTESTI) > _CACHE_CONTESTI_MAX:
            _CACHE_CONTESTI.popitem(last=False)
    return ctx


def _con_contesto(funzione):
    """Dà a un analizzatore pubblico f(percorso_file, sorgente=None) il contesto in
    cache come primo argomento e, per la durata della chiamata, i nomi di stati e
    contatori come li scrive l'autore (servono ai testi canonici)."""
    import functools

    @functools.wraps(funzione)
    def _avvolta(percorso_file, sorgente=None):
        ctx = _contesto(percorso_file, sorgente)
        with _con_nomi(ctx.nomi_variabili if ctx.albero is not None else {},
                       ctx.luoghi if ctx.albero is not None else {}):
            return funzione(ctx)
    return _avvolta


def diagnostiche(percorso_file, sorgente=None):
    """[Studio 1.5] Le diagnostiche della storia (come analizza_file_strutturato),
    dal contesto in cache: chi compila per il pannello «Problemi» prepara anche i
    modelli dei pannelli, e viceversa."""
    return _contesto(percorso_file, sorgente).diag


def mondo_in_sola_lettura(percorso_file, sorgente=None):
    """[Studio 1.5] Il Mondo compilato del contesto in cache, o None se la storia
    non compila. È CONDIVISO: chi lo riceve lo legge soltanto."""
    return _contesto(percorso_file, sorgente).mondo


# ==============================================================================
# OUTLINE STRUTTURATO PER GLI EDITOR VISUALI (Favella Studio — Fase 6)
# ------------------------------------------------------------------------------
# analizza_outline restituisce un modello EDITABILE di stanze e oggetti in cui
# OGNI campo è ancorato alla/e frase/i sorgente che lo definiscono (span di riga).
# È la metà in LETTURA del round-trip testo↔visuale: l'IDE rende le form, e per
# applicare una modifica rigenera la SINGOLA frase canonica e la rimpiazza nel
# buffer usando lo span qui restituito (editing chirurgico per-frase). Tutto il
# resto del file (commenti, prosa, ordine, altre entità) resta byte-identico.
#
# ADDITIVA: non tocca analizza_file/compila_mondo né il motore (suite di test salva).
# Combina la VERITÀ SEMANTICA (compila_mondo: id normalizzati, nomi visualizzati,
# uscite con auto-ritorno, proprietà) con le POSIZIONI ricavate da un secondo
# parse con propagate_positions=True, correlando le frasi alle entità per nome.
# ==============================================================================

def _norm_token(tok) -> str:
    """Nome normalizzato (id canonico) da un token ENTITA grezzo (con articolo)."""
    return normalizza_nome(str(tok))


def _tokens_per_tipo(nodo):
    """Raccoglie i Token di un sottoalbero raggruppati per tipo (ENTITA, DIREZIONE,
    PROPRIETA, TESTO_QUOTATO, ...). L'ordine di apparizione è preservato."""
    per_tipo = {}
    for figlio in nodo.scan_values(lambda v: isinstance(v, Token)):
        per_tipo.setdefault(figlio.type, []).append(figlio)
    return per_tipo


def _vuoto_outline(errori):
    return {"ok": False, "rooms": [], "objects": [],
            "directions": [], "oppositeDirections": {}, "opposites": [], "startSpan": None,
            "carryBase": None, "carryBaseSpan": None,
            "errors": errori}


def _forma_descrizione(frase):
    """(condizionale?, forma) di una frase 'def_descrizione': la forma è 'singola',
    'casuale' ('una di: …') o 'sequenza' ('in sequenza: …'). Una descrizione è
    condizionale quando fra i suoi figli c'è un sottoalbero che non è il valore."""
    forma, condizionale = "singola", False
    for figlio in frase.nodo.children:
        if not isinstance(figlio, Tree):
            continue
        if figlio.data in ("descr_singola", "descr_casuale", "descr_sequenza"):
            forma = figlio.data[len("descr_"):]
        else:
            condizionale = True
    return condizionale, forma


def _descrizioni_di(ctx, mondo, entita, id_entita):
    """Le descrizioni di una stanza o di un oggetto, come stanno nel testo:
      (span della descrizione di BASE o None, c'è una condizionale?, la base ha
       varianti?, elenco delle altre [{conditionText, text, variants, span}]).
    La base è la frase SENZA «se»: è l'unica che i pannelli riscrivono, e solo se è
    un testo semplice. Le condizionali restano frasi a sé, da cambiare nel testo."""
    frasi = ctx.per_entita("def_descrizione").get(id_entita, [])
    base_span, altre = None, []
    condizionali = list(getattr(entita, "descrizioni_condizionali", []) or [])
    k = 0
    for f in frasi:
        condizionale, forma = _forma_descrizione(f)
        if not condizionale:
            base_span = f.span          # l'ultima vince, come nel motore
            continue
        cond_testo, testo, varianti = "", "", forma != "singola"
        if k < len(condizionali):
            cond, valore = condizionali[k]
            try:
                cond_testo = _serializza_condizione(_cond_to_json(cond, mondo))
            except Exception:
                cond_testo = ""
            testo = descrizione_display(valore)
        k += 1
        altre.append({"conditionText": cond_testo, "text": testo, "variants": varianti,
                      "span": f.span})
    varianti_base = isinstance(getattr(entita, "descrizione", None), VariantiDescrizione)
    return base_span, bool(altre), varianti_base, altre


@_con_contesto
def analizza_outline(ctx):
    """[Favella Studio / Fase 6] Modello editabile di stanze e oggetti con lo span
    sorgente di ogni frase, per gli editor visuali. 'sorgente' (opzionale) compila
    il buffer live non salvato, risolvendo gli 'Includi' dal disco.

    Ritorna un dict serializzabile in JSON:
      {ok, rooms[], objects[], errors[]}
    room   = {id, name, isStart, defSpan, descSpan, descConditional, descVariants,
              descExtra[], description, dark, darkSpan, properties[{name,span}],
              exits[{direction, to, toName, span, implicit, conditional, oneWay}]}
    object = {id, name, kind, prendibile, defSpan, descSpan, descConditional,
              descVariants, descExtra[], description,
              location{id,name,prep,span,held?}|None, alsoIn[{id,name,prep,span}],
              properties[{name,span}], aliases[{name,span}], lightSource, lightSpan,
              scenery, scenerySpan, initialAppearance, initialAppearanceSpan,
              countable, plural, countableSpan, quantity[]}
    Ogni 'span' = {file, line, endLine} nel sorgente ORIGINALE (rimappato dagli
    Includi: file E riga, perché in multi-file un solo numero non basta); None se
    il campo non ha una frase propria (es. l'auto-ritorno di una connessione, che
    si edita sulla frase 'collega' di origine → implicit=True, span=quello
    d'origine). Difensiva: su errore di compilazione restituisce ok=False +
    errors; non solleva mai verso il protocollo.

    [Studio 1.5] 'descSpan' è la frase della descrizione di BASE (quella senza
    «se»): le descrizioni con una condizione stanno in 'descExtra', ciascuna con la
    sua frase; 'descVariants' dice che la base ha più varianti («una di:», «in
    sequenza:»), che i pannelli non riscrivono. La posizione può essere anche
    l'inventario («Il giocatore ha X.», id 'inventario') o un personaggio che tiene
    l'oggetto («Saverio ha la moneta.», held=True)."""
    mondo = ctx.mondo
    if mondo is None:
        return _vuoto_outline(ctx.diag.get("errors", []))

    def _nome_luogo(pid):
        if pid in mondo.stanze:
            return mondo.stanze[pid].nome_visualizzato
        if pid in mondo.oggetti:
            return mondo.oggetti[pid].nome_visualizzato
        return pid

    def _proprieta_di(eid):
        # Ogni 'X è PROPRIETA.' (incl. 'prendibile') con il suo span.
        fuori = []
        for f in ctx.per_entita("def_proprieta").get(eid, []):
            props = f.tok.get("PROPRIETA", [])
            if props:
                fuori.append({"name": str(props[0]), "span": f.span})
        return fuori

    # STANZE. Le connessioni si indicizzano per stanza d'origine.
    connessioni = ctx.per_entita("def_connessione")
    start = mondo.posizione_iniziale if mondo.posizione_iniziale in mondo.stanze \
        else next(iter(mondo.stanze), None)
    rooms = []
    for rid, st in mondo.stanze.items():
        # Uscite: per ognuna cerca una frase 'collega' che la dichiara
        # esplicitamente (from=rid, dir, to). L'opposta (auto-ritorno) non ha
        # frase propria → implicit, ancorata alla connessione d'origine.
        exits = []
        for direzione, dest in getattr(st, "uscite", {}).items():
            span, implicit, frase_esplicita = None, True, None
            # L'ultima frase che la dichiara: è quella che vale per il motore.
            for f in connessioni.get(rid, []):
                ents = f.tok.get("ENTITA", [])
                dirs = f.tok.get("DIREZIONE", [])
                if len(ents) >= 2 and dirs:
                    forma = str(dirs[0]).lower()
                    if mondo.direzione_canonica(forma) == direzione \
                            and _norm_token(ents[1]) == dest:
                        span, implicit, frase_esplicita = f.span, False, f
            opposta = mondo.opposta_di(direzione)
            if span is None:
                # Origine dell'auto-ritorno: la connessione inversa (dest→rid) NELLA
                # DIREZIONE OPPOSTA, e non a senso unico. [Studio 1.5] Prima bastava che
                # le due stanze fossero collegate: con due collegamenti fra le stesse
                # stanze il ritorno si ancorava alla frase sbagliata.
                for f in connessioni.get(dest, []):
                    ents = f.tok.get("ENTITA", [])
                    dirs = f.tok.get("DIREZIONE", [])
                    if len(ents) >= 2 and dirs and _norm_token(ents[1]) == rid \
                            and opposta and mondo.direzione_canonica(str(dirs[0]).lower()) == opposta \
                            and not _ha_senza_ritorno(f.nodo):
                        span = f.span
                # Nessuna frase opposta: la prima che le collega (come prima).
                if span is None:
                    for f in connessioni.get(dest, []):
                        ents = f.tok.get("ENTITA", [])
                        if len(ents) >= 2 and _norm_token(ents[1]) == rid:
                            span = f.span
                            break
            # [Studio 1.5] «senza ritorno» è quel che c'è SCRITTO nella frase. Prima si
            # deduceva dal mondo («la destinazione non torna di qui»), e un'uscita
            # qualunque, cambiata dal pannello, si trovava «senza ritorno» in coda.
            one_way = frase_esplicita is not None and _ha_senza_ritorno(frase_esplicita.nodo)
            exits.append({
                "direction": direzione,
                # [1.5.0 / C13] L'uscita vale solo mentre una condizione è vera.
                "conditional": (rid, direzione) in getattr(mondo, "condizioni_uscite", {}),
                "to": dest,
                "toName": mondo.stanze[dest].nome_visualizzato if dest in mondo.stanze else dest,
                "span": span,
                "implicit": implicit,
                "oneWay": one_way,
            })
        desc_span, desc_cond, desc_var, desc_altre = _descrizioni_di(ctx, mondo, st, rid)
        proprieta = _proprieta_di(rid)
        # [0.24.0 / A4] 'La cantina è buia.': la frase che la rende buia, se c'è.
        buia_span = next((p["span"] for p in proprieta if str(p["name"]).lower().startswith("bui")), None)
        rooms.append({
            "id": rid,
            "name": st.nome_visualizzato,
            "isStart": rid == start,
            "defSpan": ctx.prima("def_stanza", rid),
            "descSpan": desc_span,
            "descConditional": desc_cond,
            "descVariants": desc_var,
            "descExtra": desc_altre,
            "description": descrizione_display(st.descrizione),
            "dark": bool(getattr(st, "buia", False)),
            "darkSpan": buia_span,
            "properties": proprieta,
            "exits": exits,
        })

    # OGGETTI.
    def _kind(o):
        if getattr(o, "is_personaggio", False):
            return "personaggio"
        if getattr(o, "is_contenitore", False):
            return "contenitore"
        if getattr(o, "is_supporto", False):
            return "supporto"
        return "oggetto"

    _DEF_PER_KIND = {
        "oggetto": "def_oggetto", "contenitore": "def_contenitore",
        "supporto": "def_supporto", "personaggio": "def_personaggio",
    }

    # [1.6.0 / B1] Quantità iniziali dei contabili: 'Il giocatore ha N …' (inventario)
    # e 'Ci sono N … in <luogo>' (stanza/contenitore). L'ENTITA è la forma PLURALE,
    # che risolviamo al canonico via mondo.plurali; il valore lo dà il modello
    # (quantita_in, che regge anche i numeri in lettere), lo span viene dalla frase.
    plurali = getattr(mondo, "plurali", {})

    def _canonico(tok_ent):
        nid = _norm_token(tok_ent)
        return plurali.get(nid, nid)

    stock_per_oid = {}
    for f in ctx.di_tipo("def_giocatore_scorta"):
        ents = f.tok.get("ENTITA", [])
        if not ents:
            continue
        oc = _canonico(ents[0])
        stock_per_oid.setdefault(oc, []).append({
            "placeId": "inventario", "placeName": "Inventario", "prep": None,
            "n": mondo.quantita_in(oc, "inventario") if hasattr(mondo, "quantita_in") else 0,
            "span": f.span})
    for f in ctx.di_tipo("def_scorta_luogo"):
        ents = f.tok.get("ENTITA", [])
        if len(ents) < 2:
            continue
        oc = _canonico(ents[0])
        place = _norm_token(ents[1])
        preps = f.tok.get("PREP_LUOGO", [])
        stock_per_oid.setdefault(oc, []).append({
            "placeId": place, "placeName": _nome_luogo(place),
            "prep": str(preps[0]) if preps else None,
            "n": mondo.quantita_in(oc, place) if hasattr(mondo, "quantita_in") else 0,
            "span": f.span})

    posizioni = ctx.per_entita("def_posizione")
    in_inventario = ctx.per_entita("def_giocatore_inventario")
    tenuti = ctx.per_entita("def_png_ha", 1)      # {oggetto → frasi 'PNG ha oggetto'}
    alias_di = ctx.per_entita("def_alias")
    anche_in = ctx.per_entita("def_anche_in")

    objects = []
    for oid, o in mondo.oggetti.items():
        kind = _kind(o)
        # Alias dichiarati per questo oggetto.
        aliases = []
        for f in alias_di.get(oid, []):
            # [1.5.0 / L12] Più nomi nella stessa frase: tutti, con lo stesso span.
            for q in f.tok.get("TESTO_QUOTATO", []):
                aliases.append({"name": _spoglia_quotato(str(q)), "span": f.span})
        # Posizione: 'X è PREP_LUOGO Y.' (ENTITA[0]=oggetto, ENTITA[1]=luogo); oppure
        # 'Il giocatore ha X.' (parte nell'inventario); oppure 'PNG ha X.' (lo tiene).
        location = None
        frase_pos = next((f for f in posizioni.get(oid, []) if len(f.tok.get("ENTITA", [])) >= 2), None)
        if frase_pos is not None:
            luogo = _norm_token(frase_pos.tok["ENTITA"][1])
            preps = frase_pos.tok.get("PREP_LUOGO", [])
            location = {"id": luogo, "name": _nome_luogo(luogo),
                        "prep": str(preps[0]) if preps else None, "span": frase_pos.span}
        elif in_inventario.get(oid):
            location = {"id": "inventario", "name": "Inventario", "prep": None,
                        "span": in_inventario[oid][0].span}
        elif tenuti.get(oid):
            png = tenuti[oid][0].entita(0)
            location = {"id": png, "name": _nome_luogo(png), "prep": None,
                        "span": tenuti[oid][0].span, "held": True}
        else:
            pos = getattr(o, "posizione", None)
            if pos and pos != "inventario":
                location = {"id": pos, "name": _nome_luogo(pos), "prep": None, "span": None}
        # [1.3.0 / M-8] 'X è anche in Y.': presente in più stanze.
        presenze = []
        for f in anche_in.get(oid, []):
            ents = f.tok.get("ENTITA", [])
            if len(ents) >= 2:
                luogo = _norm_token(ents[1])
                preps = f.tok.get("PREP_LUOGO", [])
                presenze.append({"id": luogo, "name": _nome_luogo(luogo),
                                 "prep": str(preps[0]) if preps else None, "span": f.span})
        # [1.6.0 / B1] Un contabile si dichiara con 'def_contabile' (non 'def_oggetto'):
        # se non c'è una definizione «è una cosa» separata, lo span di definizione è
        # quello della frase contabile (così «cambia tipo» la riscrive invece di
        # appenderne una doppia — la Fase 1 lasciava defSpan a None).
        countable_span = ctx.prima("def_contabile", oid)
        def_span = ctx.prima(_DEF_PER_KIND[kind], oid)
        if def_span is None and countable_span is not None:
            def_span = countable_span
        desc_span, desc_cond, desc_var, desc_altre = _descrizioni_di(ctx, mondo, o, oid)
        objects.append({
            "id": oid,
            "name": o.nome_visualizzato,
            "kind": kind,
            "prendibile": getattr(o, "prendibile", False),
            "carryBonus": getattr(o, "bonus_capacita", 0),
            # [Livello 7] Bonus di capacità: 'X dà N spazi.' (0 = nessuno).
            "carryBonusSpan": ctx.ultima("def_capacita_oggetto", oid),
            "defSpan": def_span,
            "descSpan": desc_span,
            "descConditional": desc_cond,
            "descVariants": desc_var,
            "descExtra": desc_altre,
            "description": descrizione_display(o.descrizione),
            # [1.1.0] posto iniziale (None se non dichiarato) e la sua frase.
            "initialAppearance": getattr(o, "posto", None),
            "initialAppearanceSpan": ctx.ultima("def_posto", oid),
            "location": location,
            "alsoIn": presenze,
            "properties": _proprieta_di(oid),
            "aliases": aliases,
            # [0.24.0 / A4] 'La torcia illumina.' e [1.3.0 / M-8] 'X è di scena.'.
            "lightSource": bool(getattr(o, "illumina", False)),
            "lightSpan": ctx.prima("def_illumina", oid),
            "scenery": bool(getattr(o, "di_scena", False)),
            "scenerySpan": ctx.prima("def_di_scena", oid),
            # [1.6.0 / B1] Contabile + plurale dichiarato (None se non contabile).
            "countable": bool(getattr(o, "contabile", False)),
            "plural": getattr(o, "plurale", None),
            "countableSpan": countable_span,
            "quantity": stock_per_oid.get(oid, []),
        })

    # Direzioni canoniche VALIDE in questo mondo (base nord/sud/est/ovest + quelle
    # personalizzate dichiarate dall'autore): l'IDE offre solo queste nel selettore
    # di connessione, così non genera frasi con direzioni non dichiarate.
    directions = sorted(set(getattr(mondo, "direzioni", {}).values()))

    # Coppie di proprietà OPPOSTE (mutuamente esclusive): aperta↔chiusa (default
    # del motore, controlla il contenuto visibile dei contenitori) + quelle
    # dichiarate dall'autore con 'X e Y sono opposte.'. L'IDE le offre come
    # selettori a due stati nell'inspector oggetti (non come tag liberi). La mappa
    # mondo.opposti è simmetrica (a→{b}, b→{a}): dedup in coppie canoniche ordinate.
    opposites = []
    _visti_opp = set()
    for prop_a, controparti in getattr(mondo, "opposti", {}).items():
        for prop_b in controparti:
            chiave = tuple(sorted((str(prop_a), str(prop_b))))
            if chiave in _visti_opp or chiave[0] == chiave[1]:
                continue
            _visti_opp.add(chiave)
            opposites.append({"a": chiave[0], "b": chiave[1]})
    opposites.sort(key=lambda p: (p["a"], p["b"]))

    # Span della frase di partenza ('Il giocatore comincia in X.'), se presente:
    # permette all'editor stanze di SOSTITUIRLA (non accumularne di nuove).
    # L'ultima frase vince, per il motore: è quella da cambiare.
    start_span = next((f.span for f in reversed(ctx.di_tipo("def_giocatore"))), None)

    # [Livello 7] Capacità di trasporto BASE del giocatore ('Il giocatore può
    # portare N oggetti.'). None = illimitata (default storico).
    carry_base = getattr(mondo, "capacita_base", None)
    carry_base_span = next((f.span for f in reversed(ctx.di_tipo("def_giocatore_capacita"))), None)

    # [Studio 1.1] Per ogni direzione la sua opposta (nord↔sud, est↔ovest, le
    # personalizzate in coppia): serve a riscrivere il ritorno di un'uscita quando
    # se ne cambia la direzione dal pannello della stanza.
    opposte_dir = {d: o for d, o in getattr(mondo, "opposte_direzioni", {}).items()}

    return {"ok": True, "rooms": rooms, "objects": objects,
            "directions": directions, "oppositeDirections": opposte_dir,
            "opposites": opposites,
            "startSpan": start_span,
            "carryBase": carry_base, "carryBaseSpan": carry_base_span,
            "errors": []}


def _spoglia_quotato(s: str) -> str:
    """Rimuove le virgolette esterne da un TESTO_QUOTATO e scioglie gli escape."""
    if len(s) >= 2 and s[0] == '"' and s[-1] == '"':
        s = s[1:-1]
    return s.replace('\\"', '"').replace("\\\\", "\\")


# ==============================================================================
# LETTURA DELLE REGOLE/EVENTI (Favella Studio — Fase 6c, «logica senza codice»)
# ------------------------------------------------------------------------------
# analizza_regole è il lato LETTURA dell'editor visuale di regole. Riusa la
# stessa strategia di analizza_outline: compila il Mondo (verità semantica) e da
# un secondo parse posizionato ricava lo SPAN di ogni frase 'Invece di…' / 'Al
# turno…'. Le Regola/Evento compilate portano già condizione e conseguenze come
# OGGETTI strutturati: li serializzo in JSON ricorsivo (shape simmetrica a quella
# che il serializzatore 'rule'/'event' riaccetterà in scrittura). Lo span lo
# aggancio per (verbo, risposta) / (tipo, n, risposta). ADDITIVA: motore intatto.
# ==============================================================================

def _nome_entita(mondo, eid):
    """ID normalizzato → nome visualizzato (oggetto o stanza); l'ID stesso se
    ignoto o se è uno pseudo-simbolo (inventario/nulla)."""
    if eid in getattr(mondo, "oggetti", {}):
        return mondo.oggetti[eid].nome_visualizzato
    if eid in getattr(mondo, "stanze", {}):
        return mondo.stanze[eid].nome_visualizzato
    return eid


def _kind_variabile(mondo, nome):
    """'contatore' se il valore corrente è int (i contatori nascono a 0), 'stato'
    altrimenti (gli stati nascono None o stringa). Distinzione usata dall'editor."""
    return "contatore" if isinstance(mondo.variabili.get(nome), int) else "stato"


def _nome_scorta(mondo, eid):
    """[1.6.0 / B1] La forma PLURALE dichiarata di un oggetto contabile ('pozioni'),
    per riscrivere le frasi di scorta; in mancanza, il nucleo del nome o l'id."""
    o = getattr(mondo, "oggetti", {}).get(eid)
    if o is not None and getattr(o, "plurale", None):
        return o.plurale
    if o is not None:
        return _scomponi_articolo(o.nome_visualizzato)[1]
    return eid


# [1.6.0 / B3] Articolazione della preposizione di una locuzione di relazione per
# la RISCRITTURA: 'di' + 'il giocatore' -> 'del giocatore'; 'a' + 'la guardia' ->
# 'alla guardia'. Solo 'di' e 'a' (le preposizioni di relazione tipiche); per le
# altre si ripiega sulla forma piana 'prep nome' (che il parser accetta comunque).
_FUSIONE_PREP = {
    "di": {"il": "del", "lo": "dello", "la": "della", "i": "dei",
           "gli": "degli", "le": "delle", "l'": "dell'"},
    "a":  {"il": "al", "lo": "allo", "la": "alla", "i": "ai",
           "gli": "agli", "le": "alle", "l'": "all'"},
}


def _articola_prep(prep, nome):
    """Fonde la preposizione finale di una relazione con l'articolo dell'oggetto.
    Senza preposizione (es. 'apre') ritorna il solo nome."""
    if not prep:
        return nome
    art, nucleo = _scomponi_articolo(nome)
    tavola = _FUSIONE_PREP.get(prep)
    if art and tavola and art.lower() in tavola:
        fusa = tavola[art.lower()]
        return f"{fusa}{nucleo}" if fusa.endswith("'") else f"{fusa} {nucleo}"
    return f"{prep} {nome}"


def _rel_membro_surface(mondo, member_id):
    """[1.6.0 / B3] Forma visualizzata (a metà frase, con articolo) di un membro di
    relazione: il giocatore, un'entità, o un quantificatore d'interrogazione."""
    if member_id == REL_GIOCATORE:
        return "il giocatore"
    if member_id == REL_QUALCUNO:
        return "qualcuno"
    if member_id == REL_QUALCOSA:
        return "qualcosa"
    return _articolo_in_minuscolo(_nome_entita(mondo, member_id))


def _rel_info_json(mondo, nome_rel):
    """Dati della relazione necessari alla riscrittura (base della locuzione e
    preposizione finale)."""
    rel = getattr(mondo, "relazioni", {}).get(nome_rel)
    if rel is None:
        return {"rel": nome_rel, "base": nome_rel, "prep": None}
    prep = getattr(rel, "prep", None)
    base = rel.locuzione[:-(len(prep) + 1)] if prep and rel.locuzione.endswith(" " + prep) else rel.locuzione
    return {"rel": nome_rel, "base": base, "prep": prep}


# [Favella Studio / Stati] Commento canonico che persiste l'elenco dei valori
# ammessi di uno stato: '# valori di <nome>: a, b, c'. Il motore lo ignora (è un
# commento); il sidecar lo legge per popolare i dropdown anche con valori non
# ancora usati in alcuna regola. Vedi serializza_frase op 'state_values_comment'.
_RE_VALORI_COMMENTO = re.compile(
    r"^\s*#\s*valori\s+di\s+(?P<nome>.+?)\s*:\s*(?P<lista>.+?)\s*$", re.IGNORECASE)


def _raccogli_valori_cond(cond, acc):
    """Accumula in acc (dict id-stato -> set di valori) i valori-stato citati in una
    condizione JSON (ricorsiva: not/and/or)."""
    if not cond:
        return
    op = cond.get("op")
    if op == "var" and cond.get("value"):
        acc.setdefault(cond["name"], set()).add(cond["value"])
    elif op == "not":
        _raccogli_valori_cond(cond.get("term"), acc)
    elif op in ("and", "or"):
        for t in cond.get("terms", []):
            _raccogli_valori_cond(t, acc)


def _raccogli_valori_conseq(conseguenze, acc):
    """Accumula in acc i valori-stato impostati da una lista di conseguenze JSON."""
    for c in conseguenze or []:
        if c.get("op") == "var" and c.get("value"):
            acc.setdefault(c["name"], set()).add(c["value"])


def _valori_commento(testo):
    """Scansiona il sorgente espanso per i commenti '# valori di X: …'. Ritorna
    una lista di (nome_grezzo, [valori], linea_espansa). Nessun filtro qui sui
    nomi: il chiamante normalizza e tiene solo gli stati realmente dichiarati."""
    fuori = []
    for i, riga in enumerate(testo.splitlines(), start=1):
        m = _RE_VALORI_COMMENTO.match(riga)
        if not m:
            continue
        valori = [v.strip().lower() for v in m.group("lista").split(",") if v.strip()]
        fuori.append((m.group("nome").strip(), valori, i))
    return fuori


def _nome_stanza(mondo, sid):
    """Nome visualizzato di una stanza (con articolo), o l'id se assente."""
    st = mondo.stanze.get(sid) if mondo else None
    return st.nome_visualizzato if st else sid


def _nucleo_nome(nome):
    """Nucleo del nome senza articolo iniziale (per «in cucina», non «in la cucina»)."""
    _art, nucleo = _scomponi_articolo(nome or "")
    return nucleo or nome


def _operando_to_json(op):
    """[0.31.0] Serializza un Operando (il termine-quantità di un confronto o di
    una mutazione di contatore) in una forma JSON. Un letterale resta un INT
    semplice (forma storica, retrocompatibile con l'IDE); le forme dinamiche
    introdotte in 0.31.0 diventano un oggetto con 'kind'."""
    if isinstance(op, OperandoNumero):
        return op.n
    if isinstance(op, OperandoVariabile):
        return {"kind": "var", "name": op.nome}
    if isinstance(op, OperandoCasuale):
        return {"kind": "rand", "min": op.minimo, "max": op.massimo}
    if isinstance(op, int):           # difensivo: eventuale int grezzo
        return op
    return None


def _cond_to_json(c, mondo):
    """Serializza una Condizione (albero) in JSON ricorsivo. None → None."""
    if c is None:
        return None
    if isinstance(c, CondizioneNot):
        # [0.18.0 / B5] '≠ N' sul contatore è modellato come NOT(== N): lo ripresento
        # come un confronto count con cmp '!=' (round-trip pulito col builder).
        inner = c.condizione
        if isinstance(inner, CondizioneContatore) and inner.operatore == "==":
            return {"op": "count", "name": inner.nome, "cmp": "!=", "value": _operando_to_json(inner.valore)}
        return {"op": "not", "term": _cond_to_json(inner, mondo)}
    if isinstance(c, CondizioneAnd):
        return {"op": "and", "terms": [_cond_to_json(x, mondo) for x in c.condizioni]}
    if isinstance(c, CondizioneOr):
        return {"op": "or", "terms": [_cond_to_json(x, mondo) for x in c.condizioni]}
    if isinstance(c, CondizionePossesso):
        return {"op": "has", "id": c.id_oggetto, "name": _nome_entita(mondo, c.id_oggetto)}
    if isinstance(c, CondizioneProprieta):
        return {"op": "prop", "id": c.id_oggetto,
                "name": _nome_entita(mondo, c.id_oggetto), "prop": c.proprieta}
    if isinstance(c, CondizioneVariabile):
        return {"op": "var", "name": c.nome, "value": c.valore,
                "kind": _kind_variabile(mondo, c.nome)}
    if isinstance(c, CondizioneVariabileUguali):
        # [0.34.0 / Tema 3] Confronto stato↔stato: 'X è Y' (entrambi stati).
        return {"op": "varEq", "name": c.nome, "other": c.altro}
    if isinstance(c, CondizioneContatore):
        return {"op": "count", "name": c.nome, "cmp": c.operatore, "value": _operando_to_json(c.valore)}
    if isinstance(c, CondizionePosizioneGiocatore):
        # [0.18.0 / B1] 'se il giocatore è in [stanza]'.
        return {"op": "playerIn", "room": c.id_stanza, "name": _nome_stanza(mondo, c.id_stanza)}
    if isinstance(c, CondizioneProbabilita):
        # [0.32.0 / Tema 2c] 'càpita (N su M)'.
        return {"op": "chance", "num": c.numeratore, "den": c.denominatore}
    if isinstance(c, CondizionePosizioneOggetto):
        # [1.3.0 / G-6] 'X è in Y' / 'X è qui'.
        luogo = "qui" if c.luogo == QUI else c.luogo
        return {"op": "objIn", "id": c.id_oggetto, "name": _nome_entita(mondo, c.id_oggetto),
                "place": luogo, "placeName": _nome_entita(mondo, luogo)}
    if isinstance(c, CondizionePngHa):
        # [1.3.0 / M-10] 'il personaggio ha X'.
        return {"op": "npcHas", "npc": c.id_png, "npcName": _nome_entita(mondo, c.id_png),
                "id": c.id_oggetto, "name": _nome_entita(mondo, c.id_oggetto)}
    if isinstance(c, CondizioneScorta):
        # [1.6.0 / B1] 'il giocatore ha [almeno|più di|meno di] N <plurale>' /
        # 'non restano <plurale>' (cmp '==' con soglia 0). 'name' è la forma
        # PLURALE dichiarata, per riscrivere la frase ('pozioni').
        return {"op": "stock", "id": c.id_oggetto, "name": _nome_scorta(mondo, c.id_oggetto),
                "cmp": c.operatore, "value": c.soglia}
    if isinstance(c, CondizioneRelazione):
        # [1.6.0 / B3] 'il giocatore si fida di Saverio', 'qualcuno si fida del
        # giocatore'. 'a'/'b' sono gli ID (o le sentinelle qualcuno/qualcosa);
        # 'aName'/'bName' le forme a metà frase, con l'info per riscrivere.
        voce = {"op": "relation", "a": c.a, "b": c.b,
                "aName": _rel_membro_surface(mondo, c.a),
                "bName": _rel_membro_surface(mondo, c.b)}
        voce.update(_rel_info_json(mondo, c.nome_rel))
        return voce
    return {"op": "unknown"}


def _conseq_to_json(c, mondo):
    """Serializza una Conseguenza in JSON. Shape simmetrica al serializzatore."""
    if isinstance(c, ConseguenzaProprieta):
        return {"op": "prop", "id": c.id_oggetto,
                "name": _nome_entita(mondo, c.id_oggetto), "prop": c.proprieta}
    if isinstance(c, ConseguenzaVariabile):
        return {"op": "var", "name": c.nome, "value": c.valore,
                "kind": _kind_variabile(mondo, c.nome)}
    if isinstance(c, ConseguenzaVariabileCopia):
        # [0.34.0 / Tema 3] Copia stato↔stato: 'X diventa Y' (entrambi stati).
        return {"op": "varCopy", "name": c.nome, "from": c.sorgente}
    if isinstance(c, ConseguenzaSceltaStato):
        # [0.32.0 / Tema 2b] 'il meteo diventa uno fra sereno, pioggia, nebbia'.
        return {"op": "pick", "name": c.nome, "values": list(c.valori),
                "kind": _kind_variabile(mondo, c.nome)}
    if isinstance(c, ConseguenzaBuioStanza):
        # [0.33.0 / Tema 4a] 'la radura diventa buia' / '… diventa illuminata'.
        return {"op": "dark", "room": c.id_stanza,
                "name": _nome_stanza(mondo, c.id_stanza), "dark": c.buio}
    if isinstance(c, ConseguenzaMovimentoPNG):
        # [0.25.0 / A5] '<png> va <prep> <stanza>' (deterministico) o '<png> cambia
        # stanza' (adiacente, casuale). 'name' è il PNG con articolo (ENTITA).
        return {"op": "movePNG", "png": c.id_png, "name": _nome_entita(mondo, c.id_png),
                "adjacent": bool(c.adiacente),
                "dest": c.destinazione,
                "destName": _nome_stanza(mondo, c.destinazione) if c.destinazione else None}
    if isinstance(c, ConseguenzaLimita):
        # [1.3.0 / M-7] 'la forza resta fra 0 e 10' (la conseguenza, non l'invariante).
        return {"op": "limit", "name": c.nome,
                "min": _operando_to_json(c.minimo), "max": _operando_to_json(c.massimo)}
    if isinstance(c, ConseguenzaContatore):
        # 'mode': aumenta | diminuisci | diventa | moltiplica | dividi | modulo.
        return {"op": "count", "name": c.nome, "mode": c.modo, "value": _operando_to_json(c.valore)}
    if isinstance(c, ConseguenzaProcedura):
        # [1.6.0 / C1] 'esegui "far passare la notte"'.
        return {"op": "callProc", "name": c.nome}
    if isinstance(c, (ConseguenzaRelazioneAggiungi, ConseguenzaRelazioneTogli)):
        # [1.6.0 / B3] 'il giocatore si fida di Vito' / 'il giocatore non si fida
        # più di Vito'. 'remove' distingue le due; 'a'/'b' gli ID, i Name le forme.
        voce = {"op": "relation", "remove": isinstance(c, ConseguenzaRelazioneTogli),
                "a": c.a, "b": c.b,
                "aName": _rel_membro_surface(mondo, c.a),
                "bName": _rel_membro_surface(mondo, c.b)}
        voce.update(_rel_info_json(mondo, c.nome_rel))
        return voce
    if isinstance(c, ConseguenzaSpostamento):
        dest = c.destinazione
        dest_name = dest if dest in ("inventario", "nulla") else _nome_entita(mondo, dest)
        return {"op": "move", "id": c.id_oggetto,
                "name": _nome_entita(mondo, c.id_oggetto),
                "dest": dest, "destName": dest_name}
    if isinstance(c, ConseguenzaSpostamentoGiocatore):
        # [0.18.0 / B2] Teletrasporto: 'e adesso il giocatore è in [stanza]'.
        # [1.5.0 / C4] mode: None ('è in'), 'mostra' ('va in'), 'tace' ('si ritrova in').
        return {"op": "teleport", "room": c.id_stanza, "name": _nome_stanza(mondo, c.id_stanza),
                "mode": getattr(c, "modo", None)}
    if isinstance(c, ConseguenzaSegnala):
        # [1.5.0 / N6] 'segnala "gemito"'.
        return {"op": "signal", "name": c.nome}
    if isinstance(c, ConseguenzaTogliProprieta):
        # [1.3.0 / M-2] 'X non è più P'.
        return {"op": "unprop", "id": c.id_oggetto,
                "name": _nome_entita(mondo, c.id_oggetto), "prop": c.proprieta}
    if isinstance(c, ConseguenzaCollegamento):
        # [1.3.0 / M-8] 'X collega D a Y' / 'X non collega più D'.
        voce = {"op": "link" if c.destinazione else "unlink", "room": c.id_stanza,
                "name": _nome_stanza(mondo, c.id_stanza), "direction": c.direzione}
        if c.destinazione:
            voce.update(dest=c.destinazione, destName=_nome_stanza(mondo, c.destinazione))
        return voce
    if isinstance(c, ConseguenzaPngRiceve):
        # [1.3.0 / M-10] 'il personaggio ha X'.
        return {"op": "give", "npc": c.id_png, "npcName": _nome_entita(mondo, c.id_png),
                "id": c.id_oggetto, "name": _nome_entita(mondo, c.id_oggetto)}
    if isinstance(c, ConseguenzaFinePartita):
        _esiti = {"vinta": "vinci", "persa": "perdi", "terminata": "termina"}
        # [0.18.0 / B3] Testo d'esito opzionale (None se non personalizzato).
        return {"op": "end", "outcome": _esiti.get(c.esito, c.esito),
                "message": getattr(c, "messaggio", None)}
    return {"op": "unknown"}


def _annota_condizione(j):
    """[Studio 1.5] Aggiunge a ogni nodo di una condizione JSON il campo 'text':
    la frase .fav canonica di quel pezzo. I pannelli lo mostrano per le forme che
    non hanno un loro controllo (così niente resta «…»), e chi lo riscrive lo
    ignora: fa fede la struttura."""
    if not isinstance(j, dict):
        return j
    if j.get("op") == "not":
        _annota_condizione(j.get("term"))
    elif j.get("op") in ("and", "or"):
        for t in j.get("terms", []):
            _annota_condizione(t)
    try:
        j["text"] = _serializza_condizione(j)
    except Exception:
        j["text"] = ""
    return j


def _annota_conseguenza(j):
    """Come _annota_condizione, per una conseguenza."""
    if isinstance(j, dict):
        try:
            j["text"] = _serializza_conseguenza(j)
        except Exception:
            j["text"] = ""
    return j


def _cond_json(c, mondo):
    """Condizione → JSON con i testi (None resta None)."""
    return _annota_condizione(_cond_to_json(c, mondo))


def _conseguenze_json(conseguenze, mondo):
    """Lista di conseguenze → JSON con i testi."""
    return [_annota_conseguenza(_conseq_to_json(c, mondo)) for c in (conseguenze or [])]


def _abbina(frasi, n_oggetti, per_contenuto):
    """Lo span di ciascuno di n oggetti del Mondo (regole, eventi, demoni…) fra le
    frasi di quel tipo. Il compilatore li crea nell'ORDINE del testo: se le frasi
    sono tante quanti gli oggetti, l'i-esima frase è l'i-esimo oggetto — senza
    guardare che cosa dicono (fino a Studio 1.4 si confrontavano verbo e risposta,
    e restavano senza span le regole su un comando di più parole, quelle senza
    «dire», gli eventi «ogni due turni»…). Se i conti non tornano (una frase che il
    compilatore ha scartato con un avviso) si ripiega sul confronto per contenuto.
    Ritorna la lista delle frasi (o None) parallela agli oggetti."""
    if len(frasi) == n_oggetti:
        return list(frasi)
    return per_contenuto()


def _menu_logica(mondo, testo, rules=(), events=(), demons=(), opzioni=()):
    """Il menu per i costruttori di condizioni e conseguenze (regole e dialoghi):
    oggetti, stanze, direzioni, stati, contatori, valori degli stati, relazioni,
    procedure. Uno solo, così Regole e Dialoghi offrono le stesse cose."""
    states, counters = [], []
    for nome in mondo.variabili:
        (counters if _kind_variabile(mondo, nome) == "contatore" else states).append(nome)

    # [Stati] Valori ammessi per ogni stato: OSSERVATI (valore iniziale + valori
    # citati in condizioni/conseguenze) ∪ DICHIARATI (commento '# valori di X: …').
    valori_acc = {}
    for nome in states:
        iniziale = mondo.variabili.get(nome)
        if isinstance(iniziale, str) and iniziale:
            valori_acc.setdefault(nome, set()).add(iniziale)
    for r in rules:
        _raccogli_valori_cond(r.get("condition"), valori_acc)
        _raccogli_valori_conseq(r.get("consequences"), valori_acc)
        if r.get("otherwise"):
            _raccogli_valori_conseq(r["otherwise"].get("consequences"), valori_acc)
    for e in events:
        _raccogli_valori_conseq(e.get("consequences"), valori_acc)
    for d in demons:
        _raccogli_valori_cond(d.get("condition"), valori_acc)
        _raccogli_valori_conseq(d.get("consequences"), valori_acc)
    for o in opzioni:
        _raccogli_valori_cond(o.get("condition"), valori_acc)
        _raccogli_valori_conseq(o.get("consequences"), valori_acc)
    set_states = set(states)
    for nome_grezzo, valori_c, _linea in _valori_commento(testo):
        nid = normalizza_nome(nome_grezzo)
        if nid in set_states:
            valori_acc.setdefault(nid, set()).update(valori_c)
    # Gli stati calcolati si leggono come gli altri: valgono nelle condizioni.
    calcolati = []
    for nome, clausole in (getattr(mondo, "stati_calcolati", None) or {}).items():
        calcolati.append(nome)
        valori_acc.setdefault(nome, set()).update(v for (v, _c) in clausole if v)

    return {
        "verbs": sorted(VERBI_VALIDI),
        # [Studio 1.5] I comandi dichiarati dall'autore ('"lancia" è un comando.'):
        # il motore li accetta nelle regole come i suoi.
        "authorVerbs": sorted(getattr(mondo, "verbi_personalizzati", None) or []),
        "intransitiveVerbs": sorted(getattr(mondo, "verbi_intransitivi", None) or []),
        "objects": [{"id": oid, "name": o.nome_visualizzato,
                     "kind": ("personaggio" if getattr(o, "is_personaggio", False)
                              else "contenitore" if getattr(o, "is_contenitore", False)
                              else "supporto" if getattr(o, "is_supporto", False)
                              else "oggetto"),
                     # [1.6.0 / B1] Contabile + plurale dichiarato (None se non contabile).
                     "countable": bool(getattr(o, "contabile", False)),
                     "plural": getattr(o, "plurale", None)}
                    for oid, o in mondo.oggetti.items()],
        "rooms": [{"id": rid, "name": st.nome_visualizzato} for rid, st in mondo.stanze.items()],
        "directions": sorted(set(getattr(mondo, "direzioni", {}).values())),
        "states": sorted(states),
        "counters": sorted(counters),
        "computedStates": sorted(calcolati),
        # [Studio 1.5] id → nome con l'articolo («la sete»), per mostrarlo e riscriverlo.
        "variableNames": dict(_NOMI_VARIABILI),
        "stateValues": {nome: sorted(valori_acc.get(nome, set())) for nome in states + calcolati},
        # [1.6.0 / B3] Relazioni dichiarate, per i costruttori di regole/fatti.
        "relations": [
            {"name": nome, "locution": rel.locuzione, "arity": rel.arieta,
             "reciprocal": bool(rel.reciproca), "prep": getattr(rel, "prep", None),
             "base": _rel_info_json(mondo, nome)["base"]}
            for nome, rel in sorted(getattr(mondo, "relazioni", {}).items())
        ],
        # [1.6.0 / C1] Le procedure nominate (nomi), per il costruttore di regole.
        "procedures": sorted(getattr(mondo, "procedure", {}).keys()),
    }


def _menu_vuoto():
    return {"verbs": [], "authorVerbs": [], "intransitiveVerbs": [], "objects": [], "rooms": [],
            "directions": [], "states": [], "counters": [], "computedStates": [],
            "variableNames": {}, "stateValues": {}, "relations": [], "procedures": []}


_RE_DIVENTA_VERA = re.compile(r"\bdiventa\s+vera\b", re.IGNORECASE)


def _testo_frase(ctx, frase):
    """Il testo sorgente di una frase (dal testo espanso), fino ai due punti che
    aprono l'esito: basta a leggerne le parole facoltative."""
    if frase.riga is None:
        return ""
    righe = ctx.testo.split("\n")
    meta = getattr(frase.nodo, "meta", None)
    fine = getattr(meta, "end_line", frase.riga) or frase.riga
    testo = "\n".join(righe[frase.riga - 1:fine])
    # Solo la testa: «diventa vera» potrebbe comparire in un testo fra virgolette.
    return testo.split('"', 1)[0]


_RE_ATTACCO_ADESSO = re.compile(r":\s*(e\s+adesso|adesso)\s+\S", re.IGNORECASE)


def _attacco(ctx, frase):
    """«adesso» / «e adesso» davanti alla prima conseguenza di una frase senza «dire»
    (facoltativo nel linguaggio): None se non c'è. Si riscrive com'era."""
    if frase is None:
        return None
    m = _RE_ATTACCO_ADESSO.search(_testo_frase(ctx, frase))
    return " ".join(m.group(1).lower().split()) if m else None


_RE_ATTACCO_ALTRIMENTI = re.compile(r"altrimenti\s*:?\s*(e\s+adesso|adesso)\s+\S", re.IGNORECASE)


def _attacco_altrimenti(ctx, frase):
    """«adesso» davanti alla prima conseguenza del ramo «altrimenti», se c'è."""
    if frase is None:
        return None
    testo = re.sub(r'"(?:\\.|[^"\\])*"', '""', _testo_frase(ctx, frase))
    m = _RE_ATTACCO_ALTRIMENTI.search(testo)
    return " ".join(m.group(1).lower().split()) if m else None


def _numero_di(frase):
    """Il primo numero di una frase (in cifre o in lettere), o None."""
    numeri = frase.tok.get("NUMERO", [])
    if numeri:
        try:
            return int(str(numeri[0]))
        except ValueError:
            return None
    return None


def _primo_quotato(frase):
    quotati = frase.tok.get("TESTO_QUOTATO", [])
    return _spoglia_quotato(str(quotati[0])) if quotati else None


@_con_contesto
def analizza_regole(ctx):
    """[Favella Studio / Fase 6c] Modello editabile di REGOLE, EVENTI, DEMONI,
    ARRIVI e PROCEDURE con lo span sorgente di ogni frase. Ritorna:
      {ok, rules[], events[], demons[], arrivals[], procedures[], menu{…}, errors[]}
    rule    = {span, phase, verb, verbs[], firstTime, target|None, condition|None,
               response, consequences[], thenSay, stops, otherwise|None}
    event   = {span, mode:'al'|'ogni', n, response, consequences[], thenSay}
    demon   = {span, mode:'ogni'|'quando'|'dopo', n, condition, response,
               consequences[], firstTime, thenSay}
    arrival = {span, room, name, firstTime, condition|None, response,
               consequences[], thenSay}          # «Quando il giocatore entra in …»
    condition/consequence = JSON ricorsivo (vedi _cond_to_json/_conseq_to_json), con
    in più 'text', la frase canonica del pezzo. Una 'response' vuota vuol dire che
    la frase non ha un «dire» (scatta in silenzio).
    Difensiva: su errore restituisce ok=False + errors, non solleva."""
    mondo = ctx.mondo
    if mondo is None:
        return {"ok": False, "rules": [], "events": [], "demons": [], "arrivals": [],
                "procedures": [], "menu": _menu_vuoto(), "errors": ctx.diag.get("errors", [])}

    # --- REGOLE: una frase 'def_regola' per ogni gruppo di regole (una frase su più
    # verbi genera più regole con lo stesso 'gruppo'). --------------------------
    regole_mondo = []
    gruppi_visti = set()
    for r in getattr(mondo, "regole", []):
        # [1.5.0 / L10] Una frase su più verbi è una regola sola per l'editor.
        gruppo = getattr(r, "gruppo", None)
        if gruppo is not None and len(getattr(r, "verbi_frase", ())) > 1:
            if gruppo in gruppi_visti:
                continue
            gruppi_visti.add(gruppo)
        regole_mondo.append(r)

    frasi_regola = ctx.di_tipo("def_regola")

    def _regole_per_contenuto():
        usate, fuori = set(), []
        for r in regole_mondo:
            scelta = None
            for i, f in enumerate(frasi_regola):
                if i in usate:
                    continue
                verbi = f.tok.get("VERBO", []) or f.tok.get("VERBO_MULTI", [])
                verbo = " ".join(str(verbi[0]).lower().split()) if verbi else None
                if verbo == r.verbo and (_primo_quotato(f) or "") == (r.risposta or ""):
                    usate.add(i)
                    scelta = f
                    break
            fuori.append(scelta)
        return fuori

    rules = []
    for r, frase in zip(regole_mondo, _abbina(frasi_regola, len(regole_mondo), _regole_per_contenuto)):
        target = None
        bid = getattr(r, "id_oggetto_bersaglio", None)
        if bid:
            if bid in getattr(mondo, "direzioni", {}).values() or bid in getattr(mondo, "opposte_direzioni", {}):
                target = {"kind": "direction", "id": bid, "name": bid,
                          "prep": None, "secondaryId": None, "secondaryName": None}
            else:
                sec = getattr(r, "id_oggetto_secondario", None)
                target = {"kind": "object", "id": bid, "name": _nome_entita(mondo, bid),
                          "prep": getattr(r, "preposizione", None),
                          "secondaryId": sec,
                          "secondaryName": _nome_entita(mondo, sec) if sec else None}
        # [1.3.0 / M-9] Regola per categoria: 'qualcosa (di …)'.
        if getattr(r, "categoria", None) is not None or getattr(r, "categoria_secondaria", None) is not None:
            def _cat(radice, oid):
                if radice is None:
                    return _nome_entita(mondo, oid) if oid else None
                return "qualcosa" + (f" di {radice}" if radice else "")
            target = {"kind": "category", "id": r.id_oggetto_bersaglio,
                      "name": _cat(r.categoria, r.id_oggetto_bersaglio),
                      "category": r.categoria,
                      "prep": getattr(r, "preposizione", None),
                      "secondaryId": r.id_oggetto_secondario,
                      "secondaryName": _cat(r.categoria_secondaria, r.id_oggetto_secondario),
                      "secondaryCategory": r.categoria_secondaria}
        altrimenti = getattr(r, "altrimenti", None)
        rules.append({
            "span": frase.span if frase is not None else None,
            "phase": getattr(r, "fase", "invece"),
            "verb": r.verbo,
            "target": target,
            "condition": _cond_json(getattr(r, "condizione", None), mondo),
            "response": r.risposta or "",
            "consequences": _conseguenze_json(getattr(r, "conseguenze", []), mondo),
            "otherwise": ({"response": altrimenti[0] or "",
                           "consequences": _conseguenze_json(altrimenti[1], mondo),
                           "thenSay": getattr(r, "poi_dire_altrimenti", None),
                           "stops": bool(getattr(r, "basta_altrimenti", False)),
                           "lead": _attacco_altrimenti(ctx, frase)}
                          if altrimenti else None),
            # [1.5.0] Le frasi nuove: più verbi, 'per la prima volta', 'e poi dire', 'e basta'.
            "verbs": list(getattr(r, "verbi_frase", None) or [r.verbo]),
            "firstTime": bool(getattr(r, "prima_volta", False)),
            "thenSay": getattr(r, "poi_dire", None),
            "stops": bool(getattr(r, "basta", False)),
            "lead": _attacco(ctx, frase),
        })

    # --- EVENTI ----------------------------------------------------------------
    eventi_mondo = list(getattr(mondo, "eventi", []))
    frasi_evento = ctx.di_tipo("evento_al", "evento_ogni")

    def _eventi_per_contenuto():
        usate, fuori = set(), []
        for e in eventi_mondo:
            scelta = None
            for i, f in enumerate(frasi_evento):
                if i in usate:
                    continue
                tipo = "al" if f.data == "evento_al" else "ogni"
                n = _numero_di(f)
                if tipo == e.tipo and (n is None or n == e.n) \
                        and (_primo_quotato(f) or "") == (e.risposta or ""):
                    usate.add(i)
                    scelta = f
                    break
            fuori.append(scelta)
        return fuori

    events = []
    for e, frase in zip(eventi_mondo, _abbina(frasi_evento, len(eventi_mondo), _eventi_per_contenuto)):
        events.append({
            "span": frase.span if frase is not None else None,
            "mode": e.tipo,
            "n": e.n,
            "response": e.risposta or "",
            "consequences": _conseguenze_json(getattr(e, "conseguenze", []), mondo),
            "thenSay": getattr(e, "poi_dire", None),   # [1.5.0 / C5]
            "lead": _attacco(ctx, frase),
        })

    # --- DEMONI ('Ogni turno se …', 'Quando … [diventa vera]', 'N turni dopo che …')
    demoni_mondo = list(getattr(mondo, "demoni", []))
    frasi_demone = ctx.di_tipo("demone_ogni", "demone_quando", "demone_dopo")
    _MODO_FRASE = {"demone_ogni": "ogni", "demone_quando": "quando", "demone_dopo": "dopo"}

    def _demoni_per_contenuto():
        usate, fuori = set(), []
        for d in demoni_mondo:
            mode = {"ogni_turno": "ogni", "quando": "quando"}.get(d.tipo, d.tipo)
            scelta = None
            for i, f in enumerate(frasi_demone):
                if i in usate:
                    continue
                if _MODO_FRASE[f.data] == mode and (_primo_quotato(f) or "") == (d.risposta or ""):
                    usate.add(i)
                    scelta = f
                    break
            fuori.append(scelta)
        return fuori

    demons = []
    for d, frase in zip(demoni_mondo, _abbina(frasi_demone, len(demoni_mondo), _demoni_per_contenuto)):
        mode = {"ogni_turno": "ogni", "quando": "quando"}.get(d.tipo, d.tipo)
        demons.append({
            "span": frase.span if frase is not None else None,
            "mode": mode,
            # «Quando X: …» senza «diventa vera» (è facoltativo): si riscrive com'era.
            "plain": bool(mode == "quando" and frase is not None
                          and not _RE_DIVENTA_VERA.search(_testo_frase(ctx, frase))),
            "n": getattr(d, "ritardo", 0),   # [1.3.0 / M-7] solo per 'dopo'
            "condition": _cond_json(getattr(d, "condizione", None), mondo),
            "response": d.risposta or "",
            "consequences": _conseguenze_json(getattr(d, "conseguenze", []), mondo),
            "firstTime": bool(getattr(d, "prima_volta", False)),   # [1.5.0 / C3]
            "thenSay": getattr(d, "poi_dire", None),               # [1.5.0 / C5]
            "lead": _attacco(ctx, frase),
        })

    # --- [Studio 1.5 / motore 1.5] ARRIVI: 'Quando il giocatore entra in X …' ----
    arrivi_mondo = list(getattr(mondo, "arrivi", []))
    frasi_arrivo = ctx.di_tipo("def_arrivo")

    def _arrivi_per_contenuto():
        usate, fuori = set(), []
        for a in arrivi_mondo:
            scelta = None
            for i, f in enumerate(frasi_arrivo):
                if i in usate:
                    continue
                if f.entita(0) == a.id_stanza and (_primo_quotato(f) or "") == (a.risposta or ""):
                    usate.add(i)
                    scelta = f
                    break
            fuori.append(scelta)
        return fuori

    arrivals = []
    for a, frase in zip(arrivi_mondo, _abbina(frasi_arrivo, len(arrivi_mondo), _arrivi_per_contenuto)):
        arrivals.append({
            "span": frase.span if frase is not None else None,
            "room": a.id_stanza,
            "name": _nome_stanza(mondo, a.id_stanza),
            "firstTime": bool(getattr(a, "prima_volta", False)),
            "condition": _cond_json(getattr(a, "condizione", None), mondo),
            "response": a.risposta or "",
            "consequences": _conseguenze_json(getattr(a, "conseguenze", []), mondo),
            "thenSay": getattr(a, "poi_dire", None),
            "lead": _attacco(ctx, frase),
        })

    # --- [1.6.0 / C1] PROCEDURE: nome normalizzato -> span (l'ultima vince) -------
    span_procedura = {}
    for f in ctx.di_tipo("def_procedura"):
        quotati = f.tok.get("TESTO_QUOTATO", [])
        if quotati:
            # Nome normalizzato come nel compilatore (apostrofi, minuscole, spazi).
            nome_p = " ".join(normalizza_apostrofi(_spoglia_quotato(str(quotati[0]))).lower().split())
            if nome_p:
                span_procedura[nome_p] = f.span
    procedures = []
    for nome, corpo in getattr(mondo, "procedure", {}).items():
        procedures.append({
            "name": nome,
            "span": span_procedura.get(nome),
            "consequences": _conseguenze_json(corpo, mondo),
        })
    procedures.sort(key=lambda p: p["name"])

    menu = _menu_logica(mondo, ctx.testo, rules, events, demons)
    return {"ok": True, "rules": rules, "events": events, "demons": demons,
            "arrivals": arrivals, "menu": menu, "procedures": procedures, "errors": []}


@_con_contesto
def analizza_relazioni(ctx):
    """[Favella Studio / B3] Modello editabile delle RELAZIONI di prima classe, per
    il pannello «Relazioni». Combina la VERITÀ SEMANTICA (compila_mondo: le relazioni
    dichiarate, con arietà/reciprocità/preposizione) con le POSIZIONI di un secondo
    parse: lo span della frase di dichiarazione e, per ciascuna relazione, le COPPIE
    «soggetto → oggetto» ASSERITE d'autore (le frasi top-level 'Il giocatore si fida
    di Saverio.'), ognuna con il proprio span.

    La griglia riflette le FRASI SCRITTE (scatola di vetro), non la chiusura
    semantica: le coppie derivate (il rovescio di una relazione reciproca, le
    cancellazioni dell'arietà) NON compaiono come righe, perché non hanno una frase
    propria da editare. Le asserzioni con un quantificatore ('qualcuno'/'qualcosa',
    che il motore rifiuta come asserzione) restano fuori dalla griglia: il testo le
    conserva verbatim e il pannello Problemi le segnala.

    Ritorna un dict serializzabile in JSON:
      {ok, relations[], members[], errors[]}
      relation = {name, locution, arity, reciprocal, prep, base, declSpan,
                  pairs[{op:'relation', a, b, aName, bName, rel, base, prep, span}]}
      member   = {id, name, kind}  (il giocatore + ogni entità: per «aggiungi coppia»)
    'span'/'declSpan' = {file, line, endLine} nel sorgente ORIGINALE (rimappato dagli
    Includi), null se la frase non si trova (parse degradato). Difensiva: su errore di
    compilazione ritorna ok=False + errors; non solleva mai verso il protocollo."""
    mondo = ctx.mondo
    if mondo is None:
        return {"ok": False, "relations": [], "members": [],
                "errors": ctx.diag.get("errors", [])}

    # Verità semantica: le relazioni dichiarate (nome-locuzione -> info base/prep).
    relazioni_mondo = getattr(mondo, "relazioni", {})
    info_rel = {nome: _rel_info_json(mondo, nome) for nome in relazioni_mondo}
    # base-normalizzata -> nome-relazione, come fa il compilatore (l'ultima
    # dichiarazione con quella base vince): i fatti si risolvono allo stesso modo.
    base_a_nome = {}
    for nome, info in info_rel.items():
        base_a_nome[" ".join(str(info["base"]).lower().split())] = nome

    def _membro_oggetto(sub):
        """L'id-membro OGGETTO dal sottoalbero rel_ogg (rel_giocatore/rel_entita/…)."""
        if not isinstance(sub, Tree):
            return None
        if sub.data == "rel_giocatore":
            return REL_GIOCATORE
        if sub.data == "rel_qualcuno":
            return REL_QUALCUNO
        if sub.data == "rel_qualcosa":
            return REL_QUALCOSA
        if sub.data == "rel_entita":
            for ch in sub.children:
                if isinstance(ch, Token):
                    return normalizza_nome(str(ch))
        return None

    # Scansione del parse: span delle dichiarazioni + coppie asserite d'autore.
    decl_span = {}         # nome-relazione -> span della frase di dichiarazione
    coppie_per_rel = {}    # nome-relazione -> lista di coppie (nell'ordine del testo)
    for f in ctx.di_tipo("def_relazione"):
        quotati = [c for c in f.nodo.children
                   if isinstance(c, Token) and c.type == "TESTO_QUOTATO"]
        if quotati:
            nome = _spoglia_quotato(str(quotati[0]))
            if nome in relazioni_mondo and nome not in decl_span:
                decl_span[nome] = f.span
    for f in ctx.di_tipo("fatto_rel_gioc", "fatto_rel_ent"):
        figli = list(f.nodo.children)
        if f.data == "fatto_rel_gioc":
            a, resto = REL_GIOCATORE, figli
        else:
            a, resto = None, []
            for ch in figli:
                if a is None and isinstance(ch, Token) and ch.type == "ENTITA":
                    a = normalizza_nome(str(ch))
                else:
                    resto.append(ch)
            if a is None:
                continue
        rel_tok = next((c for c in resto
                        if isinstance(c, Token) and c.type == "RELAZIONE"), None)
        sub = next((c for c in resto if isinstance(c, Tree)), None)
        if rel_tok is None or sub is None:
            continue
        nome = base_a_nome.get(" ".join(str(rel_tok).lower().split()))
        if nome is None:
            continue
        b = _membro_oggetto(sub)
        # I quantificatori non sono asserzioni valide: fuori dalla griglia (il
        # testo li conserva verbatim; i Problemi segnalano l'errore d'autore).
        if b is None or a in (REL_QUALCUNO, REL_QUALCOSA) or b in (REL_QUALCUNO, REL_QUALCOSA):
            continue
        voce = {"op": "relation", "a": a, "b": b,
                "aName": _rel_membro_surface(mondo, a),
                "bName": _rel_membro_surface(mondo, b),
                "span": f.span}
        voce.update(info_rel.get(nome, {"rel": nome, "base": nome, "prep": None}))
        coppie_per_rel.setdefault(nome, []).append(voce)

    relations = []
    for nome in sorted(relazioni_mondo):
        rel = relazioni_mondo[nome]
        info = info_rel.get(nome, {"base": nome, "prep": None})
        relations.append({
            "name": nome,
            "locution": rel.locuzione,
            "arity": rel.arieta,
            "reciprocal": bool(rel.reciproca),
            "prep": getattr(rel, "prep", None),
            "base": info.get("base"),
            "declSpan": decl_span.get(nome),
            "pairs": coppie_per_rel.get(nome, []),
        })

    # Membri possibili per il form «aggiungi coppia»: il giocatore + ogni entità, col
    # nome a metà frase (già pronto per aName/bName del serializzatore relation_fact).
    # La grammatica accetta come membro il giocatore, un oggetto/personaggio o una
    # stanza (una relazione può legare una cosa a un luogo, es. «la chiave apre la cella»).
    members = [{"id": REL_GIOCATORE, "name": "il giocatore", "kind": "giocatore"}]
    for oid, o in mondo.oggetti.items():
        members.append({
            "id": oid,
            "name": _rel_membro_surface(mondo, oid),
            "kind": ("personaggio" if getattr(o, "is_personaggio", False)
                     else "contenitore" if getattr(o, "is_contenitore", False)
                     else "supporto" if getattr(o, "is_supporto", False)
                     else "oggetto"),
        })
    for rid in mondo.stanze:
        members.append({"id": rid, "name": _rel_membro_surface(mondo, rid), "kind": "stanza"})

    return {"ok": True, "relations": relations, "members": members, "errors": []}


@_con_contesto
def analizza_variabili(ctx):
    """[Favella Studio / Stati] Modello editabile di STATI e CONTATORI con lo span
    sorgente delle frasi rilevanti, per il pannello «Stati & Contatori». Ritorna:
      {ok,
       states[{name, initial|None, initialSpan|None, declSpan|None, intended,
                values[], valuesComment{span,values}|None}],
       counters[{name, declSpan|None, initial, initialSpan, clamp, intended}],
       computed[{name, values[], spans[], clauses[{value, conditionText, span}]}],
       errors[]}
    'values' è l'elenco curato dei valori ammessi = valore iniziale ∪ commento
    canonico '# valori di X: …'. 'intended' è il «(voluto)» in coda alla
    dichiarazione (lo legge l'interfaccia, non la storia: zittisce l'avviso «mai
    letto»). Difensiva: su errore ritorna ok=False, non solleva."""
    mondo = ctx.mondo
    if mondo is None:
        return {"ok": False, "states": [], "counters": [],
                "errors": ctx.diag.get("errors", [])}

    # Indicizza le frasi di dichiarazione/valore-iniziale con il loro span.
    decl_stato, decl_cont, init_stato, init_cont, span_invariante = {}, {}, {}, {}, {}
    voluti = set()
    # [1.6.0 / C2] Gli span di ogni 'X è V quando C' (più d'uno per stato calcolato).
    span_calcolato = {}
    for f in ctx.frasi:
        if f.data not in ("def_stato", "def_contatore", "def_stato_valore",
                          "def_contatore_iniziale", "def_invariante", "def_stato_calcolato"):
            continue
        vlist = f.tok.get("VARIABILE", [])
        if not vlist:
            continue
        nome = normalizza_nome(str(vlist[0]))
        if f.data in ("def_stato", "def_contatore"):
            (decl_stato if f.data == "def_stato" else decl_cont)[nome] = f.span
            # [1.5.0 / L4] «(voluto)» in fondo alla dichiarazione.
            if any(isinstance(c, Tree) and c.data == "voluto" for c in f.nodo.children):
                voluti.add(nome)
        elif f.data == "def_stato_valore":
            props = f.tok.get("PROPRIETA", [])
            valore = normalizza_nome(str(props[0])) if props else None
            init_stato[nome] = (valore, f.span)  # l'ultima vince (come il motore)
        elif f.data == "def_contatore_iniziale":
            # [0.16.0] 'La forza parte da N.' — valore iniziale del contatore.
            init_cont[nome] = (_numero_di(f), f.span)
        elif f.data == "def_invariante":
            # [1.6.0 / Q1] 'La sete resta sempre fra 0 e 100.' — span della frase
            # (l'ultima vince, come il motore).
            span_invariante[nome] = f.span
        elif f.data == "def_stato_calcolato":
            # [1.6.0 / C2] 'La protezione è attiva quando …' — una o più frasi per
            # lo stesso stato calcolato; le raccolgo tutte.
            if f.span is not None:
                span_calcolato.setdefault(nome, []).append(f.span)

    # Commenti '# valori di X: …' → mappa id-stato -> (valori, span). Ultima vince.
    commenti = {}
    for nome_grezzo, valori_c, linea in _valori_commento(ctx.testo if ctx.albero is not None else ""):
        nid = normalizza_nome(nome_grezzo)
        commenti[nid] = (valori_c, ctx.span(linea))

    states, counters = [], []
    for nome in mondo.variabili:
        if _kind_variabile(mondo, nome) == "contatore":
            val = mondo.variabili.get(nome)
            # [1.6.0 / Q1] Invariante di clamp dichiarata ('X resta sempre fra A e B'):
            # gli estremi sono Operando (NUMERO o '[contatore]') → forma JSON.
            limiti = getattr(mondo, "invarianti_clamp", {}).get(nome)
            clamp = ({"min": _operando_to_json(limiti[0]),
                      "max": _operando_to_json(limiti[1]),
                      "span": span_invariante.get(nome)}
                     if limiti else None)
            counters.append({
                "name": nome,
                "declSpan": decl_cont.get(nome),
                # [0.16.0 / B.2] valore iniziale (default 0) + span della frase 'parte da'.
                "initial": val if isinstance(val, int) else 0,
                "initialSpan": (init_cont.get(nome) or (None, None))[1],
                "clamp": clamp,
                "intended": nome in voluti,
            })
            continue
        iniziale = mondo.variabili.get(nome)
        iniziale = iniziale if isinstance(iniziale, str) and iniziale else None
        cval, cspan = commenti.get(nome, (None, None))
        valori = set(cval or [])
        if iniziale:
            valori.add(iniziale)
        states.append({
            "name": nome,
            "initial": iniziale,
            "initialSpan": (init_stato.get(nome) or (None, None))[1],
            "declSpan": decl_stato.get(nome),
            "values": sorted(valori),
            "valuesComment": ({"span": cspan, "values": cval} if cval is not None else None),
            "intended": nome in voluti,
        })

    # [1.6.0 / C2] Stati calcolati ('X è V quando C'): valori possibili + span, e
    # [Studio 1.5] ogni clausola col suo valore, la condizione scritta e la frase.
    computed = []
    for nome, clausole in getattr(mondo, "stati_calcolati", {}).items():
        valori = sorted({v for (v, _c) in clausole if v})
        spans = list(span_calcolato.get(nome, []))
        voci = []
        for i, (valore, cond) in enumerate(clausole):
            cj = _cond_json(cond, mondo)
            voci.append({"value": valore, "condition": cj,
                         "conditionText": (cj or {}).get("text", ""),
                         "span": spans[i] if i < len(spans) else None})
        computed.append({"name": nome, "values": valori, "spans": spans, "clauses": voci})
    computed.sort(key=lambda c: c["name"])

    states.sort(key=lambda s: s["name"])
    counters.sort(key=lambda c: c["name"])
    return {"ok": True, "states": states, "counters": counters,
            "computed": computed, "errors": []}


@_con_contesto
def analizza_parole(ctx):
    """[Favella Studio 1.0 / motore 1.4] Modello editabile delle PAROLE e dei COMANDI
    del giocatore, con lo span sorgente di ogni frase. Ritorna:
      {ok,
       mode 'entrambi'|'testo'|'pulsanti', modeSpan|None,
       verbs[{word, noObject, span}],            # '"lancia" è un comando.'
       synonyms[{word, target, voluto, span}],   # '"ghermisci" è come prendi (voluto).'
       freeVerbs[{word, span}],                  # '"esamina" non fa passare il tempo.'
       errors[]}
    Difensiva: su errore ritorna ok=False, non solleva."""
    vuoto = {"ok": False, "mode": "entrambi", "modeSpan": None, "verbs": [],
             "synonyms": [], "freeVerbs": [], "errors": ctx.diag.get("errors", [])}
    if ctx.mondo is None or ctx.albero is None:
        return vuoto

    def _tutti_i_dati(nodo):
        dati = [nodo.data]
        for figlio in nodo.children:
            if isinstance(figlio, Tree):
                dati.extend(_tutti_i_dati(figlio))
        return dati

    mode, mode_span = "entrambi", None
    verbs, synonyms, free = [], [], []
    for f in ctx.frasi:
        if f.data in ("verbo_con_oggetto", "verbo_senza_oggetto"):
            quotati = f.tok.get("TESTO_QUOTATO", [])
            if quotati:
                verbs.append({"word": _spoglia_quotato(str(quotati[0])),
                              "noObject": f.data == "verbo_senza_oggetto", "span": f.span})
        elif f.data == "def_sinonimo":
            quotati = f.tok.get("TESTO_QUOTATO", [])
            verbo = f.tok.get("VERBO", [])
            if quotati:
                if len(quotati) > 1:
                    target = _spoglia_quotato(str(quotati[1]))
                elif verbo:
                    target = str(verbo[0])
                else:
                    continue
                synonyms.append({"word": _spoglia_quotato(str(quotati[0])), "target": target,
                                 "voluto": "voluto" in _tutti_i_dati(f.nodo), "span": f.span})
        elif f.data == "def_tempo_libero":
            # [Studio 1.5 / motore 1.5] '"esamina" non fa passare il tempo.'
            quotati = f.tok.get("TESTO_QUOTATO", [])
            if quotati:
                free.append({"word": _spoglia_quotato(str(quotati[0])), "span": f.span})
        elif f.data == "def_comandi":
            dati = _tutti_i_dati(f.nodo)
            if "modo_pulsanti" in dati:
                mode = "pulsanti"
            elif "modo_entrambi" in dati:
                mode = "entrambi"
            else:
                mode = "testo"
            mode_span = f.span
    return {"ok": True, "mode": mode, "modeSpan": mode_span, "verbs": verbs,
            "synonyms": synonyms, "freeVerbs": free, "errors": []}


@_con_contesto
def analizza_dialoghi(ctx):
    """[Favella Studio / Fase 6b] Modello editabile di NPC e DIALOGHI con lo span
    sorgente di ogni frase, per l'editor visuale dei dialoghi (round-trip
    testo↔visuale). Ritorna:
      {ok,
       npcs[{id, name, startNode|None, defSpan|None, startSpan|None}],
       nodes[{label, speaker{id,name}|None, line, lineSpan|None,
              lines[{text, condition|None, conditionText, speaker{id,name}, span}],
              options[{text, span|None, condition|None, outcome:'conduce'|'chiude',
                        dest|None(etichetta nodo), consequences[]}]}],
       topics[{span, npc, npcName, keys[], condition|None, response,
               consequences[], thenSay}],          # «Se chiedi a X di "…": …»
       menu{npcs[{id,name}], nodeLabels[], objects, rooms, directions, states,
            counters, stateValues, relations, procedures},
       errors[]}
    'line'/'lineSpan' sono la battuta di BASE (senza «se»), l'unica che c'era fino a
    Studio 1.4; 'lines' le elenca TUTTE, anche quelle con una condizione, nell'ordine
    del testo: chi rinomina o elimina un nodo le tocca tutte.
    condizione/conseguenze usano la shape JSON di analizza_regole. Difensiva: su
    errore ritorna ok=False."""
    mondo = ctx.mondo
    if mondo is None:
        menu = _menu_vuoto()
        menu.update(npcs=[], nodeLabels=[])
        return {"ok": False, "npcs": [], "nodes": [], "topics": [], "menu": menu,
                "errors": ctx.diag.get("errors", [])}

    # Indicizza le frasi di dialogo con il loro span.
    def_npc = {f.entita(0): f.span for f in ctx.di_tipo("def_personaggio") if f.entita(0)}
    start_npc = {f.entita(0): f.span for f in ctx.di_tipo("def_dialogo_inizio") if f.entita(0)}
    node_speaker = {}                # etichetta nodo -> npc_id (chi vi parla)
    battute_per_nodo = {}            # etichetta -> [frasi 'def_battuta' nell'ordine]
    opzioni_per_nodo = {}            # etichetta -> [frasi 'def_opzione' nell'ordine]
    for f in ctx.di_tipo("def_battuta"):
        quotati = f.tok.get("TESTO_QUOTATO", [])
        if f.entita(0) and len(quotati) >= 2:
            etich = normalizza_apostrofi(_spoglia_quotato(str(quotati[0])))
            node_speaker[etich] = f.entita(0)
            battute_per_nodo.setdefault(etich, []).append(f)
    for f in ctx.di_tipo("def_opzione"):
        quotati = f.tok.get("TESTO_QUOTATO", [])
        if len(quotati) >= 2:
            etich = normalizza_apostrofi(_spoglia_quotato(str(quotati[0])))
            opzioni_per_nodo.setdefault(etich, []).append(f)

    def _condizionale(frase):
        """Una battuta con «se»: fra i figli c'è il sottoalbero della condizione."""
        return any(isinstance(c, Tree) for c in frase.nodo.children)

    # NPC compilati → JSON.
    npcs = []
    for oid, o in mondo.oggetti.items():
        if not getattr(o, "is_personaggio", False):
            continue
        npcs.append({
            "id": oid,
            "name": o.nome_visualizzato,
            "startNode": getattr(o, "dialogo_iniziale", None),
            "defSpan": def_npc.get(oid),
            "startSpan": start_npc.get(oid),
        })

    # NODI di dialogo compilati → JSON (struttura autorevole dal mondo).
    nodes = []
    tutte_le_opzioni = []
    for etichetta, nodo in mondo.dialogo_nodi.items():
        # Le opzioni di un nodo nascono nell'ordine del testo: per posizione.
        frasi_opz = opzioni_per_nodo.get(etichetta, [])
        per_ordine = len(frasi_opz) == len(nodo.opzioni)
        usate = set()
        options = []
        for i, opz in enumerate(nodo.opzioni):
            frase = frasi_opz[i] if per_ordine else None
            if not per_ordine:
                for k, f in enumerate(frasi_opz):
                    quotati = f.tok.get("TESTO_QUOTATO", [])
                    if k not in usate and len(quotati) >= 2 \
                            and _spoglia_quotato(str(quotati[1])) == opz.testo:
                        usate.add(k)
                        frase = f
                        break
            options.append({
                "text": opz.testo,
                "span": frase.span if frase is not None else None,
                "condition": _cond_json(getattr(opz, "condizione", None), mondo),
                "outcome": "chiude" if opz.chiude else "conduce",
                "dest": opz.destinazione,
                "consequences": _conseguenze_json(getattr(opz, "conseguenze", []), mondo),
            })
        tutte_le_opzioni.extend(options)
        # Le battute: la base (senza «se», l'ultima vince) e quelle con una condizione
        # (nell'ordine, come in NodoDialogo.battute_condizionali).
        lines, base_span = [], None
        condizionali = list(getattr(nodo, "battute_condizionali", []) or [])
        k = 0
        for f in battute_per_nodo.get(etichetta, []):
            quotati = f.tok.get("TESTO_QUOTATO", [])
            testo_b = _spoglia_quotato(str(quotati[1])) if len(quotati) >= 2 else ""
            parlante = f.entita(0)
            voce = {"text": testo_b, "condition": None, "conditionText": "",
                    "speaker": {"id": parlante, "name": _nome_entita(mondo, parlante)},
                    "span": f.span}
            if _condizionale(f):
                if k < len(condizionali):
                    cj = _cond_json(condizionali[k][0], mondo)
                    voce["condition"] = cj
                    voce["conditionText"] = (cj or {}).get("text", "")
                    voce["text"] = condizionali[k][1]
                k += 1
            else:
                voce["text"] = nodo.battuta if testo_b == "" else testo_b
                base_span = f.span
            lines.append(voce)
        sp_id = node_speaker.get(etichetta)
        nodes.append({
            "label": etichetta,
            "speaker": ({"id": sp_id, "name": _nome_entita(mondo, sp_id)}
                        if sp_id else None),
            "line": nodo.battuta,
            "lineSpan": base_span,
            "lines": lines,
            "options": options,
        })

    # --- [Studio 1.5 / motore 1.3] ARGOMENTI: 'Se chiedi a X di "…": …' ----------
    argomenti_mondo = list(getattr(mondo, "argomenti", []))
    frasi_arg = ctx.di_tipo("def_argomento")

    def _argomenti_per_contenuto():
        usate, fuori = set(), []
        for a in argomenti_mondo:
            scelta = None
            for i, f in enumerate(frasi_arg):
                if i not in usate and f.entita(0) == a.id_png:
                    usate.add(i)
                    scelta = f
                    break
            fuori.append(scelta)
        return fuori

    topics = []
    for a, frase in zip(argomenti_mondo, _abbina(frasi_arg, len(argomenti_mondo), _argomenti_per_contenuto)):
        topics.append({
            "span": frase.span if frase is not None else None,
            "npc": a.id_png,
            "npcName": _nome_entita(mondo, a.id_png),
            "keys": list(a.chiavi),
            "condition": _cond_json(getattr(a, "condizione", None), mondo),
            "response": a.risposta or "",
            "consequences": _conseguenze_json(getattr(a, "conseguenze", []), mondo),
            "thenSay": getattr(a, "poi_dire", None),
            "lead": _attacco(ctx, frase),
        })

    # Menu per i costruttori: lo stesso delle regole, più NPC ed etichette dei nodi.
    menu = _menu_logica(mondo, ctx.testo, opzioni=tutte_le_opzioni + topics)
    menu["npcs"] = [{"id": n["id"], "name": n["name"]} for n in npcs]
    menu["nodeLabels"] = [nd["label"] for nd in nodes]

    return {"ok": True, "npcs": npcs, "nodes": nodes, "topics": topics, "menu": menu,
            "errors": []}


# ==============================================================================
# [Studio 1.5] LA PRESENTAZIONE E LE IMPOSTAZIONI DELLA STORIA
# ------------------------------------------------------------------------------
# Titolo, autore, prologo, IFID, riga di stato, i messaggi del motore ridefiniti, i
# testi con un nome e le due frasi che cambiano il comportamento di tutta la storia
# («Le uscite nominano solo le stanze visitate.», «I demoni guardano la fine del
# turno.»). Fino a Studio 1.4 si scrivevano solo nel testo: nessun pannello le
# mostrava. Sono frasi singole, una per cosa: si leggono dall'albero (con lo span)
# e si riscrivono con serializza_frase.
# ==============================================================================

@_con_contesto
def analizza_presentazione(ctx):
    """Modello editabile della presentazione della storia. Ritorna:
      {ok,
       title{value, span}|None, author{…}|None, prologue{…}|None, ifid{…}|None,
       statusLine{value, span}|None,
       messages[{key, text, span}],        # 'Il messaggio "non capisco" è "…".'
       messageKeys[{key, default}],        # tutti i messaggi ridefinibili del motore
       texts[{name, text, span}],          # 'Il testo "saluto" è "…".'
       anonymousExits{on, span}, demonsEndOfTurn{on, span},
       errors[]}"""
    from favella_utils import MESSAGGI_MOTORE
    mondo = ctx.mondo
    vuoto = {"ok": False, "title": None, "author": None, "prologue": None, "ifid": None,
             "statusLine": None, "messages": [], "messageKeys": [], "texts": [],
             "anonymousExits": {"on": False, "span": None},
             "demonsEndOfTurn": {"on": False, "span": None},
             "errors": ctx.diag.get("errors", [])}
    if mondo is None:
        return vuoto

    def _unico(tipo):
        """{value, span} dell'ULTIMA frase di quel tipo (come il motore), o None."""
        frasi = ctx.di_tipo(tipo)
        if not frasi:
            return None
        f = frasi[-1]
        quotati = f.tok.get("TESTO_QUOTATO", [])
        return {"value": _spoglia_quotato(str(quotati[-1])) if quotati else "", "span": f.span}

    messages = []
    for f in ctx.di_tipo("def_messaggio"):
        quotati = f.tok.get("TESTO_QUOTATO", [])
        if len(quotati) >= 2:
            chiave = " ".join(normalizza_apostrofi(_spoglia_quotato(str(quotati[0]))).lower().split())
            messages.append({"key": chiave, "text": _spoglia_quotato(str(quotati[1])), "span": f.span})
    texts = []
    for f in ctx.di_tipo("def_testo"):
        quotati = f.tok.get("TESTO_QUOTATO", [])
        if len(quotati) >= 2:
            texts.append({"name": _spoglia_quotato(str(quotati[0])),
                          "text": _spoglia_quotato(str(quotati[1])), "span": f.span})

    def _interruttore(tipo, acceso):
        frasi = ctx.di_tipo(tipo)
        return {"on": bool(acceso), "span": frasi[0].span if frasi else None}

    return {
        "ok": True,
        "title": _unico("def_titolo"),
        "author": _unico("def_autore"),
        "prologue": _unico("def_prologo"),
        "ifid": _unico("def_ifid"),
        "statusLine": _unico("def_riga_stato"),
        "messages": messages,
        "messageKeys": [{"key": k, "default": v} for k, v in MESSAGGI_MOTORE.items()],
        "texts": texts,
        "anonymousExits": _interruttore("def_uscite_anonime",
                                        getattr(mondo, "uscite_solo_visitate", False)),
        "demonsEndOfTurn": _interruttore("def_demoni_fine_turno",
                                         getattr(mondo, "fronti_a_fine_turno", False)),
        "errors": [],
    }


# ==============================================================================
# AUTOFORMAT / RIORDINO CANONICO (Favella Studio — blocco C)
# ------------------------------------------------------------------------------
# riordina_sorgente riorganizza le frasi del file in un ordine canonico leggibile
# (impostazioni → stanze → oggetti → stati → regole/eventi/demoni → dialoghi),
# RAGGRUPPANDO le frasi di ogni entità. NON rigenera nulla: sposta blocchi di TESTO
# VERBATIM (commenti adiacenti inclusi), così niente — regole, dialoghi, prosa — va
# perso. riordina_sorgente lavora su file SINGOLI (senza Includi): l'ordine d'un file
# con riferimenti a entità di altri file non è parsabile in isolamento. Per le storie
# a più file c'è riordina_storia (Studio 1.1), più sotto: parsa la storia intera e
# riordina ogni file nel suo file. ADDITIVA: motore intatto.
# ==============================================================================

_RE_HA_INCLUDI = re.compile(r"(?im)^\s*Includi\s")


def _autoformat_classifica(data, tok, mondo):
    """(categoria, gruppo, ordine-interno) di una frase top-level. La categoria
    dà l'ordine macro; il gruppo raccoglie le frasi della stessa entità; l'ordine
    interno mette la definizione prima dei dettagli. Due frasi con la stessa chiave
    restano nell'ordine in cui l'autore le ha scritte: conta per le regole, i
    demoni, gli arrivi, le coppie di una relazione, le clausole di uno stato
    calcolato, le battute e le descrizioni con una condizione (vince la prima vera).

    [Studio 1.5] Ogni frase del linguaggio ha il suo posto: fino a Studio 1.4 i
    comandi d'autore, i sinonimi e tutte le frasi della 1.5 e della 1.6 (testi con
    un nome, riga di stato, IFID, arrivi, stati calcolati, invarianti, relazioni,
    procedure, contabili…) finivano in fondo al file, senza gruppo."""
    ents = tok.get("ENTITA", [])
    eid = normalizza_nome(str(ents[0])) if ents else None
    vs = tok.get("VARIABILE", [])
    vid = normalizza_nome(str(vs[0])) if vs else None
    plurali = getattr(mondo, "plurali", None) or {}

    # 0 — la storia: presentazione, poi le impostazioni, poi le parole.
    if data in ("def_titolo", "def_autore", "def_prologo", "def_ifid"):
        return (0, "", -3)
    if data in ("def_riga_stato", "def_messaggio", "def_testo"):
        return (0, "", -2)
    if data in ("def_uscite_anonime", "def_comandi", "def_demoni_fine_turno"):
        return (0, "", -1)
    if data == "def_direzioni":
        return (0, "", 0)
    if data == "def_opposti":
        return (0, "", 1)
    if data == "def_giocatore":
        return (0, "", 2)
    if data == "def_giocatore_capacita":
        return (0, "", 3)
    if data in ("def_verbo", "verbo_con_oggetto", "verbo_senza_oggetto"):
        return (0, "", 4)
    if data == "def_sinonimo":
        return (0, "", 5)
    if data == "def_tempo_libero":
        return (0, "", 6)
    # 1 — stanze (raggruppate per stanza)
    if data == "def_stanza":
        return (1, "r:" + (eid or ""), 0)
    if data == "def_connessione":
        return (1, "r:" + (eid or ""), 2)
    # 2 — oggetti (raggruppati per oggetto)
    if data in ("def_oggetto", "def_contenitore", "def_supporto", "def_personaggio", "def_contabile"):
        return (2, "o:" + (eid or ""), 0)
    if data in ("def_posizione", "def_posto"):
        return (2, "o:" + (eid or ""), 2)
    if data == "def_giocatore_inventario":
        return (2, "o:" + (eid or ""), 2)
    if data in ("def_giocatore_scorta", "def_scorta_luogo"):
        # L'ENTITA è la forma plurale del contabile: la si riporta al suo oggetto.
        return (2, "o:" + plurali.get(eid or "", eid or ""), 2)
    if data == "def_proprieta":
        # 'La cantina è buia.' è una frase della stanza.
        if eid and eid in mondo.stanze:
            return (1, "r:" + eid, 1)
        return (2, "o:" + (eid or ""), 3)
    if data in ("def_capacita_oggetto", "def_illumina"):
        return (2, "o:" + (eid or ""), 4)
    if data == "def_alias":
        return (2, "o:" + (eid or ""), 5)
    # descrizione: appartiene alla stanza o all'oggetto omonimo
    if data == "def_descrizione":
        if eid and eid in mondo.stanze:
            return (1, "r:" + eid, 1)
        return (2, "o:" + (eid or ""), 1)
    if data in ("def_png_ha", "def_di_scena", "def_anche_in"):
        return (2, "o:" + (eid or ""), 6)
    # 3 — stati e contatori (raggruppati per variabile)
    if data in ("def_stato", "def_contatore", "def_stato_calcolato"):
        return (3, "v:" + (vid or ""), 0)
    if data in ("def_stato_valore", "def_contatore_iniziale"):
        return (3, "v:" + (vid or ""), 1)
    if data == "def_invariante":
        return (3, "v:" + (vid or ""), 2)
    # 4 — relazioni: le dichiarazioni, poi le coppie (nell'ordine in cui sono scritte:
    # in una relazione «uno a uno» una coppia nuova scalza la precedente).
    if data == "def_relazione":
        return (4, "", 0)
    if data in ("fatto_rel_gioc", "fatto_rel_ent"):
        return (4, "", 1)
    # 5 — logica
    if data == "def_procedura":
        return (5, "", 0)
    if data == "def_regola":
        return (5, "", 1)
    if data in ("evento_al", "evento_ogni"):
        return (5, "", 2)
    if data in ("demone_ogni", "demone_quando", "demone_dopo"):
        return (5, "", 3)
    if data == "def_arrivo":
        return (5, "", 4)
    # 6 — dialoghi, poi gli argomenti di conversazione
    if data in ("def_dialogo_inizio", "def_battuta", "def_opzione"):
        return (6, "", 0)
    if data == "def_argomento":
        return (6, "", 1)
    return (8, "", 0)  # sconosciuto → verso il fondo, mai perso


def _classifica_commento(riga, mondo):
    """[Studio 1.5] Il commento '# valori di X: a, b' è di uno stato: nel riordino
    resta con le frasi di quello stato (prima andava con la frase che lo seguiva,
    qualunque fosse). None per ogni altro commento."""
    m = _RE_VALORI_COMMENTO.match(riga)
    if not m:
        return None
    vid = normalizza_nome(m.group("nome"))
    if vid not in getattr(mondo, "variabili", {}) and vid not in (getattr(mondo, "stati_calcolati", None) or {}):
        return None
    return (3, "v:" + vid, 1)


# Una direttiva d'inclusione occupa un'intera riga ('Includi "x.fav".' o
# 'Includi la libreria "verbi".'): il preprocessore la toglie prima del parser,
# quindi qui la si riconosce dal testo. Nel riordino resta in cima, nell'ordine in
# cui l'autore l'ha scritta (l'ordine degli Includi decide anche da dove parte il
# gioco, se la partenza non è dichiarata).
_RE_RIGA_INCLUDI = re.compile(r'^\s*Includi\s+(?:la\s+libreria\s+)?"(?:\\.|[^"\\])*"\s*\.\s*$',
                              re.IGNORECASE)


def _riordina_righe(righe, frasi, classifica_commento=None):
    """Cuore del riordino: dalle righe di UN file e dalle sue frasi classificate
    ({start, end, cls}, righe 1-based) rimonta il testo in ordine canonico. Sposta
    blocchi VERBATIM (la frase con i commenti che la precedono): non rigenera nulla.
    'classifica_commento' (riga → cls|None) dà un posto suo ai commenti che
    appartengono a una frase precisa (i valori di uno stato)."""
    frasi = sorted(frasi, key=lambda f: f["start"])
    # I commenti con un posto loro contano come frasi di una riga.
    if classifica_commento is not None:
        occupate = set()
        for f in frasi:
            occupate.update(range(f["start"], f["end"] + 1))
        extra = []
        for i, riga in enumerate(righe, 1):
            if i in occupate or not riga.lstrip().startswith("#"):
                continue
            cls = classifica_commento(riga)
            if cls is not None:
                extra.append({"start": i, "end": i, "cls": cls})
        if extra:
            frasi = sorted(frasi + extra, key=lambda f: f["start"])

    # I gruppi (entità) si ordinano per PRIMA apparizione, non alfabeticamente.
    group_order = {}
    for f in frasi:
        grp = f["cls"][1]
        if grp and grp not in group_order:
            group_order[grp] = len(group_order)

    n = len(righe)
    by_start = {f["start"]: i for i, f in enumerate(frasi)}

    def _trim(blocco):
        b = blocco[:]
        while b and b[0].strip() == "":
            b.pop(0)
        while b and b[-1].strip() == "":
            b.pop()
        return b

    # Costruisce i BLOCCHI: ogni frase con i commenti/righe adiacenti che la
    # precedono (le righe non-frase si attaccano alla frase seguente).
    blocchi = []
    pending = []
    i = 1
    while i <= n:
        if i in by_start:
            f = frasi[by_start[i]]
            lead = _trim(pending)
            body = righe[f["start"] - 1:f["end"]]
            cat, grp, wi = f["cls"]
            go = group_order.get(grp, -1) if grp else -1
            blocchi.append({"text": lead + body,
                            "key": (cat, go, wi, by_start[i])})
            pending = []
            i = f["end"] + 1
        elif _RE_RIGA_INCLUDI.match(righe[i - 1]):
            # [Studio 1.1] Una direttiva d'inclusione: sta in cima a tutto.
            lead = _trim(pending)
            blocchi.append({"text": lead + [righe[i - 1]],
                            "key": (-1, -1, 0, i)})
            pending = []
            i += 1
        else:
            pending.append(righe[i - 1])
            i += 1
    coda = _trim(pending)
    if coda:
        blocchi.append({"text": coda, "key": (9, 9, 9, 10 ** 9)})

    blocchi.sort(key=lambda b: b["key"])  # stabile, chiave totale

    # Riassembla: una riga vuota fra entità/categorie diverse, frasi tight dentro.
    out = []
    prev_sig = None
    for b in blocchi:
        sig = (b["key"][0], b["key"][1])
        if out and sig != prev_sig:
            out.append("")
        out.extend(b["text"])
        prev_sig = sig
    testo = "\n".join(out)
    if not testo.endswith("\n"):
        testo += "\n"
    return testo


def riordina_sorgente(percorso_file, sorgente=None):
    """[Autoformat] Riordino canonico del file. Ritorna {ok, text} o
    {ok:False, reason}. Idempotente, byte-safe (sposta testo verbatim)."""
    if sorgente is None:
        try:
            with open(percorso_file, encoding="utf-8") as f:
                sorgente = f.read()
        except OSError as e:
            return {"ok": False, "reason": f"Impossibile leggere il file: {e}"}
    if _RE_HA_INCLUDI.search(sorgente):
        return {"ok": False,
                "reason": "Il riordino è disponibile solo per file singoli (senza «Includi»)."}
    ctx = _contesto(percorso_file, sorgente)
    if not ctx.diag.get("ok"):
        return {"ok": False, "reason": "Correggi gli errori del file prima di riordinare."}
    mondo = ctx.mondo
    if mondo is None:
        return {"ok": False, "reason": "Il file non compila."}
    if ctx.albero is None:  # pragma: no cover - difensivo
        return {"ok": False, "reason": "Riordino non riuscito: non riesco a leggere le frasi."}

    # Frasi top-level ordinate per riga, con la chiave di ordinamento. Senza
    # «Includi» le righe del testo espanso sono quelle del file.
    frasi = []
    for f in ctx.frasi:
        if f.riga is None:
            continue
        meta = getattr(f.nodo, "meta", None)
        fine = getattr(meta, "end_line", f.riga) or f.riga
        frasi.append({"start": int(f.riga), "end": int(fine),
                      "cls": _autoformat_classifica(f.data, f.tok, mondo)})
    if not frasi:
        return {"ok": True, "text": sorgente}
    return {"ok": True, "text": _riordina_righe(sorgente.replace("\r\n", "\n").split("\n"), frasi,
                                               lambda riga: _classifica_commento(riga, mondo))}



# ==============================================================================
# SERIALIZZATORE CANONICO PER-FRASE (Favella Studio — Fase 6a, scrittura)
# ------------------------------------------------------------------------------
# serializza_frase è la metà in SCRITTURA del round-trip: data una specifica
# strutturata (op + campi) restituisce LA frase .fav canonica. L'IDE la compone
# dalle modifiche delle form e la inserisce/sostituisce nel buffer usando lo span
# di analizza_outline (editing chirurgico per-frase). I nomi sono passati come
# nome_visualizzato (con articolo), così le frasi rispecchiano lo stile d'autore
# (es. «L'ingresso collega nord a il salotto.»). Fonte di verità unica delle forme
# canoniche, in Python. ADDITIVA: non tocca motore/test.
# ==============================================================================

def _articolo_in_minuscolo(nome: str) -> str:
    """Un nome con l'articolo maiuscolo («La cucina») scritto a metà frase: «la cucina».
    Se il nome non comincia con un articolo (un nome proprio) resta com'è."""
    art, _nucleo = _scomponi_articolo(nome)
    if art and nome[:1].isupper():
        return nome[:1].lower() + nome[1:]
    return nome


def _quota(testo: str) -> str:
    """Avvolge il testo tra virgolette doppie con escape canonico (\\\" e \\\\)."""
    # [Studio 1.5] Studio mostra le quadre letterali come le scrive l'autore («\\[5\\]»):
    # tornano quadre letterali, non una barra rovesciata seguita da una quadra.
    testo = (testo or "").replace("\\[", QUADRA_APERTA).replace("\\]", QUADRA_CHIUSA)
    interno = testo.replace("\\", "\\\\").replace('"', '\\"')
    # [1.3.0 / M-6] A capo e parentesi quadre letterali tornano escape.
    interno = (interno.replace("\n", "\\n").replace(QUADRA_APERTA, "\\[")
               .replace(QUADRA_CHIUSA, "\\]"))
    return f'"{interno}"'


# Articolo iniziale del nome -> preposizione 'di' articolata + se è attaccata
# (apostrofo) al nucleo. Gli indeterminativi sono mappati alla forma determinativa
# corrispondente (una->della, un'->dell', uno->dello, un->del best-effort).
_PREP_DI = {
    "l'": ("dell'", True), "un'": ("dell'", True),
    "il": ("del", False), "lo": ("dello", False), "uno": ("dello", False),
    "la": ("della", False), "una": ("della", False),
    "le": ("delle", False), "i": ("dei", False), "gli": ("degli", False),
    "un": ("del", False),
}


def _frase_descrizione(nome_visualizzato: str, testo: str) -> str:
    """«La descrizione <di articolata><nome> è "<testo>".» con la preposizione
    concordata sull'articolo del nome (dell'ingresso, della cucina, del salotto).
    Se l'articolo è ignoto ripiega su «di <nome completo>» (sempre parsabile)."""
    art, nucleo = _scomponi_articolo(nome_visualizzato)
    info = _PREP_DI.get(art) if art else None
    if info and nucleo:
        prep, attaccata = info
        testa = f"{prep}{nucleo}" if attaccata else f"{prep} {nucleo}"
    else:
        testa = f"di {nome_visualizzato}"
    return f"La descrizione {testa} è {_quota(testo)}."


def _frase_dialogo_inizio(nome_visualizzato: str, etichetta: str) -> str:
    """[Fase 6b] «Il dialogo <di articolata><npc> comincia con "<etichetta>".» con
    la preposizione concordata sull'articolo dell'NPC (del mercante, dell'anziano).
    Stesso schema di _frase_descrizione; ripiego su «di <nome>» se l'articolo è ignoto."""
    art, nucleo = _scomponi_articolo(nome_visualizzato)
    info = _PREP_DI.get(art) if art else None
    if info and nucleo:
        prep, attaccata = info
        testa = f"{prep}{nucleo}" if attaccata else f"{prep} {nucleo}"
    else:
        testa = f"di {nome_visualizzato}"
    return f"Il dialogo {testa} comincia con {_quota(etichetta)}."


def _serializza_opzione(spec) -> str:
    """[Fase 6b] Opzione di dialogo JSON → «Al nodo "N" l'opzione "T" [se COND]
    (conduce al nodo "D" | chiude il dialogo) [e adesso …].». L'ordine dei
    costituenti rispetta la grammatica def_opzione (testo · se-cond · esito · e adesso)."""
    parti = [f"Al nodo {_quota(spec['node'])} l'opzione {_quota(spec['text'])}"]
    cond = spec.get("condition")
    if cond:
        parti.append(" se " + _serializza_condizione(cond))
    if spec.get("outcome") == "chiude":
        parti.append(" chiude il dialogo")
    else:
        dest = spec.get("dest")
        if not dest:
            raise ValueError("L'opzione che «conduce» richiede un nodo di destinazione.")
        parti.append(f" conduce al nodo {_quota(dest)}")
    for c in spec.get("consequences", []):
        parti.append(" e adesso " + _serializza_conseguenza(c))
    parti.append(".")
    return "".join(parti)


def _frase_posizione(nome: str, prep: str, luogo: str) -> str:
    """«<nome> è <prep> <luogo>.» evitando il doppio articolo: le preposizioni
    articolate (nel/nella/sul/…, e le apostrofate nell'/sull') ASSORBONO già
    l'articolo, quindi dal nome del luogo lo si toglie (sul «il tavolo» → «sul
    tavolo»; nell' «l'ingresso» → «nell'ingresso»). Le preposizioni nude (in/su/a)
    conservano l'articolo del luogo, con uno spazio."""
    p = (prep or "").strip()
    if p.lower() == "su":  # «su» nudo non è una preposizione di luogo valida: «sul»
        p = "sul"
    nuda = p.lower() in ("in", "su", "a", "con", "per", "tra", "fra", "di", "da")
    if not nuda:
        _art, nucleo = _scomponi_articolo(luogo)
        luogo = nucleo or luogo
    sep = "" if p.endswith("'") else " "
    return f"{nome} {_e(nome)} {p}{sep}{luogo}."


_DEF_KIND_TESTO = {
    "oggetto": "una cosa", "contenitore": "un contenitore",
    "supporto": "un supporto", "personaggio": "un personaggio",
}


def _serializza_operando(v):
    """[v1.0.0 / Tema 1] Quantità di un contatore (JSON) → testo .fav. Un numero è
    un letterale; le forme dinamiche rispecchiano la grammatica operando:
    {kind:'var'} → '[contatore]' (valore corrente), {kind:'rand'} → 'un numero fra
    A e B' (estrazione). NB: nei CONFRONTI di condizione (operando_confronto) la
    forma 'rand' non è ammessa dalla grammatica → l'editor non la offre lì."""
    if isinstance(v, dict):
        if v.get("kind") == "var":
            return f"[{v['name']}]"
        if v.get("kind") == "rand":
            return f"un numero fra {v['min']} e {v['max']}"
        raise ValueError(f"Operando non serializzabile: {v!r}.")
    return str(v)


def _frase_relazione(c, negato=False, togli=False):
    """[1.6.0 / B3] Ricostruisce la frase di relazione da un JSON {aName, base,
    prep, bName}. 'negato' per l'interrogazione negativa ('X non …'); 'togli' per
    la conseguenza di rimozione ('X non … più …')."""
    # I nomi a metà frase («la chiave», non «La chiave»): così chi compone la coppia
    # può passare il nome com'è mostrato.
    sogg = _m(c["aName"])
    base = c["base"]
    coda = _articola_prep(c.get("prep"), _m(c["bName"]))
    if togli:
        return f"{sogg} non {base} più {coda}"
    if negato:
        return f"{sogg} non {base} {coda}"
    return f"{sogg} {base} {coda}"


# I nomi di stati e contatori come li scrive l'autore (id → «la sete»), per la durata
# di una serializzazione: li mette serializza_frase (da chi la chiama) e li leggono
# _v/_V. Vuoto = si scrive il nome normalizzato, come fino a Studio 1.4.
_NOMI_VARIABILI = {}
# Come l'autore dice «in quel luogo» (id → «sulla plancia»), allo stesso modo.
_FRASI_LUOGO = {}


class _con_nomi:
    """Per la durata del blocco, i nomi delle variabili (e i modi di dire i luoghi)
    sono quelli dati: lo «stile» della storia per le frasi che si riscrivono."""

    def __init__(self, nomi, luoghi=None):
        self.nomi = nomi or {}
        self.luoghi = luoghi
        self.prima = None

    def __enter__(self):
        global _NOMI_VARIABILI, _FRASI_LUOGO
        self.prima = (_NOMI_VARIABILI, _FRASI_LUOGO)
        _NOMI_VARIABILI = self.nomi
        if self.luoghi is not None:
            _FRASI_LUOGO = self.luoghi
        return self

    def __exit__(self, *_):
        global _NOMI_VARIABILI, _FRASI_LUOGO
        _NOMI_VARIABILI, _FRASI_LUOGO = self.prima
        return False


def _in_luogo(nome):
    """«in cucina», oppure — se l'autore lo dice in un altro modo — «sulla plancia»,
    «nell'officina». 'nome' è il nome del luogo (con o senza articolo) o il suo id."""
    frase = _FRASI_LUOGO.get(normalizza_nome(str(nome or "")))
    return frase if frase else f"in {_nucleo_nome(nome)}"


def _v(nome):
    """Uno stato o un contatore a metà frase: «la sete» se l'autore lo dichiara con
    l'articolo, altrimenti il nome com'è dato."""
    nome = str(nome if nome is not None else "")
    return _NOMI_VARIABILI.get(normalizza_nome(nome), nome)


def _V(nome):
    """Come _v, a inizio frase (con la maiuscola)."""
    testo = _v(nome)
    return testo[:1].upper() + testo[1:]


# Le preposizioni semplici: dopo di loro il nome tiene il suo articolo («con la
# chiave»). Tutte le altre sono articolate («sulla», «nel», «all'») e l'articolo
# l'hanno già dentro («sulla tuta», non «sulla la tuta»).
_PREP_SEMPLICI = frozenset({"in", "su", "a", "ad", "con", "per", "tra", "fra", "di", "da",
                            "contro", "sopra", "sotto", "dentro", "dietro", "verso"})


def _prep_piu_nome(prep, nome):
    """«<prep> <nome>» senza il doppio articolo: con una preposizione articolata il
    nome perde il suo («sulla» + «la tuta» → «sulla tuta»; «sull'» + «l'altare» →
    «sull'altare»). Fino a Studio 1.4 una regola a due oggetti riscritta diventava
    «usa la cella sulla La tuta»."""
    p = str(prep or "").strip()
    if not p:
        return _m(nome)
    if p.lower() in _PREP_SEMPLICI:
        return f"{p} {_m(nome)}"
    _art, nucleo = _scomponi_articolo(str(nome or ""))
    return f"{p}{'' if p.endswith(chr(39)) else ' '}{nucleo or nome}"


def _e(nome):
    """La copula concordata col nome: «sono» per «I passi», «Gli attrezzi», «Le chiavi»
    (la grammatica accetta tutte e due, ma l'autore scrive così), «è» per il resto."""
    art, _nucleo = _scomponi_articolo(str(nome or "").strip())
    return "sono" if (art or "").lower() in ("i", "gli", "le") else "è"


def _m(nome):
    """Un nome d'entità a metà frase: l'articolo iniziale va in minuscolo («se la
    lampada è accesa», non «se La lampada è accesa»). I nomi propri restano."""
    return _articolo_in_minuscolo(str(nome if nome is not None else ""))


def _serializza_condizione(c):
    """[Fase 6c] Condizione JSON (ricorsiva) → testo .fav canonico. AND='e',
    OR='oppure'; i gruppi composti dentro un altro composto vanno fra parentesi. La
    negazione è infissa dove la grammatica la offre («non ha», «non è», «non è
    in»…); su tutto il resto è «non ( … )». Solleva ValueError su forme non ammesse."""
    op = c["op"]
    if op == "has":
        return f"il giocatore ha {_m(c['name'])}"
    if op == "prop":
        return f"{_m(c['name'])} è {c['prop']}"
    if op == "var":
        return f"{_v(c['name'])} è {c['value']}"
    if op == "varEq":
        # [0.34.0 / Tema 3] Confronto stato↔stato: 'X è come Y' (Y è un altro stato).
        return f"{_v(c['name'])} è come {_v(c['other'])}"
    if op == "playerIn":
        # [0.18.0 / B1] 'il giocatore è in [stanza]' (prep nuda + nucleo).
        return f"il giocatore è {_in_luogo(c['name'])}"
    if op == "chance":
        # [v1.0.0 / Tema 2c] Probabilità: 'càpita (N su M)'.
        return f"càpita ({c['num']} su {c['den']})"
    if op == "objIn":
        # [1.3.0 / G-6] 'X è in <luogo>' / 'X è qui'.
        return f"{_m(c['name'])} è {_luogo_di_condizione(c)}"
    if op == "npcHas":
        # [1.3.0 / M-10] 'il personaggio ha X'.
        return f"{_m(c['npcName'])} ha {_m(c['name'])}"
    if op == "relation":
        # [1.6.0 / B3] 'il giocatore si fida di Saverio'.
        return _frase_relazione(c)
    if op == "stock":
        # [1.6.0 / B1] Scorte di un contabile. 'name' è la forma plurale.
        cmp, n, name = c["cmp"], int(c["value"]), c["name"]
        if cmp == "==" and n == 0:
            return f"non restano {name}"
        prefisso = {"==": "", ">=": "almeno ", ">": "più di ", "<": "meno di "}.get(cmp)
        if prefisso is None:
            raise ValueError(f"Confronto di scorta sconosciuto: {cmp!r}.")
        return f"il giocatore ha {prefisso}{n} {name}"
    if op == "count":
        cmp, v, n = c["cmp"], _serializza_operando(c["value"]), _v(c["name"])
        if cmp == "==":
            return f"{n} è {v}"
        if cmp == "!=":  # [0.18.0 / B5] ≠
            return f"{n} non è {v}"
        if cmp == ">=":
            return f"{n} è almeno {v}"
        if cmp == ">":
            return f"{n} è più di {v}"
        if cmp == "<":
            return f"{n} è meno di {v}"
        if cmp == "<=":  # [0.18.0 / B4] ≤
            return f"{n} è al massimo {v}"
        raise ValueError(f"Confronto contatore sconosciuto: {cmp!r}.")
    if op == "not":
        t = c["term"]
        if t["op"] == "has":
            return f"il giocatore non ha {_m(t['name'])}"
        if t["op"] == "prop":
            return f"{_m(t['name'])} non è {t['prop']}"
        if t["op"] == "var":
            return f"{_v(t['name'])} non è {t['value']}"
        if t["op"] == "varEq":
            # [0.34.0 / Tema 3] Negazione del confronto stato↔stato.
            return f"{_v(t['name'])} non è come {_v(t['other'])}"
        if t["op"] == "playerIn":
            return f"il giocatore non è {_in_luogo(t['name'])}"
        if t["op"] == "objIn":
            return f"{_m(t['name'])} non è {_luogo_di_condizione(t)}"
        if t["op"] == "npcHas":
            return f"{_m(t['npcName'])} non ha {_m(t['name'])}"
        if t["op"] == "relation":
            # [1.6.0 / B3] 'il giocatore non si fida di Vito'.
            return _frase_relazione(t, negato=True)
        # [0.18.0 / B7] Tutto il resto (un gruppo, un confronto, «càpita») si nega
        # con le parentesi: 'non (la sete è 0 oppure il meteo è nebbia)'.
        return f"non ({_serializza_condizione(t)})"
    if op in ("and", "or"):
        sep = " e " if op == "and" else " oppure "
        termini = [t for t in c.get("terms", []) if t]
        if not termini:
            raise ValueError("Una condizione composta richiede almeno un termine.")

        def _grp(x):
            s = _serializza_condizione(x)
            return f"({s})" if x["op"] in ("and", "or") else s
        return sep.join(_grp(t) for t in termini)
    # [Studio 1.5] Una forma che questa versione non conosce ma che porta con sé il
    # suo testo (letto dalla storia): si riscrive com'era.
    if c.get("text"):
        return str(c["text"])
    raise ValueError(f"Condizione non serializzabile: {op!r}.")


def _luogo_di_condizione(c) -> str:
    """[1.3.0 / G-6] 'qui', 'in inventario', 'nel nulla' o 'in <nucleo>'."""
    luogo = c.get("place")
    if luogo == "qui":
        return "qui"
    if luogo == "inventario":
        return "in inventario"
    if luogo == "nulla":
        return "nel nulla"
    return _in_luogo(c.get('placeName') or luogo)


def _serializza_conseguenza(c):
    """[Fase 6c] Conseguenza JSON → testo .fav canonico (senza il punto: lo
    aggiunge chi compone la frase)."""
    op = c["op"]
    if op == "prop":
        return f"{_m(c['name'])} è {c['prop']}"
    if op == "var":
        return f"{_v(c['name'])} è {c['value']}"
    if op == "varCopy":
        # [0.34.0 / Tema 3] Copia stato↔stato: 'X diventa Y' (Y è un altro stato).
        return f"{_v(c['name'])} diventa {_v(c['from'])}"
    if op == "pick":
        # [0.32.0 / Tema 2b] Estrazione: 'X diventa uno fra a, b, c'.
        valori = [v for v in c.get("values", []) if str(v).strip()]
        if not valori:
            raise ValueError("«diventa uno fra …» richiede almeno un valore.")
        return f"{_v(c['name'])} diventa uno fra {', '.join(valori)}"
    if op == "dark":
        # [0.33.0 / Tema 4a] Buio commutabile: '<stanza> diventa buia/illuminata'.
        # 'name' è il nome con articolo (ENTITA) → 'la radura diventa buia'.
        return f"{_m(c['name'])} diventa {'buia' if c.get('dark') else 'illuminata'}"
    if op == "movePNG":
        # [0.25.0 / A5] Movimento di un personaggio. Adiacente → 'X cambia stanza';
        # deterministico → 'X va <prep> <stanza>' (prep articolata anti-doppio-articolo
        # come _frase_posizione; le stanze usano la prep nuda 'in' + nucleo).
        nome = _m(c["name"])
        if c.get("adjacent"):
            return f"{nome} cambia stanza"
        prep = c.get("prep")
        place = c.get("place")
        dove = c.get("destName") or c.get("dest") or ""
        if prep is None or place is None or (dove and normalizza_nome(dove) in _FRASI_LUOGO):
            if not dove:
                raise ValueError("Movimento PNG senza destinazione (stanza).")
            return f"{nome} va {_in_luogo(dove)}"
        if not place:
            raise ValueError("Movimento PNG senza destinazione (stanza).")
        nuda = prep.strip().lower() in ("in", "su", "a", "con", "per", "tra", "fra", "di", "da")
        if not nuda:
            _art, nucleo = _scomponi_articolo(place)
            place = nucleo or place
        else:
            place = _m(place)
        sep = "" if prep.endswith("'") else " "
        return f"{nome} va {prep}{sep}{place}"
    if op == "count":
        mode, v = c["mode"], c.get("value", 1)
        if mode == "diventa":
            return f"{_v(c['name'])} diventa {_serializza_operando(v)}"
        # [1.3.0 / M-7] Moltiplicazione, divisione intera, resto. (Fino a Studio 1.4
        # qui ogni modo che non fosse «aumenta» diventava «diminuisci»: una regola con
        # «moltiplica la forza per 2», riscritta, toglieva 2 alla forza.)
        if mode == "moltiplica":
            return f"moltiplica {_v(c['name'])} per {_serializza_operando(v)}"
        if mode == "dividi":
            return f"dividi {_v(c['name'])} per {_serializza_operando(v)}"
        if mode == "modulo":
            return f"riduci {_v(c['name'])} modulo {_serializza_operando(v)}"
        if mode not in ("aumenta", "diminuisci"):
            raise ValueError(f"Operazione sul contatore sconosciuta: {mode!r}.")
        # Ometti 'di 1' (default); ogni operando dinamico è esplicito.
        return f"{mode} {_v(c['name'])}" + ("" if v == 1 else f" di {_serializza_operando(v)}")
    if op == "limit":
        # [1.3.0 / M-7] 'X resta fra A e B' (riporta il contatore nell'intervallo).
        return (f"{_v(c['name'])} resta fra {_serializza_operando(c['min'])} "
                f"e {_serializza_operando(c['max'])}")
    if op == "relation":
        # [1.6.0 / B3] 'il giocatore si fida di Vito' / '… non si fida più di Vito'.
        return _frase_relazione(c, togli=bool(c.get("remove")))
    if op == "callProc":
        # [1.6.0 / C1] 'esegui <nome procedura>' (il nome è bare, come i verbi).
        return f"esegui {c['name']}"
    if op == "unprop":
        # [1.3.0 / M-2] 'X non è più P'.
        return f"{_m(c['name'])} non è più {c['prop']}"
    if op == "link":
        # [1.3.0 / M-8] 'X collega D a Y'.
        return f"{_m(c['name'])} collega {c['direction']} a {_m(c['destName'])}"
    if op == "unlink":
        return f"{_m(c['name'])} non collega più {c['direction']}"
    if op == "give":
        # [1.3.0 / M-10] 'il personaggio ha X'.
        return f"{_m(c['npcName'])} ha {_m(c['name'])}"
    if op == "playerIn" or op == "teleport":
        # [0.18.0 / B2] Teletrasporto del giocatore: 'il giocatore è in [stanza]'.
        # [1.5.0 / C4] 'va in' mostra sempre la stanza, 'si ritrova in' mai.
        verbo = {"mostra": "va", "tace": "si ritrova"}.get(c.get("mode"), "è")
        return f"il giocatore {verbo} {_in_luogo(c['name'])}"
    if op == "signal":
        # [1.5.0 / N6] 'segnala "gemito"'.
        return f"segnala {_quota(c['name'])}"
    if op == "end":
        esiti = {"vinci": "vinci", "perdi": "perdi", "termina": "termina"}
        if c["outcome"] not in esiti:
            raise ValueError(f"Esito di fine partita sconosciuto: {c['outcome']!r}.")
        # [0.18.0 / B3] Testo d'esito opzionale: 'vinci "..."'.
        msg = c.get("message")
        if msg:
            return f"{esiti[c['outcome']]} {_quota(msg)}"
        return esiti[c["outcome"]]
    if op == "move":
        # [Fase 6c.3] Spostamento: «<oggetto> è <prep_luogo> <dest>» (stessa forma
        # di una posizione, senza il punto: lo aggiunge _serializza_regola/_evento).
        # La UI calcola già la preposizione concordata e la passa in prep/place
        # (come per l'op 'position'): inventario→«in inventario», nulla→«nel nulla»,
        # stanza→«in <nucleo>», contenitore/supporto→«nella/sul <nucleo>».
        nome = _m(c["name"])
        dest = (c.get("dest") or "").strip()
        if dest == "inventario":
            return f"{nome} è in inventario"
        if dest == "nulla":
            return f"{nome} è nel nulla"
        # [Studio 1.5] Se l'autore ha già un suo modo di dire quel luogo («nella
        # stiva», «sul tavolo»), si scrive così.
        stile = _FRASI_LUOGO.get(normalizza_nome(c.get("destName") or dest)) if dest else None
        if stile:
            return f"{nome} è {stile}"
        prep = c.get("prep")
        place = c.get("place")
        if prep is not None and place is not None:
            frase = _frase_posizione(nome, prep, place)
            return frase[:-1] if frase.endswith(".") else frase
        # Ripiego (spec senza prep/place): prep nuda «in» + nucleo (sempre parsabile
        # come ENTITA).
        if not dest:
            raise ValueError("Spostamento senza destinazione.")
        return f"{nome} è {_in_luogo(c.get('destName') or dest)}"
    # [Studio 1.5] Come per le condizioni: una forma sconosciuta col suo testo.
    if c.get("text"):
        return str(c["text"])
    raise ValueError(f"Conseguenza non serializzabile: {op!r}.")


def _esito(spec, dove) -> str:
    """[Studio 1.5] L'esito di un ramo, dopo i due punti: 'dire "…"' e le
    conseguenze, oppure — quando non c'è un testo — le sole conseguenze (la frase
    scatta in silenzio: 'Ogni due turni: aumenta la sete.'). Poi 'e poi dire "…"'
    e 'e basta'. Fino a Studio 1.4 una frase senza «dire» si riscriveva con un
    «dire ""» che non c'era."""
    risposta = spec.get("response") or ""
    conseguenze = [_serializza_conseguenza(c) for c in spec.get("consequences", [])]
    if risposta:
        parti = [f"dire {_quota(risposta)}"] + [" e adesso " + c for c in conseguenze]
    elif conseguenze:
        attacco = spec.get("lead")
        prima = f"{attacco} {conseguenze[0]}" if attacco in ("adesso", "e adesso") else conseguenze[0]
        parti = [prima] + [" e adesso " + c for c in conseguenze[1:]]
    else:
        raise ValueError(f"{dove}: scrivi che cosa dire, oppure almeno una conseguenza.")
    if spec.get("thenSay"):
        parti.append(f" e poi dire {_quota(spec['thenSay'])}")
    if spec.get("stops"):
        parti.append(" e basta")
    return "".join(parti)


def _serializza_regola(spec):
    """[Fase 6c] Regola JSON → «Invece di VERBO [bersaglio] [per la prima volta]
    [se COND]: dire "…" [e adesso …] [; altrimenti …].»."""
    verbo = str(spec["verb"]).strip()
    fase = {"prima": "Prima", "dopo": "Dopo"}.get(spec.get("phase"), "Invece")   # [1.3.0 / M-9]
    # [1.5.0 / L10] Più verbi: 'Invece di usa oppure accendi …'.
    verbi = [str(v).strip() for v in (spec.get("verbs") or [verbo]) if str(v).strip()] or [verbo]
    parti = [f"{fase} di {' oppure '.join(verbi)}"]
    target = spec.get("target")
    if target and target.get("name"):
        parti.append(" " + _m(target["name"]))
        if target.get("prep") and target.get("secondaryName"):
            parti.append(" " + _prep_piu_nome(target["prep"], target["secondaryName"]))
    if spec.get("firstTime"):   # [1.5.0 / C3]
        parti.append(" per la prima volta")
    cond = spec.get("condition")
    if cond:
        parti.append(" se " + _serializza_condizione(cond))
    parti.append(": " + _esito(spec, "La regola"))
    altrimenti = spec.get("otherwise")   # [1.3.0 / M-9]
    if altrimenti:
        parti.append("; altrimenti " + _esito(altrimenti, "Il ramo «altrimenti»"))
    parti.append(".")
    return "".join(parti)


def _coda_esito(spec) -> str:
    """[1.5.0] Le conseguenze, poi 'e poi dire "…"' e 'e basta' (la coda di un ramo
    che ha già il suo «dire»). Resta per chi la usava: vedi _esito."""
    parti = [" e adesso " + _serializza_conseguenza(c) for c in spec.get("consequences", [])]
    if spec.get("thenSay"):
        parti.append(f" e poi dire {_quota(spec['thenSay'])}")
    if spec.get("stops"):
        parti.append(" e basta")
    return "".join(parti)


def _serializza_evento(spec):
    """[Fase 6c] Evento JSON → «Al turno N: dire "…" […].» / «Ogni N turni: …»."""
    mode = spec["mode"]
    n = int(spec["n"])
    if n < 1:
        raise ValueError("Un evento scatta da un turno in su: il numero dev'essere almeno 1.")
    testa = f"Al turno {n}" if mode == "al" else f"Ogni {n} {'turno' if n == 1 else 'turni'}"
    return f"{testa}: {_esito(spec, 'L’evento')}."


def _serializza_demone(spec):
    """[Livello 8] Demone JSON → «Ogni turno se [cond]: dire "…" […].» (a livello),
    «Quando [cond] diventa vera: …» (fronte di salita) oppure «N turni dopo che
    [cond]: …» (un timer che parte da un fatto). La condizione è obbligatoria (un
    demone sorveglia sempre una condizione)."""
    cond = spec.get("condition")
    if not cond:
        raise ValueError("Un demone richiede una condizione.")
    if spec["mode"] == "ogni":
        testa = "Ogni turno se " + _serializza_condizione(cond)
    elif spec["mode"] == "dopo":   # [1.3.0 / M-7]
        n = int(spec.get("n") or 0)
        testa = f"{n} {'turno' if n == 1 else 'turni'} dopo che " + _serializza_condizione(cond)
    else:
        # «diventa vera» è facoltativo: chi non l'aveva scritto ('plain') resta senza.
        testa = "Quando " + _serializza_condizione(cond) + ("" if spec.get("plain") else " diventa vera")
        if spec.get("firstTime"):   # [1.5.0 / C3]
            testa += " per la prima volta"
    return f"{testa}: {_esito(spec, 'Il demone')}."


def _serializza_arrivo(spec):
    """[Studio 1.5 / motore 1.5] Arrivo JSON → «Quando il giocatore entra in STANZA
    [per la prima volta] [se COND]: …». 'name' è il nome della stanza con l'articolo."""
    testa = f"Quando il giocatore entra {_in_luogo(spec['name'])}"
    if spec.get("firstTime"):
        testa += " per la prima volta"
    cond = spec.get("condition")
    if cond:
        testa += " se " + _serializza_condizione(cond)
    return f"{testa}: {_esito(spec, 'L’arrivo')}."


def _serializza_argomento(spec):
    """[Studio 1.5 / motore 1.3] Argomento JSON → «Se chiedi a PERSONAGGIO di "k1"
    oppure "k2" [se COND]: …». 'npcName' è il nome del personaggio com'è mostrato."""
    chiavi = [str(k).strip() for k in (spec.get("keys") or []) if str(k).strip()]
    if not chiavi:
        raise ValueError("Un argomento richiede almeno una parola su cui chiedere.")
    chi = _articola_prep("a", _m(spec["npcName"]))
    testa = f"Se chiedi {chi} di " + " oppure ".join(_quota(k) for k in chiavi)
    cond = spec.get("condition")
    if cond:
        testa += " se " + _serializza_condizione(cond)
    return f"{testa}: {_esito(spec, 'L’argomento')}."


def serializza_frase(spec, nomi_variabili=None, luoghi=None):
    """Vedi _serializza_frase. Lo «stile» della storia è facoltativo:
    'nomi_variabili' ({id → «la sete»}) fa scrivere stati e contatori con il loro
    articolo, 'luoghi' ({id → «sulla plancia»}) i luoghi con la preposizione che usa
    l'autore. Tutti e due vengono da stile_di(); senza, si scrive la forma neutra
    («sete», «in plancia»), valida lo stesso."""
    with _con_nomi(nomi_variabili if nomi_variabili is not None else _NOMI_VARIABILI,
                   luoghi if luoghi is not None else _FRASI_LUOGO):
        return _serializza_frase(spec)


def nomi_variabili_di(percorso_file, sorgente=None):
    """[Studio 1.5] {id → nome a metà frase} di stati e contatori della storia."""
    return _contesto(percorso_file, sorgente).nomi_variabili


def stile_di(percorso_file, sorgente=None):
    """[Studio 1.5] (nomi_variabili, luoghi) della storia, per serializza_frase: come
    l'autore scrive stati, contatori e luoghi. Dal contesto in cache."""
    ctx = _contesto(percorso_file, sorgente)
    if ctx.albero is None:
        return {}, {}
    return ctx.nomi_variabili, ctx.luoghi


def _serializza_frase(spec):
    """[Favella Studio / Fase 6a] Genera la frase .fav canonica da una specifica
    strutturata. Ritorna {ok, text} oppure {ok:False, error}. Le op supportate:
      room_def    {name}
      object_def  {name, kind:oggetto|contenitore|supporto|personaggio}
      description {name, text}
      connection  {from, direction, to, oneWay?}   # oneWay → '… senza ritorno.'
      position    {name, prep, place}
      property    {name, property}
      prendibile  {name}
      alias       {name, alias}
      start       {name}
      direction_decl {a, b}   →  'A e B sono direzioni opposte.'
      opposite_decl  {a, b}   →  'a e b sono opposte.' (coppia di proprietà)
      state_decl     {name}          →  'X è uno stato.'
      state_init     {name, value}   →  'X è valore.' (valore iniziale dello stato)
      counter_decl   {name}          →  'X è un contatore.'
      clamp_decl     {name, min, max} → 'X resta sempre fra A e B.'  [1.6.0 / Q1]
      state_values_comment {name, values[]} → '# valori di X: a, b' (commento, ignorato dal motore)
      rule  {verb, target?, condition?, response, consequences[]} → 'Invece di …'
      event {mode:'al'|'ogni', n, response, consequences[]}        → 'Al turno N: …'
      countable_decl {name, plural}          → 'La pozione, plurale "pozioni", è contabile.'  [1.6.0 / B1]
      stock_player   {name, n}                → 'Il giocatore ha N <plurale>.'  [1.6.0 / B1]
      stock_place    {name, n, prep?, place}  → 'Ci sono N <plurale> in <luogo>.'  [1.6.0 / B1]
      verb_decl      {word, noObject?}       → '"w" è un comando [senza oggetto].'
      synonym        {word, target, voluto?} → '"w" è come t [(voluto)].'
      commands_mode  {mode:'testo'|'pulsanti'|'entrambi'} → 'I comandi si scrivono…'
      npc_decl       {name}                  → 'X è un personaggio.'
      dialogue_start {name, node}            → 'Il dialogo di X comincia con "n".'
      node_line      {speaker, node, line}   → 'X al nodo "n" dice "battuta".'
      dialogue_option {node, text, condition?, outcome:'conduce'|'chiude', dest?,
                       consequences[]}        → 'Al nodo "n" l'opzione "t" …'
    'name'/'from'/'to'/'place' sono nomi VISUALIZZATI (con articolo); condizione e
    conseguenze usano la shape JSON di analizza_regole."""
    try:
        op = (spec or {}).get("op")
        if op == "room_def":
            return {"ok": True, "text": f"{spec['name']} {_e(spec['name'])} una stanza."}
        if op == "verb_decl":
            parola = str(spec["word"]).strip()
            coda = " senza oggetto" if spec.get("noObject") else ""
            return {"ok": True, "text": f"{_quota(parola)} è un comando{coda}."}
        if op == "synonym":
            parola = str(spec["word"]).strip()
            bersaglio = str(spec["target"]).strip()
            if " " in bersaglio:
                bersaglio = _quota(bersaglio)   # un comando di più parole va fra virgolette
            voluto = " (voluto)" if spec.get("voluto") else ""
            return {"ok": True, "text": f"{_quota(parola)} è come {bersaglio}{voluto}."}
        if op == "commands_mode":
            frasi = {"testo": "I comandi si scrivono.",
                     "pulsanti": "I comandi si scelgono con i pulsanti.",
                     "entrambi": "I comandi si scrivono oppure si scelgono con i pulsanti."}
            return {"ok": True, "text": frasi.get(spec.get("mode"), frasi["entrambi"])}
        if op == "object_def":
            kind = spec.get("kind", "oggetto")
            coda = _DEF_KIND_TESTO.get(kind, "una cosa")
            return {"ok": True, "text": f"{spec['name']} {_e(spec['name'])} {coda}."}
        if op == "description":
            return {"ok": True, "text": _frase_descrizione(spec["name"], spec.get("text", ""))}
        if op == "connection":
            # [1.6.0 / Q2] 'senza ritorno' rende la connessione a senso unico.
            coda = " senza ritorno" if spec.get("oneWay") else ""
            return {"ok": True,
                    "text": f"{spec['from']} collega {spec['direction']} a "
                            f"{_articolo_in_minuscolo(spec['to'])}{coda}."}
        if op == "position":
            return {"ok": True, "text": _frase_posizione(
                spec["name"], spec["prep"], spec["place"])}
        if op == "property":
            return {"ok": True, "text": f"{spec['name']} {_e(spec['name'])} {spec['property']}."}
        if op == "prendibile":
            return {"ok": True, "text": f"{spec['name']} {_e(spec['name'])} prendibile."}
        if op == "carry_base":
            # [Livello 7] 'Il giocatore può portare N oggetti.' — limite base globale.
            n = int(spec['value'])
            return {"ok": True,
                    "text": f"Il giocatore può portare {n} {'oggetto' if n == 1 else 'oggetti'}."}
        if op == "carry_bonus":
            # [Livello 7] 'X dà N spazi.' — bonus di capacità dell'oggetto.
            n = int(spec['value'])
            return {"ok": True,
                    "text": f"{spec['name']} dà {n} {'spazio' if n == 1 else 'spazi'}."}
        if op == "alias":
            verbo = "si chiamano" if _e(spec['name']) == "sono" else "si chiama"
            return {"ok": True,
                    "text": f"{spec['name']} {verbo} anche {_quota(spec['alias'])}."}
        if op == "start":
            return {"ok": True, "text": f"Il giocatore comincia in {spec['name']}."}
        if op == "direction_decl":
            a = str(spec["a"]).strip()
            b = str(spec["b"]).strip()
            a = a[:1].upper() + a[1:]  # prima lettera maiuscola (stile d'autore)
            return {"ok": True, "text": f"{a} e {b} sono direzioni opposte."}
        if op == "opposite_decl":
            # Coppia di proprietà opposte: 'aperta e chiusa sono opposte.'. Sono
            # PROPRIETA (aggettivi minuscoli), niente maiuscola iniziale.
            a = str(spec["a"]).strip()
            b = str(spec["b"]).strip()
            return {"ok": True, "text": f"{a} e {b} sono opposte."}
        if op == "state_decl":
            # [Favella Studio / Stati] 'X è uno stato.' — dichiara una variabile
            # globale enum-like. Il nome è scritto verbatim (il regex VARIABILE
            # tollera l'articolo opzionale, come per le ENTITA).
            voluto = " (voluto)" if spec.get("intended") else ""
            n = _V(str(spec['name']).strip())
            return {"ok": True, "text": f"{n} {_e(n)} uno stato{voluto}."}
        if op == "state_init":
            # 'X è valore.' — valore iniziale di uno stato (def_stato_valore). Vale
            # anche per CAMBIARE il valore iniziale. Il valore è una PROPRIETA
            # (monoparola, minuscola).
            n = _V(str(spec['name']).strip())
            return {"ok": True, "text": f"{n} {_e(n)} {str(spec['value']).strip()}."}
        if op == "counter_decl":
            # 'X è un contatore.' — contatore numerico (valore iniziale 0).
            voluto = " (voluto)" if spec.get("intended") else ""
            n = _V(str(spec['name']).strip())
            return {"ok": True, "text": f"{n} {_e(n)} un contatore{voluto}."}
        if op == "counter_init":
            # [0.16.0 / B.2] 'X parte da N.' — valore iniziale di un contatore.
            return {"ok": True,
                    "text": f"{_V(str(spec['name']).strip())} "
                            f"{'partono' if _e(_V(str(spec['name']).strip())) == 'sono' else 'parte'} "
                            f"da {int(spec['value'])}."}
        if op == "clamp_decl":
            # [1.6.0 / Q1] 'X resta sempre fra A e B.' — invariante di clamp. 'min'/
            # 'max' sono operandi (un int letterale o {kind:'var'} → '[contatore]').
            return {"ok": True,
                    "text": f"{_V(str(spec['name']).strip())} resta sempre fra "
                            f"{_serializza_operando(spec['min'])} e "
                            f"{_serializza_operando(spec['max'])}."}
        if op == "countable_decl":
            # [1.6.0 / B1] 'La pozione, plurale "pozioni", è contabile.'. Il plurale
            # è DICHIARATO (il motore non lo indovina).
            return {"ok": True,
                    "text": f"{spec['name']}, plurale {_quota(str(spec['plural']).strip())}, "
                            f"è contabile."}
        if op == "stock_player":
            # [1.6.0 / B1] 'Il giocatore ha N <plurale>.' — quantità iniziale in
            # inventario. 'name' è la forma plurale ('pozioni').
            return {"ok": True,
                    "text": f"Il giocatore ha {int(spec['n'])} {str(spec['name']).strip()}."}
        if op == "stock_place":
            # [1.6.0 / B1] 'Ci sono N <plurale> in <luogo>.' — quantità iniziale in
            # una stanza o in un contenitore/supporto.
            prep = str(spec.get("prep", "in")).strip() or "in"
            luogo = spec['place']
            # [Studio 1.5] «nella scatola», non «in la scatola»: come l'autore lo dice
            # di solito, oppure con la preposizione articolata.
            stile = _FRASI_LUOGO.get(normalizza_nome(str(luogo or ""))) if prep.lower() == "in" else None
            if stile:
                dove = stile
            elif prep.lower() in ("in", "su", "a", "di", "da"):
                dove = con_preposizione(prep.lower(), str(luogo))
            else:
                dove = _prep_piu_nome(prep, luogo)
            return {"ok": True,
                    "text": f"Ci sono {int(spec['n'])} {str(spec['name']).strip()} {dove}."}
        if op == "relation_decl":
            # [1.6.0 / B3] '"si fida di" è una relazione molti a molti [ed è reciproca].'
            arieta = str(spec.get("arity", "molti-a-molti")).replace("-", " ").strip()
            if arieta not in ("uno a uno", "uno a molti", "molti a molti"):
                raise ValueError(f"Arietà non valida: {spec.get('arity')!r}.")
            coda = " ed è reciproca" if spec.get("reciprocal") else ""
            return {"ok": True,
                    "text": f"{_quota(str(spec['locution']).strip())} è una relazione {arieta}{coda}."}
        if op == "relation_fact":
            # [1.6.0 / B3] Asserzione: 'Il giocatore si fida di Saverio.'. Accetta la
            # stessa shape JSON delle conseguenze/condizioni di relazione.
            frase = _frase_relazione(spec)
            return {"ok": True, "text": frase[:1].upper() + frase[1:] + "."}
        if op == "procedure_def":
            # [1.6.0 / C1] 'Definisci "far passare la notte" come: <cons> e adesso <cons>.'
            corpo = [_serializza_conseguenza(c) for c in spec.get("consequences", [])]
            if not corpo:
                raise ValueError("Una procedura richiede almeno una conseguenza.")
            return {"ok": True,
                    "text": f"Definisci {_quota(str(spec['name']).strip())} come: "
                            + " e adesso ".join(corpo) + "."}
        if op == "state_values_comment":
            # Commento canonico per persistere l'elenco dei valori ammessi di uno
            # stato, inclusi quelli non ancora usati in nessuna regola. Il motore lo
            # IGNORA (è un commento) → semantica byte-stabile; il sidecar lo legge in
            # analizza_variabili per popolare i dropdown. Forma: '# valori di X: a, b'.
            valori = [str(v).strip() for v in (spec.get("values") or []) if str(v).strip()]
            return {"ok": True,
                    "text": f"# valori di {str(spec['name']).strip()}: {', '.join(valori)}"}
        if op == "rule":
            return {"ok": True, "text": _serializza_regola(spec)}
        if op == "event":
            return {"ok": True, "text": _serializza_evento(spec)}
        if op == "demon":
            return {"ok": True, "text": _serializza_demone(spec)}
        if op == "arrival":
            # [Studio 1.5] 'Quando il giocatore entra in X [per la prima volta] [se …]: …'
            return {"ok": True, "text": _serializza_arrivo(spec)}
        if op == "topic":
            # [Studio 1.5] 'Se chiedi a X di "…" [oppure "…"] [se …]: …'
            return {"ok": True, "text": _serializza_argomento(spec)}
        if op == "computed_state":
            # [Studio 1.5 / motore 1.5] 'X è V quando COND.' — uno stato calcolato.
            cond = spec.get("condition")
            if not cond:
                raise ValueError("Uno stato calcolato richiede una condizione.")
            return {"ok": True,
                    "text": f"{_V(str(spec['name']).strip())} {_e(_V(str(spec['name']).strip()))} "
                            f"{str(spec['value']).strip()} quando {_serializza_condizione(cond)}."}
        # --- [Studio 1.5] Presentazione e impostazioni della storia -------------
        if op == "title":
            return {"ok": True, "text": f"Il titolo è {_quota(spec.get('text', ''))}."}
        if op == "author":
            return {"ok": True, "text": f"L'autore è {_quota(spec.get('text', ''))}."}
        if op == "prologue":
            return {"ok": True, "text": f"Il prologo è {_quota(spec.get('text', ''))}."}
        if op == "ifid":
            ifid = str(spec.get("text", "")).strip().upper()
            if not re.fullmatch(r"[A-Z0-9-]{8,63}", ifid):
                raise ValueError("L'IFID ha da 8 a 63 lettere maiuscole, cifre e trattini "
                                 "(per esempio un UUID).")
            return {"ok": True, "text": f"L'IFID è {_quota(ifid)}."}
        if op == "status_line":
            return {"ok": True, "text": f"La riga di stato è {_quota(spec.get('text', ''))}."}
        if op == "message":
            chiave = " ".join(str(spec["key"]).lower().split())
            return {"ok": True,
                    "text": f"Il messaggio {_quota(chiave)} è {_quota(spec.get('text', ''))}."}
        if op == "text_def":
            nome = " ".join(str(spec["name"]).split())
            if not nome:
                raise ValueError("Dai un nome al testo: lo richiamerai con [nome].")
            return {"ok": True,
                    "text": f"Il testo {_quota(nome)} è {_quota(spec.get('text', ''))}."}
        if op == "anonymous_exits":
            return {"ok": True, "text": "Le uscite nominano solo le stanze visitate."}
        if op == "demons_end_turn":
            return {"ok": True, "text": "I demoni guardano la fine del turno."}
        if op == "free_verb":
            # 'esamina non fa passare il tempo' (il verbo va fra virgolette).
            return {"ok": True,
                    "text": f"{_quota(str(spec['word']).strip())} non fa passare il tempo."}
        # --- [Studio 1.5] Altre frasi sugli oggetti ------------------------------
        if op == "light_source":
            return {"ok": True, "text": f"{spec['name']} illumina."}
        if op == "scenery":
            art, _nuc = _scomponi_articolo(spec["name"])
            copula = "sono" if (art or "").lower() in ("i", "gli", "le") else "è"
            return {"ok": True, "text": f"{spec['name']} {copula} di scena."}
        if op == "also_in":
            frase = _frase_posizione(spec["name"], spec.get("prep") or "in", spec["place"])
            # '… è anche in …': la stessa frase di posizione, con «anche».
            return {"ok": True, "text": frase.replace(" è ", " è anche ", 1)}
        if op == "inventory_start":
            return {"ok": True, "text": f"Il giocatore ha {_m(spec['name'])}."}
        if op == "npc_holds":
            return {"ok": True, "text": f"{spec['npc']} ha {_m(spec['name'])}."}
        if op == "initial_appearance":
            art, nucleo = _scomponi_articolo(spec["name"])
            info = _PREP_DI.get(art) if art else None
            if info and nucleo:
                prep, attaccata = info
                testa = f"{prep}{nucleo}" if attaccata else f"{prep} {nucleo}"
            else:
                testa = f"di {spec['name']}"
            return {"ok": True, "text": f"Il posto {testa} è {_quota(spec.get('text', ''))}."}
        if op == "npc_decl":
            # [Fase 6b] 'X è un personaggio.' — promuove un oggetto a NPC.
            return {"ok": True, "text": f"{spec['name']} {_e(spec['name'])} un personaggio."}
        if op == "dialogue_start":
            # [Fase 6b] 'Il dialogo di X comincia con "nodo".' — nodo d'ingresso.
            return {"ok": True,
                    "text": _frase_dialogo_inizio(spec["name"], spec["node"])}
        if op == "node_line":
            # [Fase 6b] 'X al nodo "n" dice "battuta".' — battuta dell'NPC al nodo.
            # [Studio 1.5 / motore 1.0] Con 'condition' è una battuta condizionale:
            # '… dice "…" se COND.' (la prima vera vince, la base fa da ripiego).
            cond = spec.get("condition")
            coda = (" se " + _serializza_condizione(cond)) if cond else ""
            return {"ok": True,
                    "text": f"{spec['speaker']} al nodo {_quota(spec['node'])} "
                            f"dice {_quota(spec.get('line', ''))}{coda}."}
        if op == "dialogue_option":
            # [Fase 6b] 'Al nodo "n" l'opzione "t" [se …] conduce/chiude […].'
            return {"ok": True, "text": _serializza_opzione(spec)}
        return {"ok": False, "error": f"Operazione di serializzazione sconosciuta: {op!r}."}
    except KeyError as e:
        return {"ok": False, "error": f"Campo mancante per l'op {spec.get('op')!r}: {e}."}
    except ValueError as e:
        return {"ok": False, "error": str(e)}


# ==============================================================================
# STUDIO 1.1 — STORIE A PIÙ FILE, RIORDINO DI TUTTA LA STORIA, RINOMINA ED ELIMINA
# ------------------------------------------------------------------------------
# Quattro strumenti per l'editor visuale, tutti additivi (il nucleo non cambia):
#   - sorgenti_vive: per la durata di una chiamata, i file elencati si leggono dal
#     buffer dell'editor invece che dal disco. Così una storia a più file si
#     compila e si legge con TUTTE le modifiche non ancora salvate;
#   - riordina_storia: il riordino canonico di ogni file della storia (Includi
#     compresi), ciascuno nel proprio file;
#   - rinomina_entita: cambia il nome di una stanza o di un oggetto in tutte le
#     frasi che lo citano, leggendo i token del parser (mai il testo delle
#     descrizioni), e controlla che la storia compili ancora;
#   - riferimenti_entita: l'elenco delle frasi che citano un'entità, per sapere
#     che cosa porterebbe via un'eliminazione.
# ==============================================================================

import builtins
import contextlib
import io
import os
import sys

from compilatore import PAROLE_RISERVATE
from favella_utils import normalizza_tipografia


def _chiave_percorso(percorso):
    return os.path.normcase(os.path.abspath(percorso))


@contextlib.contextmanager
def sorgenti_vive(sorgenti):
    """Per la durata del blocco, la lettura dei file indicati ({percorso: testo})
    dà il testo dato invece di quello su disco. Vale per il compilatore (gli
    'Includi'), per questo modulo e per l'esportazione. Annidabile: il livello
    interno vince su quello esterno. Senza sorgenti non fa nulla."""
    if not sorgenti:
        yield
        return
    vive = {_chiave_percorso(p): t for p, t in sorgenti.items() if isinstance(t, str)}
    moduli = [m for m in (sys.modules.get("compilatore"), sys.modules.get(__name__),
                          sys.modules.get("esportazione")) if m is not None]
    salvati = []

    def _fabbrica(precedente):
        def _apri(file, mode="r", *args, **kwargs):
            if (isinstance(file, (str, os.PathLike)) and "r" in mode
                    and not any(c in mode for c in "wax+b")):
                testo = vive.get(_chiave_percorso(os.fspath(file)))
                if testo is not None:
                    return io.StringIO(testo)
            return precedente(file, mode, *args, **kwargs)
        return _apri

    for m in moduli:
        c_era = "open" in m.__dict__
        precedente = m.__dict__.get("open", builtins.open)
        salvati.append((m, c_era, precedente))
        m.open = _fabbrica(precedente)
    try:
        yield
    finally:
        for m, c_era, precedente in reversed(salvati):
            if c_era:
                m.open = precedente
            else:
                try:
                    del m.open
                except AttributeError:
                    pass


def _analizza_storia(percorso_radice, sorgente=None):
    """(mondo, albero, mappa_righe) della storia intera: il Mondo compilato più
    l'albero del parser con le posizioni, e la mappa riga-espansa → (file, riga).
    None se la storia non compila. [Studio 1.5] Dal contesto in cache: il Mondo è
    condiviso, va solo letto."""
    ctx = _contesto(percorso_radice, sorgente)
    if ctx.mondo is None or ctx.albero is None:
        return None
    return ctx.mondo, ctx.albero, ctx.mappa


def _dentro_la_cartella(percorso, radice):
    """True se 'percorso' sta nella cartella del file radice (o sotto): solo quei
    file sono della storia; la libreria standard no."""
    base = os.path.normcase(os.path.dirname(os.path.abspath(radice)))
    p = os.path.normcase(os.path.abspath(percorso))
    return p == base or p.startswith(base + os.sep)


def _leggi_file(percorso, radice, sorgente_radice):
    """Il testo di un file della storia: il buffer per la radice (se dato), il
    disco (o una sorgente viva) per gli altri. Fine riga normalizzati a LF."""
    if sorgente_radice is not None and _chiave_percorso(percorso) == _chiave_percorso(radice):
        return sorgente_radice.replace("\r\n", "\n")
    with open(percorso, encoding="utf-8") as f:
        return f.read().replace("\r\n", "\n")


def _frasi_di_primo_livello(albero, mappa, percorso_radice):
    """Le frasi di primo livello dell'albero, ognuna col file e la riga in cui sta
    davvero (la mappa le riporta dal testo unito ai singoli file). Solo i file
    della cartella della storia: la libreria standard resta fuori."""
    frasi = []
    for nodo in albero.children:
        if not isinstance(nodo, Tree):
            continue
        meta = getattr(nodo, "meta", None)
        riga = getattr(meta, "line", None) if meta else None
        if riga is None or not (1 <= riga <= len(mappa)):
            continue
        fine = getattr(meta, "end_line", riga) or riga
        f_o, r_o = mappa[riga - 1]
        _f2, r_fine = mappa[min(max(fine, 1), len(mappa)) - 1]
        if not _dentro_la_cartella(f_o, percorso_radice):
            continue
        frasi.append({"nodo": nodo, "file": f_o, "start": int(r_o), "end": int(r_fine),
                      "col": getattr(meta, "column", None), "endCol": getattr(meta, "end_column", None)})
    return frasi


def riordina_storia(percorso_radice, sorgente=None):
    """[Studio 1.1] Riordino canonico di TUTTI i file di una storia, ciascuno nel
    suo file: dove prima c'era solo il file singolo, ora anche le storie con
    'Includi'. Ritorna {ok, files:[{path, text, changed}], reason}: 'files' elenca
    ogni file della storia con il testo riordinato; 'changed' dice se è diverso da
    com'era. Non scrive niente: il chiamante decide che farne."""
    analizzata = _analizza_storia(percorso_radice, sorgente)
    if analizzata is None:
        return {"ok": False, "files": [],
                "reason": "Correggi gli errori della storia prima di riordinare."}
    mondo, albero, mappa = analizzata

    per_file = {}
    for f in _frasi_di_primo_livello(albero, mappa, percorso_radice):
        per_file.setdefault(f["file"], []).append({
            "start": f["start"], "end": f["end"],
            "cls": _autoformat_classifica(f["nodo"].data, _tokens_per_tipo(f["nodo"]), mondo)})

    # Il file radice c'è sempre, anche se contiene solo degli Includi.
    per_file.setdefault(percorso_radice, [])
    files = []
    for percorso, frasi in per_file.items():
        try:
            originale = _leggi_file(percorso, percorso_radice, sorgente)
        except OSError as e:
            return {"ok": False, "files": [],
                    "reason": f"Impossibile leggere «{os.path.basename(percorso)}»: {e}"}
        if frasi or any(_RE_RIGA_INCLUDI.match(r) for r in originale.split("\n")):
            nuovo = _riordina_righe(originale.split("\n"), frasi,
                                    lambda riga: _classifica_commento(riga, mondo))
        else:
            nuovo = originale   # solo commenti: non c'è niente da riordinare
        files.append({"path": percorso, "text": nuovo,
                      "changed": nuovo.rstrip("\n") != originale.rstrip("\n")})
    return {"ok": True, "files": files, "reason": None}


# --- Rinomina ------------------------------------------------------------------

# Preposizione semplice + articolo → preposizione articolata, e il suo inverso.
_PREP_ARTICOLATE = {
    "di": {"il": "del", "lo": "dello", "la": "della", "l'": "dell'",
           "i": "dei", "gli": "degli", "le": "delle"},
    "a":  {"il": "al", "lo": "allo", "la": "alla", "l'": "all'",
           "i": "ai", "gli": "agli", "le": "alle"},
    "da": {"il": "dal", "lo": "dallo", "la": "dalla", "l'": "dall'",
           "i": "dai", "gli": "dagli", "le": "dalle"},
    "in": {"il": "nel", "lo": "nello", "la": "nella", "l'": "nell'",
           "i": "nei", "gli": "negli", "le": "nelle"},
    "su": {"il": "sul", "lo": "sullo", "la": "sulla", "l'": "sull'",
           "i": "sui", "gli": "sugli", "le": "sulle"},
}
_PREP_ART_INVERSA = {forma: (base, art)
                     for base, tab in _PREP_ARTICOLATE.items() for art, forma in tab.items()}
# Dall'articolo indeterminativo al determinativo che gli corrisponde.
_ART_DETERMINATIVO = {"un'": "l'", "un": "il", "uno": "lo", "una": "la"}
_RE_PREP_ARTICOLATA = re.compile(
    r"(?<![\wÀ-ÿ'])(" + "|".join(re.escape(p) for p in
                                  sorted(_PREP_ART_INVERSA, key=len, reverse=True)) + r")\s*$",
    re.IGNORECASE)
_RE_NOME_VALIDO = re.compile(r"^[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9' \-]*$")


def _maiuscola(testo, si):
    if not testo:
        return testo
    return (testo[:1].upper() if si else testo[:1].lower()) + testo[1:]


def _trova_entita(mondo, nome):
    """(id, 'stanza'|'oggetto', nome visualizzato) dell'entità indicata (per id o
    per nome con l'articolo), oppure None."""
    vid = normalizza_nome(nome)
    if vid in mondo.stanze:
        return vid, "stanza", mondo.stanze[vid].nome_visualizzato
    if vid in mondo.oggetti:
        return vid, "oggetto", mondo.oggetti[vid].nome_visualizzato
    return None


def _no_rinomina(motivo):
    return {"ok": False, "files": [], "replaced": 0, "mentions": [], "reason": motivo}


def rinomina_entita(percorso_radice, sorgente, nome, nuovo_nome):
    """[Studio 1.1] Cambia il nome di una stanza o di un oggetto in ogni frase che
    lo cita. Lavora sui TOKEN del parser, quindi non tocca mai il testo delle
    descrizioni o delle risposte (se vi compare il vecchio nome, lo dice a parte in
    'mentions'). Se il nuovo articolo è di un altro genere, adatta le preposizioni
    che lo precedono («nella cucina» → «nel tinello»). Prima di restituire il
    risultato ricompila la storia: se non compila più, non cambia niente.

    Ritorna {ok, files:[{path, text}], replaced, mentions:[{file, line, text}],
    reason}: 'files' elenca solo i file modificati, col testo intero."""
    nuovo_nome = (nuovo_nome or "").strip()
    analizzata = _analizza_storia(percorso_radice, sorgente)
    if analizzata is None:
        return _no_rinomina("Correggi gli errori della storia prima di rinominare.")
    mondo, albero, mappa = analizzata
    trovata = _trova_entita(mondo, nome)
    if trovata is None:
        return _no_rinomina(f"Non trovo «{nome}» nella storia.")
    vid, _tipo, visualizzato = trovata

    art_n, nuc_n = _scomponi_articolo(nuovo_nome)
    nuovo_id = normalizza_nome(nuovo_nome)
    if not nuovo_nome or not nuc_n or not _RE_NOME_VALIDO.match(nuovo_nome):
        return _no_rinomina("Il nome può avere lettere, numeri, spazi, apostrofi e trattini.")
    if nuovo_nome.strip().lower() == visualizzato.strip().lower():
        return {"ok": True, "files": [], "replaced": 0, "mentions": [], "reason": None}
    occupati = (set(mondo.stanze) | set(mondo.oggetti) | set(mondo.variabili)
                | set(getattr(mondo, "contatori", {}) or {}))
    if nuovo_id != vid and nuovo_id in occupati:
        return _no_rinomina(f"Esiste già qualcosa che si chiama «{nuovo_id}».")
    if nuovo_id != vid and nuovo_id in PAROLE_RISERVATE:
        return _no_rinomina(f"«{nuovo_id}» è una parola riservata del linguaggio.")
    _art_v, nuc_v = _scomponi_articolo(visualizzato)

    # Ogni token ENTITA che indica questa entità, con la sua posizione vera.
    citazioni = {}   # (file, riga) -> [(colonna0, fine0, grezzo)]
    for tok in albero.scan_values(lambda v: isinstance(v, Token) and v.type == "ENTITA"):
        if normalizza_nome(str(tok)) != vid:
            continue
        if not (1 <= tok.line <= len(mappa)):
            continue
        f_o, r_o = mappa[tok.line - 1]
        if not _dentro_la_cartella(f_o, percorso_radice):
            continue
        citazioni.setdefault((f_o, r_o), []).append((tok.column - 1, tok.end_column - 1, str(tok)))

    testi = {}   # file -> [righe]
    modificati = set()
    sostituiti = 0
    for (f_o, r_o), lista in citazioni.items():
        if f_o not in testi:
            try:
                testi[f_o] = _leggi_file(f_o, percorso_radice, sorgente).split("\n")
            except OSError as e:
                return _no_rinomina(f"Impossibile leggere «{os.path.basename(f_o)}»: {e}")
        righe = testi[f_o]
        riga = righe[r_o - 1]
        if len(normalizza_tipografia(riga)) != len(riga):
            riga = normalizza_tipografia(riga)   # le virgolette curve diventano dritte
        for col, fine, grezzo in sorted(lista, reverse=True):
            if riga[col:fine] != grezzo:
                col = riga.find(grezzo)
                fine = col + len(grezzo)
                if col < 0:
                    return _no_rinomina(f"Non ritrovo «{grezzo}» a riga {r_o} di "
                                        f"{os.path.basename(f_o)}: rinomina dal testo.")
            art_t, _nuc_t = _scomponi_articolo(grezzo)
            sostituzione = None
            inizio = col
            if art_t is None:
                nucleo = nuc_n
                if grezzo[:1].isupper() and not nuc_v[:1].isupper():
                    nucleo = _maiuscola(nuc_n, True)
                m = _RE_PREP_ARTICOLATA.search(riga[:col])
                if m:
                    base, art_p = _PREP_ART_INVERSA[m.group(1).lower()]
                    art_det = _ART_DETERMINATIVO.get(art_n, art_n) if art_n else None
                    if art_det != art_p:
                        prep = _PREP_ARTICOLATE[base][art_det] if art_det else base
                        prep = _maiuscola(prep, m.group(1)[:1].isupper())
                        sostituzione = prep + ("" if prep.endswith("'") else " ") + nucleo
                        inizio = m.start(1)
                if sostituzione is None:
                    sostituzione = nucleo
            elif art_n:
                articolo = _maiuscola(art_n, grezzo[:1].isupper())
                sostituzione = articolo + ("" if articolo.endswith("'") else " ") + nuc_n
            else:
                sostituzione = _maiuscola(nuc_n, grezzo[:1].isupper())
            riga = riga[:inizio] + sostituzione + riga[fine:]
            sostituiti += 1
        righe[r_o - 1] = riga
        modificati.add(f_o)

    nuovi = {f: "\n".join(testi[f]) for f in modificati}
    # La storia deve compilare ancora, e con le stesse entità.
    root_nuovo = nuovi.get(percorso_radice, sorgente)
    with sorgenti_vive({f: t for f, t in nuovi.items() if f != percorso_radice}):
        verifica = analizza_file_strutturato(percorso_radice, sorgente=root_nuovo)
        dopo = compila_mondo(percorso_radice, root_nuovo) if verifica.get("ok") else None
    if (dopo is None or nuovo_id not in (set(dopo.stanze) | set(dopo.oggetti))
            or len(dopo.stanze) != len(mondo.stanze) or len(dopo.oggetti) != len(mondo.oggetti)):
        errori = verifica.get("errors") or []
        motivo = errori[0].get("message") if errori else "la storia non compilerebbe più"
        return _no_rinomina(f"Non rinomino: {motivo}")

    # Il vecchio nome può restare dentro i testi (descrizioni, risposte): non si
    # tocca, ma si segnala dove.
    menzioni = []
    if nuc_v:
        rx = re.compile(r"(?<![\wÀ-ÿ])" + re.escape(nuc_v) + r"(?![\wÀ-ÿ])", re.IGNORECASE)
        rx_testo = re.compile(r'"((?:\\.|[^"\\])*)"')
        for f in sorted({percorso_radice} | modificati | {f for f, _ in citazioni}):
            if not _dentro_la_cartella(f, percorso_radice) or len(menzioni) >= 20:
                continue
            if f in nuovi:
                righe_f = nuovi[f].split("\n")
            else:
                try:
                    righe_f = _leggi_file(f, percorso_radice, sorgente).split("\n")
                except OSError:
                    continue
            for n, r in enumerate(righe_f, 1):
                if any(rx.search(t) for t in rx_testo.findall(r)):
                    menzioni.append({"file": f, "line": n, "text": r.strip()[:120]})
                    if len(menzioni) >= 20:
                        break
    return {"ok": True, "replaced": sostituiti, "mentions": menzioni, "reason": None,
            "files": [{"path": f, "text": t} for f, t in nuovi.items()]}


# --- Riferimenti (per l'eliminazione) --------------------------------------------

_CATEGORIE_FRASE = {
    "def_stanza": "definizione", "def_oggetto": "definizione", "def_contenitore": "definizione",
    "def_supporto": "definizione", "def_personaggio": "definizione",
    "def_descrizione": "descrizione", "def_posto": "descrizione",
    "def_posizione": "posizione", "def_anche_in": "posizione", "def_di_scena": "posizione",
    "def_connessione": "uscita", "def_giocatore": "partenza",
    "def_giocatore_inventario": "inventario", "def_png_ha": "inventario",
    "def_proprieta": "proprietà", "def_alias": "sinonimo", "def_capacita_oggetto": "proprietà",
    "def_illumina": "proprietà",
    "def_regola": "regola", "evento_al": "regola", "evento_ogni": "regola",
    "demone_ogni": "regola", "demone_quando": "regola", "demone_dopo": "regola",
    "def_dialogo_inizio": "dialogo", "def_battuta": "dialogo", "def_opzione": "dialogo",
    "def_argomento": "dialogo",
}


def _span_frase(f):
    """Lo span di una frase di primo livello, con le colonne se ci sono."""
    span = {"file": f["file"], "line": f["start"], "endLine": f["end"]}
    if isinstance(f.get("col"), int) and isinstance(f.get("endCol"), int):
        span["col"] = f["col"]
        span["endCol"] = f["endCol"]
    return span


def riferimenti_entita(percorso_radice, sorgente, nome):
    """[Studio 1.1] Tutte le frasi (di primo livello) che citano una stanza o un
    oggetto, ciascuna con la categoria, l'anteprima e lo span: è ciò che porterebbe
    via un'eliminazione. Per un personaggio include anche le risposte dei nodi in
    cui parla. Ritorna {ok, id, kind, name, items:[{category, preview, span}], reason}."""
    analizzata = _analizza_storia(percorso_radice, sorgente)
    if analizzata is None:
        return {"ok": False, "items": [],
                "reason": "Correggi gli errori della storia prima di eliminare."}
    mondo, albero, mappa = analizzata
    trovata = _trova_entita(mondo, nome)
    if trovata is None:
        return {"ok": False, "items": [], "reason": f"Non trovo «{nome}» nella storia."}
    vid, tipo, visualizzato = trovata

    frasi = []
    for f in _frasi_di_primo_livello(albero, mappa, percorso_radice):
        tok = _tokens_per_tipo(f["nodo"])
        frasi.append({"data": f["nodo"].data, "tok": tok,
                      "ids": {normalizza_nome(str(t)) for t in tok.get("ENTITA", [])},
                      "span": _span_frase(f)})

    scelte = [f for f in frasi if vid in f["ids"]]
    # Un personaggio: anche le risposte dei nodi in cui parla.
    nodi_suoi = set()
    for f in scelte:
        if f["data"] == "def_battuta":
            quotati = f["tok"].get("TESTO_QUOTATO", [])
            ents = f["tok"].get("ENTITA", [])
            if quotati and ents and normalizza_nome(str(ents[0])) == vid:
                nodi_suoi.add(_spoglia_quotato(str(quotati[0])))
    if nodi_suoi:
        presenti = {(f["span"]["file"], f["span"]["line"]) for f in scelte}
        for f in frasi:
            if f["data"] != "def_opzione" or (f["span"]["file"], f["span"]["line"]) in presenti:
                continue
            quotati = f["tok"].get("TESTO_QUOTATO", [])
            if quotati and _spoglia_quotato(str(quotati[0])) in nodi_suoi:
                scelte.append(f)

    cache = {}
    voci = []
    for f in sorted(scelte, key=lambda x: (x["span"]["file"], x["span"]["line"])):
        sp = f["span"]
        if sp["file"] not in cache:
            try:
                cache[sp["file"]] = _leggi_file(sp["file"], percorso_radice, sorgente).split("\n")
            except OSError:
                cache[sp["file"]] = []
        righe = cache[sp["file"]]
        anteprima = righe[sp["line"] - 1].strip() if 0 < sp["line"] <= len(righe) else ""
        voci.append({"category": _CATEGORIE_FRASE.get(f["data"], "altro"),
                     "preview": anteprima[:140], "span": sp})
    return {"ok": True, "id": vid, "kind": tipo, "name": visualizzato,
            "items": voci, "reason": None}
