// Configurazione di Monaco per un'app desktop OFFLINE: nessuna CDN. Bundliamo
// l'istanza locale di monaco-editor e i suoi web worker via Vite (?worker).
//
// Importiamo SOLO l'API core dell'editor (editor.api), NON il pacchetto completo
// `monaco-editor`: quest'ultimo registra decine di linguaggi (php, sql, ruby…) e
// i worker TS/CSS/HTML/JSON che non ci servono — FAVELLA è l'unico linguaggio e
// lo registriamo a runtime. Così il bundle resta snello.
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
// [Studio 1.5] Le poche funzioni dell'editor completo che servono davvero, e che
// editor.api da solo non porta:
//  - Ctrl+M: Tab sposta il fuoco invece di rientrare il testo (senza, chi usa solo la
//    tastiera restava chiuso dentro l'editor);
//  - F8 / Maiusc+F8: il problema successivo / precedente, con il messaggio intero;
//  - il riquadro che mostra il messaggio di un problema sotto il puntatore;
//  - i suggerimenti di completamento (verbi, parole riservate);
//  - Ctrl+F / Ctrl+H: cerca e sostituisci nel testo.
import 'monaco-editor/esm/vs/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js'
import 'monaco-editor/esm/vs/editor/contrib/gotoError/browser/gotoError.js'
import 'monaco-editor/esm/vs/editor/contrib/hover/browser/hoverContribution.js'
import 'monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js'
import 'monaco-editor/esm/vs/editor/contrib/find/browser/findController.js'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import { loader } from '@monaco-editor/react'

// FAVELLA non usa i linguaggi TS/JSON/HTML/CSS: basta il worker base dell'editor.
self.MonacoEnvironment = {
  getWorker(): Worker {
    return new EditorWorker()
  }
}

// Forza @monaco-editor/react a usare la nostra copia bundlata (no download CDN).
loader.config({ monaco })

export { monaco }
