# Skylense Studio — Créateur d'affiches cartographiques haute définition

**Skylense Studio** est une application web **100 % client-side** (sans backend ni inscription) permettant de transformer n'importe quel lieu au monde — ou un tracé GPS **Strava / GPX** — en affiche cartographique haute définition jusqu'à **50 Mégapixels** (PNG, SVG vectoriel pur, PDF).

Tous les calculs (décodage altimétrique, vectorisation, rendu GPU WebGL2, assemblage tuilé et export) s'exécutent localement dans votre navigateur.

---

## Fonctionnalités principales

### 1. Cinq modes de rendu cartographique
- **Topo (Courbes de niveau)** :
  - Télécharge les données altimétriques MNT (Terrain-RGB / Terrarium) et exécute l'algorithme des **Marching Squares** avec interpolation linéaire sub-cellulaire.
  - Assemblage en polylignes continues, filtrage anti-bruit, lissage progressif (**Laplacien + Chaikin**, niveaux `0` à `6`), pas d'élévation réglable (`10 m` à `500 m`) et fréquence des courbes maîtresses configurable.
- **Routes & Fleuves (MVT Vectoriel)** :
  - Décodage en JavaScript pur des tuiles vectorielles **OpenFreeMap / OpenMapTiles** (`.pbf`) : mers, lacs, cours d'eau, autoroutes, axes principaux et maillage de rues locales, avec filtre de densité.
- **Relief Ombré 3D (WebGL2 GPU)** :
  - Pipeline 2D accéléré GPU (`relief-renderer.js`) prenant la heightmap `Float32` (`R32F`) en entrée :
    - Interpolation **bicubique Catmull-Rom** en GLSL (suppression de l'effet d'escalier sur les pentes),
    - Calcul des normales (**Sobel**), exagération verticale (`zFactor`),
    - Lumière directionnelle (azimut `0–360°` avec boussole interactive, élévation `5–85°`),
    - **Ombres portées** par ray-marching 2D dans le shader,
    - **Ambient Occlusion** multi-rayons dans les vallées et ravins,
    - Colorisation **Duotone** perceptuelle linéaire ou **Calque Alpha** transparent (prêt pour `multiply`, `screen`, `overlay`).
- **Rando IGN / Raster** :
  - Assemblage haute résolution des dalles **IGN Géoplateforme** (Plan IGN, Ortho), **OpenTopoMap**, **OpenStreetMap** et surcouche sentiers **Waymarked Trails**.
- **Mode Mix (Multi-calques)** :
  - Combine librement **Relief Ombré 3D + Courbes de niveau + Hydrographie + Routes** sur une même affiche, avec export GPU tuilé jusqu'à 50 Mpx et SVG.

### 2. Import GPX / Strava & Cadrage interactif
- **Tracé GPX / Strava** : import local par fichier `.gpx` (aucun upload serveur), personnalisation du trait, halo, marqueurs départ/arrivée et coloration par dénivelé.
- **Cadre de visée manuel** : formats prédéfinis (A4 Portrait/Paysage, Carré, Panorama 21:9) ou **dimensions personnalisées** (`cm`, `mm`, `in`, `px`), redimensionnement direct par poignées sur la carte (sans être bloqué par le zoom Leaflet), bascule Portrait/Paysage et **rotation libre** du cadre avec projection Mercator affine cohérente (et compensation automatique de l'azimut solaire).

### 3. Toponymie intelligente & Palettes
- **Placement anti-chevauchement** : détection de boîtes englobantes partagée entre sommets et communes/villes (8 positions candidates autour de chaque repère) sur Canvas et SVG.
- **Filtre de densité des localités** : *Grandes villes uniquement*, *Villes & bourgs*, *Villes & villages*, ou *Tout afficher (incl. quartiers & hameaux)*.
- **12 palettes adaptées par mode** + **Mode Alpha Clair / Sombre** (aperçu sur damier neutre clair ou sombre selon le fond final prévu).

### 4. Exports haute définition
- **PNG jusqu'à 50 Mpx** (tuilage GPU WebGL2 sans couture contournant la limite `MAX_TEXTURE_SIZE` des navigateurs, ex. `5950 × 8420`, `7071 × 7071`, `10800 × 4628`).
- **SVG vectoriel pur (`.svg`)** avec calques `<g>` groupés (prêt pour Illustrator, Inkscape, découpe laser ou traceur).
- **PDF haute définition (`.pdf`)** prêt pour l'impression.

---

## Stack & Techniques Open Source / Open Data

### Technologies & algorithmes
- **WebGL2 / GLSL ES 3.00** : moteur de rendu relief sur texture `R32F` (`relief-renderer.js`), Catmull-Rom, Sobel, ray-marching d'ombres portées, Ambient Occlusion et rendu tuilé haute résolution.
- **HTML5 Canvas 2D & SVG natif** : rendu vectoriel multi-calques, export HD et génération SVG pure.
- **Algorithmie cartographique** : Marching Squares sub-cellulaire, lissage Chaikin / relaxation laplacienne, projection Mercator affine sous rotation, placement de labels sans collision.

### Bibliothèques & polices
- **[Leaflet 1.9.4](https://leafletjs.com/)** (`BSD-2-Clause`) — carte interactive de sélection.
- **[pbf](https://github.com/parcellabs/pbf)** — décodage rapide des tuiles vectorielles Protocol Buffers (`.pbf` / MVT).
- **[jsPDF 2.5.1](https://github.com/parallax/jsPDF)** (`MIT`) — génération de PDF côté client.
- **[Google Fonts](https://fonts.google.com/)** (`SIL Open Font License`) — typographies d'affiches.

### Données géographiques & services ouverts
- **Élévation (MNT)** : [AWS Terrain Tiles (Terrarium)](https://registry.opendata.aws/terrain-tiles/) et [Re:Earth Terrain-RGB](https://reearth-io.github.io/terrain/).
- **Vecteurs & fonds de carte** : [OpenFreeMap](https://openfreemap.org/) / [OpenMapTiles](https://openmaptiles.org/), [OpenStreetMap](https://www.openstreetmap.org/) (`ODbL`), [OpenTopoMap](https://www.opentopomap.org/), [IGN Géoplateforme](https://geoservices.ign.fr/), [Waymarked Trails](https://waymarkedtrails.org/).
- **Géocodage & toponymie** : [Photon (Komoot)](https://photon.komoot.io/), [Nominatim](https://nominatim.org/), [Overpass API](https://overpass-api.de/), [API Découpage administratif (`geo.api.gouv.fr`)](https://geo.api.gouv.fr/).

---

## Confidentialité & Clés API optionnelles

- **Zéro serveur applicatif** : l'ensemble des traitements (y compris les fichiers **GPX / Strava** et le rendu **WebGL2 / Canvas**) reste strictement local dans votre navigateur.
- Des clés API personnelles optionnelles (Mapbox, Stadia Maps, CARTO, Geoapify) peuvent être ajoutées via le bouton **Réglages Clés API** ; elles sont stockées uniquement dans votre `localStorage`.
