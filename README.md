# Portafoglio per Android

App Android (telefono, tablet e pieghevole) collegata a
[Portafoglio per PC](https://github.com/Dark99p/portafoglio-pc), l'app locale per gestire le
spese. Sul telefono mostra conti, movimenti, categorie e report ricevuti dal PC.

## Stack

- React + TypeScript + Vite, impacchettata per Android con **Capacitor**
- Codice nativo Java per lo sblocco con impronta e l'accesso alle cartelle
- Architettura a porte e adattatori: `src/dominio` (regole), `src/porte` (interfacce),
  `src/adattatori` (implementazioni reali e finte per i test), `src/casi-uso`, `src/schermate`
- Dati cifrati sul dispositivo (Argon2 tramite `hash-wasm`, Web Crypto)
- Layout adattivo per telefono, tablet e pieghevole (`src/disposizione`), grafica in `DESIGN.md`
- Test con Vitest accanto a ogni modulo (`*.test.ts`, `*.test.tsx`)

Il codice è pubblicato senza dati di prova: la modalità di prova parte vuota e i test che ne hanno
bisogno sono elencati in `vite.config.ts` e vengono saltati.
