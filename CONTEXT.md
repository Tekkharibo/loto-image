# Loto images

Loto en images pour la classe : l'enseignant tire des dessins, les élèves les cherchent sur leur carton.

Termes métier en français ; identifiant de code anglais entre parenthèses.

## Language

**Partie** (`game`):
Ensemble des réglages qui déterminent les cartons et la règle : thème, grille, dessins par carton, nombre de cartons,
code, mots, noir et blanc, règle. Elle tient entière dans le lien.
_Avoid_: lot, session

**Code de la partie** (`code`):
Quelques lettres et chiffres qui fixent le hasard des cartons : même partie et même code, mêmes cartons partout.
_Avoid_: seed, graine

**Thème** (`theme`):
Ensemble de 30 à 36 dessins avec leur mot, et ses couleurs.
_Avoid_: univers, catégorie

**Dessin** (`picture`):
Image d'un thème avec son mot : emoji Fluent, ou photo libre selon le **style** (`style`, `images=emoji|photo`).
_Avoid_: icône, image, emoji

**Carton** (`card`):
Grille lignes × colonnes numérotée ; certaines cases portent un dessin, les autres restent vides.
_Avoid_: grille, planche, ticket

**Case vide** (`blank`):
Case d'un carton sans dessin, teintée comme sur un loto traditionnel ; elle ne compte jamais.
_Avoid_: trou

**Tirage** (`drawn`):
Liste ordonnée des dessins sortis pendant la partie.
_Avoid_: historique

**Jeton** (`mark`):
Marque posée par l'élève sur un dessin de son carton (tablette) ; libre, l'élève peut se tromper.
_Avoid_: coche, pion

**Règle** (`rule`):
Ce qu'il faut compléter pour gagner : une ligne, une colonne, une diagonale (grille carrée) ou le carton plein.
_Avoid_: condition de victoire

**Alignement** (`alignment`):
Ligne, colonne ou diagonale d'un carton ; complet quand tous ses dessins sont sortis (au moins un dessin).

### Modes (`?vue=`)

**Réglages** : choisir la partie, imprimer, ouvrir les autres modes.
**Mode enseignant** (`enseignant`) : tirer, sortir un dessin à la main, vérifier un carton.
**Écran TBI** (`tbi`) : afficher le tirage en grand, synchronisé avec le mode enseignant.
**Tablette** (`tablette`) : le carton d'un élève, où il pose ses jetons.
