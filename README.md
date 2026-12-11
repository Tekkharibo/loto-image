# Loto images

### 👉 [Ouvrir l'application : tekkharibo.github.io/loto-image](https://tekkharibo.github.io/loto-image/)

Loto en images pour la classe : cartons à imprimer, cartons sur tablette, écran TBI et tirage par l'enseignant.
100 % statique, hébergé sur GitHub Pages, sans compte ni serveur : **toute la partie tient dans le lien**.

## Utilisation

1. **Réglages** : choisir un thème (saisons, fêtes, animaux…), la forme des cartons (3 × 3, 4 × 4, 5 × 5, ou une grille
   « à trous » comme un vrai loto : 2 × 5 avec 7 dessins, 3 × 9 avec 15 dessins…), le nombre de cartons, la règle
   (une ligne, une colonne, une diagonale, carton plein), les **images** (dessins emoji ou vraies photos), le mot sous
   le dessin, le noir et blanc.
   Le **code de la partie** fixe les cartons : même code, mêmes cartons, sur papier comme sur tablette.
2. **Imprimer** : « 📄 Cartons (PDF) » (1, 2 ou 4 cartons par page A4) et « ✂️ Dessins à découper » pour un tirage
   dans un sac.
3. **🧑‍🏫 Mode enseignant** : « Tirer » sort un dessin au hasard (annoncé à voix haute), « Annuler », « Recommencer ».
   Un clic sur un dessin le sort ou le rentre à la main (tirage dans un sac). « Vérifier un carton » : quand un élève
   crie « Loto ! », taper son numéro de carton → gagnant ou non, dessins manquants.
4. **📽️ Écran TBI** : le dessin tiré en très grand et les dessins déjà sortis. Seul au tableau, on tire depuis cet
   écran (bouton, ← →, espace, télécommande). Ouvert depuis le mode enseignant, les deux fenêtres restent
   synchronisées (deux écrans branchés sur le même ordinateur).
5. **📱 Tablettes** : afficher le QR code, chaque élève le scanne puis touche un dessin pour poser un jeton.
   Les jetons restent sur la tablette. Réglages (section « Tablettes ») :
   - **Carton de l'élève** : l'élève choisit son numéro (ou touche « 🎲 Au hasard »), ou chaque tablette reçoit un
     carton au hasard qu'elle garde pour la partie (deux tablettes peuvent alors tomber sur le même carton) ;
   - **Afficher « Loto ! »** : la tablette signale quand les jetons remplissent la règle (indicatif : l'enseignant
     vérifie, l'élève a pu se tromper). À décocher pour les plus grands.

### Le lien

`?vue=` choisit le mode (`enseignant`, `tbi`, `tablette`, rien = réglages) ; le fragment `#…` porte la partie en clair :

```
?vue=tablette#theme=noel&grille=2x5&dessins=7&cartons=30&code=K3F9&mots=1&nb=0&images=emoji&regle=ligne&victoire=1&tablette=choix&carton=12
```

`carton` (tablette) et `tirage` (dessins déjà sortis, un caractère base 36 par dessin) s'ajoutent selon le mode.
Rien n'est envoyé à un serveur ; un lien abîmé est réparé avec les valeurs par défaut.

## Développement

Modules ES sans étape de build : servir en HTTP (`npm run serve`), pas en `file://`.

```sh
npm install
npx playwright install chromium webkit
npm test            # tests unitaires (Vitest) : cartons, règles, lien, tirage
npm run test:e2e    # tests navigateur (Playwright : Chromium + WebKit) : les quatre modes, PDF, synchronisation TBI
npm run serve       # http://localhost:8080
```

Au déploiement (push sur `main`), `tools/build-site.sh` ne publie que les fichiers servis et ajoute `?v=<commit>` à leurs
adresses (CSS, modules) pour éviter les mélanges de cache.

Vocabulaire : [CONTEXT.md](CONTEXT.md).

## Ressources

- `emoji/` : dessins [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) de Microsoft (MIT, `emoji/LICENSE.txt`),
  `flat/` en couleur, `hc/` (High Contrast) en noir et blanc. Après avoir modifié `src/data/themes.js` :
  `node tools/copy-fluent-emoji.js /chemin/vers/fluentui-emoji`.
- `photos/` : photos libres de [Wikimedia Commons](https://commons.wikimedia.org) (domaine public, CC0, CC BY,
  CC BY-SA), 400 × 400 px, `couleur/` et `nb/`. Auteur, licence et source de chacune : `src/data/photos.js`, affichés
  dans les réglages (« 📷 Crédits des photos »). Sans photo, l'emoji remplace. Choix et téléchargement :
  `tools/search-photos.mjs`, `tools/fetch-photos.mjs`.
- `fonts/` : Andika (SIL OFL, `fonts/OFL.txt`), WOFF2 pour l'écran, TTF pour le PDF.
- `vendor/` : jsPDF, svg2pdf.js et qrcode-generator (MIT, `vendor/LICENSES.txt`).

## Licence

[MIT](LICENSE) © 2026 Amaury Beauné (Tekkharibo). La police reste sous SIL OFL, les Fluent Emoji sous leur licence MIT,
chaque photo sous sa licence (voir `src/data/photos.js`).
