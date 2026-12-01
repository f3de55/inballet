# InBallet Icons

Set vettoriale originale per InBallet: 127 disegni, con simboli specifici per danza e benessere.

Una famiglia regular su griglia 24 × 24: contorni da 1,8 unità, terminali e raccordi arrotondati. Frecce, chiusure, menu e altri simboli semplici sono monocolore. Tutte le altre icone sono duotone, con accenti azzurri su parti significative del soggetto.

## Sul sito

`inballet.mjs` contiene i disegni e gli alias. Ogni disegno ha due livelli, `outline` e `accent`. `npm run icons` verifica tutti gli usi, anche quelli dinamici nei dati, e genera CSS con due maschere SVG sovrapposte e lo sprite pubblico `assets/icons/inballet.svg`. La build si interrompe se manca un disegno.

I nomi `fas`, `far`, `fab` e `fa-*` restano compatibili con i componenti esistenti, senza Font Awesome né un font di icone. Il contorno eredita il colore del testo e l'eventuale accento usa `--icona-secondario`. Il duotone resta attivo anche dentro link, pulsanti e riepiloghi interattivi. Solo i simboli semplici di navigazione e controllo (frecce, hamburger, chiusura, spunta singola, più, meno, pallino e maniglia) mantengono il disegno monocolore. Nelle recensioni le stelle non assegnate mostrano solo il contorno.

```html
<i class="fas fa-arrow-right" aria-hidden="true"></i>

<svg width="24" height="24" aria-hidden="true">
  <use href="/assets/icons/inballet.svg#arrow-right"></use>
</svg>
```

Per nuovi usi, preferire SVG inline o sprite. Le icone decorative sono nascoste agli screen reader; il nome accessibile è sul pulsante o sul link. Mantenere un'area interattiva di almeno 44 × 44 px, indipendente dalle dimensioni del disegno. Usare i token di colore e dimensione del sito.

Le icone che introducono un blocco di contenuto usano `--icona-editoriale` (48 px), anche su mobile. Le righe e le competenze con supporto grafico usano `--icona-editoriale-compatta` (36 px). I simboli dentro link e recapiti usano `--icona-in-testo` (minimo 24 px), le frecce dei pulsanti testuali `--icona-link` (20 px), quelli secondari `--icona-mini` (20 px), i comandi `--icona-comando` (24 px) e il menu `--icona-menu` (28 px). Il piccolo indicatore di stato usa `--icona-stato` (14 px). La griglia di disegno da 24 unità non determina la dimensione visualizzata. Per il team building usare `users`, per le scuole `school`, per la formazione `chalkboard-user`.

## Pacchetto SVG

Le singole icone sono scalabili e modificabili in un editor vettoriale. `svg(nome, { layer: 'outline' })` e `svg(nome, { layer: 'accent' })` esportano i livelli separati; `svg(nome, { layer: 'monochrome' })` esporta il simbolo completo a un colore. Per le icone dichiarate `monochrome` l'accento separato è trasparente e il disegno predefinito è già monocolore. I simboli social e di pagamento restano riconoscibili; i rispettivi marchi appartengono ai loro titolari. Il set è realizzato per il progetto InBallet.

Ogni CTA a bottone contiene un'icona prima del testo: `ballet-shoes` per i corsi, `compass` per la scelta del percorso, `comments` per i contatti, `hand-holding-heart` per il sostegno, `calendar-days` per le prenotazioni e `paypal` per le donazioni. Le icone sono decorative e il testo resta il nome accessibile dell'azione.

I comandi restano compatti: chiusura 18 px, menu 28 px, altri comandi 24 px; l’area cliccabile resta indipendente dal simbolo. `phone` raffigura uno smartphone essenziale; `paypal` una sola P inclinata. `warm-up` e `krump` indicano movimenti del corpo, senza simboli clinici o fiamme.

## Marchio Facebook

Il simbolo `facebook` usa il disegno riconoscibile `facebook-f` di Font Awesome Free 7.3.1, © 2026 Fonticons, Inc., [licenza CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Sorgente originale](https://github.com/FortAwesome/Font-Awesome/blob/7.x/svgs/brands/facebook-f.svg). Il tracciato principale è invariato; sono adattati scala e posizione nella griglia 24 × 24 e viene aggiunto un leggero accento di sfondo duotone. Il marchio resta del rispettivo titolare. Non viene caricato il font né la libreria Font Awesome.
