// Tipos para o verificador do TypeScript (tsc) conferir o jogo, que é JavaScript.
// Só descreve o que vem de fora do código do jogo: a página (template.html), o Firebase e o navegador.

// tudo o que o jogo pendura em window (window.__game, window.__net, window.WORLD...) fica livre
interface Window { [k: string]: any }

// template.html: cache no IndexedDB
declare function mdcIDB(mode: IDBTransactionMode, fn: (st: IDBObjectStore) => IDBRequest | void): Promise<any>;

// Firebase (SDK "compat" carregado pela página só no modo online)
declare const firebase: any;

// navegadores antigos (Safari)
interface Window { webkitAudioContext?: typeof AudioContext }

// os elementos da página são usados direto (value, disabled, dataset...): o verificador não cobra o tipo exato de cada um
interface Document {
  getElementById(id: string): any;
  querySelector(sel: string): any;
  querySelectorAll(sel: string): any;
}
interface Element { [k: string]: any }
declare const __M3DV__: Record<string, string>;   // build.py troca pelo hash de cada personagens/*3d.bin
