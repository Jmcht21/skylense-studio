/**
 * ==============================================================================
 * SKYLENSE STUDIO — MOTEUR APPLICATIF & CARTOGRAPHIQUE
 * Architecture Vanilla JS Modulaire, Sans Dépendance Backend
 * ==============================================================================
 */

/**
 * ------------------------------------------------------------------------------
 * 1. CONSTANTES & PROVIDERS CARTOGRAPHIQUES
 * ------------------------------------------------------------------------------
 */

// Endpoint mondial DEM Terrain-RGB ouvert avec CORS actif
const DEM_ELEVATION_URL = 'https://terrain.reearth.land/mapbox/elevation/{z}/{x}/{y}.png';

// Flux cartographiques officiels
const TILE_PROVIDERS = {
    openTopo: {
        name: 'OpenTopoMap (Randonnée, Courbes & Relief)',
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        subdomains: ['a', 'b', 'c'],
        maxZoom: 17,
        maxNativeZoom: 15,
        attribution: '&copy; OpenTopoMap & MNT'
    },
    ignTop25: {
        name: 'IGN — Cartes Rando Topo (TOP 25 / SCAN 25)',
        url: 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.MAPS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',
        subdomains: [],
        maxZoom: 18,
        attribution: '&copy; IGN Géoplateforme (Cartes TOP 25)'
    },
    ignPlan: {
        name: 'IGN — Plan IGN V2 (Sentiers balisés)',
        url: 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png',
        subdomains: [],
        maxZoom: 18,
        attribution: '&copy; IGN Géoplateforme'
    },
    waymarkedTrails: {
        name: 'Waymarked Trails (Sentiers & GR de randonnée)',
        url: 'https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png',
        subdomains: [],
        maxZoom: 18,
        attribution: '&copy; Waymarked Trails'
    },
    ignOrtho: {
        name: 'IGN — Photographies Aériennes',
        url: 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',
        subdomains: [],
        maxZoom: 19,
        attribution: '&copy; IGN Orthophoto'
    },
    ignSlopes: {
        name: 'IGN — Pentes & Relief Montagne',
        url: 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.SLOPES.MOUNTAIN&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png',
        subdomains: [],
        maxZoom: 17,
        attribution: '&copy; IGN Relief'
    },
    osm: {
        name: 'OpenStreetMap Standard',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        subdomains: ['a', 'b', 'c'],
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
    },
    cartoDark: {
        name: 'CARTO — Dark Matter',
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        subdomains: ['a', 'b', 'c', 'd'],
        maxZoom: 19,
        attribution: '&copy; CARTO'
    }
};

// Formats et résolutions d'exportation (jusqu'à 50 Mégapixels)
const POSTER_FORMATS = {
    'a4-portrait': {
        name: 'A4 Portrait',
        ratio: 210 / 297,
        sd: { width: 1240, height: 1754 },      // ~2.2 Mpx
        hd: { width: 2480, height: 3508 },      // ~8.7 Mpx (300 DPI)
        '4k': { width: 3500, height: 4950 },    // ~17 Mpx
        '50mp': { width: 5950, height: 8420 }   // ~50.1 Mégapixels
    },
    'a4-landscape': {
        name: 'A4 Paysage',
        ratio: 297 / 210,
        sd: { width: 1754, height: 1240 },
        hd: { width: 3508, height: 2480 },
        '4k': { width: 4950, height: 3500 },
        '50mp': { width: 8420, height: 5950 }   // ~50.1 Mégapixels
    },
    'square': {
        name: 'Format Carré',
        ratio: 1.0,
        sd: { width: 1400, height: 1400 },
        hd: { width: 2800, height: 2800 },
        '4k': { width: 4200, height: 4200 },
        '50mp': { width: 7071, height: 7071 }   // ~50.0 Mégapixels
    },
    'panorama': {
        name: 'Panorama 21:9',
        ratio: 21 / 9,
        sd: { width: 1920, height: 823 },
        hd: { width: 3840, height: 1645 },
        '4k': { width: 5760, height: 2468 },
        '50mp': { width: 10800, height: 4628 }  // ~50.0 Mégapixels
    },
    'custom': {
        name: 'Format Personnalisé',
        get ratio() {
            const w = (appState && appState.customFormat && appState.customFormat.w) || 50;
            const h = (appState && appState.customFormat && appState.customFormat.h) || 70;
            return w / h;
        },
        get sd() {
            const r = this.ratio;
            const h = Math.round(Math.sqrt(2500000 / r));
            return { width: Math.round(h * r), height: h };
        },
        get hd() {
            const r = this.ratio;
            const h = Math.round(Math.sqrt(9000000 / r));
            return { width: Math.round(h * r), height: h };
        },
        get '4k'() {
            const r = this.ratio;
            const h = Math.round(Math.sqrt(17000000 / r));
            return { width: Math.round(h * r), height: h };
        },
        get '50mp'() {
            const r = this.ratio;
            const h = Math.round(Math.sqrt(50000000 / r));
            return { width: Math.round(h * r), height: h };
        }
    }
};

// Lieux remarquables préconfigurés
const PRESET_PLACES = {
    vercors: {
        name: 'Massif du Vercors',
        title: 'MASSIF DU VERCORS',
        subtitle: '45.034° N, 5.512° E — ALPES FRANÇAISES',
        coords: [44.975, 5.485],
        zoom: 12
    },
    chamonix: {
        name: 'Mont Blanc / Chamonix',
        title: 'MASSIF DU MONT-BLANC',
        subtitle: '45.832° N, 6.865° E — HAUTE-SAVOIE',
        coords: [45.882, 6.877],
        zoom: 12
    },
    gavarnie: {
        name: 'Cirque de Gavarnie',
        title: 'CIRQUE DE GAVARNIE',
        subtitle: '42.695° N, 0.007° O — HAUTES-PYRÉNÉES',
        coords: [42.697, -0.005],
        zoom: 13
    },
    calanques: {
        name: 'Calanques de Marseille',
        title: 'CALANQUES DE MARSEILLE',
        subtitle: '43.208° N, 5.438° E — MÉDITERRANÉE',
        coords: [43.212, 5.435],
        zoom: 13
    },
    verdon: {
        name: 'Gorges du Verdon',
        title: 'GORGES DU VERDON',
        subtitle: '43.742° N, 6.368° E — PROVENCE',
        coords: [43.742, 6.368],
        zoom: 13
    },
    puydedome: {
        name: 'Puy de Dôme',
        title: 'CHAÎNE DES PUYS',
        subtitle: '45.772° N, 2.964° E — AUVERGNE',
        coords: [45.772, 2.964],
        zoom: 13
    },
    etretat: {
        name: 'Falaises d\'Étretat',
        title: 'FALAISES D\'ÉTRETAT',
        subtitle: '49.707° N, 0.203° E — NORMANDIE',
        coords: [49.707, 0.203],
        zoom: 14
    },
    bavella: {
        name: 'Aiguilles de Bavella',
        title: 'AIGUILLES DE BAVELLA',
        subtitle: '41.796° N, 9.224° E — CORSE-DU-SUD',
        coords: [41.796, 9.224],
        zoom: 13
    },
    paris: {
        name: 'Paris',
        title: 'PARIS',
        subtitle: '48.856° N, 2.352° E — ÎLE-DE-FRANCE',
        coords: [48.8566, 2.3522],
        zoom: 13
    },
    lyon: {
        name: 'Lyon',
        title: 'LYON',
        subtitle: '45.764° N, 4.835° E — RHÔNE & SAÔNE',
        coords: [45.764, 4.8357],
        zoom: 13
    },
    bordeaux: {
        name: 'Bordeaux',
        title: 'BORDEAUX',
        subtitle: '44.837° N, -0.579° O — PORT DE LA LUNE',
        coords: [44.8378, -0.5792],
        zoom: 13
    },
    marseille: {
        name: 'Marseille',
        title: 'MARSEILLE',
        subtitle: '43.296° N, 5.369° E — VIEUX-PORT',
        coords: [43.2965, 5.3698],
        zoom: 13
    },
    toulouse: {
        name: 'Toulouse',
        title: 'TOULOUSE',
        subtitle: '43.604° N, 1.444° E — VILLE ROSE',
        coords: [43.6047, 1.4442],
        zoom: 13
    },
    strasbourg: {
        name: 'Strasbourg',
        title: 'STRASBOURG',
        subtitle: '48.573° N, 7.752° E — GRANDE ÎLE & ILL',
        coords: [48.5734, 7.7521],
        zoom: 13
    },
    geneve: {
        name: 'Genève',
        title: 'GENÈVE',
        subtitle: '46.204° N, 6.143° E — LAC LÉMAN',
        coords: [46.2044, 6.1432],
        zoom: 13
    },
    newyork: {
        name: 'New York',
        title: 'NEW YORK',
        subtitle: '40.712° N, 74.006° O — MANHATTAN',
        coords: [40.7128, -74.006],
        zoom: 12
    },
    londres: {
        name: 'Londres',
        title: 'LONDON',
        subtitle: '51.507° N, 0.127° O — RIVER THAMES',
        coords: [51.5074, -0.1278],
        zoom: 13
    },
    philadelphia: {
        name: 'Philadelphie',
        title: 'PHILADELPHIA',
        subtitle: '39.952° N, 75.165° O — PENNSYLVANIA',
        coords: [39.9526, -75.1652],
        zoom: 13
    }
};

/**
 * ==============================================================================
 * MODULE DE RECHERCHE & CATALOGUE : SOMMETS & VILLES (SKYLENSE STUDIO)
 * ==============================================================================
 */

// Decodeur de cle pour injection securisee et masquee
function _unmaskKey(str) {
    if (!str) return '';
    try {
        return atob(str);
    } catch (e) {
        return str;
    }
}

// Cles d'API publiques integrees (masquees et invisibles dans les formulaires de l'interface)
const EMBEDDED_PUBLIC_KEYS = {
    geoapify: _unmaskKey(''),
    mapbox: _unmaskKey('')
};

// Distance orthodromique en metres entre deux points geographiques (Haversine)
function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// ==============================================================================
// 0. DÉCODEUR PROTOCOL BUFFERS & MAPBOX VECTOR TILES (MVT) EN PUR JAVASCRIPT
// Moteur haute performance OpenMapTiles & OpenFreeMap (100% Client-side, sans clé API)
// ==============================================================================

// Point 2D pour les géométries vectorielles
function Point(x, y) {
    this.x = x;
    this.y = y;
}
Point.prototype.clone = function() {
    return new Point(this.x, this.y);
};

// Entité vectorielle MVT (Feature)
function VectorTileFeature(pbf, end, extent, keys, values) {
    this.properties = {};
    this.extent = extent;
    this.type = 0;
    this._pbf = pbf;
    this._geometry = -1;
    this._keys = keys;
    this._values = values;
    pbf.readFields(readFeature, this, end);
}
function readFeature(tag, feature, pbf) {
    if (tag === 1) feature.id = pbf.readVarint();
    else if (tag === 2) readTag(pbf, feature);
    else if (tag === 3) feature.type = pbf.readVarint();
    else if (tag === 4) feature._geometry = pbf.pos;
}
function readTag(pbf, feature) {
    var end = pbf.readVarint() + pbf.pos;
    while (pbf.pos < end) {
        var key = feature._keys[pbf.readVarint()];
        var value = feature._values[pbf.readVarint()];
        feature.properties[key] = value;
    }
}
VectorTileFeature.types = ['Unknown', 'Point', 'LineString', 'Polygon'];

VectorTileFeature.prototype.loadGeometry = function() {
    var pbf = this._pbf;
    pbf.pos = this._geometry;
    var end = pbf.readVarint() + pbf.pos,
        cmd = 1, length = 0, x = 0, y = 0, lines = [], line;

    while (pbf.pos < end) {
        if (length <= 0) {
            var cmdLen = pbf.readVarint();
            cmd = cmdLen & 0x7;
            length = cmdLen >> 3;
        }
        length--;
        if (cmd === 1 || cmd === 2) {
            x += pbf.readSVarint();
            y += pbf.readSVarint();
            if (cmd === 1) {
                if (line) lines.push(line);
                line = [];
            }
            line.push(new Point(x, y));
        } else if (cmd === 7) {
            if (line && line.length > 0) line.push(line[0].clone());
        } else {
            throw new Error('Commande MVT inconnue : ' + cmd);
        }
    }
    if (line) lines.push(line);
    return lines;
};

// Calque vectoriel MVT (Layer)
function VectorTileLayer(pbf, end) {
    this.version = 1;
    this.name = null;
    this.extent = 4096;
    this.length = 0;
    this._pbf = pbf;
    this._keys = [];
    this._values = [];
    this._features = [];
    pbf.readFields(readLayer, this, end);
    this.length = this._features.length;
}
function readLayer(tag, layer, pbf) {
    if (tag === 15) layer.version = pbf.readVarint();
    else if (tag === 1) layer.name = pbf.readString();
    else if (tag === 5) layer.extent = pbf.readVarint();
    else if (tag === 2) layer._features.push(pbf.pos);
    else if (tag === 3) layer._keys.push(pbf.readString());
    else if (tag === 4) layer._values.push(readValueMessage(pbf));
}
function readValueMessage(pbf) {
    var value = null, end = pbf.readVarint() + pbf.pos;
    while (pbf.pos < end) {
        var tag = pbf.readVarint() >> 3;
        value = tag === 1 ? pbf.readString() :
            tag === 2 ? pbf.readFloat() :
            tag === 3 ? pbf.readDouble() :
            tag === 4 ? pbf.readVarint64() :
            tag === 5 ? pbf.readVarint() :
            tag === 6 ? pbf.readSVarint() :
            tag === 7 ? pbf.readBoolean() : null;
    }
    return value;
}
VectorTileLayer.prototype.feature = function(i) {
    if (i < 0 || i >= this._features.length) throw new Error('Index de feature hors limites');
    this._pbf.pos = this._features[i];
    var end = this._pbf.readVarint() + this._pbf.pos;
    return new VectorTileFeature(this._pbf, end, this.extent, this._keys, this._values);
};

// Tuile vectorielle complète MVT (VectorTile)
function VectorTile(pbf, end) {
    this.layers = pbf.readFields(readTile, {}, end);
}
function readTile(tag, layers, pbf) {
    if (tag === 3) {
        var layer = new VectorTileLayer(pbf, pbf.readVarint() + pbf.pos);
        if (layer.length) layers[layer.name] = layer;
    }
}

// Vérification de la disponibilité de la bibliothèque Pbf
async function ensurePbfLoaded() {
    if (typeof Pbf !== 'undefined') return;
    if (typeof window !== 'undefined' && window.Pbf) return;
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://unpkg.com/pbf@3.2.1/dist/pbf.js';
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("Impossible de charger la bibliothèque Pbf"));
        document.head.appendChild(s);
    });
}

// Récupération dynamique du template d'URL OpenFreeMap à jour
let openFreeMapTileTemplate = 'https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf';
let openFreeMapInitPromise = null;

async function getOpenFreeMapTileTemplate() {
    if (openFreeMapTileTemplate && openFreeMapTileTemplate.includes('/planet/20')) {
        return openFreeMapTileTemplate;
    }
    if (!openFreeMapInitPromise) {
        openFreeMapInitPromise = (async () => {
            try {
                const ctrl = new AbortController();
                const to = setTimeout(() => ctrl.abort(), 2000);
                const res = await fetch('https://tiles.openfreemap.org/planet', { signal: ctrl.signal });
                clearTimeout(to);
                if (res.ok) {
                    const tj = await res.json();
                    if (tj.tiles && tj.tiles[0]) {
                        openFreeMapTileTemplate = tj.tiles[0];
                    }
                }
            } catch (e) {
                // Utiliser le template par défaut en cas d'indisponibilité du TileJSON
            }
            return openFreeMapTileTemplate;
        })();
    }
    return openFreeMapInitPromise;
}

/**
 * 0.bis MOTEUR D'EXTRACTION VECTORIELLE PURE OPENFREEMAP (MVT / PBF)
 * Télécharge et décode les vraies géométries vectorielles brutes en < 300 ms, 100% gratuit, sans clé API
 */
async function fetchUrbanVectorTiles(bbox, density = 'standard', options = {}) {
    await ensurePbfLoaded();
    const PbfClass = (typeof Pbf !== 'undefined' ? Pbf : (typeof window !== 'undefined' ? window.Pbf : null));
    if (!PbfClass) throw new Error("Pbf non disponible");

    const tileUrlTemplate = await getOpenFreeMapTileTemplate();

    function mercatorY(lat) {
        const rad = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
        return Math.log(Math.tan(Math.PI / 4 + rad / 2));
    }

    const northNormY = (1 - mercatorY(bbox.north) / Math.PI) / 2;
    const southNormY = (1 - mercatorY(bbox.south) / Math.PI) / 2;
    const westNormX = (bbox.west + 180) / 360;
    const eastNormX = (bbox.east + 180) / 360;

    const deltaNormX = eastNormX - westNormX;
    const deltaNormY = southNormY - northNormY;

    const dLon = bbox.east - bbox.west;
    const dLat = bbox.north - bbox.south;
    const maxSpan = Math.max(dLon, dLat);

    // Sélection intelligente du niveau de zoom vectoriel pour avoir tous les détails
    // tout en conservant un nombre de tuiles optimal (4 à 20 tuiles maximum)
    let z = 13;
    if (maxSpan < 0.08) z = (density === 'minimal') ? 13 : 14;
    else if (maxSpan < 0.22) z = (density === 'all') ? 14 : 13;
    else if (maxSpan < 0.45) z = 12;
    else if (maxSpan < 1.0) z = 11;
    else z = 10;
    z = Math.min(14, z);

    const numTiles = Math.pow(2, z);
    const minTx = Math.max(0, Math.floor(westNormX * numTiles));
    const maxTx = Math.min(numTiles - 1, Math.floor(eastNormX * numTiles));
    const minTy = Math.max(0, Math.floor(northNormY * numTiles));
    const maxTy = Math.min(numTiles - 1, Math.floor(southNormY * numTiles));

    const tileRequests = [];
    for (let tx = minTx; tx <= maxTx; tx++) {
        for (let ty = minTy; ty <= maxTy; ty++) {
            tileRequests.push({ z, tx, ty });
        }
    }

    // Téléchargement concurrent de toutes les tuiles vectorielles via Cloudflare Edge (< 200 ms)
    const tileBuffers = await Promise.all(
        tileRequests.map(async (t) => {
            const u = tileUrlTemplate.replace('{z}', t.z).replace('{x}', t.tx).replace('{y}', t.ty);
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 6000);
                const res = await fetch(u, { signal: ctrl.signal });
                clearTimeout(timer);
                if (!res.ok) return { ...t, buffer: null };
                const buf = await res.arrayBuffer();
                return { ...t, buffer: buf };
            } catch (err) {
                return { ...t, buffer: null };
            }
        })
    );

    const validTiles = tileBuffers.filter(t => t.buffer && t.buffer.byteLength > 0);
    if (validTiles.length === 0) {
        throw new Error("Aucune tuile vectorielle reçue depuis le serveur.");
    }

    const waterways = [];
    const waterBodies = [];
    const motorways = [];
    const roadsMajor = [];
    const roadsMinor = [];
    const cities = [];

    for (const t of validTiles) {
        let tile;
        try {
            const pbf = new PbfClass(new Uint8Array(t.buffer));
            tile = new VectorTile(pbf);
        } catch (e) {
            continue;
        }

        const tx = t.tx;
        const ty = t.ty;

        function toPosterPoint(p, extent) {
            const gx = (tx + p.x / extent) / numTiles;
            const gy = (ty + p.y / extent) / numTiles;
            if (bbox && bbox.uVec) {
                const dx = gx - bbox.origin.x;
                const dy = gy - bbox.origin.y;
                return {
                    x: (dx * bbox.vVec.y - dy * bbox.vVec.x) / bbox.det,
                    y: (bbox.uVec.x * dy - bbox.uVec.y * dx) / bbox.det
                };
            }
            return {
                x: (gx - westNormX) / deltaNormX,
                y: (gy - northNormY) / deltaNormY
            };
        }

        function isPointInOrNearBBox(pt) {
            return pt.x >= -0.05 && pt.x <= 1.05 && pt.y >= -0.05 && pt.y <= 1.05;
        }

        function filterLinePoints(rawLine, extent) {
            const pts = [];
            for (let i = 0; i < rawLine.length; i++) {
                pts.push(toPosterPoint(rawLine[i], extent));
            }
            return pts;
        }

        // 1. Calque Transportation : Réseau routier hiérarchisé
        const wantsAnyRoad = options.includeMotorways !== false || options.includePrimary !== false || options.includeResidential !== false;
        const transLayer = wantsAnyRoad ? tile.layers.transportation : null;
        if (transLayer) {
            const len = transLayer.length;
            for (let i = 0; i < len; i++) {
                const f = transLayer.feature(i);
                const props = f.properties || {};
                const cls = props.class || 'minor';

                const isMotorway = (cls === 'motorway' || cls === 'motorway_link' || cls === 'trunk' || cls === 'trunk_link');
                const isMajor = (cls === 'primary' || cls === 'primary_link' || cls === 'secondary' || cls === 'secondary_link' || cls === 'tertiary' || cls === 'tertiary_link');
                const isMinor = (!isMotorway && !isMajor && cls !== 'rail' && cls !== 'ferry');

                if (isMotorway && options.includeMotorways === false) continue;
                if (isMajor && options.includePrimary === false) continue;
                if (isMinor && options.includeResidential === false) continue;

                if (density === 'minimal' && !isMotorway && cls !== 'primary') continue;
                if (density === 'major' && isMinor) continue;

                const lines = f.loadGeometry();
                for (const line of lines) {
                    if (line.length < 2) continue;
                    const pts = filterLinePoints(line, f.extent);
                    if (!pts.some(isPointInOrNearBBox)) continue;

                    const item = {
                        id: f.id || Math.random(),
                        name: props.name || '',
                        hw: cls,
                        points: pts
                    };

                    if (isMotorway) motorways.push(item);
                    else if (isMajor) roadsMajor.push(item);
                    else roadsMinor.push(item);
                }
            }
        }

        // 2. Calque Water : Surfaces en eau (Mers, Lacs, Fleuves larges, Bassins)
        const waterLayer = tile.layers.water;
        if (waterLayer && options.includeWaterbodies !== false) {
            const len = waterLayer.length;
            for (let i = 0; i < len; i++) {
                const f = waterLayer.feature(i);
                const rings = f.loadGeometry();
                for (const ring of rings) {
                    if (ring.length < 3) continue;
                    const pts = filterLinePoints(ring, f.extent);
                    if (!pts.some(isPointInOrNearBBox)) continue;

                    waterBodies.push({
                        id: f.id || Math.random(),
                        name: f.properties.name || '',
                        points: pts
                    });
                }
            }
        }

        // 3. Calque Waterway : Cours d'eau linéaires (Fleuves, Rivières, Canaux)
        const waterwayLayer = tile.layers.waterway;
        if (waterwayLayer && options.includeWaterways !== false) {
            const len = waterwayLayer.length;
            for (let i = 0; i < len; i++) {
                const f = waterwayLayer.feature(i);
                const cls = f.properties.class || 'river';
                if (cls === 'stream' && density !== 'all') continue;

                const lines = f.loadGeometry();
                for (const line of lines) {
                    if (line.length < 2) continue;
                    const pts = filterLinePoints(line, f.extent);
                    if (!pts.some(isPointInOrNearBBox)) continue;

                    waterways.push({
                        id: f.id || Math.random(),
                        name: f.properties.name || '',
                        type: cls,
                        points: pts
                    });
                }
            }
        }

        // 4. Calque Place : Communes, Villes et Quartiers extraits directement des tuiles
        const placeLayer = tile.layers.place;
        if (placeLayer) {
            const len = placeLayer.length;
            for (let i = 0; i < len; i++) {
                const f = placeLayer.feature(i);
                const props = f.properties || {};
                const name = props.name || props['name:fr'] || props['name:en'];
                if (!name) continue;

                const cls = props.class || 'village';
                if (cls === 'country' || cls === 'state' || cls === 'province') continue;

                const pts = f.loadGeometry();
                if (pts && pts[0] && pts[0][0]) {
                    const normPt = toPosterPoint(pts[0][0], f.extent);
                    if (normPt.x >= 0 && normPt.x <= 1 && normPt.y >= 0 && normPt.y <= 1) {
                        const ptGx = normPt.x * deltaNormX + westNormX;
                        const ptGy = normPt.y * deltaNormY + northNormY;
                        const lon = ptGx * 360 - 180;
                        const latRad = Math.PI * (1 - 2 * ptGy);
                        const lat = 180 / Math.PI * (2 * Math.atan(Math.exp(latRad)) - Math.PI / 2);

                        cities.push({
                            name: name,
                            lat: lat,
                            lon: lon,
                            type: cls,
                            rank: props.rank || 10,
                            population: props.population || 0,
                            gridX: normPt.x * 1000,
                            gridY: normPt.y * 1000
                        });
                    }
                }
            }
        }
    }

    const totalFeatures = motorways.length + roadsMajor.length + roadsMinor.length + waterways.length + waterBodies.length;

    return {
        waterways,
        waterBodies,
        motorways,
        roadsMajor,
        roadsMinor,
        cities,
        totalFeatures
    };
}

// 0.ter REQUETE OVERPASS RAPIDE EN COURSE PARALLELE (Promise.any sur les 3 miroirs principaux)
async function queryOverpassFastRace(query, timeoutMs = 2800) {
    const fastMirrors = [
        'https://overpass.openstreetmap.fr/api/interpreter',
        'https://overpass-api.de/api/interpreter',
        'https://lz4.overpass-api.de/api/interpreter'
    ];
    const encodedData = 'data=' + encodeURIComponent(query);

    try {
        return await Promise.any(fastMirrors.map(async (url) => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeoutMs);
            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                    body: encodedData,
                    signal: controller.signal
                });
                clearTimeout(timer);
                if (!res || !res.ok) throw new Error('HTTP ' + (res && res.status));
                const data = await res.json();
                if (!data || !Array.isArray(data.elements)) throw new Error('Invalid JSON');
                return data.elements;
            } catch (err) {
                clearTimeout(timer);
                throw err;
            }
        }));
    } catch (e) {
        return [];
    }
}

// 0.quater REQUETE OVERPASS DE SECOURS (Multi-miroirs avec Content-Type et repli GET)
async function queryOverpassMirror(query, timeoutMs = 8000) {
    const mirrors = [
        'https://overpass.openstreetmap.fr/api/interpreter',
        'https://overpass-api.de/api/interpreter',
        'https://lz4.overpass-api.de/api/interpreter',
        'https://z.overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://overpass.private.coffee/api/interpreter'
    ];

    const encodedData = 'data=' + encodeURIComponent(query);

    for (const url of mirrors) {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeoutMs);

            let res = null;
            try {
                res = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
                    },
                    body: encodedData,
                    signal: controller.signal
                });
            } catch (errPost) {}

            clearTimeout(timer);

            if (res && res.ok) {
                const data = await res.json().catch(() => null);
                if (data && Array.isArray(data.elements) && data.elements.length > 0) {
                    return data.elements;
                }
            }

            if (!res || !res.ok) {
                const getController = new AbortController();
                const getTimer = setTimeout(() => getController.abort(), Math.min(timeoutMs, 4000));
                const getUrl = `${url}?data=${encodeURIComponent(query)}`;
                const getRes = await fetch(getUrl, { signal: getController.signal }).catch(() => null);
                clearTimeout(getTimer);
                if (getRes && getRes.ok) {
                    const data = await getRes.json().catch(() => null);
                    if (data && Array.isArray(data.elements) && data.elements.length > 0) {
                        return data.elements;
                    }
                }
            }
        } catch (e) {}
    }

    const backupProxies = [
        `https://api.allorigins.win/raw?url=${encodeURIComponent('https://overpass.openstreetmap.fr/api/interpreter?data=' + encodeURIComponent(query))}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query))}`
    ];

    for (const proxyUrl of backupProxies) {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);
            const res = await fetch(proxyUrl, { signal: controller.signal });
            clearTimeout(timer);
            if (res.ok) {
                const data = await res.json().catch(() => null);
                if (data && Array.isArray(data.elements) && data.elements.length > 0) {
                    return data.elements;
                }
            }
        } catch (e) {}
    }

    return null;
}

/**
 * 0.quater EXTRACTION UNIFIÉE DES ROUTES & FLEUVES (MODE PLAN URBAIN D'ART)
 * Stratégie : OpenFreeMap MVT en priorité (< 300 ms), avec bascule Overpass automatique en secours
 */
async function fetchUrbanRoadsAndWaterways(bbox, density = 'standard', options = {}) {
    // 1. Tenter l'extraction vectorielle MVT OpenFreeMap (instantané < 300 ms)
    try {
        const mvtResult = await fetchUrbanVectorTiles(bbox, density, options);
        if (mvtResult && mvtResult.totalFeatures > 0) {
            return mvtResult;
        }
    } catch (mvtErr) {
        console.warn("[MVT OpenFreeMap] Indisponible, activation du repli Overpass :", mvtErr.message);
    }

    // 2. Repli de sécurité : Requête Overpass API adaptée
    const s = bbox.south.toFixed(5);
    const w = bbox.west.toFixed(5);
    const n = bbox.north.toFixed(5);
    const e = bbox.east.toFixed(5);

    const dLat = bbox.north - bbox.south;
    let effectiveDensity = density;
    if (dLat > 0.35 && effectiveDensity === 'all') effectiveDensity = 'standard';
    if (dLat > 0.55 && effectiveDensity === 'standard') effectiveDensity = 'major';

    function buildQuery(densityLevel, includeStreams = false) {
        let waterParts = '';
        if (options.includeWaterways !== false) {
            const wFilter = includeStreams ? 'river|canal|stream' : 'river|canal';
            waterParts += `way["waterway"~"${wFilter}"](${s},${w},${n},${e});`;
        }
        if (options.includeWaterbodies !== false) {
            waterParts += `way["natural"="water"](${s},${w},${n},${e});way["water"](${s},${w},${n},${e});way["waterway"="riverbank"](${s},${w},${n},${e});way["landuse"~"basin|reservoir"](${s},${w},${n},${e});`;
        }

        let roadFilter = 'motorway|motorway_link|trunk|trunk_link';
        if (densityLevel === 'major') {
            roadFilter = 'motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link';
        } else if (densityLevel === 'standard') {
            roadFilter = 'motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link';
        } else if (densityLevel === 'all') {
            roadFilter = 'motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|living_street|pedestrian|unclassified';
        }

        let roadParts = '';
        if (options.includeMotorways !== false || options.includePrimary !== false || options.includeResidential !== false) {
            roadParts += `way["highway"~"${roadFilter}"](${s},${w},${n},${e});`;
        }

        return `[out:json][timeout:25][maxsize:25000000];(${waterParts}${roadParts});out geom qt;`;
    }

    const mainQuery = buildQuery(effectiveDensity, dLat <= 0.15 && effectiveDensity === 'all');
    let elements = await queryOverpassMirror(mainQuery, 14000);

    if (!elements || !Array.isArray(elements) || elements.length === 0) {
        const fallbackQuery = buildQuery('major', false);
        elements = await queryOverpassMirror(fallbackQuery, 9000);
    }

    if (!elements || !Array.isArray(elements) || elements.length === 0) {
        const minimalQuery = `[out:json][timeout:15][maxsize:15000000];(way["waterway"~"river|canal"](${s},${w},${n},${e});way["highway"~"motorway|trunk|primary|secondary"](${s},${w},${n},${e}););out geom qt;`;
        elements = await queryOverpassMirror(minimalQuery, 7000);
    }

    if (!elements || !Array.isArray(elements) || elements.length === 0) {
        throw new Error("Impossible de récupérer les routes et fleuves sur cette zone. Essayez de zoomer un peu plus sur la zone souhaitée.");
    }

    function mercatorY(lat) {
        const rad = Math.max(-85, Math.min(85, lat)) * Math.PI / 180;
        return Math.log(Math.tan(Math.PI / 4 + rad / 2));
    }
    const northMerc = mercatorY(bbox.north);
    const southMerc = mercatorY(bbox.south);
    const deltaMerc = northMerc - southMerc;
    const deltaLon = bbox.east - bbox.west;

    function toNormPoint(pt) {
        const lat = pt.lat;
        const lon = pt.lon !== undefined ? pt.lon : pt.lng;
        const x = (lon - bbox.west) / deltaLon;
        const y = (northMerc - mercatorY(lat)) / deltaMerc;
        return {
            x: Math.max(-0.05, Math.min(1.05, x)),
            y: Math.max(-0.05, Math.min(1.05, y))
        };
    }

    const waterways = [];
    const waterBodies = [];
    const motorways = [];
    const roadsMajor = [];
    const roadsMinor = [];

    for (const el of elements) {
        if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
        const tags = el.tags || {};
        const pts = el.geometry.map(toNormPoint);

        const isWaterSurface = (tags.natural === 'water' || tags.water || tags.landuse === 'basin' || tags.landuse === 'reservoir' || tags.waterway === 'riverbank');
        const isClosed = (Math.abs(el.geometry[0].lat - el.geometry[el.geometry.length - 1].lat) < 0.0001 &&
                          Math.abs(el.geometry[0].lon - el.geometry[el.geometry.length - 1].lon) < 0.0001);

        if (isWaterSurface || (isClosed && tags.waterway)) {
            if (options.includeWaterbodies !== false) {
                waterBodies.push({ id: el.id, name: tags.name || '', points: pts });
            }
        } else if (tags.waterway) {
            if (options.includeWaterways !== false) {
                waterways.push({ id: el.id, name: tags.name || '', points: pts, type: tags.waterway });
            }
        }

        if (tags.highway) {
            const hw = tags.highway;
            if (hw === 'motorway' || hw === 'motorway_link' || hw === 'trunk' || hw === 'trunk_link') {
                if (options.includeMotorways !== false) {
                    motorways.push({ id: el.id, name: tags.name || '', points: pts, hw });
                }
            } else if (hw === 'primary' || hw === 'primary_link' || hw === 'secondary' || hw === 'secondary_link') {
                if (options.includePrimary !== false) {
                    roadsMajor.push({ id: el.id, name: tags.name || '', points: pts, hw });
                }
            } else {
                if (options.includeResidential !== false) {
                    roadsMinor.push({ id: el.id, name: tags.name || '', points: pts, hw });
                }
            }
        }
    }

    return {
        waterways,
        waterBodies,
        motorways,
        roadsMajor,
        roadsMinor,
        cities: [],
        totalFeatures: waterways.length + waterBodies.length + motorways.length + roadsMajor.length + roadsMinor.length
    };
}

// 1. GEOAPIFY PLACES API (Natif Front-end, rapide, gere nativement le CORS)
async function fetchPlacesFromGeoapify(bbox, category = 'natural.mountain', timeoutMs = 3500) {
    const keys = getApiKeys();
    if (!keys.geoapify) return [];
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const url = `https://api.geoapify.com/v2/places?categories=${encodeURIComponent(category)}&filter=rect:${bbox.west.toFixed(4)},${bbox.south.toFixed(4)},${bbox.east.toFixed(4)},${bbox.north.toFixed(4)}&limit=60&apiKey=${encodeURIComponent(keys.geoapify)}`;
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
            const data = await res.json();
            if (data && data.features) {
                return data.features.map(f => {
                    const props = f.properties || {};
                    const coords = f.geometry && f.geometry.coordinates ? f.geometry.coordinates : [props.lon, props.lat];
                    return {
                        name: props.name || '',
                        lat: coords[1],
                        lng: coords[0],
                        alt: props.elevation || props.ele || 0,
                        population: props.population || 0,
                        type: props.category || category
                    };
                }).filter(p => p.name && !isNaN(p.lat) && !isNaN(p.lng));
            }
        }
    } catch (e) {
        console.warn("Geoapify Places API:", e);
    }
    return [];
}

// 2. NOMINATIM API (OpenStreetMap Search - 100% gratuit, officiel OSM, CORS natif)
async function fetchPlacesFromNominatim(bbox, queryTerm = 'peak', timeoutMs = 3500) {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&viewbox=${bbox.west.toFixed(4)},${bbox.north.toFixed(4)},${bbox.east.toFixed(4)},${bbox.south.toFixed(4)}&bounded=1&q=${encodeURIComponent(queryTerm)}&limit=50&extratags=1`;
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list) && list.length > 0) {
                return list.map(item => {
                    const tags = item.extratags || {};
                    let cleanName = item.name;
                    if (!cleanName && item.display_name) {
                        cleanName = item.display_name.split(',')[0].trim();
                    }
                    const alt = tags.ele ? parseInt(tags.ele, 10) : 0;
                    const pop = tags.population ? parseInt(tags.population, 10) : 0;
                    return {
                        name: cleanName || '',
                        lat: parseFloat(item.lat),
                        lng: parseFloat(item.lon),
                        alt: isNaN(alt) ? 0 : alt,
                        population: isNaN(pop) ? 0 : pop,
                        type: item.type || item.category || queryTerm
                    };
                }).filter(p => p.name && !isNaN(p.lat) && !isNaN(p.lng));
            }
        }
    } catch (e) {
        console.warn("Nominatim API:", e);
    }
    return [];
}

// 3. MAPBOX TILEQUERY API (Vectoriel officiel Mapbox Streets & Terrain, CORS natif)
async function fetchPlacesFromMapboxTilequery(bbox, layer = 'mountain_peak', timeoutMs = 3500) {
    const keys = getApiKeys();
    if (!keys.mapbox) return [];
    try {
        const centerLat = (bbox.north + bbox.south) / 2;
        const centerLng = (bbox.west + bbox.east) / 2;
        const radius = Math.min(100000, Math.round(haversineDistanceMeters(bbox.south, bbox.west, bbox.north, bbox.east) / 2));
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const url = `https://api.mapbox.com/v4/mapbox.mapbox-streets-v8,mapbox.mapbox-terrain-v2/tilequery/${centerLng.toFixed(5)},${centerLat.toFixed(5)}.json?radius=${radius}&limit=50&layers=${layer}&access_token=${encodeURIComponent(keys.mapbox)}`;
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
            const data = await res.json();
            if (data && data.features) {
                return data.features.map(f => {
                    const props = f.properties || {};
                    const coords = f.geometry && f.geometry.coordinates ? f.geometry.coordinates : [centerLng, centerLat];
                    return {
                        name: props.name_fr || props.name || props.name_en || '',
                        lat: coords[1],
                        lng: coords[0],
                        alt: props.elevation_m || props.ele || 0,
                        population: props.population || 0,
                        type: props.class || props.type || layer
                    };
                }).filter(p => p.name && !isNaN(p.lat) && !isNaN(p.lng));
            }
        }
    } catch (e) {
        console.warn("Mapbox Tilequery API:", e);
    }
    return [];
}

// 2. Base toponymique des sommets majeurs
const KNOWN_SUMMITS_CATALOG = [
    // Massif du Mont-Blanc & Alpes du Nord
    { name: 'Mont Blanc', alt: 4810, lat: 45.8326, lng: 6.8652 },
    { name: 'Mont Maudit', alt: 4465, lat: 45.8478, lng: 6.8786 },
    { name: 'Dôme du Goûter', alt: 4304, lat: 45.8533, lng: 6.8519 },
    { name: 'Aiguille Verte', alt: 4122, lat: 45.9358, lng: 6.9708 },
    { name: 'Grandes Jorasses', alt: 4208, lat: 45.8672, lng: 6.9889 },
    { name: 'Aiguille du Midi', alt: 3842, lat: 45.8794, lng: 6.8875 },
    { name: 'Aiguille de Bionnassay', alt: 4052, lat: 45.8369, lng: 6.7861 },
    { name: 'Dent du Géant', alt: 4013, lat: 45.8631, lng: 6.9531 },
    { name: 'Aiguille du Chardonnet', alt: 3824, lat: 45.9689, lng: 7.0019 },
    { name: 'Mont Dolent', alt: 3820, lat: 45.9217, lng: 7.0461 },
    { name: 'Aiguille du Tour', alt: 3544, lat: 45.9961, lng: 7.0069 },
    { name: 'Le Buet', alt: 3096, lat: 46.0222, lng: 6.8508 },
    { name: 'Le Brévent', alt: 2525, lat: 45.9339, lng: 6.8375 },
    { name: 'Pointe Percée', alt: 2750, lat: 45.9575, lng: 6.5542 },
    { name: 'Mont Charvin', alt: 2409, lat: 45.8039, lng: 6.4186 },
    { name: 'La Tournette', alt: 2351, lat: 45.8258, lng: 6.2558 },
    { name: 'Arcalod', alt: 2217, lat: 45.6806, lng: 6.2239 },
    { name: 'Trélod', alt: 2181, lat: 45.7194, lng: 6.2089 },

    // Massif du Vercors
    { name: 'Grand Veymont', alt: 2341, lat: 44.8703, lng: 5.5256 },
    { name: 'Mont Aiguille', alt: 2087, lat: 44.8489, lng: 5.5539 },
    { name: 'Grande Moucherolle', alt: 2284, lat: 45.0044, lng: 5.5647 },
    { name: 'Petite Moucherolle', alt: 2156, lat: 44.9961, lng: 5.5658 },
    { name: 'Roc Cornafion', alt: 2049, lat: 45.0347, lng: 5.5978 },
    { name: 'Pic Saint-Michel', alt: 1966, lat: 45.1017, lng: 5.6139 },
    { name: 'Le Moucherotte', alt: 1901, lat: 45.1486, lng: 5.6372 },
    { name: 'Sommet du Gerbier', alt: 2109, lat: 45.0189, lng: 5.5861 },
    { name: 'Montagne du Glandasse', alt: 2041, lat: 44.7500, lng: 5.4667 },
    { name: 'Le Jocou', alt: 2051, lat: 44.7214, lng: 5.6375 },
    { name: 'Roc de Toulau', alt: 1581, lat: 44.9458, lng: 5.3181 },
    { name: 'Pierre Chauve', alt: 1308, lat: 44.9317, lng: 5.1611 },
    { name: 'Bec de l\'Orient', alt: 1554, lat: 45.2289, lng: 5.5392 },
    { name: 'Signal de Nave', alt: 1609, lat: 45.2103, lng: 5.5489 },

    // Chartreuse
    { name: 'Chamechaude', alt: 2082, lat: 45.2878, lng: 5.7903 },
    { name: 'Dent de Crolles', alt: 2062, lat: 45.3025, lng: 5.8547 },
    { name: 'Grand Som', alt: 2026, lat: 45.3642, lng: 5.8117 },
    { name: 'Grande Sure', alt: 1924, lat: 45.3375, lng: 5.7008 },
    { name: 'Charmant Som', alt: 1867, lat: 45.2972, lng: 5.7647 },
    { name: 'Mont Granier', alt: 1933, lat: 45.4642, lng: 5.9281 },
    { name: 'L\'Aulp du Seuil', alt: 1860, lat: 45.3472, lng: 5.8858 },
    { name: 'La Pinéa', alt: 1771, lat: 45.2889, lng: 5.7383 },

    // Belledonne
    { name: 'Grand Pic de Belledonne', alt: 2977, lat: 45.1725, lng: 5.9903 },
    { name: 'Croix de Belledonne', alt: 2926, lat: 45.1764, lng: 5.9869 },
    { name: 'Rocher Blanc', alt: 2928, lat: 45.2417, lng: 6.0658 },
    { name: 'Pic du Grand Doménon', alt: 2802, lat: 45.1561, lng: 5.9789 },
    { name: 'Le Grand Colon', alt: 2394, lat: 45.1528, lng: 5.9189 },

    // Écrins & Oisans
    { name: 'Barre des Écrins', alt: 4102, lat: 44.9228, lng: 6.3589 },
    { name: 'Dôme des Écrins', alt: 4015, lat: 44.9264, lng: 6.3556 },
    { name: 'La Meije', alt: 3984, lat: 45.0061, lng: 6.3131 },
    { name: 'Ailefroide', alt: 3954, lat: 44.8967, lng: 6.3567 },
    { name: 'Mont Pelvoux', alt: 3946, lat: 44.9128, lng: 6.3908 },
    { name: 'Pic Sans Nom', alt: 3913, lat: 44.9083, lng: 6.3639 },
    { name: 'Le Râteau', alt: 3809, lat: 45.0133, lng: 6.2758 },
    { name: 'La Grande Ruine', alt: 3765, lat: 44.9789, lng: 6.3331 },
    { name: 'Pic Coolidge', alt: 3775, lat: 44.9167, lng: 6.3556 },
    { name: 'Roche Faurio', alt: 3730, lat: 44.9458, lng: 6.3667 },
    { name: 'Les Bans', alt: 3669, lat: 44.8686, lng: 6.3353 },
    { name: 'Roche de la Muzelle', alt: 3465, lat: 44.9589, lng: 6.1139 },
    { name: 'Le Taillefer', alt: 2857, lat: 45.0389, lng: 5.9239 },
    { name: 'Pic de l\'Étendard', alt: 3464, lat: 45.1833, lng: 6.1833 },

    // Vanoise
    { name: 'Grande Casse', alt: 3855, lat: 45.4217, lng: 6.7831 },
    { name: 'Mont Pourri', alt: 3779, lat: 45.5333, lng: 6.8589 },
    { name: 'Dent Parrachée', alt: 3697, lat: 45.2958, lng: 6.7458 },
    { name: 'Grande Motte', alt: 3653, lat: 45.4117, lng: 6.8722 },

    // Dévoluy & Alpes du Sud
    { name: 'Grande Tête de l\'Obiou', alt: 2789, lat: 44.7778, lng: 5.8361 },
    { name: 'Grand Ferrand', alt: 2758, lat: 44.7333, lng: 5.8167 },
    { name: 'Pic de Bure', alt: 2709, lat: 44.6278, lng: 5.9333 },
    { name: 'Mont Viso', alt: 3841, lat: 44.6672, lng: 7.0906 },
    { name: 'Cime du Gélas', alt: 3143, lat: 44.1250, lng: 7.3833 },
    { name: 'Mont Argentera', alt: 3297, lat: 44.1789, lng: 7.3117 },
    { name: 'Mont Pelat', alt: 3051, lat: 44.2611, lng: 6.7028 },

    // Pyrénées
    { name: 'Pic d\'Aneto', alt: 3404, lat: 42.6322, lng: 0.6578 },
    { name: 'Mont Perdu', alt: 3355, lat: 42.6756, lng: 0.0339 },
    { name: 'Vignemale', alt: 3298, lat: 42.7739, lng: -0.1472 },
    { name: 'Pic du Taillon', alt: 3144, lat: 42.6925, lng: -0.0508 },
    { name: 'Pic Long', alt: 3192, lat: 42.8033, lng: 0.1008 },
    { name: 'Pic de Néouvielle', alt: 3091, lat: 42.8361, lng: 0.1167 },
    { name: 'Pic du Midi d\'Ossau', alt: 2884, lat: 42.8428, lng: -0.4286 },
    { name: 'Pic du Midi de Bigorre', alt: 2877, lat: 42.9367, lng: 0.1411 },
    { name: 'Pic du Canigou', alt: 2784, lat: 42.5189, lng: 2.4567 },
    { name: 'Pic du Carlit', alt: 2921, lat: 42.5703, lng: 1.9317 },

    // Massif Central & Volcans
    { name: 'Puy de Sancy', alt: 1885, lat: 45.5294, lng: 2.8156 },
    { name: 'Plomb du Cantal', alt: 1855, lat: 45.0600, lng: 2.7600 },
    { name: 'Puy Mary', alt: 1783, lat: 45.1189, lng: 2.6778 },
    { name: 'Mont Mézenc', alt: 1753, lat: 44.9125, lng: 4.1542 },
    { name: 'Mont Lozère', alt: 1699, lat: 44.4258, lng: 3.7389 },
    { name: 'Mont Aigoual', alt: 1565, lat: 44.1219, lng: 3.5794 },
    { name: 'Puy de Dôme', alt: 1465, lat: 45.7725, lng: 2.9642 },

    // Jura
    { name: 'Crêt de la Neige', alt: 1720, lat: 46.2731, lng: 5.9431 },
    { name: 'Le Reculet', alt: 1718, lat: 46.2575, lng: 5.9292 },
    { name: 'La Dôle', alt: 1677, lat: 46.4258, lng: 6.1006 },
    { name: 'Mont d\'Or', alt: 1463, lat: 46.7333, lng: 6.3500 },

    // Vosges
    { name: 'Grand Ballon', alt: 1424, lat: 47.9019, lng: 7.1003 },
    { name: 'Le Hohneck', alt: 1363, lat: 48.0378, lng: 7.0164 },
    { name: 'Ballon d\'Alsace', alt: 1247, lat: 47.8189, lng: 6.8406 },

    // Corse
    { name: 'Monte Cinto', alt: 2706, lat: 42.3789, lng: 8.9467 },
    { name: 'Monte Rotondo', alt: 2622, lat: 42.2158, lng: 9.0589 },
    { name: 'Paglia Orba', alt: 2525, lat: 42.3428, lng: 8.8833 },
    { name: 'Aiguilles de Bavella', alt: 1899, lat: 41.7961, lng: 9.2247 }
];

// 3. Base toponymique des villes & communes
const KNOWN_CITIES_CATALOG = [
    { name: 'Grenoble', lat: 45.1885, lng: 5.7245, type: 'city', population: 158000 },
    { name: 'Lyon', lat: 45.7640, lng: 4.8357, type: 'city', population: 522000 },
    { name: 'Valence', lat: 44.9333, lng: 4.8917, type: 'city', population: 64000 },
    { name: 'Chambéry', lat: 45.5646, lng: 5.9178, type: 'city', population: 59000 },
    { name: 'Annecy', lat: 45.8992, lng: 6.1294, type: 'city', population: 131000 },
    { name: 'Genève', lat: 46.2044, lng: 6.1432, type: 'city', population: 203000 },
    { name: 'Chamonix-Mont-Blanc', lat: 45.9237, lng: 6.8694, type: 'town', population: 8600 },
    { name: 'Villard-de-Lans', lat: 45.0706, lng: 5.5513, type: 'town', population: 4200 },
    { name: 'Autrans', lat: 45.1760, lng: 5.5442, type: 'village', population: 3000 },
    { name: 'Saint-Marcellin', lat: 45.1539, lng: 5.3203, type: 'town', population: 7800 },
    { name: 'Saint-Martin-en-Vercors', lat: 45.0216, lng: 5.4428, type: 'village', population: 400 },
    { name: 'Vassieux-en-Vercors', lat: 44.8961, lng: 5.3708, type: 'village', population: 330 },
    { name: 'Die', lat: 44.7544, lng: 5.3719, type: 'town', population: 4700 },
    { name: 'Briançon', lat: 44.8994, lng: 6.6433, type: 'town', population: 11000 },
    { name: 'Gap', lat: 44.5594, lng: 6.0797, type: 'city', population: 41000 },
    { name: 'Albertville', lat: 45.6756, lng: 6.3928, type: 'city', population: 20000 },
    { name: 'Bourg-Saint-Maurice', lat: 45.6178, lng: 6.7686, type: 'town', population: 7200 },
    { name: 'Saint-Jean-de-Maurienne', lat: 45.2764, lng: 6.3458, type: 'town', population: 7700 },
    { name: 'Voiron', lat: 45.3653, lng: 5.5897, type: 'city', population: 20000 },
    { name: 'Romans-sur-Isère', lat: 45.0461, lng: 5.0506, type: 'city', population: 33000 },
    { name: 'Crest', lat: 44.7289, lng: 5.0217, type: 'town', population: 8700 },
    { name: 'Nyons', lat: 44.3606, lng: 5.1408, type: 'town', population: 6800 },
    { name: 'Digne-les-Bains', lat: 44.0928, lng: 6.2361, type: 'town', population: 16000 },
    { name: 'Sisteron', lat: 44.1958, lng: 5.9431, type: 'town', population: 7600 },
    { name: 'Manosque', lat: 43.8333, lng: 5.7833, type: 'city', population: 23000 },
    { name: 'Aix-en-Provence', lat: 43.5297, lng: 5.4474, type: 'city', population: 147000 },
    { name: 'Marseille', lat: 43.2965, lng: 5.3698, type: 'city', population: 873000 },
    { name: 'Nice', lat: 43.7102, lng: 7.2620, type: 'city', population: 343000 },
    { name: 'Cannes', lat: 43.5528, lng: 7.0174, type: 'city', population: 74000 },
    { name: 'Toulon', lat: 43.1242, lng: 5.9280, type: 'city', population: 180000 },
    { name: 'Montpellier', lat: 43.6108, lng: 3.8767, type: 'city', population: 300000 },
    { name: 'Nîmes', lat: 43.8367, lng: 4.3601, type: 'city', population: 148000 },
    { name: 'Avignon', lat: 43.9493, lng: 4.8055, type: 'city', population: 92000 },
    { name: 'Alès', lat: 44.1281, lng: 4.0817, type: 'city', population: 42000 },
    { name: 'Mende', lat: 44.5181, lng: 3.5008, type: 'town', population: 12000 },
    { name: 'Millau', lat: 44.0986, lng: 3.0783, type: 'town', population: 22000 },
    { name: 'Rodez', lat: 44.3517, lng: 2.5758, type: 'city', population: 24000 },
    { name: 'Aurillac', lat: 44.9283, lng: 2.4456, type: 'city', population: 25000 },
    { name: 'Clermont-Ferrand', lat: 45.7772, lng: 3.0870, type: 'city', population: 147000 },
    { name: 'Le Puy-en-Velay', lat: 45.0433, lng: 3.8853, type: 'city', population: 19000 },
    { name: 'Saint-Étienne', lat: 45.4397, lng: 4.3872, type: 'city', population: 174000 },
    { name: 'Pau', lat: 43.2951, lng: -0.3708, type: 'city', population: 77000 },
    { name: 'Tarbes', lat: 43.2328, lng: 0.0781, type: 'city', population: 43000 },
    { name: 'Lourdes', lat: 43.0947, lng: -0.0458, type: 'town', population: 13000 },
    { name: 'Cauterets', lat: 42.8889, lng: -0.1139, type: 'village', population: 900 },
    { name: 'Saint-Lary-Soulan', lat: 42.8167, lng: 0.3167, type: 'village', population: 850 },
    { name: 'Bagnères-de-Luchon', lat: 42.7917, lng: 0.5944, type: 'town', population: 2200 },
    { name: 'Foix', lat: 42.9658, lng: 1.6067, type: 'town', population: 9600 },
    { name: 'Perpignan', lat: 42.6986, lng: 2.8956, type: 'city', population: 120000 },
    { name: 'Toulouse', lat: 43.6047, lng: 1.4442, type: 'city', population: 498000 },
    { name: 'Besançon', lat: 47.2378, lng: 6.0244, type: 'city', population: 118000 },
    { name: 'Pontarlier', lat: 46.9067, lng: 6.3550, type: 'town', population: 18000 },
    { name: 'Saint-Claude', lat: 46.3889, lng: 5.8642, type: 'town', population: 9000 },
    { name: 'Mulhouse', lat: 47.7508, lng: 7.3359, type: 'city', population: 108000 },
    { name: 'Colmar', lat: 48.0794, lng: 7.3582, type: 'city', population: 69000 },
    { name: 'Strasbourg', lat: 48.5734, lng: 7.7521, type: 'city', population: 290000 },
    { name: 'Gérardmer', lat: 48.0717, lng: 6.8789, type: 'town', population: 8000 },
    { name: 'Bastia', lat: 42.7028, lng: 9.4500, type: 'city', population: 48000 },
    { name: 'Ajaccio', lat: 41.9267, lng: 8.7369, type: 'city', population: 73000 },
    { name: 'Corte', lat: 42.3061, lng: 9.1508, type: 'town', population: 7500 },
    { name: 'Porto-Vecchio', lat: 41.5917, lng: 9.2792, type: 'town', population: 11000 },

    // Vercors, Chartreuse, Belledonne & Oisans
    { name: 'Lans-en-Vercors', lat: 45.1278, lng: 5.5878, type: 'town', population: 2700 },
    { name: 'Méaudre', lat: 45.1667, lng: 5.5250, type: 'village', population: 1400 },
    { name: 'La Chapelle-en-Vercors', lat: 44.9678, lng: 5.4167, type: 'village', population: 750 },
    { name: 'Pont-en-Royans', lat: 45.0628, lng: 5.3433, type: 'village', population: 800 },
    { name: 'Saint-Laurent-en-Royans', lat: 45.0278, lng: 5.3267, type: 'village', population: 1400 },
    { name: 'Mens', lat: 44.8167, lng: 5.7500, type: 'village', population: 1400 },
    { name: 'Clelles', lat: 44.8278, lng: 5.6222, type: 'village', population: 550 },
    { name: 'Monestier-de-Clermont', lat: 44.9167, lng: 5.6333, type: 'town', population: 1400 },
    { name: 'La Mure', lat: 44.9056, lng: 5.7878, type: 'town', population: 5000 },
    { name: 'Vizille', lat: 45.0750, lng: 5.7722, type: 'town', population: 7400 },
    { name: 'Crolles', lat: 45.2861, lng: 5.8833, type: 'town', population: 8300 },
    { name: 'Le Touvet', lat: 45.3583, lng: 5.9472, type: 'town', population: 3100 },
    { name: 'Saint-Pierre-de-Chartreuse', lat: 45.3428, lng: 5.8156, type: 'village', population: 1000 },
    { name: 'Le Bourg-d\'Oisans', lat: 45.0542, lng: 6.0306, type: 'town', population: 3300 },
    { name: 'Alpe d\'Huez', lat: 45.0903, lng: 6.0689, type: 'village', population: 1400 },
    { name: 'Les Deux Alpes', lat: 45.0083, lng: 6.1222, type: 'village', population: 1900 },
    { name: 'Allevard', lat: 45.3933, lng: 6.0744, type: 'town', population: 4100 },

    // Savoie & Haute-Savoie
    { name: 'Sallanches', lat: 45.9367, lng: 6.6306, type: 'town', population: 17000 },
    { name: 'Saint-Gervais-les-Bains', lat: 45.8917, lng: 6.7117, type: 'town', population: 5600 },
    { name: 'Megève', lat: 45.8567, lng: 6.6178, type: 'town', population: 3000 },
    { name: 'Les Houches', lat: 45.8906, lng: 6.7978, type: 'town', population: 3000 },
    { name: 'Morzine', lat: 46.1792, lng: 6.7089, type: 'town', population: 2800 },
    { name: 'Les Gets', lat: 46.1583, lng: 6.6694, type: 'village', population: 1250 },
    { name: 'Samoëns', lat: 46.0833, lng: 6.7278, type: 'village', population: 2400 },
    { name: 'Cluses', lat: 46.0600, lng: 6.5789, type: 'town', population: 17000 },
    { name: 'Bonneville', lat: 46.0783, lng: 6.4083, type: 'town', population: 13000 },
    { name: 'Thonon-les-Bains', lat: 46.3708, lng: 6.4789, type: 'city', population: 36000 },
    { name: 'Évian-les-Bains', lat: 46.4000, lng: 6.5861, type: 'town', population: 9100 },
    { name: 'Moûtiers', lat: 45.4833, lng: 6.5333, type: 'town', population: 3500 },
    { name: 'Modane', lat: 45.2000, lng: 6.6700, type: 'town', population: 3100 },
    { name: 'Courchevel', lat: 45.4144, lng: 6.6342, type: 'village', population: 2300 },
    { name: 'Méribel', lat: 45.3967, lng: 6.5656, type: 'village', population: 2000 },
    { name: 'Val-d\'Isère', lat: 45.4478, lng: 6.9806, type: 'village', population: 1600 },
    { name: 'Tignes', lat: 45.4683, lng: 6.9083, type: 'village', population: 2000 },
    { name: 'Beaufort', lat: 45.7178, lng: 6.5744, type: 'village', population: 2000 },

    // Pyrénées
    { name: 'Argelès-Gazost', lat: 43.0039, lng: -0.0989, type: 'town', population: 2900 },
    { name: 'Luz-Saint-Sauveur', lat: 42.8717, lng: -0.0017, type: 'village', population: 950 },
    { name: 'Barèges', lat: 42.8917, lng: 0.0650, type: 'village', population: 160 },
    { name: 'Bagnères-de-Bigorre', lat: 43.0644, lng: 0.1492, type: 'town', population: 7100 },
    { name: 'Arreau', lat: 42.9056, lng: 0.3589, type: 'village', population: 800 },
    { name: 'Font-Romeu', lat: 42.5028, lng: 2.0408, type: 'village', population: 1900 },
    { name: 'Ax-les-Thermes', lat: 42.7203, lng: 1.8389, type: 'village', population: 1300 },
    { name: 'Tarascon-sur-Ariège', lat: 42.8458, lng: 1.6067, type: 'town', population: 3100 },
    { name: 'Saint-Girons', lat: 42.9833, lng: 1.1444, type: 'town', population: 6400 },
    { name: 'Oloron-Sainte-Marie', lat: 43.1939, lng: -0.6083, type: 'town', population: 10600 },
    { name: 'Laruns', lat: 42.9878, lng: -0.4264, type: 'village', population: 1200 }
];

// 4. Extraction des sommets (Overpass + Geoapify + Mapbox + Catalogue + Affinage DEM)
function normalizeToponymName(name) {
    if (!name) return '';
    return String(name)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/['’`-]/g, ' ')
        .replace(/^(le|la|les|l)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function projectLatLngToPosterNorm(lat, lng, bbox) {
    const rad = (v) => Math.max(-85.05112878, Math.min(85.05112878, v)) * Math.PI / 180;
    const mercY = (v) => (1 - Math.log(Math.tan(rad(v)) + 1 / Math.cos(rad(v))) / Math.PI) / 2;
    const mx = (lng + 180) / 360;
    const my = mercY(lat);
    if (bbox && bbox.uVec) {
        const dx = mx - bbox.origin.x;
        const dy = my - bbox.origin.y;
        return {
            x: (dx * bbox.vVec.y - dy * bbox.vVec.x) / bbox.det,
            y: (bbox.uVec.x * dy - bbox.uVec.y * dx) / bbox.det
        };
    }
    const northY = mercY(bbox.north);
    const southY = mercY(bbox.south);
    const normX = (lng - bbox.west) / ((bbox.east - bbox.west) || 1e-9);
    const normY = (my - northY) / ((southY - northY) || 1e-9);
    return { x: normX, y: normY };
}

function deduplicateAndSelectPeaks(candidates, gridW, maxCount = 22) {
    const radius = Math.max(12, Math.round(gridW * 0.035));
    const ordered = [...candidates]
        .filter(p => p && p.isNamed && p.name && !p.name.toUpperCase().startsWith('PT.') && p.name !== 'Sommet')
        .sort((a, b) => {
            const pDiff = (b.sourcePriority || 0) - (a.sourcePriority || 0);
            if (pDiff !== 0) return pDiff;
            return (b.alt || 0) - (a.alt || 0);
        });

    // 1. Dédoublonnage strict par nom normalisé et proximité immédiate (la source prioritaire gagne)
    const uniqueByNameAndPos = [];
    for (const p of ordered) {
        const pNorm = normalizeToponymName(p.name);
        const dup = uniqueByNameAndPos.find(existing => {
            const eNorm = normalizeToponymName(existing.name);
            if (pNorm && eNorm && pNorm === eNorm) return true;
            return haversineDistanceMeters(existing.lat, existing.lng, p.lat, p.lng) < 700;
        });
        if (!dup) {
            uniqueByNameAndPos.push(p);
        } else if ((p.alt || 0) > (dup.alt || 0) && (p.sourcePriority || 0) >= (dup.sourcePriority || 0)) {
            dup.alt = p.alt;
        }
    }

    // 2. Tri final par altitude décroissante et espacement visuel propre
    uniqueByNameAndPos.sort((a, b) => (b.alt || 0) - (a.alt || 0));
    const finalPeaks = [];
    for (const p of uniqueByNameAndPos) {
        const tooClose = finalPeaks.some(fp => Math.hypot(fp.gridX - p.gridX, fp.gridY - p.gridY) < radius * 1.15);
        if (!tooClose && finalPeaks.length < maxCount) {
            finalPeaks.push(p);
        }
    }
    return finalPeaks;
}

/**
 * Extraction ultra-rapide (< 250 ms) des villes et sommets depuis les tuiles vectorielles OpenFreeMap (Cloudflare CDN)
 */
async function fetchFastMvtToponymy(bbox, gridW, gridH) {
    const peaks = [];
    const cities = [];
    try {
        await ensurePbfLoaded();
        const PbfClass = (typeof Pbf !== 'undefined' ? Pbf : (typeof window !== 'undefined' ? window.Pbf : null));
        if (!PbfClass) return { peaks, cities };

        const tileUrlTemplate = await getOpenFreeMapTileTemplate();
        function mercatorY(lat) {
            const rad = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
            return Math.log(Math.tan(Math.PI / 4 + rad / 2));
        }

        const northNormY = (1 - mercatorY(bbox.north) / Math.PI) / 2;
        const southNormY = (1 - mercatorY(bbox.south) / Math.PI) / 2;
        const westNormX = (bbox.west + 180) / 360;
        const eastNormX = (bbox.east + 180) / 360;
        const deltaNormX = eastNormX - westNormX;
        const deltaNormY = southNormY - northNormY;

        const maxSpan = Math.max(bbox.east - bbox.west, bbox.north - bbox.south);
        let z = 12;
        if (maxSpan > 0.65) z = 10;
        else if (maxSpan > 0.24) z = 11;

        const numTiles = Math.pow(2, z);
        const minTx = Math.max(0, Math.floor(westNormX * numTiles));
        const maxTx = Math.min(numTiles - 1, Math.floor(eastNormX * numTiles));
        const minTy = Math.max(0, Math.floor(northNormY * numTiles));
        const maxTy = Math.min(numTiles - 1, Math.floor(southNormY * numTiles));

        const tileRequests = [];
        for (let tx = minTx; tx <= maxTx; tx++) {
            for (let ty = minTy; ty <= maxTy; ty++) {
                if (tileRequests.length < 9) tileRequests.push({ z, tx, ty });
            }
        }

        const buffers = await Promise.all(tileRequests.map(async (t) => {
            const u = tileUrlTemplate.replace('{z}', t.z).replace('{x}', t.tx).replace('{y}', t.ty);
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 2500);
            try {
                const res = await fetch(u, { signal: ctrl.signal });
                clearTimeout(timer);
                if (!res.ok) return null;
                return { ...t, buffer: await res.arrayBuffer() };
            } catch (e) {
                clearTimeout(timer);
                return null;
            }
        }));

        for (const t of buffers) {
            if (!t || !t.buffer || !t.buffer.byteLength) continue;
            let tile;
            try {
                tile = new VectorTile(new PbfClass(new Uint8Array(t.buffer)));
            } catch (e) { continue; }

            const toNormPt = (p, extent) => {
                const gx = (t.tx + p.x / extent) / numTiles;
                const gy = (t.ty + p.y / extent) / numTiles;
                return {
                    x: (gx - westNormX) / deltaNormX,
                    y: (gy - northNormY) / deltaNormY,
                    ptGx: gx,
                    ptGy: gy
                };
            };

            const placeLayer = tile.layers.place;
            if (placeLayer) {
                for (let i = 0; i < placeLayer.length; i++) {
                    const f = placeLayer.feature(i);
                    const props = f.properties || {};
                    const name = props.name || props['name:fr'] || props['name:en'];
                    if (!name) continue;
                    const cls = props.class || 'village';
                    if (cls === 'country' || cls === 'state' || cls === 'province') continue;

                    const geom = f.loadGeometry();
                    if (!geom || !geom[0] || !geom[0][0]) continue;
                    const np = toNormPt(geom[0][0], f.extent);
                    if (np.x < 0.02 || np.x > 0.98 || np.y < 0.02 || np.y > 0.98) continue;

                    const lon = np.ptGx * 360 - 180;
                    const latRad = Math.PI * (1 - 2 * np.ptGy);
                    const lat = 180 / Math.PI * (2 * Math.atan(Math.exp(latRad)) - Math.PI / 2);
                    const pop = props.population || 0;
                    const score = cls === 'city' ? 4 : (cls === 'town' ? 3 : (pop >= 1500 ? 2 : 1));
                    cities.push({
                        gridX: np.x * (gridW - 1),
                        gridY: np.y * (gridH - 1),
                        lat,
                        lng: lon,
                        name: name.trim(),
                        type: cls,
                        score,
                        population: pop
                    });
                }
            }

            const peakLayer = tile.layers.mountain_peak;
            if (peakLayer) {
                for (let i = 0; i < peakLayer.length; i++) {
                    const f = peakLayer.feature(i);
                    const props = f.properties || {};
                    const name = props.name || props['name:fr'] || props['name:en'];
                    if (!name) continue;
                    const geom = f.loadGeometry();
                    if (!geom || !geom[0] || !geom[0][0]) continue;
                    const np = toNormPt(geom[0][0], f.extent);
                    if (np.x < 0.02 || np.x > 0.98 || np.y < 0.02 || np.y > 0.98) continue;

                    const lon = np.ptGx * 360 - 180;
                    const latRad = Math.PI * (1 - 2 * np.ptGy);
                    const lat = 180 / Math.PI * (2 * Math.atan(Math.exp(latRad)) - Math.PI / 2);
                    const ele = props.ele ? Math.round(Number(props.ele)) : 0;
                    peaks.push({
                        gridX: np.x * (gridW - 1),
                        gridY: np.y * (gridH - 1),
                        lat,
                        lng: lon,
                        alt: isNaN(ele) ? 0 : ele,
                        name: name.trim(),
                        isNamed: true,
                        sourcePriority: 3
                    });
                }
            }
        }
    } catch (e) {
        console.warn('MVT toponymie rapide:', e);
    }
    return { peaks, cities };
}

async function extractMountainPeaks(grid, gridW, gridH, bbox, minAltitude = 100) {
    const radius = Math.max(12, Math.round(gridW * 0.035));
    const peaks = [];

    function addPeakCandidate(lat, lng, name, altitude, isNamed = true, sourcePriority = 2) {
        if (!name || isNaN(lat) || isNaN(lng)) return;
        const cleanName = name.replace(/^Sommet$/i, '').trim();
        // Exclusion stricte de toute cote anonyme type PT.803M ou Point cote
        if (!cleanName || cleanName.toUpperCase().startsWith('PT.') || cleanName.toUpperCase().startsWith('POINT ') || cleanName.toUpperCase().startsWith('COTE ')) return;

        const proj = projectLatLngToPosterNorm(lat, lng, bbox);
        if (proj.x < 0.02 || proj.x > 0.98 || proj.y < 0.02 || proj.y > 0.98) return;

        const gx = proj.x * (gridW - 1);
        const gy = proj.y * (gridH - 1);

        let alt = altitude;
        if (!alt || isNaN(alt) || alt <= 0) {
            const ix = Math.min(gridW - 1, Math.max(0, Math.round(gx)));
            const iy = Math.min(gridH - 1, Math.max(0, Math.round(gy)));
            alt = Math.round(grid[iy * gridW + ix]);
        }

        if (alt < minAltitude) return;

        const normName = normalizeToponymName(cleanName);
        const dup = peaks.find(p =>
            (normName && normalizeToponymName(p.name) === normName) ||
            haversineDistanceMeters(p.lat, p.lng, lat, lng) < 700
        );
        if (dup) {
            if (sourcePriority > (dup.sourcePriority || 0)) {
                dup.lat = lat;
                dup.lng = lng;
                dup.gridX = gx;
                dup.gridY = gy;
                dup.name = cleanName;
                dup.sourcePriority = sourcePriority;
                if (alt > 0) dup.alt = alt;
            } else if (alt > dup.alt && sourcePriority >= (dup.sourcePriority || 0)) {
                dup.alt = alt;
            }
            return;
        }

        peaks.push({
            gridX: gx,
            gridY: gy,
            lat,
            lng,
            alt,
            name: cleanName,
            isNamed: true,
            sourcePriority
        });
    }

    // 1. Requetes d'API sans blocage CORS (Course parallele Overpass rapide + Geoapify + Mapbox)
    try {
        const overpassPeakQuery = `[out:json][timeout:5];(node["natural"~"peak|volcano"]["name"](${bbox.south.toFixed(4)},${bbox.west.toFixed(4)},${bbox.north.toFixed(4)},${bbox.east.toFixed(4)}););out body 120;`;
        const apiCalls = [
            queryOverpassFastRace(overpassPeakQuery, 2800),
            fetchPlacesFromGeoapify(bbox, 'natural.mountain', 2800),
            fetchPlacesFromMapboxTilequery(bbox, 'mountain_peak', 2800)
        ];
        const results = await Promise.allSettled(apiCalls);
        
        // Traitement Overpass (priorite maximale : coordonnees exactes OSM)
        if (results[0].status === 'fulfilled' && Array.isArray(results[0].value)) {
            for (const el of results[0].value) {
                if (el.tags && el.tags.name) {
                    const alt = el.tags.ele ? parseInt(el.tags.ele, 10) : 0;
                    addPeakCandidate(el.lat, el.lon, el.tags.name, alt, true, 4);
                }
            }
        }
        // Traitement Geoapify & Mapbox
        for (let i = 1; i < results.length; i++) {
            const res = results[i];
            if (res.status === 'fulfilled' && Array.isArray(res.value)) {
                for (const p of res.value) {
                    addPeakCandidate(p.lat, p.lng, p.name, p.alt, true, 2);
                }
            }
        }
    } catch (err) {
        console.warn("Requete APIs sommets :", err);
    }

    // 2. Base de sommets remarquables integree (repli uniquement si absent des sources live)
    for (const cat of KNOWN_SUMMITS_CATALOG) {
        if (cat.lat <= bbox.north && cat.lat >= bbox.south &&
            cat.lng >= bbox.west && cat.lng <= bbox.east) {
            addPeakCandidate(cat.lat, cat.lng, cat.name, cat.alt, true, 1);
        }
    }

    // 3. Affinage altimetrique sur la matrice DEM (uniquement pour ameliorer l'altitude, sans deplacer les pics OSM exacts)
    for (let y = radius; y < gridH - radius; y += 4) {
        for (let x = radius; x < gridW - radius; x += 4) {
            const val = grid[y * gridW + x];
            if (val < minAltitude) continue;

            let isMax = true;
            for (let dy = -radius; dy <= radius && isMax; dy += 3) {
                for (let dx = -radius; dx <= radius; dx += 3) {
                    if (dx === 0 && dy === 0) continue;
                    if (grid[(y + dy) * gridW + (x + dx)] >= val) {
                        isMax = false;
                        break;
                    }
                }
            }

            if (isMax) {
                const nearbyNamed = peaks.find(p => Math.hypot(p.gridX - x, p.gridY - y) < radius * 0.75);
                if (nearbyNamed && val > nearbyNamed.alt) {
                    nearbyNamed.alt = Math.round(val);
                }
            }
        }
    }

    return deduplicateAndSelectPeaks(peaks, gridW, 22);
}

// 5. Recherche vectorielle des villes & villages (geo.api.gouv departements + Overpass + Geoapify + Mapbox + Catalogue)
async function fetchCitiesAndVillages(bbox, gridW, gridH) {
    const rawPlaces = [];

    function addCityCandidate(lat, lng, name, type = 'village', population = 0, score = 1) {
        if (!name || isNaN(lat) || isNaN(lng)) return;
        const cleanName = name.trim();
        if (!cleanName) return;

        const proj = projectLatLngToPosterNorm(lat, lng, bbox);
        if (proj.x < 0.02 || proj.x > 0.98 || proj.y < 0.02 || proj.y > 0.98) return;

        const gx = proj.x * (gridW - 1);
        const gy = proj.y * (gridH - 1);

        // Deduplication geographique & par nom normalise
        const cNorm = normalizeToponymName(cleanName);
        const existing = rawPlaces.find(c =>
            (Math.abs(c.lat - lat) < 0.012 && Math.abs(c.lng - lng) < 0.012) ||
            (cNorm && normalizeToponymName(c.name) === cNorm && Math.abs(c.lat - lat) < 0.05)
        );

        if (existing) {
            if (population > existing.population) existing.population = population;
            if (score > existing.score) {
                existing.score = score;
                existing.type = type;
            }
            return;
        }

        rawPlaces.push({
            gridX: gx,
            gridY: gy,
            lat,
            lng,
            name: cleanName,
            type,
            score,
            population
        });
    }

    // 1-3. Execution entierement parallele : geo.api.gouv.fr (France) + Overpass rapide + APIs optionnelles
    const inFrance = (bbox.north <= 51.5 && bbox.south >= 41.0 && bbox.west >= -5.5 && bbox.east <= 10.0);

    const fetchFranceCommunesParallel = async () => {
        if (!inFrance) return;
        try {
            const sampleCoords = [
                [(bbox.north + bbox.south) / 2, (bbox.west + bbox.east) / 2],
                [bbox.north * 0.8 + bbox.south * 0.2, bbox.west * 0.8 + bbox.east * 0.2],
                [bbox.north * 0.2 + bbox.south * 0.8, bbox.west * 0.2 + bbox.east * 0.8]
            ];
            const deptCodes = new Set();
            await Promise.allSettled(sampleCoords.map(async ([lat, lon]) => {
                const ctrl = new AbortController();
                const tid = setTimeout(() => ctrl.abort(), 1800);
                try {
                    const r = await fetch(`https://geo.api.gouv.fr/communes?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&fields=codeDepartement`, { signal: ctrl.signal });
                    if (r.ok) {
                        const d = await r.json();
                        if (Array.isArray(d)) for (const it of d) if (it.codeDepartement) deptCodes.add(it.codeDepartement);
                    }
                } finally { clearTimeout(tid); }
            }));

            await Promise.allSettled([...deptCodes].map(async (dept) => {
                const ctrl = new AbortController();
                const tid = setTimeout(() => ctrl.abort(), 2800);
                try {
                    const res = await fetch(`https://geo.api.gouv.fr/departements/${dept}/communes?fields=nom,centre,population`, { signal: ctrl.signal });
                    if (!res.ok) return;
                    const list = await res.json();
                    if (!Array.isArray(list)) return;
                    for (const c of list) {
                        if (!c.centre || !c.centre.coordinates) continue;
                        const lon = c.centre.coordinates[0];
                        const lat = c.centre.coordinates[1];
                        if (lon < bbox.west || lon > bbox.east || lat < bbox.south || lat > bbox.north) continue;
                        const pop = c.population || 0;
                        const placeType = pop >= 25000 ? 'city' : (pop >= 3500 ? 'town' : 'village');
                        const score = pop >= 50000 ? 4 : (pop >= 15000 ? 3 : (pop >= 3000 ? 2 : 1));
                        addCityCandidate(lat, lon, c.nom, placeType, pop, score);
                    }
                } finally { clearTimeout(tid); }
            }));
        } catch (err) {
            console.warn("geo.api.gouv communes:", err);
        }
    };

    const fetchOverpassCitiesFast = async () => {
        const overpassCities = `[out:json][timeout:5];(node["place"~"city|town|village"]["name"](${bbox.south.toFixed(4)},${bbox.west.toFixed(4)},${bbox.north.toFixed(4)},${bbox.east.toFixed(4)}););out body 150;`;
        const osmPlaces = await queryOverpassFastRace(overpassCities, 2600);
        if (osmPlaces && Array.isArray(osmPlaces)) {
            for (const el of osmPlaces) {
                if (el.tags && el.tags.name) {
                    const pType = el.tags.place || 'village';
                    const pop = el.tags.population ? parseInt(el.tags.population, 10) : 0;
                    const score = pType === 'city' ? 4 : (pType === 'town' ? 3 : (pop >= 1500 ? 2 : 1));
                    addCityCandidate(el.lat, el.lon, el.tags.name, pType, pop, score);
                }
            }
        }
    };

    const fetchOptionalPlaces = async () => {
        const results = await Promise.allSettled([
            fetchPlacesFromMapboxTilequery(bbox, 'place_label', 2500),
            fetchPlacesFromGeoapify(bbox, 'populated_place', 2500)
        ]);
        for (const r of results) {
            if (r.status === 'fulfilled' && Array.isArray(r.value)) {
                for (const item of r.value) {
                    const pop = item.population || 0;
                    let score = 1;
                    let type = 'village';
                    if (item.type === 'city' || pop >= 25000) { score = 4; type = 'city'; }
                    else if (item.type === 'town' || pop >= 3500) { score = 3; type = 'town'; }
                    else { score = 2; type = 'village'; }
                    addCityCandidate(item.lat, item.lng, item.name, type, pop, score);
                }
            }
        }
    };

    await Promise.allSettled([
        fetchFranceCommunesParallel(),
        fetchOverpassCitiesFast(),
        fetchOptionalPlaces()
    ]);

    // 4. Completer avec le catalogue integre des villes et bourgs majeurs
    for (const cat of KNOWN_CITIES_CATALOG) {
        if (cat.lat <= bbox.north && cat.lat >= bbox.south &&
            cat.lng >= bbox.west && cat.lng <= bbox.east) {
            const pop = cat.population || 0;
            const score = cat.type === 'city' ? 4 : (cat.type === 'town' ? 3 : 2);
            addCityCandidate(cat.lat, cat.lng, cat.name, cat.type, pop, score);
        }
    }

    // 5. Distribution spatiale equilibree en 3 passes (grandes villes + villes moyennes + bourgs)
    const selected = [];
    const minSpacingLarge = Math.max(26, Math.round(gridW * 0.05));
    const minSpacingMedium = Math.max(18, Math.round(gridW * 0.035));
    const minSpacingSmall = Math.max(14, Math.round(gridW * 0.025));

    // Passe 1 : Grandes villes (score >= 4)
    const largeCities = rawPlaces.filter(c => c.score >= 4).sort((a, b) => b.population - a.population);
    for (const c of largeCities) {
        const tooClose = selected.some(sc => Math.hypot(sc.gridX - c.gridX, sc.gridY - c.gridY) < minSpacingLarge);
        if (!tooClose && selected.length < 8) {
            selected.push(c);
        }
    }

    // Passe 2 : Villes moyennes (score 2 ou 3, population entre 2500 et 30000) - Priorite garantie
    const mediumCities = rawPlaces.filter(c => (c.score === 3 || c.score === 2) && !selected.includes(c))
                                   .sort((a, b) => b.population - a.population);
    for (const c of mediumCities) {
        const tooClose = selected.some(sc => Math.hypot(sc.gridX - c.gridX, sc.gridY - c.gridY) < minSpacingMedium);
        if (!tooClose && selected.length < 22) {
            selected.push(c);
        }
    }

    // Passe 3 : Bourgs et villages pour combler harmonieusement les vallees et reliefs
    const remaining = rawPlaces.filter(c => !selected.includes(c)).sort((a, b) => b.population - a.population);
    for (const c of remaining) {
        const tooClose = selected.some(sc => Math.hypot(sc.gridX - c.gridX, sc.gridY - c.gridY) < minSpacingSmall);
        if (!tooClose && selected.length < 28) {
            selected.push(c);
        }
    }

    return selected;
}

/**
 * Détermine dynamiquement si une courbe de niveau est maîtresse (renforcée)
 * selon le pas et le multiplicateur choisi (×2, ×3, ×4, ×5, ×10, ou 1 pour tout, 0 pour aucune)
 */
function isContourMajor(c, step = 50, multiplier = 4) {
    if (multiplier === 1 || multiplier === '1') return true; // Toutes renforcées
    if (multiplier <= 0 || multiplier === 'none' || multiplier === '0') return false; // Aucune maîtresse (toutes fines)
    const m = Math.max(1, Math.round(Number(multiplier) || 4));
    const s = Math.max(1, Math.round(Number(step) || 50));
    const ele = Math.round(c.elevation !== undefined ? c.elevation : 0);
    return (ele % (s * m) === 0);
}

// Palettes et Thèmes Artistiques
const POSTER_THEMES = {
    emerald: {
        name: 'Émeraude & Blanc',
        bg: '#14382c',
        isDark: true,
        minorColor: 'rgba(255, 255, 255, 0.65)',
        majorColor: '#ffffff',
        peakColor: '#ffffff',
        textColor: '#f0fdf4',
        subtleLine: 'rgba(255, 255, 255, 0.25)',
        cardClass: 'theme-emerald'
    },
    dark: {
        name: 'Ardoise & Blanc',
        bg: '#0f172a',
        isDark: true,
        minorColor: 'rgba(255, 255, 255, 0.55)',
        majorColor: '#ffffff',
        peakColor: '#ffffff',
        textColor: '#f8fafc',
        subtleLine: 'rgba(255, 255, 255, 0.20)',
        cardClass: 'theme-dark'
    },
    blueprint: {
        name: 'Blueprint Cyan',
        bg: '#0d223a',
        isDark: true,
        minorColor: 'rgba(56, 189, 248, 0.60)',
        majorColor: '#e0f2fe',
        peakColor: '#38bdf8',
        textColor: '#e0f2fe',
        subtleLine: 'rgba(56, 189, 248, 0.30)',
        cardClass: 'theme-blueprint'
    },
    sepia: {
        name: 'Sépia Parchemin',
        bg: '#f5eedc',
        isDark: false,
        minorColor: 'rgba(62, 39, 23, 0.55)',
        majorColor: '#3e2723',
        peakColor: '#3e2723',
        textColor: '#3e2723',
        subtleLine: 'rgba(62, 39, 23, 0.22)',
        cardClass: 'theme-sepia'
    },
    gold: {
        name: 'Noir & Or (Champagne Mat)',
        bg: '#121315',
        isDark: true,
        minorColor: 'rgba(124, 109, 75, 0.72)',
        majorColor: '#C8AE72',
        peakColor: '#C8AE72',
        textColor: '#D4BE8A',
        subtleLine: 'rgba(200, 174, 114, 0.28)',
        cardClass: 'theme-gold'
    },
    philadelphia: {
        name: 'Philadelphie (Bleu & Argent)',
        bg: '#0f3342',
        isDark: true,
        minorColor: 'rgba(94, 234, 212, 0.60)',
        majorColor: '#c9d3dc',
        peakColor: '#c9d3dc',
        textColor: '#c9d3dc',
        subtleLine: 'rgba(201, 211, 220, 0.35)',
        cardClass: 'theme-dark'
    },
    transparent: {
        name: 'Fond Transparent',
        bg: 'transparent',
        isDark: true,
        minorColor: 'rgba(255, 255, 255, 0.70)',
        majorColor: '#ffffff',
        peakColor: '#ffffff',
        textColor: '#ffffff',
        subtleLine: 'rgba(255, 255, 255, 0.30)',
        cardClass: 'theme-dark'
    }
};

/**
 * ------------------------------------------------------------------------------
 * 2. GESTION DES CLÉS D'API & FLUX SÉCURISÉS (LOCALSTORAGE)
 * ------------------------------------------------------------------------------
 */
function getApiKeys() {
    const local = {
        mapbox: localStorage.getItem('topo_mapbox_token') || '',
        stadia: localStorage.getItem('topo_stadia_key') || '',
        carto: localStorage.getItem('topo_carto_key') || '',
        geoapify: localStorage.getItem('topo_geoapify_key') || ''
    };
    const file = window.TOPO_CONFIG || {};
    return {
        mapbox: local.mapbox || file.MAPBOX_TOKEN || EMBEDDED_PUBLIC_KEYS.mapbox || '',
        stadia: local.stadia || file.STADIA_KEY || '',
        carto: local.carto || file.CARTO_KEY || '',
        geoapify: local.geoapify || file.GEOAPIFY_KEY || EMBEDDED_PUBLIC_KEYS.geoapify || ''
    };
}

function getLabelsTileUrl() {
    const keys = getApiKeys();
    if (keys.carto) {
        return `https://a.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}.png?api_key=${encodeURIComponent(keys.carto)}`;
    }
    if (keys.stadia) {
        return `https://tiles.stadiamaps.com/tiles/stamen_toner_labels/{z}/{x}/{y}.png?api_key=${encodeURIComponent(keys.stadia)}`;
    }
    // Par défaut (100% gratuit, sans filigrane, sans inscription, CORS *)
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
}

/**
 * ------------------------------------------------------------------------------
 * 3. ÉTAT GLOBAL DE L'APPLICATION (APP STATE)
 * ------------------------------------------------------------------------------
 */
let studioFontRenderToken = 0;

const appState = {
    // Mode d'action principal : 'vector', 'raster', 'roads', 'relief', ou 'mix'
    activeMode: 'vector',
    navBasemapKey: 'openTopo', // Fond de carte interactif actif pour naviguer (commun à tous les modes)

    // Mise en page texte : 'poster' (Cartouche & Cadre), 'minimal' (Éditorial bas), 'pure' (0 texte)
    layoutMode: 'poster',

    map: null,
    baseLayer: null,
    rasterLayerKey: 'openTopo',
    formatKey: 'a4-portrait',
    customFormat: { w: 50, h: 70, unit: 'cm' },
    frameScale: 1.0,
    frameRotationDeg: 0,
    currentFrameGeo: null,
    themeKey: 'dark',
    alphaTone: 'light', // 'light' (aperçu fond clair / encre foncée) ou 'dark' (aperçu fond sombre / encre blanche)
    resolutionKey: 'hd',
    fontFamily: 'Montserrat',
    titleText: 'MASSIF DU VERCORS',
    subtitleText: '45.034° N, 5.512° E — ALPES FRANÇAISES',

    // Paramètres du Moteur Vectoriel Topo
    contourStep: 50,
    majorMultiplier: 4, // Multiplicateur de fréquence des courbes maîtresses (×2, ×3, ×4, ×5, ×10, ou 1)
    smoothingLevel: 3, // 0 à 8 (8 = arrondi maximal)
    noiseThreshold: 8,  // Curseur de filtrage des micro-points résiduels (0 à 40)
    filterNoise: true,
    showContours: true,
    showMajorContours: true,
    showPeaks: true,           // Affichage des sommets & altitudes (▲)
    showContourLabels: false,  // Graduations d'altitude sur les courbes (désactivées par défaut)
    showLabels: true,          // Villes & Communes (activées par défaut)
    citiesLevel: 'villages',   // 'major' | 'towns' | 'villages' | 'all'
    showScaleNorth: true,
    highlightTrails: true,     // Mode raster rando : faire ressortir les sentiers balisés

    // Paramètres du Moteur Relief Ombré (WebGL2 Shaded Relief)
    reliefDemSize: 1600,
    reliefShowContours: false,
    showReliefLayer: true,
    relief: {
        zFactor: 2.2,
        azimuth: 315,
        elevation: 30,
        enableShadows: true,
        shadowSoftness: 0.04,
        aoStrength: 0.55,
        smooth: 0.0,
        hypsoTint: 0.08,
        alphaMode: 0,           // 0 = Duotone opaque, 1 = Alpha (Ombres+Lumières), 2 = Alpha Ombres (Multiply)
        blendMode: 'source-over',
        plainLevel: 0.16,
        contrast: 1.25,
        gamma: 1.15,
        shadowColor: '#07080A',
        highlightColor: '#D4B66A'
    },

    // Paramètres du Mode Mix (Multi-calques)
    mixSettings: {
        includeRelief: true,
        includeContours: true,
        includeWater: true,
        includeRoads: false,
        contourStep: 50,
        roadsDensity: 'standard',
        demSize: 1600
    },

    // Paramètres du Moteur Routes & Fleuves
    roadsDensity: 'standard',  // 'all', 'standard', 'major', 'minimal'
    roadsIncludeWaterways: true,
    roadsIncludeWaterbodies: true,
    roadsIncludeMotorways: true,
    roadsIncludePrimary: true,
    roadsIncludeResidential: true,
    showWaterways: true,
    showWaterBodies: true,
    showMotorways: true,
    showRoadsMajor: true,
    showRoadsMinor: true,

    // Couleurs personnalisées en direct dans la page studio
    customColors: {
        bg: '#121315',          // Fond de l'affiche (bords, cartouche, texte)
        mapBg: '#121315',       // Fond de la carte sous les lignes
        linkBgs: true,          // Si true, les deux fonds sont liés
        isTransparent: false,
        isMapTransparent: false,
        majorColor: '#C8AE72',  // Courbes maîtresses (topo) / primary
        minorColor: '#7C6D4B',  // Courbes secondaires (topo) / secondary
        roadsMajorColor: '#C8AE72', // Grands axes urbains / primary
        roadsMinorColor: '#7C6D4B', // Rues secondaires / secondary
        water: '#1C1E22',       // Couleur des fleuves & plans d'eau
        waterColor: '#1C1E22',
        waterFillColor: '#1C1E22',
        citiesColor: '#D4BE8A', // Villes
        peaksColor: '#C8AE72',  // Sommets
        textColor: '#D4BE8A',   // Titres & cartouche
        majorWidth: 1.8,
        minorWidth: 0.9,
        roadsMajorWidth: 2.0,
        roadsMinorWidth: 0.8,
        waterWidth: 2.4
    },

    activePaletteKey: 'gold',
    paletteCustomModified: false,

    // Cache des données vectorielles compilées
    compiledData: null,
    toponymyReady: false,
    toponymyLoading: false,
    toponymyError: null,
    toponymyRequestId: 0,
    studioZoom: 'fit',

    sidebarCollapsed: false,
    currentBBox: null,
    currentCenter: null,

    // État Tracé GPX / Strava
    gpxTrack: null,
    gpxMapLayer: null,
    showGpxTrack: true,
    gpxColor: '#FC4C02',
    gpxWidth: 3.2,
    showGpxMarkers: true,
    showGpxHalo: true
};

/**
 * ------------------------------------------------------------------------------
 * 4. THÈME DE L'INTERFACE UTILISATEUR (LIGHT / DARK MODE)
 * ------------------------------------------------------------------------------
 */
function initUiTheme() {
    const savedTheme = localStorage.getItem('topo_ui_theme') || 'dark';
    setUiTheme(savedTheme);
}

function setUiTheme(theme) {
    document.documentElement.setAttribute('data-ui-theme', theme);
    localStorage.setItem('topo_ui_theme', theme);

    const isLight = theme === 'light';
    const iconDark = document.getElementById('theme-icon-dark');
    const iconLight = document.getElementById('theme-icon-light');
    const studioIconDark = document.getElementById('studio-theme-icon-dark');
    const studioIconLight = document.getElementById('studio-theme-icon-light');

    if (iconDark) iconDark.style.display = isLight ? 'none' : 'block';
    if (iconLight) iconLight.style.display = isLight ? 'block' : 'none';
    if (studioIconDark) studioIconDark.style.display = isLight ? 'none' : 'block';
    if (studioIconLight) studioIconLight.style.display = isLight ? 'block' : 'none';
}

function toggleUiTheme() {
    const current = document.documentElement.getAttribute('data-ui-theme') || 'dark';
    setUiTheme(current === 'dark' ? 'light' : 'dark');
}

/**
 * ------------------------------------------------------------------------------
 * 5. INITIALISATION DE LA CARTE LEAFLET & GESTION DES COUCHES
 * ------------------------------------------------------------------------------
 */
function centerMapInCropFrame(lat, lng, zoom, animate = true) {
    if (!appState.map) return;
    const mapElem = document.getElementById('map');
    const frameElem = document.getElementById('crop-frame');
    let offsetX = 0;
    let offsetY = 0;

    if (mapElem && frameElem) {
        const mapRect = mapElem.getBoundingClientRect();
        const frameRect = frameElem.getBoundingClientRect();
        if (frameRect.width > 0 && frameRect.height > 0 && mapRect.width > 0 && mapRect.height > 0) {
            const mapCenterX = mapRect.left + mapRect.width / 2;
            const mapCenterY = mapRect.top + mapRect.height / 2;
            const frameCenterX = frameRect.left + frameRect.width / 2;
            const frameCenterY = frameRect.top + frameRect.height / 2;
            offsetX = frameCenterX - mapCenterX;
            offsetY = frameCenterY - mapCenterY;
        }
    }

    const targetZoom = typeof zoom === 'number' ? zoom : appState.map.getZoom();
    const targetPt = appState.map.project(L.latLng(lat, lng), targetZoom);
    const adjustedPt = L.point(targetPt.x - offsetX, targetPt.y - offsetY);
    const adjustedCenter = appState.map.unproject(adjustedPt, targetZoom);

    if (animate) {
        appState.map.flyTo(adjustedCenter, targetZoom, {
            duration: 1.5,
            easeLinearity: 0.25
        });
    } else {
        appState.map.setView(adjustedCenter, targetZoom, { animate: false });
    }
}

function initMap() {
    const initialSpot = PRESET_PLACES.vercors;

    appState.map = L.map('map', {
        center: initialSpot.coords,
        zoom: initialSpot.zoom,
        zoomControl: true,
        attributionControl: true
    });

    appState.map.zoomControl.setPosition('topright');

    updateInteractiveMapDisplay();

    appState.map.on('move', updateBoundingBox);
    appState.map.on('zoomend', updateBoundingBox);
    appState.map.on('resize', updateBoundingBox);

    updateFrameDimensions();
    centerMapInCropFrame(initialSpot.coords[0], initialSpot.coords[1], initialSpot.zoom, false);
    updateBoundingBox();
}

/**
 * Met à jour le fond de carte Leaflet sous le cadre de recadrage
 */
function updateInteractiveMapDisplay() {
    if (appState.baseLayer) {
        appState.map.removeLayer(appState.baseLayer);
        appState.baseLayer = null;
    }
    let providerKey = 'openTopo';
    if (appState.activeMode === 'raster') {
        providerKey = appState.rasterLayerKey;
    } else {
        // En mode 'vector' (Courbes Topo) et en mode 'roads' (Routes & Fleuves), on utilise le même fond interactif libre et gratuit (sans clé API)
        providerKey = appState.navBasemapKey;
    }
    const prov = TILE_PROVIDERS[providerKey] || TILE_PROVIDERS.openTopo;

    const tileOpts = {
        subdomains: prov.subdomains,
        maxZoom: prov.maxZoom,
        attribution: prov.attribution,
        keepBuffer: 4
    };
    if (prov.maxNativeZoom) {
        tileOpts.maxNativeZoom = prov.maxNativeZoom;
    }

    appState.baseLayer = L.tileLayer(prov.url, tileOpts);

    // Réessai automatique avec changement de sous-domaine si une tuile (ex: OpenTopoMap) échoue ou est limitée
    appState.baseLayer.on('tileerror', (evt) => {
        const tile = evt && evt.tile;
        if (!tile) return;
        const attempt = parseInt(tile.dataset.retryCount || '0', 10);
        if (attempt >= 3) return;
        tile.dataset.retryCount = String(attempt + 1);

        const origSrc = tile.dataset.origSrc || tile.src;
        tile.dataset.origSrc = origSrc;

        let nextSrc = origSrc;
        if (prov.subdomains && prov.subdomains.length > 1) {
            const nextSub = prov.subdomains[(attempt + 1) % prov.subdomains.length];
            nextSrc = origSrc.replace(/\/\/[abc]\.tile\./, `//${nextSub}.tile.`);
        }
        const delay = 450 * (attempt + 1) + Math.round(Math.random() * 350);
        window.setTimeout(() => {
            if (tile.isConnected) {
                tile.src = nextSrc;
            }
        }, delay);
    });

    appState.baseLayer.addTo(appState.map);

    const mapContainer = document.getElementById('map');
    const tilePane = document.querySelector('.leaflet-tile-pane');
    if (!mapContainer || !tilePane) return;

    // Filtre thématique élégant et non-agressif (identique pour les modes vectoriel, routes, relief et mix)
    if (appState.activeMode === 'vector' || appState.activeMode === 'roads' || appState.activeMode === 'relief' || appState.activeMode === 'mix') {
        if (appState.navBasemapKey === 'ignOrtho') {
            mapContainer.style.backgroundColor = '#0b0f17';
            tilePane.style.filter = 'brightness(90%) contrast(105%)';
        } else {
            // Relief OpenTopo, Plan IGN ou OSM Standard avec teinte thématique douce
            applySubtleThemeFilter(appState.themeKey);
        }
    } else {
        mapContainer.style.backgroundColor = '#0f172a';
        tilePane.style.filter = 'none';
    }
}

function applySubtleThemeFilter(themeKey) {
    const mapContainer = document.getElementById('map');
    const tilePane = document.querySelector('.leaflet-tile-pane');
    if (!tilePane || !mapContainer) return;

    if (themeKey === 'dark' || themeKey === 'emerald' || themeKey === 'transparent') {
        mapContainer.style.backgroundColor = '#0f172a';
        tilePane.style.filter = 'grayscale(100%) contrast(130%) brightness(95%)';
    } else if (themeKey === 'blueprint') {
        mapContainer.style.backgroundColor = '#0d223a';
        tilePane.style.filter = 'grayscale(100%) contrast(140%) invert(100%) sepia(100%) hue-rotate(170deg) saturate(300%)';
    } else if (themeKey === 'sepia') {
        mapContainer.style.backgroundColor = '#f5eedc';
        tilePane.style.filter = 'grayscale(70%) sepia(75%) contrast(120%)';
    } else if (themeKey === 'gold') {
        mapContainer.style.backgroundColor = '#18181b';
        tilePane.style.filter = 'grayscale(100%) contrast(150%) brightness(90%)';
    }
}

/**
 * ------------------------------------------------------------------------------
 * 6. CADRE DE VISÉE & CALCULS GÉODÉSIQUES EN DIRECT
 * ------------------------------------------------------------------------------
 */
function getMaxCropFrameBounds() {
    const overlay = document.getElementById('crop-overlay');
    if (!overlay) return { maxFrameW: 500, maxFrameH: 700 };
    const overlayW = overlay.clientWidth;
    const overlayH = overlay.clientHeight;
    const pad = overlayW < 560 ? 24 : 60;
    return {
        maxFrameW: Math.min(overlayW * 0.88, Math.max(80, overlayW - pad)),
        maxFrameH: Math.min(overlayH * 0.86, Math.max(80, overlayH - pad))
    };
}

function computeBaseFrameSize(ratio, maxFrameW, maxFrameH) {
    const safeRatio = Math.max(0.15, Number(ratio) || 1.0);
    let baseW, baseH;
    if (safeRatio <= 1.0) {
        baseH = maxFrameH;
        baseW = baseH * safeRatio;
        if (baseW > maxFrameW) {
            baseW = maxFrameW;
            baseH = baseW / safeRatio;
        }
    } else {
        baseW = maxFrameW;
        baseH = baseW / safeRatio;
        if (baseH > maxFrameH) {
            baseH = maxFrameH;
            baseW = baseH * safeRatio;
        }
    }
    return { baseW, baseH };
}

let frameBboxSyncTimer = null;

function updateFrameDimensions() {
    const frame = document.getElementById('crop-frame');
    const overlay = document.getElementById('crop-overlay');
    const format = POSTER_FORMATS[appState.formatKey];
    if (!frame || !format || !overlay) return;

    const { maxFrameW, maxFrameH } = getMaxCropFrameBounds();
    const { baseW, baseH } = computeBaseFrameSize(format.ratio, maxFrameW, maxFrameH);

    const scale = Math.max(0.18, Math.min(1.0, appState.frameScale || 1.0));
    const frameW = Math.max(80, Math.round(baseW * scale));
    const frameH = Math.max(80, Math.round(baseH * scale));

    frame.style.width = `${frameW}px`;
    frame.style.height = `${frameH}px`;
    frame.classList.toggle('custom-resize-active', appState.formatKey === 'custom');

    const rot = Math.round(appState.frameRotationDeg || 0);
    frame.style.transform = rot !== 0 ? `rotate(${rot}deg)` : '';

    const anglePill = document.getElementById('crop-angle-pill');
    if (anglePill) {
        anglePill.style.display = rot !== 0 ? 'inline-block' : 'none';
        anglePill.innerText = `${rot}° ↺`;
    }
    const rotInput = document.getElementById('input-frame-rotation');
    const rotLabel = document.getElementById('label-frame-rotation');
    if (rotInput) rotInput.value = rot;
    if (rotLabel) rotLabel.innerText = `${rot}°`;

    const dim = format[appState.resolutionKey];
    const ratioLabel = document.getElementById('frame-ratio-label');
    if (ratioLabel) {
        if (appState.formatKey === 'custom') {
            const u = appState.customFormat.unit || 'cm';
            ratioLabel.innerText = `Format Custom (${appState.customFormat.w} × ${appState.customFormat.h} ${u} — ${dim.width} × ${dim.height} px)`;
        } else {
            ratioLabel.innerText = `${format.name} (${dim.width} × ${dim.height} px)`;
        }
    }

    if (frameBboxSyncTimer) clearTimeout(frameBboxSyncTimer);
    if (frame.classList.contains('is-interacting')) {
        updateBoundingBox();
    } else {
        frameBboxSyncTimer = setTimeout(updateBoundingBox, 50);
    }
}

function updateBoundingBox() {
    if (!appState.map) return;

    const mapElem = document.getElementById('map');
    const frameElem = document.getElementById('crop-frame');
    if (!frameElem || !mapElem) return;

    const mapRect = mapElem.getBoundingClientRect();
    const frameRect = frameElem.getBoundingClientRect();
    const cx = (frameRect.left + frameRect.right) * 0.5 - mapRect.left;
    const cy = (frameRect.top + frameRect.bottom) * 0.5 - mapRect.top;
    const fw = parseFloat(frameElem.style.width) || frameRect.width;
    const fh = parseFloat(frameElem.style.height) || frameRect.height;
    const rotDeg = appState.frameRotationDeg || 0;
    const rad = rotDeg * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const toMapPt = (lx, ly) => L.point(cx + lx * cos - ly * sin, cy + lx * sin + ly * cos);
    const llTL = appState.map.containerPointToLatLng(toMapPt(-fw * 0.5, -fh * 0.5));
    const llTR = appState.map.containerPointToLatLng(toMapPt(fw * 0.5, -fh * 0.5));
    const llBL = appState.map.containerPointToLatLng(toMapPt(-fw * 0.5, fh * 0.5));
    const llBR = appState.map.containerPointToLatLng(toMapPt(fw * 0.5, fh * 0.5));
    const llCenter = appState.map.containerPointToLatLng(L.point(cx, cy));

    const lats = [llTL.lat, llTR.lat, llBL.lat, llBR.lat];
    const lngs = [llTL.lng, llTR.lng, llBL.lng, llBR.lng];
    const north = Math.max(...lats);
    const south = Math.min(...lats);
    const west = Math.min(...lngs);
    const east = Math.max(...lngs);

    const mTL = { x: gpxLngToNormX(llTL.lng), y: gpxLatToNormY(llTL.lat) };
    const mTR = { x: gpxLngToNormX(llTR.lng), y: gpxLatToNormY(llTR.lat) };
    const mBL = { x: gpxLngToNormX(llBL.lng), y: gpxLatToNormY(llBL.lat) };
    const uVec = { x: mTR.x - mTL.x, y: mTR.y - mTL.y };
    const vVec = { x: mBL.x - mTL.x, y: mBL.y - mTL.y };
    const det = (uVec.x * vVec.y - uVec.y * vVec.x) || 1e-12;

    appState.currentFrameGeo = {
        north,
        south,
        east,
        west,
        centerLat: llCenter.lat,
        centerLng: llCenter.lng,
        rotationDeg: rotDeg,
        origin: mTL,
        uVec,
        vVec,
        det
    };
    appState.currentBBox = appState.currentFrameGeo;
    appState.currentCenter = {
        lat: llCenter.lat,
        lng: llCenter.lng
    };

    const bboxEl = document.getElementById('bbox-values');
    if (bboxEl) {
        bboxEl.innerText = `N: ${north.toFixed(4)}° | S: ${south.toFixed(4)}° | O: ${west.toFixed(4)}° | E: ${east.toFixed(4)}°`;
    }

    updateLivePreview();
}

function formatToDMS(lat, lng) {
    function convert(coord, posChar, negChar) {
        const char = coord >= 0 ? posChar : negChar;
        const val = Math.abs(coord);
        const d = Math.floor(val);
        const mFloat = (val - d) * 60;
        const m = Math.floor(mFloat);
        const s = Math.round((mFloat - m) * 60);
        return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}" ${char}`;
    }
    return `${convert(lat, 'N', 'S')}  •  ${convert(lng, 'E', 'O')}`;
}

function updateLivePreview() {
    const previewBox = document.getElementById('live-cartouche-preview');
    if (!previewBox) return;

    // Mode "Lignes Pures" : cacher tout le texte
    if (appState.layoutMode === 'pure') {
        previewBox.classList.add('hidden');
        return;
    }
    previewBox.classList.remove('hidden');

    const theme = POSTER_THEMES[appState.themeKey];
    previewBox.className = '';
    if (theme && theme.cardClass) {
        previewBox.classList.add(theme.cardClass);
    }
    if (appState.layoutMode === 'minimal') {
        previewBox.classList.add('layout-minimal');
    }

    previewBox.style.fontFamily = `'${appState.fontFamily}', sans-serif`;

    document.getElementById('preview-title-text').innerText = appState.titleText || '';
    document.getElementById('preview-subtitle-text').innerText = appState.subtitleText || '';

    if (appState.currentCenter) {
        const dmsText = formatToDMS(appState.currentCenter.lat, appState.currentCenter.lng);
        document.getElementById('preview-coords-text').innerText = dmsText;
    }

    if (appState.currentBBox && appState.map) {
        const lat = appState.currentCenter.lat;
        const pLeft = L.latLng(lat, appState.currentBBox.west);
        const pRight = L.latLng(lat, appState.currentBBox.east);
        const meters = pLeft.distanceTo(pRight);
        const scaleKm = (meters / 1000).toFixed(1);
        document.getElementById('preview-scale-text').innerText = `ENVERGURE ~ ${scaleKm} KM`;
    }
}

/**
 * ------------------------------------------------------------------------------
 * 7. MOTEUR DEM & CALCUL DES ISOCONTOURS (512px NATIVE RESOLUTION)
 * ------------------------------------------------------------------------------
 */
function fetchTile(url, retries = 3) {
    return new Promise((resolve) => {
        function attempt(n, attemptIdx) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            let targetUrl = url;
            if (attemptIdx > 0 && /\/\/[abc]\.tile\.opentopomap\.org/.test(url)) {
                const subs = ['a', 'b', 'c'];
                targetUrl = url.replace(/\/\/[abc]\.tile\.opentopomap\.org/, `//${subs[attemptIdx % 3]}.tile.opentopomap.org`);
            }
            img.onload = () => resolve(img);
            img.onerror = () => {
                if (n > 0) {
                    const delay = 400 * (attemptIdx + 1) + Math.round(Math.random() * 300);
                    setTimeout(() => attempt(n - 1, attemptIdx + 1), delay);
                } else {
                    console.warn(`[Skylense Studio] Échec chargement tuile: ${targetUrl}`);
                    resolve(null);
                }
            };
            img.src = targetUrl;
        }
        attempt(retries, 0);
    });
}

/**
 * Récupération résiliente d'une tuile altimétrique MNT avec bascule multi-sources
 * (Mapbox -> ReEarth Terrain-RGB -> AWS Open Data Terrarium S3)
 */
async function fetchDemTileWithFallback(targetZoom, tx, ty) {
    const keys = getApiKeys();
    const candidates = [];
    if (keys.mapbox) {
        candidates.push({
            url: `https://api.mapbox.com/v4/mapbox.terrain-rgb/${targetZoom}/${tx}/${ty}.pngraw?access_token=${encodeURIComponent(keys.mapbox)}`,
            format: 'terrain-rgb'
        });
    }
    if (targetZoom >= 15) {
        // Zoom 15 supporté nativement par AWS Terrarium (évite des 404 ReEarth à z15)
        candidates.push({
            url: `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${targetZoom}/${tx}/${ty}.png`,
            format: 'terrarium'
        });
    }
    // Source 1 : ReEarth Terrain-RGB
    candidates.push({
        url: DEM_ELEVATION_URL.replace('{z}', targetZoom).replace('{x}', tx).replace('{y}', ty),
        format: 'terrain-rgb'
    });
    if (targetZoom < 15) {
        // Source 2 : AWS S3 Open Data Terrarium (haute résilience infrastructure Amazon mondiale)
        candidates.push({
            url: `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${targetZoom}/${tx}/${ty}.png`,
            format: 'terrarium'
        });
    }

    for (const cand of candidates) {
        const img = await fetchTile(cand.url, 1);
        if (img && img.naturalWidth) {
            return { img, format: cand.format };
        }
    }
    return { img: null, format: 'terrain-rgb' };
}

/**
 * Décode la grille altimétrique 2D depuis les dalles altimétriques
 */
async function fetchElevationGrid(bbox, targetZoom, sampleSize = 650) {
    if (bbox && bbox.uVec && Math.abs(bbox.rotationDeg || 0) > 0.25) {
        return fetchReliefElevationData(bbox, targetZoom, sampleSize);
    }
    const nwMercator = appState.map.project(L.latLng(bbox.north, bbox.west), targetZoom);
    const seMercator = appState.map.project(L.latLng(bbox.south, bbox.east), targetZoom);

    const minTileX = Math.floor(nwMercator.x / 256);
    const maxTileX = Math.floor(seMercator.x / 256);
    const minTileY = Math.floor(nwMercator.y / 256);
    const maxTileY = Math.floor(seMercator.y / 256);

    const tilePromises = [];
    for (let tx = minTileX; tx <= maxTileX; tx++) {
        for (let ty = minTileY; ty <= maxTileY; ty++) {
            tilePromises.push({ tx, ty, promise: fetchDemTileWithFallback(targetZoom, tx, ty) });
        }
    }

    const loadedTiles = await Promise.all(tilePromises.map(async t => {
        const res = await t.promise;
        return {
            tx: t.tx,
            ty: t.ty,
            img: res.img,
            format: res.format
        };
    }));

    let nativeTileW = 512;
    let nativeTileH = 512;
    for (const t of loadedTiles) {
        if (t.img && t.img.naturalWidth) {
            nativeTileW = t.img.naturalWidth;
            nativeTileH = t.img.naturalHeight;
            break;
        }
    }
    const scaleFactor = nativeTileW / 256;

    const tilesCols = maxTileX - minTileX + 1;
    const tilesRows = maxTileY - minTileY + 1;
    const tilesCanvas = document.createElement('canvas');
    tilesCanvas.width = tilesCols * nativeTileW;
    tilesCanvas.height = tilesRows * nativeTileH;
    const tCtx = tilesCanvas.getContext('2d', { willReadFrequently: true });

    for (const t of loadedTiles) {
        const dx = (t.tx - minTileX) * nativeTileW;
        const dy = (t.ty - minTileY) * nativeTileH;
        if (t.img) {
            if (t.format === 'terrarium') {
                // Conversion Terrarium -> Terrain-RGB standardisée
                const tempC = document.createElement('canvas');
                tempC.width = nativeTileW;
                tempC.height = nativeTileH;
                const tempCtx = tempC.getContext('2d');
                tempCtx.drawImage(t.img, 0, 0, nativeTileW, nativeTileH);
                const idata = tempCtx.getImageData(0, 0, nativeTileW, nativeTileH);
                const d = idata.data;
                for (let i = 0; i < d.length; i += 4) {
                    const r = d[i], g = d[i + 1], b = d[i + 2];
                    const elev = (r * 256 + g + b / 256) - 32768;
                    const val = Math.max(0, Math.round((elev + 10000) * 10));
                    d[i] = (val >> 16) & 255;
                    d[i + 1] = (val >> 8) & 255;
                    d[i + 2] = val & 255;
                }
                tempCtx.putImageData(idata, 0, 0);
                tCtx.drawImage(tempC, dx, dy, nativeTileW, nativeTileH);
            } else {
                tCtx.drawImage(t.img, dx, dy, nativeTileW, nativeTileH);
            }
        }
    }

    const cropX = (nwMercator.x - (minTileX * 256)) * scaleFactor;
    const cropY = (nwMercator.y - (minTileY * 256)) * scaleFactor;
    const cropW = (seMercator.x - nwMercator.x) * scaleFactor;
    const cropH = (seMercator.y - nwMercator.y) * scaleFactor;

    const gridW = sampleSize;
    const gridH = Math.max(10, Math.round(sampleSize * (cropH / cropW)));
    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = gridW;
    gridCanvas.height = gridH;
    const gCtx = gridCanvas.getContext('2d', { willReadFrequently: true });

    gCtx.imageSmoothingEnabled = true;
    gCtx.imageSmoothingQuality = 'high';
    gCtx.drawImage(tilesCanvas, cropX, cropY, cropW, cropH, 0, 0, gridW, gridH);
    const imgData = gCtx.getImageData(0, 0, gridW, gridH).data;

    // Décodage des altitudes Mapbox Terrain-RGB en mètres
    const grid = new Float32Array(gridW * gridH);
    let minH = Infinity;
    let maxH = -Infinity;

    for (let i = 0; i < gridW * gridH; i++) {
        const a = imgData[i * 4 + 3];
        if (a === 0) {
            grid[i] = NaN;
            continue;
        }
        const r = imgData[i * 4];
        const g = imgData[i * 4 + 1];
        const b = imgData[i * 4 + 2];
        const alt = -10000 + ((r * 65536 + g * 256 + b) * 0.1);
        grid[i] = alt;
        if (alt < minH) minH = alt;
        if (alt > maxH) maxH = alt;
    }

    if (minH === Infinity) { minH = 0; maxH = 1000; }
    const defaultAlt = (minH + maxH) / 2;
    for (let i = 0; i < gridW * gridH; i++) {
        if (isNaN(grid[i])) {
            grid[i] = defaultAlt;
        }
    }

    const mercSpanX = Math.max(1e-6, seMercator.x - nwMercator.x);
    const mercSpanY = Math.max(1e-6, seMercator.y - nwMercator.y);
    const latCenter = (bbox.north + bbox.south) * 0.5;
    const metersPerMercPx = (40075016.686 * Math.cos(latCenter * Math.PI / 180)) / (256 * Math.pow(2, targetZoom));
    const worldWidthMeters = mercSpanX * metersPerMercPx;
    const worldHeightMeters = mercSpanY * metersPerMercPx;

    console.log(`[Skylense Studio] Grille DEM prête : ${gridW}×${gridH} points, de ${Math.round(minH)}m à ${Math.round(maxH)}m`);
    return { grid, gridW, gridH, minH, maxH, worldWidthMeters, worldHeightMeters };
}

/**
 * Instance singleton et planificateur RAF pour le moteur WebGL2 Relief Ombré
 */
let _reliefRendererInstance = null;
let _reliefPreviewRafId = null;

function getReliefRenderer() {
    if (typeof ReliefRenderer === 'undefined' || !ReliefRenderer.isSupported()) {
        return null;
    }
    if (!_reliefRendererInstance) {
        _reliefRendererInstance = new ReliefRenderer();
    }
    return _reliefRendererInstance;
}

function scheduleStudioPreviewRender() {
    if (_reliefPreviewRafId !== null) return;
    _reliefPreviewRafId = requestAnimationFrame(() => {
        _reliefPreviewRafId = null;
        renderStudioPreview();
    });
}

function formatAzimuthLabel(deg) {
    const a = ((Math.round(deg) % 360) + 360) % 360;
    const dirs = ['N', 'N-E', 'E', 'S-E', 'S', 'S-O', 'O', 'N-O'];
    return `${a}° (${dirs[Math.round(a / 45) % 8]})`;
}

function computeMercatorWorldSizeMeters(bbox, nwMercator, seMercator, targetZoom) {
    const latCenter = (bbox.north + bbox.south) * 0.5;
    const metersPerMercPx = (40075016.686 * Math.cos(latCenter * Math.PI / 180)) / (256 * Math.pow(2, targetZoom));
    const mercSpanX = Math.max(1e-6, seMercator.x - nwMercator.x);
    const mercSpanY = Math.max(1e-6, seMercator.y - nwMercator.y);
    return {
        worldWidthMeters: mercSpanX * metersPerMercPx,
        worldHeightMeters: mercSpanY * metersPerMercPx
    };
}

/**
 * Décodage haute précision 1:1 de chaque tuile MNT à sa résolution native exacte
 * (évite tout étirement Canvas 256->512 avant décodage RGB) et gère les cadres orientés (rotation).
 */
async function fetchReliefElevationData(bbox, targetZoom, maxGridSize = 1600) {
    const nwMercator = appState.map.project(L.latLng(bbox.north, bbox.west), targetZoom);
    const seMercator = appState.map.project(L.latLng(bbox.south, bbox.east), targetZoom);
    const worldPx = 256 * Math.pow(2, targetZoom);
    const numTiles = Math.pow(2, targetZoom);

    const minTileX = Math.max(0, Math.floor(nwMercator.x / 256));
    const maxTileX = Math.min(numTiles - 1, Math.floor(seMercator.x / 256));
    const minTileY = Math.max(0, Math.floor(nwMercator.y / 256));
    const maxTileY = Math.min(numTiles - 1, Math.floor(seMercator.y / 256));

    const tilePromises = [];
    for (let tx = minTileX; tx <= maxTileX; tx++) {
        for (let ty = minTileY; ty <= maxTileY; ty++) {
            tilePromises.push({ tx, ty, promise: fetchDemTileWithFallback(targetZoom, tx, ty) });
        }
    }

    const loadedTiles = await Promise.all(tilePromises.map(async t => {
        const res = await t.promise;
        return { tx: t.tx, ty: t.ty, img: res.img, format: res.format };
    }));

    // Décoder chaque tuile séparément à sa propre taille native exacte (256x256 ou 512x512)
    const tileMap = new Map();
    const reusableCanvas = document.createElement('canvas');
    const reusableCtx = reusableCanvas.getContext('2d', { willReadFrequently: true });
    let validSum = 0;
    let validCount = 0;
    let maxNativeScale = 1;

    for (const t of loadedTiles) {
        if (!t.img || !t.img.naturalWidth || !t.img.naturalHeight) continue;
        const tw = t.img.naturalWidth;
        const th = t.img.naturalHeight;
        maxNativeScale = Math.max(maxNativeScale, tw / 256);

        if (reusableCanvas.width !== tw || reusableCanvas.height !== th) {
            reusableCanvas.width = tw;
            reusableCanvas.height = th;
        }
        reusableCtx.clearRect(0, 0, tw, th);
        reusableCtx.drawImage(t.img, 0, 0, tw, th);
        const raw = reusableCtx.getImageData(0, 0, tw, th).data;
        const arr = new Float32Array(tw * th);
        arr.fill(NaN);
        const isTerrarium = t.format === 'terrarium';

        for (let i = 0; i < tw * th; i++) {
            const si = i * 4;
            if (raw[si + 3] === 0) continue;
            const r = raw[si];
            const g = raw[si + 1];
            const b = raw[si + 2];
            const elev = isTerrarium
                ? (r * 256 + g + b / 256) - 32768
                : -10000 + ((r * 65536 + g * 256 + b) * 0.1);
            arr[i] = elev;
            validSum += elev;
            validCount++;
        }
        tileMap.set(`${t.tx},${t.ty}`, { w: tw, h: th, data: arr });
    }

    const fallbackElev = validCount > 0 ? validSum / validCount : 0;
    for (const tile of tileMap.values()) {
        const d = tile.data;
        for (let i = 0; i < d.length; i++) {
            if (Number.isNaN(d[i])) d[i] = fallbackElev;
        }
    }

    // Calcul de l'emprise en Mercator (supporte rotation et redimensionnement manuel)
    const hasAffine = !!(bbox && bbox.uVec);
    const frameOriginX = hasAffine ? bbox.origin.x * worldPx : nwMercator.x;
    const frameOriginY = hasAffine ? bbox.origin.y * worldPx : nwMercator.y;
    const uPxX = hasAffine ? bbox.uVec.x * worldPx : (seMercator.x - nwMercator.x);
    const uPxY = hasAffine ? bbox.uVec.y * worldPx : 0;
    const vPxX = hasAffine ? bbox.vVec.x * worldPx : 0;
    const vPxY = hasAffine ? bbox.vVec.y * worldPx : (seMercator.y - nwMercator.y);

    const framePxW = Math.max(1, Math.hypot(uPxX, uPxY));
    const framePxH = Math.max(1, Math.hypot(vPxX, vPxY));
    const aspect = framePxH / framePxW;
    const longNative = Math.max(framePxW, framePxH) * maxNativeScale;

    const renderer = getReliefRenderer();
    const gpuLimit = renderer ? Math.min(maxGridSize, renderer.maxTextureSize) : maxGridSize;
    const targetLong = Math.max(512, Math.min(gpuLimit, Math.round(longNative)));

    let gridW, gridH;
    if (aspect <= 1) {
        gridW = targetLong;
        gridH = Math.max(16, Math.round(targetLong * aspect));
    } else {
        gridH = targetLong;
        gridW = Math.max(16, Math.round(targetLong / aspect));
    }

    function sampleTileElevationAtWorldMercPx(wx, wy) {
        const ftx = wx / 256;
        const fty = wy / 256;
        const tx = Math.max(minTileX, Math.min(maxTileX, Math.floor(ftx)));
        const ty = Math.max(minTileY, Math.min(maxTileY, Math.floor(fty)));
        const tile = tileMap.get(`${tx},${ty}`);
        if (!tile) return fallbackElev;

        const px = Math.min(tile.w - 1, Math.max(0, (ftx - tx) * tile.w - 0.5));
        const py = Math.min(tile.h - 1, Math.max(0, (fty - ty) * tile.h - 0.5));
        const x0 = Math.floor(px);
        const y0 = Math.floor(py);
        const x1 = Math.min(tile.w - 1, x0 + 1);
        const y1 = Math.min(tile.h - 1, y0 + 1);
        const fx = px - x0;
        const fy = py - y0;

        const r0 = y0 * tile.w;
        const r1 = y1 * tile.w;
        const h00 = tile.data[r0 + x0];
        const h10 = tile.data[r0 + x1];
        const h01 = tile.data[r1 + x0];
        const h11 = tile.data[r1 + x1];
        const top = h00 + (h10 - h00) * fx;
        const bot = h01 + (h11 - h01) * fx;
        return top + (bot - top) * fy;
    }

    const grid = new Float32Array(gridW * gridH);
    let minH = Infinity;
    let maxH = -Infinity;

    for (let gy = 0; gy < gridH; gy++) {
        const ny = gy / Math.max(1, gridH - 1);
        const rowBaseX = frameOriginX + ny * vPxX;
        const rowBaseY = frameOriginY + ny * vPxY;
        const dstRow = gy * gridW;

        for (let gx = 0; gx < gridW; gx++) {
            const nx = gx / Math.max(1, gridW - 1);
            const wx = rowBaseX + nx * uPxX;
            const wy = rowBaseY + nx * uPxY;
            const alt = sampleTileElevationAtWorldMercPx(wx, wy);
            grid[dstRow + gx] = alt;
            if (alt < minH) minH = alt;
            if (alt > maxH) maxH = alt;
        }
    }

    if (minH === Infinity) { minH = 0; maxH = 1000; }
    const latCenter = (bbox.north + bbox.south) * 0.5;
    const metersPerMercPx = (40075016.686 * Math.cos(latCenter * Math.PI / 180)) / worldPx;
    const worldWidthMeters = framePxW * metersPerMercPx;
    const worldHeightMeters = framePxH * metersPerMercPx;

    console.log(`[Skylense Studio] MNT Relief Float32 natif : ${gridW}×${gridH} texels (${Math.round(worldWidthMeters)}×${Math.round(worldHeightMeters)}m), z=${targetZoom}, de ${Math.round(minH)}m à ${Math.round(maxH)}m`);
    return { grid, gridW, gridH, minH, maxH, worldWidthMeters, worldHeightMeters };
}

function downsampleFloatGrid(grid, gridW, gridH, targetLong = 650) {
    const aspect = gridH / Math.max(1, gridW);
    const outW = aspect <= 1 ? targetLong : Math.max(16, Math.round(targetLong / aspect));
    const outH = aspect <= 1 ? Math.max(16, Math.round(targetLong * aspect)) : targetLong;
    if (gridW <= outW && gridH <= outH) {
        return { grid, gridW, gridH };
    }
    const out = new Float32Array(outW * outH);
    for (let y = 0; y < outH; y++) {
        const sy = (y / Math.max(1, outH - 1)) * (gridH - 1);
        const y0 = Math.floor(sy);
        const y1 = Math.min(gridH - 1, y0 + 1);
        const fy = sy - y0;
        for (let x = 0; x < outW; x++) {
            const sx = (x / Math.max(1, outW - 1)) * (gridW - 1);
            const x0 = Math.floor(sx);
            const x1 = Math.min(gridW - 1, x0 + 1);
            const fx = sx - x0;
            const h00 = grid[y0 * gridW + x0];
            const h10 = grid[y0 * gridW + x1];
            const h01 = grid[y1 * gridW + x0];
            const h11 = grid[y1 * gridW + x1];
            const top = h00 + (h10 - h00) * fx;
            const bot = h01 + (h11 - h01) * fx;
            out[y * outW + x] = top + (bot - top) * fy;
        }
    }
    return { grid: out, gridW: outW, gridH: outH };
}

function ensureReliefContoursComputed() {
    const data = appState.compiledData;
    if (!data || data.mode !== 'relief' || !data.grid) return null;
    if (data.contours) return data;

    const ds = downsampleFloatGrid(data.grid, data.gridW, data.gridH, 650);
    data.contourGridW = ds.gridW;
    data.contourGridH = ds.gridH;
    data.contours = computeMarchingSquaresContours(ds.grid, ds.gridW, ds.gridH, appState.contourStep || 50);
    return data;
}

/**
 * Algorithme Marching Squares avec assemblage en polylignes et filtre anti-bruit
 */
function computeMarchingSquaresContours(grid, gridW, gridH, step) {
    let minH = Infinity;
    let maxH = -Infinity;
    for (let i = 0; i < grid.length; i++) {
        const v = grid[i];
        if (v < minH) minH = v;
        if (v > maxH) maxH = v;
    }

    const startH = Math.ceil(minH / step) * step;
    const endH = Math.floor(maxH / step) * step;
    const contours = [];

    for (let h = startH; h <= endH; h += step) {
        const segments = [];
        const isMajor = isContourMajor({ elevation: h }, step, appState.majorMultiplier);

        for (let y = 0; y < gridH - 1; y++) {
            const row0 = y * gridW;
            const row1 = (y + 1) * gridW;

            for (let x = 0; x < gridW - 1; x++) {
                const v0 = grid[row0 + x];
                const v1 = grid[row0 + x + 1];
                const v2 = grid[row1 + x + 1];
                const v3 = grid[row1 + x];

                const b0 = v0 >= h ? 8 : 0;
                const b1 = v1 >= h ? 4 : 0;
                const b2 = v2 >= h ? 2 : 0;
                const b3 = v3 >= h ? 1 : 0;
                const cellCase = b0 | b1 | b2 | b3;

                if (cellCase === 0 || cellCase === 15) continue;

                const topX = x + (h - v0) / (v1 - v0);
                const topY = y;
                const rightX = x + 1;
                const rightY = y + (h - v1) / (v2 - v1);
                const bottomX = x + (h - v3) / (v2 - v3);
                const bottomY = y + 1;
                const leftX = x;
                const leftY = y + (h - v0) / (v3 - v0);

                switch (cellCase) {
                    case 1:  segments.push([[leftX, leftY], [bottomX, bottomY]]); break;
                    case 2:  segments.push([[bottomX, bottomY], [rightX, rightY]]); break;
                    case 3:  segments.push([[leftX, leftY], [rightX, rightY]]); break;
                    case 4:  segments.push([[topX, topY], [rightX, rightY]]); break;
                    case 5:
                        segments.push([[topX, topY], [rightX, rightY]]);
                        segments.push([[leftX, leftY], [bottomX, bottomY]]);
                        break;
                    case 6:  segments.push([[topX, topY], [bottomX, bottomY]]); break;
                    case 7:  segments.push([[topX, topY], [leftX, leftY]]); break;
                    case 8:  segments.push([[topX, topY], [leftX, leftY]]); break;
                    case 9:  segments.push([[topX, topY], [bottomX, bottomY]]); break;
                    case 10:
                        segments.push([[topX, topY], [leftX, leftY]]);
                        segments.push([[bottomX, bottomY], [rightX, rightY]]);
                        break;
                    case 11: segments.push([[topX, topY], [rightX, rightY]]); break;
                    case 12: segments.push([[leftX, leftY], [rightX, rightY]]); break;
                    case 13: segments.push([[bottomX, bottomY], [rightX, rightY]]); break;
                    case 14: segments.push([[leftX, leftY], [bottomX, bottomY]]); break;
                }
            }
        }

        if (segments.length > 0) {
            let polylines = joinSegmentsIntoPolylines(segments);

            // Filtrage précis des micro-points et bruit (artefacts et petits îlots isolés)
            if (appState.noiseThreshold > 0) {
                const thresh = appState.noiseThreshold;
                polylines = polylines.filter(p => {
                    if (!p || p.length < 2) return false;
                    let totalLen = 0;
                    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                    for (let i = 0; i < p.length; i++) {
                        const pt = p[i];
                        if (pt[0] < minX) minX = pt[0];
                        if (pt[0] > maxX) maxX = pt[0];
                        if (pt[1] < minY) minY = pt[1];
                        if (pt[1] > maxY) maxY = pt[1];
                        if (i > 0) {
                            totalLen += Math.hypot(pt[0] - p[i - 1][0], pt[1] - p[i - 1][1]);
                        }
                    }
                    const bboxSpan = Math.max(maxX - minX, maxY - minY);
                    if (totalLen < thresh || bboxSpan < (thresh * 0.45)) {
                        return false;
                    }
                    return true;
                });
            }

            if (polylines.length > 0) {
                contours.push({
                    elevation: h,
                    level: h,
                    isMajor,
                    polylines
                });
            }
        }
    }

    return contours;
}

function joinSegmentsIntoPolylines(segments) {
    if (segments.length === 0) return [];

    const PRECISION = 10000;
    function hashPt(p) {
        return `${Math.round(p[0] * PRECISION)},${Math.round(p[1] * PRECISION)}`;
    }

    const endpointIndex = new Map();
    const used = new Uint8Array(segments.length);

    for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const h0 = hashPt(seg[0]);
        const h1 = hashPt(seg[1]);

        if (!endpointIndex.has(h0)) endpointIndex.set(h0, []);
        endpointIndex.get(h0).push(i);

        if (!endpointIndex.has(h1)) endpointIndex.set(h1, []);
        endpointIndex.get(h1).push(i);
    }

    const polylines = [];

    for (let startIdx = 0; startIdx < segments.length; startIdx++) {
        if (used[startIdx]) continue;
        used[startIdx] = 1;

        const chain = [segments[startIdx][0], segments[startIdx][1]];

        let extended = true;
        while (extended) {
            extended = false;
            const tailHash = hashPt(chain[chain.length - 1]);
            const candidates = endpointIndex.get(tailHash);
            if (candidates) {
                for (let ci = 0; ci < candidates.length; ci++) {
                    const idx = candidates[ci];
                    if (used[idx]) continue;
                    const seg = segments[idx];
                    const h0 = hashPt(seg[0]);
                    const h1 = hashPt(seg[1]);

                    if (h0 === tailHash) {
                        chain.push(seg[1]);
                        used[idx] = 1;
                        extended = true;
                        break;
                    } else if (h1 === tailHash) {
                        chain.push(seg[0]);
                        used[idx] = 1;
                        extended = true;
                        break;
                    }
                }
            }
        }

        extended = true;
        while (extended) {
            extended = false;
            const headHash = hashPt(chain[0]);
            const candidates = endpointIndex.get(headHash);
            if (candidates) {
                for (let ci = 0; ci < candidates.length; ci++) {
                    const idx = candidates[ci];
                    if (used[idx]) continue;
                    const seg = segments[idx];
                    const h0 = hashPt(seg[0]);
                    const h1 = hashPt(seg[1]);

                    if (h1 === headHash) {
                        chain.unshift(seg[0]);
                        used[idx] = 1;
                        extended = true;
                        break;
                    } else if (h0 === headHash) {
                        chain.unshift(seg[1]);
                        used[idx] = 1;
                        extended = true;
                        break;
                    }
                }
            }
        }

        polylines.push(chain);
    }

    return polylines;
}

/**
 * ------------------------------------------------------------------------------
 * 8. LISSAGE MULTI-NIVEAUX (CHAIKIN + RELAXATION LAPLACIENNE)
 * ------------------------------------------------------------------------------
 */
function chaikinSmooth(points, iterations) {
    if (!points || points.length < 3 || iterations <= 0) return points;

    const pStart = points[0];
    const pEnd = points[points.length - 1];
    const isClosed = Math.hypot(pStart[0] - pEnd[0], pStart[1] - pEnd[1]) < 0.001;

    let current = points;
    for (let iter = 0; iter < iterations; iter++) {
        const smoothed = [];
        const count = isClosed ? current.length - 1 : current.length;

        if (!isClosed) {
            smoothed.push(current[0]);
        }

        for (let i = 0; i < count - (isClosed ? 0 : 1); i++) {
            const p0 = current[i];
            const p1 = current[(i + 1) % (isClosed ? count : current.length)];
            smoothed.push([
                p0[0] * 0.75 + p1[0] * 0.25,
                p0[1] * 0.75 + p1[1] * 0.25
            ]);
            smoothed.push([
                p0[0] * 0.25 + p1[0] * 0.75,
                p0[1] * 0.25 + p1[1] * 0.75
            ]);
        }

        if (!isClosed) {
            smoothed.push(current[current.length - 1]);
        } else {
            smoothed.push([smoothed[0][0], smoothed[0][1]]);
        }
        current = smoothed;
    }
    return current;
}

function relaxPolyline(points, passes = 1, weight = 0.5) {
    if (!points || points.length < 4 || passes <= 0) return points;
    const pStart = points[0];
    const pEnd = points[points.length - 1];
    const isClosed = Math.hypot(pStart[0] - pEnd[0], pStart[1] - pEnd[1]) < 0.001;

    let current = points;
    for (let p = 0; p < passes; p++) {
        const next = [];
        const n = isClosed ? current.length - 1 : current.length;
        if (!isClosed) next.push(current[0]);

        for (let i = isClosed ? 0 : 1; i < (isClosed ? n : n - 1); i++) {
            const prev = current[(i - 1 + n) % n];
            const curr = current[i];
            const fwd = current[(i + 1) % n];
            const avgX = (prev[0] + fwd[0]) * 0.5;
            const avgY = (prev[1] + fwd[1]) * 0.5;
            next.push([
                curr[0] * (1 - weight) + avgX * weight,
                curr[1] * (1 - weight) + avgY * weight
            ]);
        }

        if (!isClosed) {
            next.push(current[current.length - 1]);
        } else {
            next.push([next[0][0], next[0][1]]);
        }
        current = next;
    }
    return current;
}

function smoothPolyline(points, level) {
    if (!points || points.length < 3 || level <= 0) return points;
    let pts = points;
    switch (level) {
        case 1:
            return chaikinSmooth(pts, 1);
        case 2:
            return chaikinSmooth(pts, 2);
        case 3: // Fluide & Naturel Affiche d'art
            pts = relaxPolyline(pts, 1, 0.25);
            return chaikinSmooth(pts, 3);
        case 4: // Très Lisse
            pts = relaxPolyline(pts, 2, 0.40);
            return chaikinSmooth(pts, 3);
        case 5: // Ultra Lisse
            pts = relaxPolyline(pts, 3, 0.55);
            return chaikinSmooth(pts, 4);
        case 6: // Artistique Liquide Web (style minimaliste moderne)
            pts = relaxPolyline(pts, 4, 0.70);
            return chaikinSmooth(pts, 4);
        case 7: // Ondulations Larges & Douces
            pts = relaxPolyline(pts, 6, 0.80);
            return chaikinSmooth(pts, 4);
        case 8: // Courbes Maximales / Ultra Arrondi (Vagues Organiques)
            pts = relaxPolyline(pts, 8, 0.88);
            return chaikinSmooth(pts, 4);
        default:
            return pts;
    }
}



/**
 * ------------------------------------------------------------------------------
 * 10. OMBRAGE 3D DU RELIEF (HILLSHADING)
 * ------------------------------------------------------------------------------
 */
function generateHillshadeCanvas(grid, gridW, gridH) {
    const hsCanvas = document.createElement('canvas');
    hsCanvas.width = gridW;
    hsCanvas.height = gridH;
    const hsCtx = hsCanvas.getContext('2d');
    const imgData = hsCtx.createImageData(gridW, gridH);
    const data = imgData.data;

    const zenith = 45 * Math.PI / 180;
    const azimuth = 315 * Math.PI / 180;

    for (let y = 1; y < gridH - 1; y++) {
        const rowM1 = (y - 1) * gridW;
        const row = y * gridW;
        const rowP1 = (y + 1) * gridW;

        for (let x = 1; x < gridW - 1; x++) {
            const dzdx = ((grid[row + x + 1] - grid[row + x - 1]) * 2) / 8;
            const dzdy = ((grid[rowP1 + x] - grid[rowM1 + x]) * 2) / 8;

            const slope = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy) * 0.005);
            const aspect = Math.atan2(dzdy, -dzdx);

            const shade = Math.cos(zenith) * Math.cos(slope) + 
                          Math.sin(zenith) * Math.sin(slope) * Math.cos(azimuth - aspect);

            const val = Math.max(0, Math.min(255, Math.round(shade * 255)));
            const idx = (y * gridW + x) * 4;

            data[idx] = val;
            data[idx + 1] = val;
            data[idx + 2] = val;
            data[idx + 3] = 255;
        }
    }

    // Remplir les bordures pour éviter un liseré transparent
    for (let x = 0; x < gridW; x++) {
        const topIdx = x * 4;
        const topSrc = (gridW + x) * 4;
        data[topIdx] = data[topSrc]; data[topIdx + 1] = data[topSrc + 1]; data[topIdx + 2] = data[topSrc + 2]; data[topIdx + 3] = data[topSrc + 3];
        const botIdx = ((gridH - 1) * gridW + x) * 4;
        const botSrc = ((gridH - 2) * gridW + x) * 4;
        data[botIdx] = data[botSrc]; data[botIdx + 1] = data[botSrc + 1]; data[botIdx + 2] = data[botSrc + 2]; data[botIdx + 3] = data[botSrc + 3];
    }
    for (let y = 0; y < gridH; y++) {
        const lIdx = (y * gridW) * 4;
        const lSrc = (y * gridW + 1) * 4;
        data[lIdx] = data[lSrc]; data[lIdx + 1] = data[lSrc + 1]; data[lIdx + 2] = data[lSrc + 2]; data[lIdx + 3] = data[lSrc + 3];
        const rIdx = (y * gridW + gridW - 1) * 4;
        const rSrc = (y * gridW + gridW - 2) * 4;
        data[rIdx] = data[rSrc]; data[rIdx + 1] = data[rSrc + 1]; data[rIdx + 2] = data[rSrc + 2]; data[rIdx + 3] = data[rSrc + 3];
    }

    hsCtx.putImageData(imgData, 0, 0);
    return hsCanvas;
}

/**
 * ------------------------------------------------------------------------------
 * 11. MOTEUR D'ASSEMBLAGE ET EXPORTATION (PNG, SVG, PDF)
 * ------------------------------------------------------------------------------
 */
async function runPosterGeneration(exportType = 'png') {
    if (!appState.currentBBox) {
        alert('Veuillez patienter pendant la détection de la zone géographique.');
        return;
    }

    await document.fonts.ready;

    const modal = document.getElementById('progress-modal');
    const stepTitle = document.getElementById('progress-step-title');
    const stepDetail = document.getElementById('progress-step-detail');
    const progressBar = document.getElementById('progress-bar-fill');
    const progressCount = document.getElementById('progress-count-label');

    modal.dataset.loaderMode = appState.activeMode || 'vector';
    modal.classList.add('show');
    stepTitle.innerText = "Initialisation du Studio Topo Pro...";
    stepDetail.innerText = "Préparation des données géographiques et de la Bounding Box.";
    progressBar.style.width = '10%';
    progressCount.innerText = "10%";

    try {
        const format = POSTER_FORMATS[appState.formatKey];
        const dim = format[appState.resolutionKey];
        const canvasW = dim.width;
        const canvasH = dim.height;
        const theme = POSTER_THEMES[appState.themeKey];

        // Calcul de mise en page selon le mode choisi (Affiche d'Art vs Minimal Éditorial vs Lignes Pures)
        let marginX = 0;
        let marginY = 0;
        let cartoucheH = 0;
        let mapX = 0;
        let mapY = 0;
        let mapW = canvasW;
        let mapH = canvasH;

        const layout = appState.layoutMode; // 'poster', 'minimal', ou 'pure'

        if (layout === 'poster') {
            // Affiche d'art classique avec cartouche encadré blanc
            marginX = Math.round(canvasW * 0.045);
            marginY = Math.round(canvasH * 0.045);
            cartoucheH = Math.round(canvasH * 0.165);
            mapX = marginX;
            mapY = marginY;
            mapW = canvasW - (marginX * 2);
            mapH = canvasH - (marginY * 2) - cartoucheH;
        } else if (layout === 'poster-fullbleed') {
            cartoucheH = Math.round(canvasH * 0.165);
            mapX = 0;
            mapY = 0;
            mapW = canvasW;
            mapH = canvasH - cartoucheH;
        } else if (layout === 'minimal') {
            // Minimal Éditorial : les courbes remplissent l'affiche, textes fins en bas
            marginX = Math.round(canvasW * 0.035);
            marginY = Math.round(canvasH * 0.035);
            mapX = 0;
            mapY = 0;
            mapW = canvasW;
            mapH = canvasH;
        } else {
            // Mode Lignes Pures : 100% de la surface pour les lignes
            mapX = 0;
            mapY = 0;
            mapW = canvasW;
            mapH = canvasH;
        }

        // Initialisation du Canvas principal
        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');

        // Fond
        if (theme.bg !== 'transparent') {
            ctx.fillStyle = theme.bg;
            ctx.fillRect(0, 0, canvasW, canvasH);
        }

        let vectorSvgData = null;

        if (appState.activeMode === 'vector') {
            // --- MODE 1 : CALCUL MATHÉMATIQUE DES COURBES DE NIVEAU (DEM) ---
            stepTitle.innerText = "Extraction du Modèle Numérique de Terrain (MNT)...";
            stepDetail.innerText = "Téléchargement des dalles altimétriques haute résolution (512px).";
            progressBar.style.width = '25%';
            progressCount.innerText = "25%";

            const targetZoom = Math.min(14, appState.map.getZoom() + 1);
            const demSampleSize = appState.resolutionKey === '50mp' ? 850 : 
                                  appState.resolutionKey === '4k' ? 750 : 650;
            const { grid, gridW, gridH, minH, maxH } = await fetchElevationGrid(appState.currentBBox, targetZoom, demSampleSize);

            stepTitle.innerText = "Vectorisation des Isocontours (Marching Squares)...";
            stepDetail.innerText = `Calcul des courbes de niveau entre ${Math.round(minH)}m et ${Math.round(maxH)}m (Pas de ${appState.contourStep}m).`;
            progressBar.style.width = '55%';
            progressCount.innerText = "55%";

            await new Promise(r => setTimeout(r, 60));

            // 1. Calcul et trace des isocontours
            const contours = computeMarchingSquaresContours(grid, gridW, gridH, appState.contourStep);
            
            // 3. Détection et toponymie des sommets (Overpass + DEM)
            let peaks = [];
            if (appState.showPeaks) {
                stepTitle.innerText = "Identification des sommets réels & toponymie...";
                progressBar.style.width = '65%';
                peaks = await extractMountainPeaks(grid, gridW, gridH, appState.currentBBox, Math.max(40, minH + (maxH - minH) * 0.12));
            }

            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX, mapY, mapW, mapH);
            ctx.clip();

            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const scaleX = mapW / (gridW - 1);
            const scaleY = mapH / (gridH - 1);

            // Tracé des courbes secondaires
            if (appState.showContours) {
                ctx.beginPath();
                ctx.strokeStyle = theme.minorColor;
                ctx.lineWidth = Math.max(1.2, Math.round(canvasW * 0.001));

                const multiplier = appState.majorMultiplier !== undefined ? appState.majorMultiplier : 4;
                const step = appState.contourStep || 50;

                for (const c of contours) {
                    if (!isContourMajor(c, step, multiplier)) {
                        for (const polyline of c.polylines) {
                            const smoothed = smoothPolyline(polyline, appState.smoothingLevel);
                            if (smoothed.length < 2) continue;
                            ctx.moveTo(mapX + smoothed[0][0] * scaleX, mapY + smoothed[0][1] * scaleY);
                            for (let i = 1; i < smoothed.length; i++) {
                                ctx.lineTo(mapX + smoothed[i][0] * scaleX, mapY + smoothed[i][1] * scaleY);
                            }
                        }
                    }
                }
                ctx.stroke();
            }

            // Tracé des courbes maîtresses (renforcées)
            if (appState.showMajorContours) {
                ctx.beginPath();
                ctx.strokeStyle = theme.majorColor;
                ctx.lineWidth = Math.max(2, Math.round(canvasW * 0.002));

                const multiplier = appState.majorMultiplier !== undefined ? appState.majorMultiplier : 4;
                const step = appState.contourStep || 50;

                for (const c of contours) {
                    if (isContourMajor(c, step, multiplier)) {
                        for (const polyline of c.polylines) {
                            const smoothed = smoothPolyline(polyline, appState.smoothingLevel);
                            if (smoothed.length < 2) continue;
                            ctx.moveTo(mapX + smoothed[0][0] * scaleX, mapY + smoothed[0][1] * scaleY);
                            for (let i = 1; i < smoothed.length; i++) {
                                ctx.lineTo(mapX + smoothed[i][0] * scaleX, mapY + smoothed[i][1] * scaleY);
                            }
                        }
                    }
                }
                ctx.stroke();
            }

            // Tracé des Sommets & Altitudes (▲)
            if (appState.showPeaks && peaks.length > 0) {
                drawMountainPeaksOnCanvas(ctx, peaks, mapX, mapY, scaleX, scaleY, canvasW, theme);
            }

            // Tracé des Graduations d'altitude sur les courbes maîtresses
            let contourLabels = [];
            if (appState.showContourLabels) {
                contourLabels = drawContourLabelsOnCanvas(ctx, contours, mapX, mapY, scaleX, scaleY, canvasW, theme);
            }

            ctx.restore();

            // Calque optionnel Villes & Communes (Vectoriel & dans le thème, sans parcs ni tracés)
            let cities = [];
            if (appState.showLabels && layout !== 'pure') {
                stepTitle.innerText = "Tracé des villes & communes (Typo Studio)...";
                progressBar.style.width = '80%';
                cities = await fetchCitiesAndVillages(appState.currentBBox, gridW, gridH);
                drawCitiesOnCanvas(ctx, cities, mapX, mapY, scaleX, scaleY, canvasW, theme);
            }

            vectorSvgData = { contours, peaks, cities, contourLabels, gridW, gridH };

        } else {
            // --- MODE 2 : DALLES RASTER (IGN / OPENTOPO) ---
            stepTitle.innerText = "Assemblage des tuiles cartographiques...";
            progressBar.style.width = '45%';
            await renderRasterTilesEngine(ctx, mapX, mapY, mapW, mapH, canvasW);

            if (appState.showLabels && layout !== 'pure') {
                stepTitle.innerText = "Intégration des villes & communes...";
                const cities = await fetchCitiesAndVillages(appState.currentBBox, 600, 600);
                drawCitiesOnCanvas(ctx, cities, mapX, mapY, mapW / 599, mapH / 599, canvasW, theme);
            }
        }

        // 4. Dessin de l'habillage texte selon le mode
        if (layout === 'poster') {
            drawPosterArtCartouche(ctx, mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH, canvasW, canvasH, theme);
        } else if (layout === 'poster-fullbleed') {
            drawPosterFullbleedCartouche(ctx, mapX, mapY, mapW, mapH, cartoucheH, canvasW, canvasH, theme);
        } else if (layout === 'minimal') {
            drawMinimalEditorialLayout(ctx, marginX, marginY, canvasW, canvasH, theme);
        }

        // 5. Finalisation du téléchargement
        stepTitle.innerText = "Exportation du fichier final...";
        progressBar.style.width = '95%';
        progressCount.innerText = "95%";
        await new Promise(r => setTimeout(r, 80));

        const cleanTitle = (appState.titleText || 'poster-topographique')
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        if (exportType === 'svg') {
            const svgData = generatePureSVG(vectorSvgData, mapW, mapH, mapX, mapY, canvasW, canvasH, theme);
            const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            downloadBlob(blob, `topo-vectoriel-${cleanTitle}.svg`);
        } else if (exportType === 'pdf') {
            const { jsPDF } = window.jspdf;
            const isLandscape = canvasW > canvasH;
            const pdf = new jsPDF({
                orientation: isLandscape ? 'landscape' : 'portrait',
                unit: 'mm',
                format: appState.formatKey === 'square' ? [210, 210] : (appState.formatKey === 'panorama' ? [420, 180] : 'a4')
            });
            const pdfW = pdf.internal.pageSize.getWidth();
            const pdfH = pdf.internal.pageSize.getHeight();
            const imgData = canvas.toDataURL('image/jpeg', 0.96);
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH);
            pdf.save(`affiche-topo-${cleanTitle}.pdf`);
        } else {
            canvas.toBlob((blob) => {
                if (blob) {
                    downloadBlob(blob, `carte-topo-${cleanTitle}.png`);
                }
            }, 'image/png');
        }

        progressBar.style.width = '100%';
        progressCount.innerText = "Terminé !";
        setTimeout(() => modal.classList.remove('show'), 600);

    } catch (err) {
        console.error("Erreur durant la génération :", err);
        alert(`Une erreur est survenue : ${err.message}`);
        modal.classList.remove('show');
    }
}

function boxesOverlap(a, b) {
    return !(a.x2 <= b.x1 || a.x1 >= b.x2 || a.y2 <= b.y1 || a.y1 >= b.y2);
}

function getFallbackTextMeasureCtx() {
    if (typeof document === 'undefined') return null;
    if (!getFallbackTextMeasureCtx._ctx) {
        const c = document.createElement('canvas');
        getFallbackTextMeasureCtx._ctx = c.getContext('2d');
    }
    return getFallbackTextMeasureCtx._ctx;
}

function findFreeToponymSlot({ px, py, markerR, textW, textH, pad, bounds, occupiedBoxes, preferVertical = false }) {
    const markerBox = {
        x1: px - markerR - 2,
        y1: py - markerR - 2,
        x2: px + markerR + 2,
        y2: py + markerR + 2
    };
    if (occupiedBoxes.some(b => boxesOverlap(markerBox, b))) {
        return null;
    }

    const offsetX = markerR + Math.max(4, pad);
    const offsetY = markerR + Math.max(4, pad * 0.85);

    const verticalCandidates = [
        { textX: px, textY: py - offsetY, textAlign: 'center', textBaseline: 'bottom', x1: px - textW * 0.5, y1: py - offsetY - textH, x2: px + textW * 0.5, y2: py - offsetY },
        { textX: px, textY: py + offsetY, textAlign: 'center', textBaseline: 'top', x1: px - textW * 0.5, y1: py + offsetY, x2: px + textW * 0.5, y2: py + offsetY + textH },
        { textX: px + offsetX, textY: py, textAlign: 'left', textBaseline: 'middle', x1: px + offsetX, y1: py - textH * 0.5, x2: px + offsetX + textW, y2: py + textH * 0.5 },
        { textX: px - offsetX, textY: py, textAlign: 'right', textBaseline: 'middle', x1: px - offsetX - textW, y1: py - textH * 0.5, x2: px - offsetX, y2: py + textH * 0.5 },
        { textX: px + offsetX, textY: py - offsetY * 0.85, textAlign: 'left', textBaseline: 'bottom', x1: px + offsetX, y1: py - offsetY * 0.85 - textH, x2: px + offsetX + textW, y2: py - offsetY * 0.85 },
        { textX: px - offsetX, textY: py - offsetY * 0.85, textAlign: 'right', textBaseline: 'bottom', x1: px - offsetX - textW, y1: py - offsetY * 0.85 - textH, x2: px - offsetX, y2: py - offsetY * 0.85 },
        { textX: px + offsetX, textY: py + offsetY * 0.85, textAlign: 'left', textBaseline: 'top', x1: px + offsetX, y1: py + offsetY * 0.85, x2: px + offsetX + textW, y2: py + offsetY * 0.85 + textH },
        { textX: px - offsetX, textY: py + offsetY * 0.85, textAlign: 'right', textBaseline: 'top', x1: px - offsetX - textW, y1: py + offsetY * 0.85, x2: px - offsetX, y2: py + offsetY * 0.85 + textH }
    ];

    const horizontalCandidates = [
        verticalCandidates[2],
        verticalCandidates[3],
        verticalCandidates[0],
        verticalCandidates[1],
        verticalCandidates[4],
        verticalCandidates[6],
        verticalCandidates[5],
        verticalCandidates[7]
    ];

    const candidates = preferVertical ? verticalCandidates : horizontalCandidates;
    for (const c of candidates) {
        const padded = {
            x1: c.x1 - pad,
            y1: c.y1 - pad * 0.65,
            x2: c.x2 + pad,
            y2: c.y2 + pad * 0.65
        };
        if (bounds) {
            if (c.x1 < bounds.minX || c.x2 > bounds.maxX || c.y1 < bounds.minY || c.y2 > bounds.maxY) {
                continue;
            }
        }
        if (occupiedBoxes.some(b => boxesOverlap(padded, b))) {
            continue;
        }
        occupiedBoxes.push(markerBox, padded);
        return c;
    }
    return null;
}

/**
 * Dessine les sommets remarquables sur le Canvas (nom réel + altitude, sans chevauchement)
 */
function drawMountainPeaksOnCanvas(ctx, peaks, mapX, mapY, scaleX, scaleY, canvasW, theme, mapW = 0, mapH = 0, occupiedBoxes = [], customBounds = null) {
    if (!peaks || peaks.length === 0) return;

    ctx.save();
    if (!customBounds && mapW > 0 && mapH > 0) {
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
    }

    const symbolSize = Math.max(6, Math.round(canvasW * 0.0052));
    const fontSize = Math.max(8.5, Math.round(canvasW * 0.0075));
    const pad = Math.max(4, Math.round(canvasW * 0.0028));
    const bounds = customBounds || ((mapW > 0 && mapH > 0) ? { minX: mapX + 4, minY: mapY + 4, maxX: mapX + mapW - 4, maxY: mapY + mapH - 4 } : null);

    ctx.font = `700 ${fontSize}px '${appState.fontFamily}', sans-serif`;

    const orderedPeaks = [...peaks].sort((a, b) => {
        const aNamed = (a.name && a.name.trim() !== '') ? 1 : 0;
        const bNamed = (b.name && b.name.trim() !== '') ? 1 : 0;
        if (bNamed !== aNamed) return bNamed - aNamed;
        return (b.alt || 0) - (a.alt || 0);
    });

    for (const p of orderedPeaks) {
        const px = mapX + p.gridX * scaleX;
        const py = mapY + p.gridY * scaleY;

        if (bounds && (px < bounds.minX - 9 || px > bounds.maxX + 9 || py < bounds.minY - 9 || py > bounds.maxY + 9)) {
            continue;
        }

        const labelText = (p.name && p.name.trim() !== '')
            ? `${p.name} · ${p.alt} m`.toUpperCase()
            : `${p.alt} m`;
        const textW = ctx.measureText(labelText).width;

        const slot = findFreeToponymSlot({
            px,
            py,
            markerR: symbolSize,
            textW,
            textH: fontSize * 1.15,
            pad,
            bounds,
            occupiedBoxes,
            preferVertical: true
        });
        if (!slot) continue;

        ctx.strokeStyle = theme.bg === 'transparent' ? 'rgba(0,0,0,0.85)' : theme.bg;
        ctx.lineWidth = Math.max(2, Math.round(canvasW * 0.0012));
        ctx.fillStyle = theme.peakColor || '#ffffff';
        ctx.beginPath();
        ctx.moveTo(px, py - symbolSize);
        ctx.lineTo(px - symbolSize * 0.75, py + symbolSize * 0.5);
        ctx.lineTo(px + symbolSize * 0.75, py + symbolSize * 0.5);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();

        ctx.textAlign = slot.textAlign;
        ctx.textBaseline = slot.textBaseline;
        ctx.lineWidth = Math.max(3, Math.round(canvasW * 0.002));
        ctx.lineJoin = 'round';
        ctx.strokeText(labelText, slot.textX, slot.textY);
        ctx.fillStyle = theme.peakColor || theme.textColor;
        ctx.fillText(labelText, slot.textX, slot.textY);
    }
    ctx.restore();
}

/**
 * Dessine les villes & villages sur le Canvas (Vectoriel, sans chevauchement)
 */
function drawCitiesOnCanvas(ctx, cities, mapX, mapY, scaleX, scaleY, canvasW, theme, mapW = 0, mapH = 0, occupiedBoxes = [], customBounds = null) {
    if (!cities || cities.length === 0) return;

    ctx.save();
    if (!customBounds && mapW > 0 && mapH > 0) {
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
    }

    const pad = Math.max(4, Math.round(canvasW * 0.0028));
    const bounds = customBounds || ((mapW > 0 && mapH > 0) ? { minX: mapX + 4, minY: mapY + 4, maxX: mapX + mapW - 4, maxY: mapY + mapH - 4 } : null);

    const orderedCities = [...cities].sort((a, b) => ((b.score || 0) - (a.score || 0)) || ((b.population || 0) - (a.population || 0)));

    for (const c of orderedCities) {
        const px = mapX + c.gridX * scaleX;
        const py = mapY + c.gridY * scaleY;

        if (bounds && (px < bounds.minX - 9 || px > bounds.maxX + 9 || py < bounds.minY - 9 || py > bounds.maxY + 9)) {
            continue;
        }

        const isCity = c.type === 'city';
        const isTown = c.type === 'town';
        const dotRadius = Math.max(3, Math.round(canvasW * (isCity ? 0.0028 : isTown ? 0.0022 : 0.0018)));
        const fontSize = Math.max(8, Math.round(canvasW * (isCity ? 0.0088 : isTown ? 0.0076 : 0.0068)));
        const fontWeight = isCity ? '700' : (isTown ? '600' : '500');

        ctx.font = `${fontWeight} ${fontSize}px '${appState.fontFamily}', sans-serif`;
        const labelText = c.name.toUpperCase();
        const textW = ctx.measureText(labelText).width;

        const slot = findFreeToponymSlot({
            px,
            py,
            markerR: dotRadius,
            textW,
            textH: fontSize * 1.15,
            pad,
            bounds,
            occupiedBoxes,
            preferVertical: false
        });
        if (!slot) continue;

        ctx.beginPath();
        ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
        ctx.fillStyle = theme.textColor;
        ctx.fill();

        ctx.strokeStyle = theme.bg === 'transparent' ? 'rgba(0, 0, 0, 0.75)' : theme.bg;
        ctx.lineWidth = Math.max(1.5, Math.round(canvasW * 0.001));
        ctx.stroke();

        ctx.textAlign = slot.textAlign;
        ctx.textBaseline = slot.textBaseline;
        ctx.strokeStyle = theme.bg === 'transparent' ? 'rgba(0, 0, 0, 0.85)' : theme.bg;
        ctx.lineWidth = Math.max(3, Math.round(canvasW * 0.002));
        ctx.lineJoin = 'round';
        ctx.strokeText(labelText, slot.textX, slot.textY);

        ctx.fillStyle = theme.textColor;
        ctx.fillText(labelText, slot.textX, slot.textY);
    }
    ctx.restore();
}

/**
 * Dessine les graduations d'altitude sur les courbes maitresses (Graduations orientees)
 */
function drawContourLabelsOnCanvas(ctx, contours, mapX, mapY, scaleX, scaleY, canvasW, theme, mapW = 0, mapH = 0) {
    if (!contours || contours.length === 0) return [];

    ctx.save();
    if (mapW > 0 && mapH > 0) {
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
    }

    const fontSize = Math.max(8, Math.round(canvasW * 0.0062));
    ctx.font = `600 ${fontSize}px '${appState.fontFamily}', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const placedLabels = [];
    const minDistance = Math.max(100, canvasW * 0.08);

    for (const c of contours) {
        if (!c.isMajor) continue;
        const eleValue = c.elevation !== undefined ? c.elevation : (c.level !== undefined ? c.level : 0);
        const altText = `${eleValue} m`;

        for (const polyline of (c.polylines || [])) {
            const smoothed = smoothPolyline(polyline, appState.smoothingLevel);
            if (smoothed.length < 24) continue;

            const sampleIndices = [];
            if (smoothed.length > 80) {
                sampleIndices.push(Math.floor(smoothed.length * 0.3));
                sampleIndices.push(Math.floor(smoothed.length * 0.7));
            } else {
                sampleIndices.push(Math.floor(smoothed.length * 0.5));
            }

            for (const idx of sampleIndices) {
                const pPrev = smoothed[Math.max(0, idx - 2)];
                const pNext = smoothed[Math.min(smoothed.length - 1, idx + 2)];
                const pCurr = smoothed[idx];

                const px = mapX + pCurr[0] * scaleX;
                const py = mapY + pCurr[1] * scaleY;

                const isTooClose = placedLabels.some(pl => Math.hypot(pl.x - px, pl.y - py) < minDistance);
                if (isTooClose) continue;

                const dx = (pNext[0] - pPrev[0]) * scaleX;
                const dy = (pNext[1] - pPrev[1]) * scaleY;
                let angle = Math.atan2(dy, dx);

                // Garder le texte orienté de gauche à droite
                if (angle > Math.PI / 2) angle -= Math.PI;
                if (angle < -Math.PI / 2) angle += Math.PI;

                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(angle);

                const tw = ctx.measureText(altText).width;

                // Masque / Pillule dans la couleur de fond du thème pour que la courbe ne traverse pas le texte
                if (theme.bg !== 'transparent') {
                    ctx.fillStyle = theme.bg;
                    ctx.fillRect(-tw / 2 - 4, -fontSize / 2 - 2, tw + 8, fontSize + 4);
                } else {
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
                    ctx.lineWidth = 4;
                    ctx.strokeText(altText, 0, 0);
                }

                ctx.fillStyle = theme.majorColor || theme.textColor;
                ctx.fillText(altText, 0, 0);
                ctx.restore();

                placedLabels.push({ x: px, y: py, altText, angle, level: c.level });
            }
        }
    }
    ctx.restore();
    return placedLabels;
}

function computePosterCartoucheHeight(layout, canvasW, canvasH) {
    if (layout !== 'poster' && layout !== 'poster-fullbleed') return 0;
    if (canvasH >= canvasW * 0.85) {
        return Math.round(canvasH * 0.165);
    }
    return Math.max(
        Math.round(canvasH * 0.19),
        Math.min(Math.round(canvasH * 0.28), Math.round(canvasW * 0.11))
    );
}

function measureSpacedTextWidth(ctx, text, letterSpacing) {
    if (!text) return 0;
    const chars = Array.from(text);
    let total = 0;
    for (let i = 0; i < chars.length; i++) {
        total += ctx.measureText(chars[i]).width;
        if (i < chars.length - 1) total += letterSpacing;
    }
    return total;
}

function fitSpacedTextStyle(ctx, text, maxWidth, fontWeight, fontFamily, baseSize, spacingRatio) {
    let size = Math.max(8, Math.round(baseSize));
    let spacing = Math.round(size * spacingRatio);
    ctx.font = `${fontWeight} ${size}px '${fontFamily}', sans-serif`;
    const measured = measureSpacedTextWidth(ctx, text, spacing);
    if (measured > maxWidth && measured > 0) {
        const ratio = maxWidth / measured;
        size = Math.max(8, Math.floor(size * ratio));
        spacing = Math.max(0, Math.round(size * spacingRatio * Math.min(1, ratio + 0.15)));
        ctx.font = `${fontWeight} ${size}px '${fontFamily}', sans-serif`;
    }
    return { size, spacing };
}

/**
 * Dessine le cartouche d'art complet (Mode Affiche d'Art)
 */
function drawPosterArtCartouche(ctx, mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH, canvasW, canvasH, theme) {
    ctx.strokeStyle = theme.subtleLine;
    ctx.lineWidth = Math.max(1, Math.round(canvasW * 0.0008));
    ctx.strokeRect(mapX, mapY, mapW, mapH);

    const cartTop = mapY + mapH;
    const cartAreaH = Math.max(60, canvasH - cartTop - Math.round(marginY * 0.45));
    const centerX = canvasW / 2;
    const maxTextW = mapW * 0.92;

    const mainTitle = (appState.titleText || 'TITRE DE L\'AFFICHE').toUpperCase();
    const titleFit = fitSpacedTextStyle(
        ctx, mainTitle, maxTextW, '800', appState.fontFamily,
        cartAreaH * 0.23, 0.20
    );
    const titleY = cartTop + Math.round(cartAreaH * 0.13);

    ctx.fillStyle = theme.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawSpacedText(ctx, mainTitle, centerX, titleY, titleFit.spacing);

    let subBottom = titleY + titleFit.size;
    if (appState.subtitleText) {
        const subText = appState.subtitleText.toUpperCase();
        const subFit = fitSpacedTextStyle(
            ctx, subText, maxTextW, '500', appState.fontFamily,
            cartAreaH * 0.088, 0.14
        );
        const subY = subBottom + Math.round(cartAreaH * 0.065);
        ctx.fillStyle = theme.textColor;
        ctx.globalAlpha = 0.85;
        drawSpacedText(ctx, subText, centerX, subY, subFit.spacing);
        ctx.globalAlpha = 1.0;
        subBottom = subY + subFit.size;
    }

    // Ligne séparatrice garantie sous le sous-titre
    const sepY = Math.max(
        subBottom + Math.round(cartAreaH * 0.085),
        cartTop + Math.round(cartAreaH * 0.61)
    );
    ctx.beginPath();
    ctx.moveTo(centerX - Math.round(mapW * 0.35), sepY);
    ctx.lineTo(centerX + Math.round(mapW * 0.35), sepY);
    ctx.strokeStyle = theme.subtleLine;
    ctx.lineWidth = Math.max(1, Math.round(canvasW * 0.0006));
    ctx.stroke();

    // Coordonnées, Échelle, Nord
    const metaFontSize = Math.max(7, Math.round(cartAreaH * 0.062));
    const metaY = sepY + Math.round(cartAreaH * 0.135);
    ctx.font = `600 ${metaFontSize}px '${appState.fontFamily}', sans-serif`;
    ctx.fillStyle = theme.textColor;

    if (appState.currentCenter) {
        const dms = formatToDMS(appState.currentCenter.lat, appState.currentCenter.lng);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 0.78;
        const dmsFit = fitSpacedTextStyle(ctx, dms, mapW * 0.34, '600', appState.fontFamily, metaFontSize, 0.06);
        drawSpacedText(ctx, dms, mapX + Math.round(mapW * 0.012), metaY, dmsFit.spacing);
        ctx.globalAlpha = 1.0;
    }

    if (appState.showScaleNorth && appState.currentBBox) {
        const bboxRef = (appState.compiledData && appState.compiledData.bbox) || appState.currentBBox;
        const lat = appState.currentCenter.lat;
        let totalMeters;
        if (bboxRef && bboxRef.uVec) {
            totalMeters = Math.hypot(bboxRef.uVec.x, bboxRef.uVec.y) * 40075016.686 * Math.cos(lat * Math.PI / 180);
        } else {
            const pt1 = L.latLng(lat, bboxRef.west);
            const pt2 = L.latLng(lat, bboxRef.east);
            totalMeters = pt1.distanceTo(pt2);
        }
        const metersPerPixel = totalMeters / mapW;

        drawGraphicalScaleBar(ctx, centerX, metaY, metersPerPixel, canvasW, theme, cartAreaH);

        const northSize = Math.max(10, Math.round(cartAreaH * 0.11));
        const northX = mapX + mapW - Math.round(mapW * 0.025);
        const rotDeg = (bboxRef && bboxRef.rotationDeg) || 0;
        drawMinimalNorthArrow(ctx, northX, metaY, northSize, theme, rotDeg);
    }
}

/**
 * Dessine le cartouche d'art en mode Plein Bord (Lignes 100% jusqu'aux bords)
 */
function drawPosterFullbleedCartouche(ctx, mapX, mapY, mapW, mapH, cartoucheH, canvasW, canvasH, theme) {
    if (theme.bg && theme.bg !== 'transparent') {
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, mapH, canvasW, cartoucheH);
    }

    ctx.beginPath();
    ctx.moveTo(0, mapH);
    ctx.lineTo(canvasW, mapH);
    ctx.strokeStyle = theme.subtleLine || 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = Math.max(1, Math.round(canvasW * 0.0008));
    ctx.stroke();

    const cartAreaH = Math.max(60, cartoucheH);
    const centerX = canvasW / 2;
    const maxTextW = canvasW * 0.90;

    const mainTitle = (appState.titleText || 'TITRE DE L\'AFFICHE').toUpperCase();
    const titleFit = fitSpacedTextStyle(
        ctx, mainTitle, maxTextW, '800', appState.fontFamily,
        cartAreaH * 0.23, 0.20
    );
    const titleY = mapH + Math.round(cartAreaH * 0.14);

    ctx.fillStyle = theme.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawSpacedText(ctx, mainTitle, centerX, titleY, titleFit.spacing);

    let subBottom = titleY + titleFit.size;
    if (appState.subtitleText) {
        const subText = appState.subtitleText.toUpperCase();
        const subFit = fitSpacedTextStyle(
            ctx, subText, maxTextW, '500', appState.fontFamily,
            cartAreaH * 0.088, 0.14
        );
        const subY = subBottom + Math.round(cartAreaH * 0.065);
        ctx.fillStyle = theme.textColor;
        ctx.globalAlpha = 0.85;
        drawSpacedText(ctx, subText, centerX, subY, subFit.spacing);
        ctx.globalAlpha = 1.0;
        subBottom = subY + subFit.size;
    }

    const sepY = Math.max(
        subBottom + Math.round(cartAreaH * 0.085),
        mapH + Math.round(cartAreaH * 0.60)
    );
    ctx.beginPath();
    ctx.moveTo(centerX - Math.round(canvasW * 0.35), sepY);
    ctx.lineTo(centerX + Math.round(canvasW * 0.35), sepY);
    ctx.strokeStyle = theme.subtleLine;
    ctx.lineWidth = Math.max(1, Math.round(canvasW * 0.0006));
    ctx.stroke();

    const metaFontSize = Math.max(7, Math.round(cartAreaH * 0.062));
    const metaY = sepY + Math.round(cartAreaH * 0.13);
    ctx.font = `600 ${metaFontSize}px '${appState.fontFamily}', sans-serif`;
    ctx.fillStyle = theme.textColor;

    const center = (appState.compiledData && appState.compiledData.center) || appState.currentCenter;
    if (center) {
        const dms = formatToDMS(center.lat, center.lng);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 0.78;
        const dmsFit = fitSpacedTextStyle(ctx, dms, canvasW * 0.34, '600', appState.fontFamily, metaFontSize, 0.06);
        drawSpacedText(ctx, dms, Math.round(canvasW * 0.04), metaY, dmsFit.spacing);
        ctx.globalAlpha = 1.0;
    }

    if (appState.showScaleNorth && appState.currentBBox) {
        const bboxRef = (appState.compiledData && appState.compiledData.bbox) || appState.currentBBox;
        const centerLat = center ? center.lat : ((bboxRef.north + bboxRef.south) / 2);
        let totalMeters;
        if (bboxRef && bboxRef.uVec) {
            totalMeters = Math.hypot(bboxRef.uVec.x, bboxRef.uVec.y) * 40075016.686 * Math.cos(centerLat * Math.PI / 180);
        } else {
            const pt1 = L.latLng(centerLat, bboxRef.west);
            const pt2 = L.latLng(centerLat, bboxRef.east);
            totalMeters = pt1.distanceTo(pt2);
        }
        const metersPerPixel = totalMeters / canvasW;

        drawGraphicalScaleBar(ctx, centerX, metaY, metersPerPixel, canvasW, theme, cartAreaH);

        const northSize = Math.max(10, Math.round(cartAreaH * 0.11));
        const northX = canvasW - Math.round(canvasW * 0.045);
        const rotDeg = (bboxRef && bboxRef.rotationDeg) || 0;
        drawMinimalNorthArrow(ctx, northX, metaY, northSize, theme, rotDeg);
    }
}

/**
 * Dessine l'habillage sobre et contemporain (Mode Minimal Éditorial)
 */
function drawMinimalEditorialLayout(ctx, marginX, marginY, canvasW, canvasH, theme) {
    const refDim = Math.min(canvasW, canvasH);
    const padX = Math.max(20, Math.round(canvasW * 0.035));
    const bottomY = canvasH - Math.max(18, Math.round(canvasH * 0.035));
    const leftMaxW = canvasW * 0.62;

    const subText = (appState.subtitleText || '').toUpperCase();
    const subFit = fitSpacedTextStyle(ctx, subText, leftMaxW, '500', appState.fontFamily, refDim * 0.0135, 0.10);

    const mainTitle = (appState.titleText || '').toUpperCase();
    const titleFit = fitSpacedTextStyle(ctx, mainTitle, leftMaxW, '800', appState.fontFamily, refDim * 0.030, 0.14);
    const titleY = subText ? (bottomY - subFit.size - Math.round(refDim * 0.012)) : bottomY;

    ctx.fillStyle = theme.textColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.font = `800 ${titleFit.size}px '${appState.fontFamily}', sans-serif`;
    drawSpacedText(ctx, mainTitle, padX, titleY, titleFit.spacing);

    if (subText) {
        ctx.font = `500 ${subFit.size}px '${appState.fontFamily}', sans-serif`;
        ctx.fillStyle = theme.textColor;
        ctx.globalAlpha = 0.78;
        drawSpacedText(ctx, subText, padX, bottomY, subFit.spacing);
        ctx.globalAlpha = 1.0;
    }

    if (appState.currentCenter) {
        const dms = formatToDMS(appState.currentCenter.lat, appState.currentCenter.lng);
        const dmsFit = fitSpacedTextStyle(ctx, dms, canvasW * 0.30, '600', appState.fontFamily, refDim * 0.013, 0.08);
        ctx.fillStyle = theme.textColor;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.globalAlpha = 0.78;
        drawSpacedText(ctx, dms, canvasW - padX, bottomY, dmsFit.spacing);
        ctx.globalAlpha = 1.0;
    }
}

function drawSpacedText(ctx, text, x, y, letterSpacing) {
    if (!text) return;
    const characters = Array.from(text);
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';

    const charWidths = characters.map(ch => ctx.measureText(ch).width);
    const totalWidth = charWidths.reduce((sum, w) => sum + w, 0) + (characters.length - 1) * letterSpacing;

    let startX = x;
    if (prevAlign === 'center') {
        startX = x - totalWidth / 2;
    } else if (prevAlign === 'right') {
        startX = x - totalWidth;
    }

    let currentX = startX;
    for (let i = 0; i < characters.length; i++) {
        ctx.fillText(characters[i], currentX, y);
        currentX += charWidths[i] + letterSpacing;
    }

    ctx.textAlign = prevAlign;
}

function drawGraphicalScaleBar(ctx, centerX, y, metersPerPixel, canvasW, theme, cartAreaH = 0) {
    const targetPixelWidth = Math.min(canvasW * 0.12, (cartAreaH || canvasW * 0.2) * 0.9);
    const rawMeters = targetPixelWidth * metersPerPixel;

    const roundedDistances = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
    let chosenDistance = roundedDistances[0];
    for (const d of roundedDistances) {
        if (d <= rawMeters) chosenDistance = d;
    }

    const barPixelWidth = chosenDistance / metersPerPixel;
    const startX = centerX - barPixelWidth / 2;
    const endX = centerX + barPixelWidth / 2;

    const unitSize = cartAreaH > 0 ? cartAreaH : Math.round(canvasW * 0.165);

    ctx.save();
    ctx.strokeStyle = theme.textColor;
    ctx.fillStyle = theme.textColor;
    ctx.lineWidth = Math.max(1, Math.round(canvasW * 0.0006));
    ctx.globalAlpha = 0.85;

    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(endX, y);
    const tickH = Math.max(2, Math.round(unitSize * 0.022));
    ctx.moveTo(startX, y - tickH);
    ctx.lineTo(startX, y + tickH);
    ctx.moveTo(endX, y - tickH);
    ctx.lineTo(endX, y + tickH);
    ctx.stroke();

    const label = chosenDistance >= 1000 ? `${chosenDistance / 1000} KM` : `${chosenDistance} M`;
    ctx.font = `600 ${Math.max(7, Math.round(unitSize * 0.052))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, centerX, y - Math.max(3, Math.round(unitSize * 0.028)));

    ctx.restore();
}

function drawMinimalNorthArrow(ctx, x, y, size, theme, rotationDeg = 0) {
    ctx.save();
    ctx.translate(x, y);
    if (rotationDeg) {
        ctx.rotate((-rotationDeg * Math.PI) / 180);
    }
    ctx.fillStyle = theme.textColor;
    ctx.strokeStyle = theme.textColor;
    ctx.lineWidth = Math.max(1, Math.round(size * 0.06));

    const nSize = Math.round(size * 0.45);
    ctx.font = `700 ${nSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('N', 0, -Math.round(size * 0.35));

    const arrowH = size;
    const halfW = Math.round(size * 0.32);

    ctx.beginPath();
    ctx.moveTo(0, -Math.round(arrowH * 0.3));
    ctx.lineTo(-halfW, Math.round(arrowH * 0.5));
    ctx.lineTo(0, Math.round(arrowH * 0.25));
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -Math.round(arrowH * 0.3));
    ctx.lineTo(halfW, Math.round(arrowH * 0.5));
    ctx.lineTo(0, Math.round(arrowH * 0.25));
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
}

async function overlayTransparentLayer(ctx, urlPattern, bbox, zoom, mapX, mapY, mapW, mapH, theme) {
    const nwMerc = appState.map.project(L.latLng(bbox.north, bbox.west), zoom);
    const seMerc = appState.map.project(L.latLng(bbox.south, bbox.east), zoom);

    const minX = Math.floor(nwMerc.x / 256);
    const maxX = Math.floor(seMerc.x / 256);
    const minY = Math.floor(nwMerc.y / 256);
    const maxY = Math.floor(seMerc.y / 256);

    const tilePromises = [];
    for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
            const url = urlPattern
                .replace('{z}', zoom)
                .replace('{x}', x)
                .replace('{y}', y)
                .replace('{s}', 'a');
            tilePromises.push({ x, y, p: fetchTile(url) });
        }
    }

    const tiles = await Promise.all(tilePromises.map(async t => ({ ...t, img: await t.p })));
    const scaleX = mapW / (seMerc.x - nwMerc.x);
    const scaleY = mapH / (seMerc.y - nwMerc.y);

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX, mapY, mapW, mapH);
    ctx.clip();

    if (theme.isDark) {
        ctx.filter = 'invert(100%) brightness(130%)';
    }

    for (const t of tiles) {
        if (t.img) {
            const dx = mapX + (t.x * 256 - nwMerc.x) * scaleX;
            const dy = mapY + (t.y * 256 - nwMerc.y) * scaleY;
            const dw = Math.ceil(256 * scaleX) + 1;
            const dh = Math.ceil(256 * scaleY) + 1;
            ctx.drawImage(t.img, dx, dy, dw, dh);
        }
    }
    ctx.restore();
}

async function renderRasterTilesEngine(ctx, mapX, mapY, mapW, mapH, canvasW) {
    const provider = TILE_PROVIDERS[appState.rasterLayerKey] || TILE_PROVIDERS.openTopo;
    const screenFrameElem = document.getElementById('crop-frame');
    const screenW = screenFrameElem ? screenFrameElem.offsetWidth : 800;
    const screenZoom = appState.map.getZoom();

    const scaleBoost = Math.max(1, mapW / Math.max(1, screenW));
    const zoomLevelOffset = Math.round(Math.log2(scaleBoost));
    const maxAllowedZoom = provider.maxNativeZoom || provider.maxZoom;
    let targetZoom = Math.min(maxAllowedZoom, screenZoom + zoomLevelOffset);
    targetZoom = Math.max(2, targetZoom);

    const bbox = appState.currentBBox;
    const nwMercator = appState.map.project(L.latLng(bbox.north, bbox.west), targetZoom);
    const seMercator = appState.map.project(L.latLng(bbox.south, bbox.east), targetZoom);

    const minTileX = Math.floor(nwMercator.x / 256);
    const maxTileX = Math.floor(seMercator.x / 256);
    const minTileY = Math.floor(nwMercator.y / 256);
    const maxTileY = Math.floor(seMercator.y / 256);

    const tileList = [];
    for (let tx = minTileX; tx <= maxTileX; tx++) {
        for (let ty = minTileY; ty <= maxTileY; ty++) {
            const sub = provider.subdomains && provider.subdomains.length > 0
                ? provider.subdomains[(tx + ty) % provider.subdomains.length] : '';
            const url = provider.url
                .replace('{z}', targetZoom)
                .replace('{x}', tx)
                .replace('{y}', ty)
                .replace('{s}', sub);
            tileList.push({ tx, ty, url });
        }
    }

    // Limiter la concurrence sur OpenTopoMap (évite les carrés vides HTTP 429)
    const batchSize = appState.rasterLayerKey === 'openTopo' ? 4 : 12;
    const tiles = [];
    for (let i = 0; i < tileList.length; i += batchSize) {
        const chunk = tileList.slice(i, i + batchSize);
        const loaded = await Promise.all(chunk.map(async t => ({ ...t, img: await fetchTile(t.url, 3) })));
        tiles.push(...loaded);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX, mapY, mapW, mapH);
    ctx.clip();

    const spanX = seMercator.x - nwMercator.x;
    const spanY = seMercator.y - nwMercator.y;
    const scaleRatio = Math.max(mapW / spanX, mapH / spanY);

    const renderOffsetX = mapX + (mapW - spanX * scaleRatio) / 2;
    const renderOffsetY = mapY + (mapH - spanY * scaleRatio) / 2;

    // Si highlightTrails est active, rehausser le contraste pour faire ressortir les chemins
    if (appState.highlightTrails) {
        ctx.filter = 'contrast(106%) saturate(110%)';
    }

    for (const tile of tiles) {
        if (tile.img) {
            const destX = renderOffsetX + (tile.tx * 256 - nwMercator.x) * scaleRatio;
            const destY = renderOffsetY + (tile.ty * 256 - nwMercator.y) * scaleRatio;
            const destW = Math.ceil(256 * scaleRatio) + 1;
            const destH = Math.ceil(256 * scaleRatio) + 1;
            ctx.drawImage(tile.img, destX, destY, destW, destH);
        }
    }
    ctx.filter = 'none';

    // Superposition des sentiers et GR de randonnee (Waymarked Trails)
    if (appState.highlightTrails) {
        const trailsProvider = TILE_PROVIDERS.waymarkedTrails;
        if (trailsProvider) {
            const trailZoom = Math.min(trailsProvider.maxZoom, targetZoom);
            const nwMercTrails = appState.map.project(L.latLng(bbox.north, bbox.west), trailZoom);
            const seMercTrails = appState.map.project(L.latLng(bbox.south, bbox.east), trailZoom);

            const tMinX = Math.floor(nwMercTrails.x / 256);
            const tMaxX = Math.floor(seMercTrails.x / 256);
            const tMinY = Math.floor(nwMercTrails.y / 256);
            const tMaxY = Math.floor(seMercTrails.y / 256);

            const trailList = [];
            for (let tx = tMinX; tx <= tMaxX; tx++) {
                for (let ty = tMinY; ty <= tMaxY; ty++) {
                    const url = trailsProvider.url
                        .replace('{z}', trailZoom)
                        .replace('{x}', tx)
                        .replace('{y}', ty);
                    trailList.push({ tx, ty, url });
                }
            }

            const trailTiles = await Promise.all(trailList.map(async t => ({ ...t, img: await fetchTile(t.url) })));
            const tSpanX = seMercTrails.x - nwMercTrails.x;
            const tSpanY = seMercTrails.y - nwMercTrails.y;
            const tScaleRatio = Math.max(mapW / tSpanX, mapH / tSpanY);
            const tOffsetX = mapX + (mapW - tSpanX * tScaleRatio) / 2;
            const tOffsetY = mapY + (mapH - tSpanY * tScaleRatio) / 2;

            ctx.globalAlpha = 0.92;
            for (const tile of trailTiles) {
                if (tile.img) {
                    const destX = tOffsetX + (tile.tx * 256 - nwMercTrails.x) * tScaleRatio;
                    const destY = tOffsetY + (tile.ty * 256 - nwMercTrails.y) * tScaleRatio;
                    const destW = Math.ceil(256 * tScaleRatio) + 1;
                    const destH = Math.ceil(256 * tScaleRatio) + 1;
                    ctx.drawImage(tile.img, destX, destY, destW, destH);
                }
            }
            ctx.globalAlpha = 1.0;
        }
    }

    ctx.restore();
}

function generatePureSVG(vectorData, mapW, mapH, mapX, mapY, canvasW, canvasH, colorsInput, fontInput) {
    const mode = (vectorData && vectorData.mode) || 'vector';
    const isRaster = mode === 'raster';
    const isRoads = mode === 'roads';
    const isRelief = mode === 'relief';
    const isMix = mode === 'mix';

    const svgHasRelief = !isRaster && vectorData && vectorData.grid && (isRelief || (isMix && vectorData.hasRelief && appState.showReliefLayer !== false));
    const svgHasWater = !isRaster && vectorData && (isRoads || (isMix && vectorData.hasWater));
    const svgHasRoads = !isRaster && vectorData && (isRoads || (isMix && vectorData.hasRoads));
    const svgHasContours = !isRaster && vectorData && (
        (!isRoads && !isRelief && !isMix) ||
        (isMix && !!vectorData.hasContours) ||
        ((isRelief || isMix) && !!appState.reliefShowContours)
    );

    if ((isRelief || isMix) && appState.reliefShowContours && (!vectorData.contours || vectorData.contours.length === 0)) {
        ensureReliefContoursComputed();
    }

    const contours = (vectorData && vectorData.contours) ? vectorData.contours : [];
    const peaks = (vectorData && vectorData.peaks) ? vectorData.peaks : [];
    const cities = (vectorData && vectorData.cities) ? vectorData.cities : [];
    const contourLabels = (vectorData && vectorData.contourLabels) ? vectorData.contourLabels : [];
    const gridW = (vectorData && vectorData.gridW) ? vectorData.gridW : 650;
    const gridH = (vectorData && vectorData.gridH) ? vectorData.gridH : Math.max(10, Math.round(gridW * (mapH / Math.max(1, mapW))));

    const colors = colorsInput || appState.customColors || {};
    const font = fontInput || appState.fontFamily || 'Montserrat';
    const format = POSTER_FORMATS[appState.formatKey] || POSTER_FORMATS['a4-portrait'];

    const previewBaseW = (format.ratio >= 1 ? 1800 : Math.round(1800 * format.ratio));
    const scaleRatio = canvasW / previewBaseW;

    const bgColor = colors.bg || '#0B0D10';
    const mapBgColor = colors.mapBg || bgColor;
    const isTransparent = colors.isTransparent || bgColor === 'transparent';
    const isMapTransparent = colors.isMapTransparent || mapBgColor === 'transparent';
    const majorColor = colors.primary || colors.majorColor || '#D4AF37';
    const minorColor = colors.secondary || colors.minorColor || '#786228';
    const textColor = colors.text || colors.textColor || '#E6C768';
    const citiesColor = colors.text || colors.citiesColor || textColor;
    const peaksColor = colors.primary || colors.peaksColor || majorColor;
    const minorWidth = (Math.max(0.5, (colors.minorWidth !== undefined ? colors.minorWidth : 0.8) * scaleRatio)).toFixed(2);
    const majorWidth = (Math.max(1.2, (colors.majorWidth !== undefined ? colors.majorWidth : 1.8) * scaleRatio)).toFixed(2);

    const waterColor = colors.water || colors.waterFillColor || colors.waterColor || '#181F29';
    const waterFillColor = colors.water || colors.waterFillColor || colors.waterColor || '#181F29';
    const roadsMajorColor = colors.primary || colors.roadsMajorColor || '#E5C158';
    const roadsMinorColor = colors.secondary || colors.roadsMinorColor || '#A68938';
    const waterWidth = (Math.max(1.0, (colors.waterWidth !== undefined ? colors.waterWidth : 2.8) * scaleRatio)).toFixed(2);
    const roadsMajorWidth = (Math.max(1.0, (colors.roadsMajorWidth !== undefined ? colors.roadsMajorWidth : 2.0) * scaleRatio)).toFixed(2);
    const roadsMinorWidth = (Math.max(0.4, (colors.roadsMinorWidth !== undefined ? colors.roadsMinorWidth : 0.8) * scaleRatio)).toFixed(2);

    let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    svg += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasW} ${canvasH}" width="${canvasW}" height="${canvasH}">\n`;
    svg += `  <defs>\n`;
    svg += `    <style>\n`;
    svg += `      text { font-family: '${font}', 'Inter', sans-serif; }\n`;
    svg += `    </style>\n`;
    svg += `    <clipPath id="map-frame-clip">\n`;
    svg += `      <rect x="0" y="0" width="${mapW}" height="${mapH}"/>\n`;
    svg += `    </clipPath>\n`;
    svg += `  </defs>\n`;

    if (!isTransparent) {
        svg += `  <rect id="fond-affiche" width="${canvasW}" height="${canvasH}" fill="${escapeXmlAttr(bgColor)}"/>\n`;
    }
    if (!isMapTransparent && (mapBgColor !== bgColor || isTransparent)) {
        svg += `  <rect id="fond-lignes" x="${mapX}" y="${mapY}" width="${mapW}" height="${mapH}" fill="${escapeXmlAttr(mapBgColor)}"/>\n`;
    }

    const cover = getCoverDrawRect(mapX, mapY, mapW, mapH, vectorData, format);
    const drawW = cover.drawW;
    const drawH = cover.drawH;
    const coverOffX = cover.drawX - mapX;
    const coverOffY = cover.drawY - mapY;

    svg += `  <g id="zone-carte" transform="translate(${mapX}, ${mapY})" clip-path="url(#map-frame-clip)">\n`;
    svg += `    <g id="map-cover-viewport" transform="translate(${coverOffX.toFixed(2)}, ${coverOffY.toFixed(2)})">\n`;

    if (isRaster && vectorData.rasterCanvas) {
        const rasterDataUrl = vectorData.rasterCanvas.toDataURL('image/jpeg', 0.92);
        svg += `      <image href="${rasterDataUrl}" x="0" y="0" width="${drawW.toFixed(2)}" height="${drawH.toFixed(2)}" preserveAspectRatio="none"/>\n`;
    } else {
        // 1. Couche Relief Ombré GPU (Modes Relief ou Mix)
        if (svgHasRelief) {
            const renderer = getReliefRenderer();
            if (renderer && vectorData.grid) {
                if (renderer._lastElevationPayload !== vectorData) {
                    renderer.setElevationData(vectorData);
                }
                const svgScale = Math.min(1, 2200 / Math.max(1, drawW, drawH));
                const rw = Math.max(1, Math.round(drawW * svgScale));
                const rh = Math.max(1, Math.round(drawH * svgScale));
                const tmpCanvas = document.createElement('canvas');
                tmpCanvas.width = rw;
                tmpCanvas.height = rh;
                const tmpCtx = tmpCanvas.getContext('2d');
                const rotDeg = (vectorData.bbox && vectorData.bbox.rotationDeg) || 0;
                const effectiveAzimuth = (((appState.relief.azimuth || 315) - rotDeg) % 360 + 360) % 360;
                const effectiveAlphaMode = (isMapTransparent && appState.relief.alphaMode === 0) ? 1 : appState.relief.alphaMode;
                renderer.renderToCanvas2D(tmpCtx, 0, 0, rw, rh, {
                    ...appState.relief,
                    azimuth: effectiveAzimuth,
                    alphaMode: effectiveAlphaMode,
                    shadowSteps: 72
                });
                const reliefDataUrl = tmpCanvas.toDataURL('image/png');
                svg += `      <image id="relief-ombre-gpu" href="${reliefDataUrl}" x="0" y="0" width="${drawW.toFixed(2)}" height="${drawH.toFixed(2)}" preserveAspectRatio="none"/>\n`;
            }
        }

        // 2. Hydrographie (Fleuves, rivières, lacs, mers)
        if (svgHasWater) {
            if (appState.showWaterways && vectorData.waterways && vectorData.waterways.length > 0) {
                const streamStroke = waterColor || waterFillColor;
                svg += `      <g id="fleuves-cours-deau" fill="none" stroke="${escapeXmlAttr(streamStroke)}" stroke-width="${(waterWidth * 0.85).toFixed(2)}" opacity="0.88" stroke-linecap="round" stroke-linejoin="round">\n`;
                for (const way of vectorData.waterways) {
                    if (!way.points || way.points.length < 2) continue;
                    let d = '';
                    for (let i = 0; i < way.points.length; i++) {
                        const pt = way.points[i];
                        const sx = (pt.x * drawW).toFixed(1);
                        const sy = (pt.y * drawH).toFixed(1);
                        d += (i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                    }
                    svg += `        <path d="${d}"/>\n`;
                }
                svg += `      </g>\n`;
            }
            if (appState.showWaterBodies && vectorData.waterBodies && vectorData.waterBodies.length > 0) {
                const waterStroke = (waterColor && waterColor !== 'transparent' && waterColor !== waterFillColor) ? waterColor : waterFillColor;
                const waterBorderWidth = (waterColor === waterFillColor) ? '0.8' : (waterWidth * 0.4).toFixed(2);
                svg += `      <g id="surfaces-aquatiques" fill="${escapeXmlAttr(waterFillColor)}" stroke="${escapeXmlAttr(waterStroke)}" stroke-width="${waterBorderWidth}" stroke-linejoin="round">\n`;
                for (const body of vectorData.waterBodies) {
                    if (!body.points || body.points.length < 3) continue;
                    let d = '';
                    for (let i = 0; i < body.points.length; i++) {
                        const pt = body.points[i];
                        const sx = (pt.x * drawW).toFixed(1);
                        const sy = (pt.y * drawH).toFixed(1);
                        d += (i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                    }
                    d += ' Z';
                    svg += `        <path d="${d}"/>\n`;
                }
                svg += `      </g>\n`;
            }
        }

        // 3. Courbes de niveau topographiques & cotes d'altitudes
        if (svgHasContours && contours.length > 0) {
            const cScaleX = drawW / Math.max(1, (vectorData.contourGridW || gridW) - 1);
            const cScaleY = drawH / Math.max(1, (vectorData.contourGridH || gridH) - 1);
            const multiplier = appState.majorMultiplier !== undefined ? appState.majorMultiplier : 4;
            const step = appState.contourStep || 50;
            const isLightOverlay = isRelief || (isMix && !vectorData.hasContours);

            if (isLightOverlay || appState.showContours) {
                const secOpacity = isLightOverlay ? '0.42' : '0.90';
                const secStroke = isLightOverlay ? majorColor : minorColor;
                svg += `      <g id="courbes-secondaires" fill="none" stroke="${escapeXmlAttr(secStroke)}" stroke-width="${minorWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${secOpacity}">\n`;
                for (const c of contours) {
                    if (isLightOverlay || !isContourMajor(c, step, multiplier)) {
                        for (const polyline of (c.polylines || [])) {
                            const smoothed = smoothPolyline(polyline, appState.smoothingLevel);
                            if (!smoothed || smoothed.length < 2) continue;
                            let d = '';
                            for (let i = 0; i < smoothed.length; i++) {
                                const pt = smoothed[i];
                                if (!pt || isNaN(pt[0]) || isNaN(pt[1])) continue;
                                const sx = (pt[0] * cScaleX).toFixed(1);
                                const sy = (pt[1] * cScaleY).toFixed(1);
                                d += (d === '' ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                            }
                            if (d.length > 0) svg += `        <path d="${d}"/>\n`;
                        }
                    }
                }
                svg += `      </g>\n`;
            }

            if (isLightOverlay || appState.showMajorContours) {
                const majOpacity = isLightOverlay ? '0.68' : '1.0';
                svg += `      <g id="courbes-maitresses" fill="none" stroke="${escapeXmlAttr(majorColor)}" stroke-width="${majorWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${majOpacity}">\n`;
                for (const c of contours) {
                    if (isContourMajor(c, step, multiplier)) {
                        for (const polyline of (c.polylines || [])) {
                            const smoothed = smoothPolyline(polyline, appState.smoothingLevel);
                            if (!smoothed || smoothed.length < 2) continue;
                            let d = '';
                            for (let i = 0; i < smoothed.length; i++) {
                                const pt = smoothed[i];
                                if (!pt || isNaN(pt[0]) || isNaN(pt[1])) continue;
                                const sx = (pt[0] * cScaleX).toFixed(1);
                                const sy = (pt[1] * cScaleY).toFixed(1);
                                d += (d === '' ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                            }
                            if (d.length > 0) svg += `        <path d="${d}"/>\n`;
                        }
                    }
                }
                svg += `      </g>\n`;
            }

            if (appState.showContourLabels && contourLabels.length > 0 && !isLightOverlay) {
                const labelSize = Math.max(8, Math.round(canvasW * 0.0062));
                svg += `      <g id="graduations-altitudes" fill="${escapeXmlAttr(majorColor)}" font-weight="600" font-size="${labelSize}" text-anchor="middle">\n`;
                for (const l of contourLabels) {
                    if (!l || isNaN(l.angle)) continue;
                    const deg = ((l.angle || 0) * 180 / Math.PI).toFixed(1);
                    const rx = (l.gridX !== undefined ? (l.gridX * cScaleX) : (l.x - mapX)).toFixed(1);
                    const ry = (l.gridY !== undefined ? (l.gridY * cScaleY) : (l.y - mapY)).toFixed(1);
                    if (parseFloat(rx) < -coverOffX - 5 || parseFloat(rx) > -coverOffX + mapW + 5 || parseFloat(ry) < -coverOffY - 5 || parseFloat(ry) > -coverOffY + mapH + 5) continue;
                    if (!isTransparent && !svgHasRelief) {
                        svg += `        <rect x="${(parseFloat(rx) - 20).toFixed(1)}" y="${(parseFloat(ry) - 8).toFixed(1)}" width="40" height="16" fill="${escapeXmlAttr(bgColor)}" transform="rotate(${deg}, ${rx}, ${ry})"/>\n`;
                    }
                    svg += `        <text x="${rx}" y="${(parseFloat(ry) + 3).toFixed(1)}" transform="rotate(${deg}, ${rx}, ${ry})">${escapeXmlText(l.altText || '')}</text>\n`;
                }
                svg += `      </g>\n`;
            }
        }

        // 4. Réseau routier (Modes Routes & Mix)
        if (svgHasRoads) {
            if (appState.showRoadsMinor && vectorData.roadsMinor && vectorData.roadsMinor.length > 0) {
                const mWidth = (roadsMinorWidth * 0.75).toFixed(2);
                svg += `      <g id="rues-secondaires" fill="none" stroke="${escapeXmlAttr(roadsMinorColor)}" stroke-width="${mWidth}" opacity="0.90" stroke-linecap="round" stroke-linejoin="round">\n`;
                for (const way of vectorData.roadsMinor) {
                    if (!way.points || way.points.length < 2) continue;
                    let d = '';
                    for (let i = 0; i < way.points.length; i++) {
                        const pt = way.points[i];
                        const sx = (pt.x * drawW).toFixed(1);
                        const sy = (pt.y * drawH).toFixed(1);
                        d += (i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                    }
                    svg += `        <path d="${d}"/>\n`;
                }
                svg += `      </g>\n`;
            }
            if (appState.showRoadsMajor && vectorData.roadsMajor && vectorData.roadsMajor.length > 0) {
                svg += `      <g id="routes-principales" fill="none" stroke="${escapeXmlAttr(roadsMajorColor)}" stroke-width="${roadsMajorWidth}" opacity="0.90" stroke-linecap="round" stroke-linejoin="round">\n`;
                for (const way of vectorData.roadsMajor) {
                    if (!way.points || way.points.length < 2) continue;
                    let d = '';
                    for (let i = 0; i < way.points.length; i++) {
                        const pt = way.points[i];
                        const sx = (pt.x * drawW).toFixed(1);
                        const sy = (pt.y * drawH).toFixed(1);
                        d += (i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                    }
                    svg += `        <path d="${d}"/>\n`;
                }
                svg += `      </g>\n`;
            }
            if (appState.showMotorways && vectorData.motorways && vectorData.motorways.length > 0) {
                const hwWidth = (roadsMajorWidth * 1.45).toFixed(2);
                svg += `      <g id="autoroutes-voies-rapides" fill="none" stroke="${escapeXmlAttr(roadsMajorColor)}" stroke-width="${hwWidth}" opacity="1.0" stroke-linecap="round" stroke-linejoin="round">\n`;
                for (const way of vectorData.motorways) {
                    if (!way.points || way.points.length < 2) continue;
                    let d = '';
                    for (let i = 0; i < way.points.length; i++) {
                        const pt = way.points[i];
                        const sx = (pt.x * drawW).toFixed(1);
                        const sy = (pt.y * drawH).toFixed(1);
                        d += (i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
                    }
                    svg += `        <path d="${d}"/>\n`;
                }
                svg += `      </g>\n`;
            }
        }

        const svgOccupiedBoxes = [];
        const svgMeasureCtx = getFallbackTextMeasureCtx();
        const svgBounds = { minX: -coverOffX + 4, minY: -coverOffY + 4, maxX: -coverOffX + mapW - 4, maxY: -coverOffY + mapH - 4 };
        const svgPad = Math.max(4, Math.round(canvasW * 0.0028));
        const alignToAnchor = (a) => a === 'center' ? 'middle' : (a === 'right' ? 'end' : 'start');
        const baselineToDom = (b) => b === 'bottom' ? 'text-after-edge' : (b === 'top' ? 'text-before-edge' : 'central');

        // 5. Sommets & Pics (prioritaires en relief)
        if (appState.showPeaks && peaks.length > 0 && vectorData.grid) {
            const scaleX = drawW / Math.max(1, gridW - 1);
            const scaleY = drawH / Math.max(1, gridH - 1);
            const peakFontSize = Math.max(9, Math.round(canvasW * 0.0075));
            const orderedPeaks = [...peaks].sort((a, b) => {
                const aNamed = (a.name && a.name.trim() !== '') ? 1 : 0;
                const bNamed = (b.name && b.name.trim() !== '') ? 1 : 0;
                if (bNamed !== aNamed) return bNamed - aNamed;
                return (b.alt || 0) - (a.alt || 0);
            });
            svg += `      <g id="sommets" fill="${escapeXmlAttr(peaksColor)}" font-weight="700" font-size="${peakFontSize}">\n`;
            for (const p of orderedPeaks) {
                if (!p || isNaN(p.gridX) || isNaN(p.gridY)) continue;
                const px = p.gridX * scaleX;
                const py = p.gridY * scaleY;
                if (px < svgBounds.minX - 5 || px > svgBounds.maxX + 5 || py < svgBounds.minY - 5 || py > svgBounds.maxY + 5) continue;
                const name = (p.name || '').trim();
                const alt = p.alt ? Math.round(p.alt) : 0;
                const labelText = name !== '' ? `${name} · ${alt} m`.toUpperCase() : `${alt} m`;
                let textW = labelText.length * peakFontSize * 0.62;
                if (svgMeasureCtx) {
                    svgMeasureCtx.font = `700 ${peakFontSize}px '${font}', sans-serif`;
                    textW = svgMeasureCtx.measureText(labelText).width;
                }
                const slot = findFreeToponymSlot({
                    px,
                    py,
                    markerR: 7,
                    textW,
                    textH: peakFontSize * 1.15,
                    pad: svgPad,
                    bounds: svgBounds,
                    occupiedBoxes: svgOccupiedBoxes,
                    preferVertical: true
                });
                if (!slot) continue;
                svg += `        <polygon points="${px.toFixed(1)},${(py - 7).toFixed(1)} ${(px - 5).toFixed(1)},${(py + 4).toFixed(1)} ${(px + 5).toFixed(1)},${(py + 4).toFixed(1)}"/>\n`;
                svg += `        <text x="${slot.textX.toFixed(1)}" y="${slot.textY.toFixed(1)}" text-anchor="${alignToAnchor(slot.textAlign)}" dominant-baseline="${baselineToDom(slot.textBaseline)}">${escapeXmlText(labelText)}</text>\n`;
            }
            svg += `      </g>\n`;
        }

        // 6. Villes & Communes
        const filteredSvgCities = getFilteredCities(cities);
        if (appState.showLabels && appState.layoutMode !== 'pure' && filteredSvgCities.length > 0) {
            const cityScaleX = drawW / (vectorData.gridW ? Math.max(1, gridW - 1) : 1000);
            const cityScaleY = drawH / (vectorData.gridH ? Math.max(1, gridH - 1) : 1000);
            const orderedCities = [...filteredSvgCities].sort((a, b) => ((b.score || 0) - (a.score || 0)) || ((b.population || 0) - (a.population || 0)));
            svg += `      <g id="villes-communes" fill="${escapeXmlAttr(citiesColor)}">\n`;
            for (const c of orderedCities) {
                if (!c || isNaN(c.gridX) || isNaN(c.gridY)) continue;
                const px = c.gridX * cityScaleX;
                const py = c.gridY * cityScaleY;
                if (px < svgBounds.minX - 5 || px > svgBounds.maxX + 5 || py < svgBounds.minY - 5 || py > svgBounds.maxY + 5) continue;
                const isCity = c.type === 'city';
                const isTown = c.type === 'town';
                const dotR = isCity ? 3.5 : (isTown ? 2.5 : 2);
                const fSize = isCity ? Math.round(canvasW * 0.0088) : Math.round(canvasW * 0.0074);
                const fWeight = isCity ? '700' : '600';
                const cityName = (c.name || '').toUpperCase();
                if (!cityName) continue;
                let textW = cityName.length * fSize * 0.62;
                if (svgMeasureCtx) {
                    svgMeasureCtx.font = `${fWeight} ${fSize}px '${font}', sans-serif`;
                    textW = svgMeasureCtx.measureText(cityName).width;
                }
                const slot = findFreeToponymSlot({
                    px,
                    py,
                    markerR: dotR,
                    textW,
                    textH: fSize * 1.15,
                    pad: svgPad,
                    bounds: svgBounds,
                    occupiedBoxes: svgOccupiedBoxes,
                    preferVertical: false
                });
                if (!slot) continue;
                svg += `        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${dotR}"/>\n`;
                svg += `        <text x="${slot.textX.toFixed(1)}" y="${slot.textY.toFixed(1)}" font-size="${fSize}" font-weight="${fWeight}" text-anchor="${alignToAnchor(slot.textAlign)}" dominant-baseline="${baselineToDom(slot.textBaseline)}">${escapeXmlText(cityName)}</text>\n`;
            }
            svg += `      </g>\n`;
        }
    }

    // Calque Tracé GPX / Strava dans le SVG (aligné dans le repère proportionnel cover)
    const svgBBox = (vectorData && vectorData.bbox) || appState.currentBBox;
    if (appState.gpxTrack && appState.showGpxTrack && svgBBox) {
        svg += buildGpxSvgLayer(svgBBox, drawW, drawH, canvasW, format, mapBgColor);
    }

    svg += `    </g>\n`;
    svg += `  </g>\n`;

    // Cartouche selon le mode de disposition
    const center = (vectorData && vectorData.center) || appState.currentCenter;
    const dms = center ? formatToDMS(center.lat, center.lng) : '';

    if (appState.layoutMode === 'poster') {
        const cH = Math.max(60, canvasH - (mapY + mapH) - Math.round(canvasH * 0.02));
        const centerX = canvasW / 2;
        const titleStr = (appState.titleText || '').toUpperCase();
        const subStr = (appState.subtitleText || '').toUpperCase();
        const titleSize = Math.round(Math.min(cH * 0.23, (mapW * 0.88) / Math.max(1, titleStr.length * 0.72)));
        const subSize = Math.round(Math.min(cH * 0.088, (mapW * 0.90) / Math.max(1, subStr.length * 0.65)));
        const titleY = mapY + mapH + Math.round(cH * 0.14) + titleSize;
        const subY = titleY + Math.round(cH * 0.07) + subSize;
        const sepY = Math.max(subY + Math.round(cH * 0.09), mapY + mapH + Math.round(cH * 0.62));

        svg += `  <rect x="${mapX}" y="${mapY}" width="${mapW}" height="${mapH}" fill="none" stroke="${escapeXmlAttr(textColor)}" stroke-opacity="0.22" stroke-width="1.2"/>\n`;

        svg += `  <g id="cartouche-texte" fill="${escapeXmlAttr(textColor)}">\n`;
        svg += `    <text x="${centerX}" y="${titleY}" font-size="${titleSize}" font-weight="800" text-anchor="middle" letter-spacing="0.20em">${escapeXmlText(titleStr)}</text>\n`;
        if (appState.subtitleText) {
            svg += `    <text x="${centerX}" y="${subY}" font-size="${subSize}" font-weight="500" text-anchor="middle" letter-spacing="0.14em" fill-opacity="0.85">${escapeXmlText(subStr)}</text>\n`;
        }
        svg += `    <line x1="${centerX - mapW * 0.35}" y1="${sepY}" x2="${centerX + mapW * 0.35}" y2="${sepY}" stroke="${escapeXmlAttr(textColor)}" stroke-opacity="0.25" stroke-width="1.2" />\n`;

        if (appState.showScaleNorth) {
            const metaSize = Math.max(7, Math.round(cH * 0.062));
            const metaY = sepY + Math.round(cH * 0.16);
            if (dms) {
                svg += `    <text x="${mapX + Math.round(mapW * 0.012)}" y="${metaY}" font-size="${metaSize}" font-weight="600" letter-spacing="0.06em" fill-opacity="0.75">${escapeXmlText(dms)}</text>\n`;
            }
            svg += `    <text x="${mapX + mapW - Math.round(mapW * 0.012)}" y="${metaY}" font-size="${metaSize}" font-weight="700" letter-spacing="0.1em" text-anchor="end" fill-opacity="0.85">▲ N</text>\n`;
        }
        svg += `  </g>\n`;

    } else if (appState.layoutMode === 'poster-fullbleed') {
        const cH = Math.max(60, canvasH - mapH);
        const centerX = canvasW / 2;
        const titleStr = (appState.titleText || '').toUpperCase();
        const subStr = (appState.subtitleText || '').toUpperCase();
        const titleSize = Math.round(Math.min(cH * 0.23, (canvasW * 0.88) / Math.max(1, titleStr.length * 0.72)));
        const subSize = Math.round(Math.min(cH * 0.088, (canvasW * 0.90) / Math.max(1, subStr.length * 0.65)));
        const titleY = mapH + Math.round(cH * 0.14) + titleSize;
        const subY = titleY + Math.round(cH * 0.07) + subSize;
        const sepY = Math.max(subY + Math.round(cH * 0.09), mapH + Math.round(cH * 0.60));

        svg += `  <line x1="0" y1="${mapH}" x2="${canvasW}" y2="${mapH}" stroke="${escapeXmlAttr(textColor)}" stroke-opacity="0.25" stroke-width="1.2"/>\n`;

        svg += `  <g id="cartouche-plein-bord" fill="${escapeXmlAttr(textColor)}">\n`;
        svg += `    <text x="${centerX}" y="${titleY}" font-size="${titleSize}" font-weight="800" text-anchor="middle" letter-spacing="0.20em">${escapeXmlText(titleStr)}</text>\n`;
        if (appState.subtitleText) {
            svg += `    <text x="${centerX}" y="${subY}" font-size="${subSize}" font-weight="500" text-anchor="middle" letter-spacing="0.14em" fill-opacity="0.85">${escapeXmlText(subStr)}</text>\n`;
        }
        svg += `    <line x1="${centerX - canvasW * 0.35}" y1="${sepY}" x2="${centerX + canvasW * 0.35}" y2="${sepY}" stroke="${escapeXmlAttr(textColor)}" stroke-opacity="0.25" stroke-width="1.2" />\n`;

        if (appState.showScaleNorth) {
            const metaSize = Math.max(7, Math.round(cH * 0.062));
            const metaY = sepY + Math.round(cH * 0.15);
            if (dms) {
                svg += `    <text x="${Math.round(canvasW * 0.04)}" y="${metaY}" font-size="${metaSize}" font-weight="600" letter-spacing="0.06em" fill-opacity="0.75">${escapeXmlText(dms)}</text>\n`;
            }
            svg += `    <text x="${canvasW - Math.round(canvasW * 0.04)}" y="${metaY}" font-size="${metaSize}" font-weight="700" letter-spacing="0.1em" text-anchor="end" fill-opacity="0.85">▲ N</text>\n`;
        }
        svg += `  </g>\n`;

    } else if (appState.layoutMode === 'minimal') {
        const refDim = Math.min(canvasW, canvasH);
        const marginX = Math.max(20, Math.round(canvasW * 0.035));
        const textY = canvasH - Math.max(18, Math.round(canvasH * 0.035));
        const coordsSize = Math.max(9, Math.round(refDim * 0.013));
        const subSize = Math.max(9, Math.round(refDim * 0.0135));

        svg += `  <g id="cartouche-minimal" fill="${escapeXmlAttr(textColor)}">\n`;
        if (dms) {
            svg += `    <text x="${marginX}" y="${textY}" font-size="${coordsSize}" font-weight="700" letter-spacing="0.08em">${escapeXmlText(dms)}</text>\n`;
        }
        if (appState.subtitleText) {
            svg += `    <text x="${canvasW - marginX}" y="${textY}" font-size="${subSize}" font-weight="500" letter-spacing="0.08em" text-anchor="end" fill-opacity="0.85">${escapeXmlText(appState.subtitleText.toUpperCase())}</text>\n`;
        }
        svg += `  </g>\n`;
    }

    svg += `</svg>`;
    return svg;
}

function escapeXml(unsafe) {
    return escapeXmlText(unsafe);
}

function escapeXmlText(unsafe) {
    if (unsafe === undefined || unsafe === null) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeXmlAttr(unsafe) {
    if (unsafe === undefined || unsafe === null) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.download = filename;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
    }, 1000);
}

/**
 * ------------------------------------------------------------------------------
 * 12. RECHERCHE GÉOGRAPHIQUE PAR NOMINATIM
 * ------------------------------------------------------------------------------
 */
async function searchLocation(query) {
    if (!query || query.trim().length === 0) return;
    const cleanQuery = query.trim();

    const searchBtn = document.getElementById('btn-search');
    if (searchBtn) {
        searchBtn.disabled = true;
        searchBtn.style.opacity = '0.5';
    }

    try {
        let lat = null, lon = null, mainPlace = '', subRegion = '';

        // 1. Tenter l'API Photon de Komoot (CORS natif, ultra-rapide < 150ms, sans clé API)
        try {
            const ctrl = new AbortController();
            const to = setTimeout(() => ctrl.abort(), 3500);
            const photonRes = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQuery)}&limit=1`, { signal: ctrl.signal });
            clearTimeout(to);
            if (photonRes.ok) {
                const pData = await photonRes.json();
                if (pData && pData.features && pData.features.length > 0) {
                    const feat = pData.features[0];
                    lon = feat.geometry.coordinates[0];
                    lat = feat.geometry.coordinates[1];
                    const props = feat.properties || {};
                    mainPlace = (props.name || cleanQuery).toUpperCase();
                    const parts = [];
                    if (props.state && props.state !== props.name) parts.push(props.state);
                    if (props.country) parts.push(props.country);
                    subRegion = parts.join(' — ');
                }
            }
        } catch (e) {
            // Repli vers Nominatim
        }

        // 2. Repli Nominatim OpenStreetMap si Photon n'a pas répondu
        if (lat === null || lon === null) {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cleanQuery)}&limit=1`);
            const data = await response.json();
            if (data && data.length > 0) {
                const result = data[0];
                lat = parseFloat(result.lat);
                lon = parseFloat(result.lon);
                const titleParts = result.display_name.split(',');
                mainPlace = titleParts[0].trim().toUpperCase();
                subRegion = (titleParts[1] ? titleParts[1].trim() : '') + (titleParts[titleParts.length - 1] ? ' — ' + titleParts[titleParts.length - 1].trim() : '');
            }
        }

        if (lat !== null && lon !== null) {
            centerMapInCropFrame(lat, lon, 13, true);

            const inputTitle = document.getElementById('input-title');
            if (inputTitle) inputTitle.value = mainPlace;
            appState.titleText = mainPlace;

            const latDir = lat >= 0 ? 'N' : 'S';
            const lonDir = lon >= 0 ? 'E' : 'O';
            const gpsString = `${Math.abs(lat).toFixed(3)}° ${latDir}, ${Math.abs(lon).toFixed(3)}° ${lonDir} ${subRegion ? '— ' + subRegion.toUpperCase() : ''}`;
            const inputSub = document.getElementById('input-subtitle');
            if (inputSub) inputSub.value = gpsString;
            appState.subtitleText = gpsString;

            updateLivePreview();
        } else {
            alert(`Lieu non trouvé pour : "${cleanQuery}".`);
        }
    } catch (err) {
        console.error("Erreur de recherche :", err);
    } finally {
        if (searchBtn) {
            searchBtn.disabled = false;
            searchBtn.style.opacity = '1';
        }
    }
}

/**
 * ------------------------------------------------------------------------------
 * 13. GESTION DES ÉVÉNEMENTS INTERFACE UTILISATEUR (CARTE & RECADRAGE)
 * ------------------------------------------------------------------------------
 */
function setupEventListeners() {
    // 1. Bascule Thème Clair / Sombre de l'interface
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (btnThemeToggle) {
        btnThemeToggle.addEventListener('click', toggleUiTheme);
    }

    // 2. Barre flottante de navigation du fond de carte (Relief / Plan / Vue Aérienne / Sombre)
    document.querySelectorAll('.map-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.map-nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            appState.navBasemapKey = btn.dataset.navLayer;
            updateInteractiveMapDisplay();
        });
    });

    // 3. Bascule Mode Vectoriel vs Mode Raster vs Mode Routes vs Mode Relief vs Mode Mix
    document.querySelectorAll('.mode-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            appState.activeMode = btn.dataset.mode;

            const secVector = document.getElementById('section-vector-settings');
            const secRaster = document.getElementById('section-raster-settings');
            const secRoads = document.getElementById('section-roads-settings');
            const secRelief = document.getElementById('section-relief-settings');
            const secMix = document.getElementById('section-mix-settings');
            if (secVector) secVector.style.display = appState.activeMode === 'vector' ? 'flex' : 'none';
            if (secRaster) secRaster.style.display = appState.activeMode === 'raster' ? 'flex' : 'none';
            if (secRoads) secRoads.style.display = appState.activeMode === 'roads' ? 'flex' : 'none';
            if (secRelief) secRelief.style.display = appState.activeMode === 'relief' ? 'flex' : 'none';
            if (secMix) secMix.style.display = appState.activeMode === 'mix' ? 'flex' : 'none';

            const btnCompileSpan = document.querySelector('#btn-compile-and-customize span');
            if (btnCompileSpan) {
                if (appState.activeMode === 'roads') {
                    btnCompileSpan.innerText = 'Générer le plan urbain & Personnaliser';
                } else if (appState.activeMode === 'raster') {
                    btnCompileSpan.innerText = 'Compiler la carte rando & Personnaliser';
                } else if (appState.activeMode === 'relief') {
                    btnCompileSpan.innerText = 'Compiler le relief 3D & Personnaliser';
                } else if (appState.activeMode === 'mix') {
                    btnCompileSpan.innerText = 'Compiler le Mix & Personnaliser';
                } else {
                    btnCompileSpan.innerText = 'Compiler les lignes & Personnaliser';
                }
            }

            updateInteractiveMapDisplay();
        });
    });

    // 3.quater Réglages du Mode Mix
    const bindMixToggle = (id, key) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', (e) => {
                appState.mixSettings[key] = e.target.checked;
            });
        }
    };
    bindMixToggle('check-mix-relief', 'includeRelief');
    bindMixToggle('check-mix-contours', 'includeContours');
    bindMixToggle('check-mix-water', 'includeWater');
    bindMixToggle('check-mix-roads', 'includeRoads');

    const selMixStep = document.getElementById('select-mix-contour-step');
    if (selMixStep) {
        selMixStep.addEventListener('change', (e) => {
            appState.mixSettings.contourStep = parseInt(e.target.value, 10) || 50;
            appState.contourStep = appState.mixSettings.contourStep;
        });
    }
    const selMixDens = document.getElementById('select-mix-roads-density');
    if (selMixDens) {
        selMixDens.addEventListener('change', (e) => {
            appState.mixSettings.roadsDensity = e.target.value || 'standard';
            appState.roadsDensity = appState.mixSettings.roadsDensity;
        });
    }
    const selMixDem = document.getElementById('select-mix-dem-quality');
    if (selMixDem) {
        selMixDem.addEventListener('change', (e) => {
            appState.mixSettings.demSize = parseInt(e.target.value, 10) || 1600;
            appState.reliefDemSize = appState.mixSettings.demSize;
        });
    }

    // 3.ter Réglages préalables du Mode Relief Ombré (Vue Carte)
    const selReliefDem = document.getElementById('select-relief-dem-quality');
    const lblReliefDem = document.getElementById('relief-dem-quality-label');
    if (selReliefDem) {
        selReliefDem.addEventListener('change', (e) => {
            const val = parseInt(e.target.value, 10) || 1600;
            appState.reliefDemSize = val;
            if (lblReliefDem) lblReliefDem.innerText = `${val} px`;
        });
    }

    const mapReliefZ = document.getElementById('input-map-relief-z');
    const lblMapReliefZ = document.getElementById('map-relief-z-label');
    if (mapReliefZ) {
        mapReliefZ.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            appState.relief.zFactor = val;
            if (lblMapReliefZ) lblMapReliefZ.innerText = `${val.toFixed(1)}×`;
        });
    }

    const mapReliefAz = document.getElementById('input-map-relief-azimuth');
    const lblMapReliefAz = document.getElementById('map-relief-azimuth-label');
    if (mapReliefAz) {
        mapReliefAz.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            appState.relief.azimuth = val;
            if (lblMapReliefAz) lblMapReliefAz.innerText = formatAzimuthLabel(val);
        });
    }

    const mapReliefEl = document.getElementById('input-map-relief-elevation');
    const lblMapReliefEl = document.getElementById('map-relief-elevation-label');
    if (mapReliefEl) {
        mapReliefEl.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            appState.relief.elevation = val;
            if (lblMapReliefEl) lblMapReliefEl.innerText = `${val}°`;
        });
    }

    // 3.bis Réglages du Mode Routes & Fleuves
    const selectRoadsDensity = document.getElementById('select-roads-density');
    const labelRoadsDensity = document.getElementById('roads-density-label');
    if (selectRoadsDensity) {
        selectRoadsDensity.addEventListener('change', (e) => {
            appState.roadsDensity = e.target.value;
            if (labelRoadsDensity) {
                const mapLabels = { all: 'Intégrale', standard: 'Standard', major: 'Épuré', minimal: 'Minimaliste' };
                labelRoadsDensity.innerText = mapLabels[e.target.value] || 'Standard';
            }
        });
    }

    const bindRoadsToggle = (id, key) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', (e) => {
                appState[key] = e.target.checked;
            });
        }
    };
    bindRoadsToggle('check-include-waterways', 'roadsIncludeWaterways');
    bindRoadsToggle('check-include-waterbodies', 'roadsIncludeWaterbodies');
    bindRoadsToggle('check-include-motorways', 'roadsIncludeMotorways');
    bindRoadsToggle('check-include-primary-roads', 'roadsIncludePrimary');
    bindRoadsToggle('check-include-residential-roads', 'roadsIncludeResidential');


    // 4. Barre latérale rétractable
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const sidebar = document.getElementById('sidebar');
    const iconCollapse = document.getElementById('toggle-icon-collapse');
    const iconExpand = document.getElementById('toggle-icon-expand');
    const cropOverlay = document.getElementById('crop-overlay');

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            appState.sidebarCollapsed = !appState.sidebarCollapsed;
            if (appState.sidebarCollapsed) {
                sidebar.classList.add('collapsed');
                toggleBtn.classList.add('is-collapsed');
                iconCollapse.style.display = 'none';
                iconExpand.style.display = 'block';
                cropOverlay.classList.add('fullscreen-overlay');
            } else {
                sidebar.classList.remove('collapsed');
                toggleBtn.classList.remove('is-collapsed');
                iconCollapse.style.display = 'block';
                iconExpand.style.display = 'none';
                cropOverlay.classList.remove('fullscreen-overlay');
            }
            setTimeout(() => {
                appState.map.invalidateSize();
                updateFrameDimensions();
            }, 350);
        });
    }

    // 5. Recherche géographique
    const searchInput = document.getElementById('input-search');
    const btnSearch = document.getElementById('btn-search');
    if (btnSearch && searchInput) {
        btnSearch.addEventListener('click', () => searchLocation(searchInput.value));
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') searchLocation(searchInput.value);
        });
    }

    // 6. Pas des courbes de niveau
    const selectInterval = document.getElementById('select-contour-interval');
    if (selectInterval) {
        selectInterval.addEventListener('change', (e) => {
            appState.contourStep = parseInt(e.target.value, 10);
            document.getElementById('contour-interval-label').innerText = `${appState.contourStep} mètres`;
        });
    }

    // 7. Curseur de Lissage Fluide (0 à 8)
    const smoothingSlider = document.getElementById('input-smoothing');
    const smoothingLabel = document.getElementById('smoothing-level-label');
    const smoothingDescriptions = [
        "Niveau 0 — Brut (Strict Topo)",
        "Niveau 1 — Léger (Fidèle)",
        "Niveau 2 — Modéré (Équilibré)",
        "Niveau 3 — Fluide & Naturel (Affiche)",
        "Niveau 4 — Très Lisse (Moderne)",
        "Niveau 5 — Ultra Lisse (Grandes Courbes)",
        "Niveau 6 — Liquide Web (Style Minimaliste)",
        "Niveau 7 — Ondulations Larges (Sculptural)",
        "Niveau 8 — Courbes Maximales (Ultra Arrondi)"
    ];

    if (smoothingSlider) {
        smoothingSlider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            appState.smoothingLevel = val;
            smoothingLabel.innerText = smoothingDescriptions[val] || `Niveau ${val}`;
        });
    }

    // 8. Curseur Filtre de Bruit & Micro-points résiduels (0 à 40)
    const noiseSlider = document.getElementById('input-noise-threshold');
    const noiseLabel = document.getElementById('noise-threshold-label');
    if (noiseSlider) {
        noiseSlider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            appState.noiseThreshold = val;
            if (val === 0) {
                noiseLabel.innerText = "Désactivé (Tout garder)";
            } else if (val <= 4) {
                noiseLabel.innerText = `Léger (${val} px)`;
            } else if (val <= 12) {
                noiseLabel.innerText = `Standard (${val} px)`;
            } else if (val <= 24) {
                noiseLabel.innerText = `Fort (${val} px)`;
            } else {
                noiseLabel.innerText = `Maximal (${val} px)`;
            }
        });
    }

    // Fréquence des courbes maîtresses sur l'écran cadrage
    const selectMajorFreq = document.getElementById('select-major-frequency');
    const majorFreqLabel = document.getElementById('major-frequency-label');
    if (selectMajorFreq) {
        selectMajorFreq.addEventListener('change', (e) => {
            const val = parseInt(e.target.value, 10);
            appState.majorMultiplier = isNaN(val) ? 4 : val;
            if (majorFreqLabel) {
                majorFreqLabel.innerText = val === 1 ? "Toutes les courbes" : (val === 0 ? "Aucune" : `×${val} (1 sur ${val})`);
            }
            const sFreq = document.getElementById('studio-select-major-frequency');
            if (sFreq) sFreq.value = String(appState.majorMultiplier);
            const sBadge = document.getElementById('studio-major-freq-badge');
            if (sBadge) sBadge.innerText = `×${appState.majorMultiplier}`;
        });
    }

    // 9. Dalles Raster (IGN / Ortho)
    const tileSelect = document.getElementById('tile-layer-select');
    if (tileSelect) {
        tileSelect.addEventListener('change', (e) => {
            appState.rasterLayerKey = e.target.value;
            updateInteractiveMapDisplay();
        });
    }

    const checkTrails = document.getElementById('check-highlight-trails');
    if (checkTrails) {
        checkTrails.addEventListener('change', (e) => {
            appState.highlightTrails = e.target.checked;
        });
    }

    // 10. Sélecteur de format d'affiche (avec format custom)
    const customPanel = document.getElementById('custom-format-panel');
    document.querySelectorAll('.format-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            appState.formatKey = btn.dataset.format;
            if (customPanel) {
                customPanel.style.display = appState.formatKey === 'custom' ? 'flex' : 'none';
            }
            updateFrameDimensions();
        });
    });

    // Contrôles du Format Custom
    const inputCustomW = document.getElementById('input-custom-w');
    const inputCustomH = document.getElementById('input-custom-h');
    const selectCustomUnit = document.getElementById('select-custom-unit');

    function onCustomDimensionsChange() {
        const w = parseFloat(inputCustomW.value) || 50;
        const h = parseFloat(inputCustomH.value) || 70;
        const unit = selectCustomUnit ? selectCustomUnit.value : 'cm';
        appState.customFormat = { w, h, unit };
        updateFrameDimensions();
    }

    if (inputCustomW) inputCustomW.addEventListener('input', onCustomDimensionsChange);
    if (inputCustomH) inputCustomH.addEventListener('input', onCustomDimensionsChange);
    if (selectCustomUnit) selectCustomUnit.addEventListener('change', onCustomDimensionsChange);

    document.querySelectorAll('.pill-btn[data-cw]').forEach(btn => {
        btn.addEventListener('click', () => {
            const cw = parseFloat(btn.dataset.cw);
            const ch = parseFloat(btn.dataset.ch);
            if (inputCustomW && inputCustomH) {
                inputCustomW.value = cw;
                inputCustomH.value = ch;
                onCustomDimensionsChange();
            }
        });
    });

    // Bascule Portrait ↔ Paysage & réinitialisation / rotation du cadre de prise
    const btnSwapOrient = document.getElementById('btn-swap-custom-orientation');
    if (btnSwapOrient) {
        btnSwapOrient.addEventListener('click', () => {
            if (!inputCustomW || !inputCustomH) return;
            const prevW = parseFloat(inputCustomW.value) || 50;
            const prevH = parseFloat(inputCustomH.value) || 70;
            inputCustomW.value = prevH;
            inputCustomH.value = prevW;
            onCustomDimensionsChange();
        });
    }

    const btnResetFrame = document.getElementById('btn-reset-frame-size');
    if (btnResetFrame) {
        btnResetFrame.addEventListener('click', () => {
            appState.frameScale = 1.0;
            appState.frameRotationDeg = 0;
            updateFrameDimensions();
        });
    }

    const rotSlider = document.getElementById('input-frame-rotation');
    if (rotSlider) {
        rotSlider.addEventListener('input', (e) => {
            appState.frameRotationDeg = parseInt(e.target.value, 10) || 0;
            updateFrameDimensions();
        });
    }

    setupFrameInteractionHandles();

    // 11. Titre & Sous-titre Carte
    const titleInput = document.getElementById('input-title');
    if (titleInput) {
        titleInput.addEventListener('input', (e) => {
            appState.titleText = e.target.value;
            updateLivePreview();
        });
    }
    const subtitleInput = document.getElementById('input-subtitle');
    if (subtitleInput) {
        subtitleInput.addEventListener('input', (e) => {
            appState.subtitleText = e.target.value;
            updateLivePreview();
        });
    }

    // 12. Police de caractères Carte
    const selectFont = document.getElementById('select-font');
    if (selectFont) {
        selectFont.addEventListener('change', (e) => {
            appState.fontFamily = e.target.value;
            updateLivePreview();
            refreshStudioPreviewForFont();
        });
    }

    // 13. Synchronisation GPS Auto Carte (Identification automatique de la ville/sommet le plus proche)
    const btnSyncCoords = document.getElementById('btn-sync-coords');
    if (btnSyncCoords) {
        btnSyncCoords.addEventListener('click', async () => {
            if (!appState.currentCenter) return;
            const lat = appState.currentCenter.lat;
            const lng = appState.currentCenter.lng;
            const origLabel = btnSyncCoords.innerText;
            btnSyncCoords.innerText = "Recherche...";

            try {
                let detectedTitle = null;
                let detectedSub = null;

                // 1. Proximité immédiate avec un lieu remarquable prédéfini (< 25 km)
                if (typeof PRESET_LOCATIONS !== 'undefined') {
                    let minDist = Infinity;
                    let bestLoc = null;
                    for (const loc of Object.values(PRESET_LOCATIONS)) {
                        const d = haversineDistanceMeters(lat, lng, loc.coords[0], loc.coords[1]);
                        if (d < minDist) {
                            minDist = d;
                            bestLoc = loc;
                        }
                    }
                    if (bestLoc && minDist < 25000) {
                        detectedTitle = bestLoc.title;
                        detectedSub = bestLoc.subtitle;
                    }
                }

                // 2. Proximité avec le catalogue local des villes et sommets (< 15 km)
                if (!detectedTitle && typeof FRENCH_CITIES_CATALOG !== 'undefined') {
                    let minDistCat = Infinity;
                    let bestCity = null;
                    for (const c of FRENCH_CITIES_CATALOG) {
                        const d = haversineDistanceMeters(lat, lng, c.lat, c.lng);
                        if (d < minDistCat) {
                            minDistCat = d;
                            bestCity = c;
                        }
                    }
                    if (bestCity && minDistCat < 15000) {
                        detectedTitle = bestCity.name.toUpperCase();
                    }
                }

                // 3. Géocodage inverse en ligne (Photon / Komoot avec repli Nominatim)
                if (!detectedTitle) {
                    try {
                        const ctrl = new AbortController();
                        const to = setTimeout(() => ctrl.abort(), 2500);
                        const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat.toFixed(5)}&lon=${lng.toFixed(5)}`, { signal: ctrl.signal });
                        clearTimeout(to);
                        if (res.ok) {
                            const data = await res.json();
                            if (data.features && data.features.length > 0) {
                                const p = data.features[0].properties;
                                const place = p.city || p.town || p.village || p.municipality || p.name || p.district;
                                if (place) {
                                    detectedTitle = place.toUpperCase();
                                    const region = p.state || p.country || '';
                                    if (region) {
                                        const latDir = lat >= 0 ? 'N' : 'S';
                                        const lonDir = lng >= 0 ? 'E' : 'O';
                                        detectedSub = `${Math.abs(lat).toFixed(3)}° ${latDir}, ${Math.abs(lng).toFixed(3)}° ${lonDir} — ${region.toUpperCase()}`;
                                    }
                                }
                            }
                        }
                    } catch (e) {}
                }

                // 4. Fallback si aucun nom trouvé
                if (!detectedTitle) {
                    detectedTitle = `POINT ${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'O'}`;
                }

                if (!detectedSub) {
                    const latDir = lat >= 0 ? 'N' : 'S';
                    const lonDir = lng >= 0 ? 'E' : 'O';
                    detectedSub = `${Math.abs(lat).toFixed(3)}° ${latDir}, ${Math.abs(lng).toFixed(3)}° ${lonDir}`;
                }

                if (titleInput) titleInput.value = detectedTitle;
                appState.titleText = detectedTitle;
                if (subtitleInput) subtitleInput.value = detectedSub;
                appState.subtitleText = detectedSub;

                const studioTitleIn = document.getElementById('studio-input-title');
                if (studioTitleIn) studioTitleIn.value = detectedTitle;
                const studioSubIn = document.getElementById('studio-input-subtitle');
                if (studioSubIn) studioSubIn.value = detectedSub;

                updateLivePreview();
            } finally {
                btnSyncCoords.innerText = origLabel;
            }
        });
    }

    // 14. Spots remarquables préconfigurés
    const presetSelect = document.getElementById('preset-places-select');
    if (presetSelect) {
        presetSelect.addEventListener('change', (e) => {
            const key = e.target.value;
            if (!key || !PRESET_PLACES[key]) return;
            const spot = PRESET_PLACES[key];

            if (titleInput) titleInput.value = spot.title;
            appState.titleText = spot.title;
            if (subtitleInput) subtitleInput.value = spot.subtitle;
            appState.subtitleText = spot.subtitle;

            centerMapInCropFrame(spot.coords[0], spot.coords[1], spot.zoom, true);
            updateLivePreview();
        });
    }

    // 15. Modale Clés d'API
    const apiModal = document.getElementById('api-modal');
    const btnOpenApiModal = document.getElementById('btn-open-api-modal');
    const btnCloseApiModal = document.getElementById('btn-close-api-modal');
    const btnSaveApiKeys = document.getElementById('btn-save-api-keys');
    const btnClearApiKeys = document.getElementById('btn-clear-api-keys');
    const inputMapbox = document.getElementById('api-key-mapbox');
    const inputStadia = document.getElementById('api-key-stadia');
    const inputCarto = document.getElementById('api-key-carto');
    const inputGeoapify = document.getElementById('api-key-geoapify');

    function populateApiModalInputs() {
        if (inputMapbox) inputMapbox.value = localStorage.getItem('topo_mapbox_token') || '';
        if (inputStadia) inputStadia.value = localStorage.getItem('topo_stadia_key') || '';
        if (inputCarto) inputCarto.value = localStorage.getItem('topo_carto_key') || '';
        if (inputGeoapify) inputGeoapify.value = localStorage.getItem('topo_geoapify_key') || '';
    }

    if (btnOpenApiModal) {
        btnOpenApiModal.addEventListener('click', () => {
            populateApiModalInputs();
            apiModal.classList.add('show');
        });
    }
    if (btnCloseApiModal) {
        btnCloseApiModal.addEventListener('click', () => {
            apiModal.classList.remove('show');
        });
    }
    if (apiModal) {
        apiModal.addEventListener('click', (e) => {
            if (e.target === apiModal) apiModal.classList.remove('show');
        });
    }

    // Modale des mentions légales et des crédits
    const legalModal = document.getElementById('legal-modal');
    const btnOpenLegalModal = document.getElementById('btn-open-legal-modal');
    const btnCloseLegalModal = document.getElementById('btn-close-legal-modal');

    if (btnOpenLegalModal) {
        btnOpenLegalModal.addEventListener('click', () => legalModal.classList.add('show'));
    }
    if (btnCloseLegalModal) {
        btnCloseLegalModal.addEventListener('click', () => legalModal.classList.remove('show'));
    }
    if (legalModal) {
        legalModal.addEventListener('click', (e) => {
            if (e.target === legalModal) legalModal.classList.remove('show');
        });
    }
    if (btnSaveApiKeys) {
        btnSaveApiKeys.addEventListener('click', () => {
            if (inputMapbox && inputMapbox.value.trim()) localStorage.setItem('topo_mapbox_token', inputMapbox.value.trim());
            else localStorage.removeItem('topo_mapbox_token');

            if (inputStadia && inputStadia.value.trim()) localStorage.setItem('topo_stadia_key', inputStadia.value.trim());
            else localStorage.removeItem('topo_stadia_key');

            if (inputCarto && inputCarto.value.trim()) localStorage.setItem('topo_carto_key', inputCarto.value.trim());
            else localStorage.removeItem('topo_carto_key');

            if (inputGeoapify && inputGeoapify.value.trim()) localStorage.setItem('topo_geoapify_key', inputGeoapify.value.trim());
            else localStorage.removeItem('topo_geoapify_key');

            apiModal.classList.remove('show');
            alert("Vos clés d'API ont été enregistrées localement dans votre navigateur.");
        });
    }
    if (btnClearApiKeys) {
        btnClearApiKeys.addEventListener('click', () => {
            localStorage.removeItem('topo_mapbox_token');
            localStorage.removeItem('topo_stadia_key');
            localStorage.removeItem('topo_carto_key');
            localStorage.removeItem('topo_geoapify_key');
            populateApiModalInputs();
            alert("Toutes les clés d'API ont été effacées.");
        });
    }

    // 16. Bouton de Compilation & Navigation vers la Page Studio
    const btnCompile = document.getElementById('btn-compile-and-customize');
    if (btnCompile) {
        btnCompile.addEventListener('click', () => compileContoursAndEnterStudio());
    }

    window.addEventListener('resize', updateFrameDimensions);
}

function setupFrameInteractionHandles() {
    const frame = document.getElementById('crop-frame');
    if (!frame) return;

    const roundDimForUnit = (val, unit) => {
        if (unit === 'px' || unit === 'mm') return Math.max(10, Math.round(val));
        return Math.max(1, Math.round(val * 10) / 10);
    };

    const syncCustomDimInputs = (w, h) => {
        const inW = document.getElementById('input-custom-w');
        const inH = document.getElementById('input-custom-h');
        if (inW) inW.value = w;
        if (inH) inH.value = h;
    };

    // 1. Poignées de redimensionnement (coins = zoom du cadre, bords = largeur/hauteur en format custom)
    document.querySelectorAll('.crop-handle[data-handle]').forEach(handle => {
        handle.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const handleType = handle.dataset.handle;
            const rect = frame.getBoundingClientRect();
            const cx = (rect.left + rect.right) * 0.5;
            const cy = (rect.top + rect.bottom) * 0.5;
            const startW = parseFloat(frame.style.width) || rect.width;
            const startH = parseFloat(frame.style.height) || rect.height;
            const rotRad = (appState.frameRotationDeg || 0) * Math.PI / 180;
            const cosR = Math.cos(-rotRad);
            const sinR = Math.sin(-rotRad);
            const startCustomW = (appState.customFormat && appState.customFormat.w) || 50;
            const startCustomH = (appState.customFormat && appState.customFormat.h) || 70;
            const customUnit = (appState.customFormat && appState.customFormat.unit) || 'cm';

            const signX = handleType.includes('e') ? 1 : (handleType.includes('w') ? -1 : 0);
            const signY = handleType.includes('s') ? 1 : (handleType.includes('n') ? -1 : 0);
            const isEdge = handleType === 'n' || handleType === 's' || handleType === 'w' || handleType === 'e';

            frame.classList.add('is-interacting');
            handle.setPointerCapture(e.pointerId);

            const onMove = (ev) => {
                const dx = ev.clientX - cx;
                const dy = ev.clientY - cy;
                const lx = dx * cosR - dy * sinR;
                const ly = dx * sinR + dy * cosR;
                const { maxFrameW, maxFrameH } = getMaxCropFrameBounds();

                const desiredW = signX !== 0 ? Math.max(80, Math.min(maxFrameW, 2 * signX * lx)) : startW;
                const desiredH = signY !== 0 ? Math.max(80, Math.min(maxFrameH, 2 * signY * ly)) : startH;

                if (appState.formatKey === 'custom' && (isEdge || ev.altKey)) {
                    const newW = isEdge && (handleType === 'n' || handleType === 's') ? startW : desiredW;
                    const newH = isEdge && (handleType === 'w' || handleType === 'e') ? startH : desiredH;
                    const newRatio = Math.max(0.18, Math.min(5.0, newW / Math.max(40, newH)));

                    if (handleType === 'n' || handleType === 's') {
                        const nextH = roundDimForUnit(startCustomW / newRatio, customUnit);
                        appState.customFormat = { w: startCustomW, h: nextH, unit: customUnit };
                    } else if (handleType === 'w' || handleType === 'e') {
                        const nextW = roundDimForUnit(startCustomH * newRatio, customUnit);
                        appState.customFormat = { w: nextW, h: startCustomH, unit: customUnit };
                    } else {
                        const nextW = roundDimForUnit((newW / Math.max(40, startW)) * startCustomW, customUnit);
                        const nextH = roundDimForUnit((newH / Math.max(40, startH)) * startCustomH, customUnit);
                        appState.customFormat = { w: nextW, h: nextH, unit: customUnit };
                    }
                    syncCustomDimInputs(appState.customFormat.w, appState.customFormat.h);

                    const { baseW } = computeBaseFrameSize(appState.customFormat.w / appState.customFormat.h, maxFrameW, maxFrameH);
                    appState.frameScale = Math.max(0.18, Math.min(1.0, newW / Math.max(1, baseW)));
                } else {
                    const format = POSTER_FORMATS[appState.formatKey];
                    const { baseW, baseH } = computeBaseFrameSize(format ? format.ratio : 1.0, maxFrameW, maxFrameH);
                    const scaleX = signX !== 0 ? desiredW / Math.max(1, baseW) : 0;
                    const scaleY = signY !== 0 ? desiredH / Math.max(1, baseH) : 0;
                    const nextScale = Math.max(scaleX, scaleY);
                    appState.frameScale = Math.max(0.18, Math.min(1.0, nextScale));
                }

                updateFrameDimensions();
            };

            const onEnd = () => {
                frame.classList.remove('is-interacting');
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onEnd);
                window.removeEventListener('pointercancel', onEnd);
                updateBoundingBox();
            };

            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onEnd);
            window.addEventListener('pointercancel', onEnd);
        });
    });

    // 2. Poignée de rotation libre du cadre
    const rotateHandle = document.getElementById('crop-rotate-handle');
    if (rotateHandle) {
        rotateHandle.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const rect = frame.getBoundingClientRect();
            const cx = (rect.left + rect.right) * 0.5;
            const cy = (rect.top + rect.bottom) * 0.5;

            frame.classList.add('is-interacting');
            rotateHandle.setPointerCapture(e.pointerId);

            const onMove = (ev) => {
                let deg = Math.round(Math.atan2(ev.clientX - cx, -(ev.clientY - cy)) * 180 / Math.PI);
                if (ev.shiftKey) {
                    deg = Math.round(deg / 15) * 15;
                } else {
                    for (const snap of [-180, -90, 0, 90, 180]) {
                        if (Math.abs(deg - snap) <= 3) {
                            deg = snap;
                            break;
                        }
                    }
                }
                if (deg > 180) deg -= 360;
                if (deg < -180) deg += 360;
                appState.frameRotationDeg = deg;
                updateFrameDimensions();
            };

            const onEnd = () => {
                frame.classList.remove('is-interacting');
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onEnd);
                window.removeEventListener('pointercancel', onEnd);
                updateBoundingBox();
            };

            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onEnd);
            window.addEventListener('pointercancel', onEnd);
        });

        rotateHandle.addEventListener('dblclick', (e) => {
            e.preventDefault();
            e.stopPropagation();
            appState.frameRotationDeg = 0;
            updateFrameDimensions();
        });
    }

    // 3. Pilule angle -> clic pour remettre à 0°
    const anglePill = document.getElementById('crop-angle-pill');
    if (anglePill) {
        anglePill.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            appState.frameRotationDeg = 0;
            updateFrameDimensions();
        });
    }
}

/**
 * ------------------------------------------------------------------------------
 * 14. COMPILATION TOPOGRAPHIQUE & PAGE STUDIO
 * ------------------------------------------------------------------------------
 */
async function compileContoursAndEnterStudio() {
    if (!appState.currentBBox) {
        alert('Veuillez patienter pendant la detection de la zone geographique.');
        return;
    }

    await document.fonts.ready;

    const modal = document.getElementById('progress-modal');
    const stepTitle = document.getElementById('progress-step-title');
    const stepDetail = document.getElementById('progress-step-detail');
    const progressBar = document.getElementById('progress-bar-fill');
    const progressCount = document.getElementById('progress-count-label');

    modal.dataset.loaderMode = appState.activeMode || 'vector';
    modal.classList.add('show');

    // 1. Branche rapide : Mode Dalles Raster (Cartes Rando / IGN / OpenTopo)
    // Pas de recherche de sommets ni de villes, generation ultra-rapide centree rando
    if (appState.activeMode === 'raster') {
        stepTitle.innerText = "Generation de la carte de randonnee...";
        stepDetail.innerText = "Telechargement des dalles cartographiques haute definition...";
        progressBar.style.width = '35%';
        progressCount.innerText = "Etape 1/2 (35%)";
        await new Promise(r => setTimeout(r, 60));

        try {
            const format = POSTER_FORMATS[appState.formatKey] || POSTER_FORMATS['a4-portrait'];
            const previewRatio = format.ratio;
            const previewW = previewRatio >= 1 ? 1800 : Math.round(1800 * previewRatio);
            const previewH = previewRatio >= 1 ? Math.round(1800 / previewRatio) : 1800;

            const rasterCanvas = document.createElement('canvas');
            rasterCanvas.width = previewW;
            rasterCanvas.height = previewH;
            const rCtx = rasterCanvas.getContext('2d');
            rCtx.imageSmoothingEnabled = true;
            rCtx.imageSmoothingQuality = 'high';

            stepDetail.innerText = "Rendu et rehaussement des sentiers de randonnee (GR, PR)...";
            progressBar.style.width = '75%';
            progressCount.innerText = "Etape 2/2 (75%)";

            await renderRasterTilesEngine(rCtx, 0, 0, previewW, previewH, previewW);

            appState.compiledData = {
                mode: 'raster',
                rasterCanvas,
                mapW: previewW,
                mapH: previewH,
                sourceRatio: previewRatio,
                bbox: { ...appState.currentBBox },
                center: { ...appState.currentCenter }
            };
            appState.toponymyReady = true;
            appState.toponymyLoading = false;
            appState.toponymyError = null;

            progressBar.style.width = '100%';
            progressCount.innerText = "Pret !";
            await new Promise(r => setTimeout(r, 120));
            modal.classList.remove('show');

            enterStudioMode();
            return;
        } catch (err) {
            console.error("Erreur durant la generation raster :", err);
            alert(`Erreur de carte raster : ${err.message}`);
            modal.classList.remove('show');
            return;
        }
    }

    // 1.bis Branche Mode Plan Urbain : Routes & Fleuves
    if (appState.activeMode === 'roads') {
        stepTitle.innerText = "Génération du plan urbain d'art...";
        stepDetail.innerText = "Téléchargement des géométries vectorielles OpenFreeMap (MVT)...";
        progressBar.style.width = '30%';
        progressCount.innerText = "Étape 1/3 (30%)";
        await new Promise(r => setTimeout(r, 60));

        try {
            const roadsResult = await fetchUrbanRoadsAndWaterways(appState.currentBBox, appState.roadsDensity, {
                includeWaterways: appState.roadsIncludeWaterways,
                includeWaterbodies: appState.roadsIncludeWaterbodies,
                includeMotorways: appState.roadsIncludeMotorways,
                includePrimary: appState.roadsIncludePrimary,
                includeResidential: appState.roadsIncludeResidential
            });

            stepTitle.innerText = "Extraction et vectorisation des réseaux urbains...";
            stepDetail.innerText = `${roadsResult.totalFeatures.toLocaleString()} éléments géométriques intégrés au plan d'art.`;
            progressBar.style.width = '75%';
            progressCount.innerText = "Étape 2/3 (75%)";
            await new Promise(r => setTimeout(r, 60));

            appState.compiledData = {
                mode: 'roads',
                waterways: roadsResult.waterways,
                waterBodies: roadsResult.waterBodies,
                motorways: roadsResult.motorways,
                roadsMajor: roadsResult.roadsMajor,
                roadsMinor: roadsResult.roadsMinor,
                cities: roadsResult.cities || [],
                bbox: { ...appState.currentBBox },
                center: { ...appState.currentCenter }
            };

            progressBar.style.width = '100%';
            progressCount.innerText = "Prêt !";
            await new Promise(r => setTimeout(r, 100));
            modal.classList.remove('show');

            enterStudioMode();
            loadRoadsToponymyInBackground();
            return;
        } catch (err) {
            console.error("Erreur durant la compilation des routes & fleuves :", err);
            alert(`Erreur de récupération des données urbaines : ${err.message}`);
            modal.classList.remove('show');
            return;
        }
    }

    // 1.ter Branche Mode Relief Ombré (GPU WebGL2 Shaded Relief)
    if (appState.activeMode === 'relief') {
        const renderer = getReliefRenderer();
        if (!renderer) {
            alert("WebGL2 est requis pour le moteur Relief Ombré GPU. Vérifiez que l'accélération matérielle est activée dans votre navigateur.");
            modal.classList.remove('show');
            return;
        }

        stepTitle.innerText = "Extraction du Modèle Numérique de Terrain (MNT)...";
        stepDetail.innerText = "Téléchargement haute précision (Terrarium / Terrain-RGB Float32)...";
        progressBar.style.width = '25%';
        progressCount.innerText = "Étape 1/3 (25%)";
        await new Promise(r => setTimeout(r, 40));

        try {
            const demMaxSize = appState.reliefDemSize || 1600;
            const frameScaleBoost = (appState.frameScale && appState.frameScale < 0.55) ? 1 : 0;
            const zoomBoost = (demMaxSize >= 2000 ? 2 : 1) + frameScaleBoost;
            const targetZoom = Math.min(15, appState.map.getZoom() + zoomBoost);
            const demData = await fetchReliefElevationData(appState.currentBBox, targetZoom, demMaxSize);

            stepTitle.innerText = "Préparation de la Heightmap GPU WebGL2...";
            stepDetail.innerText = `Upload texture R32F (${demData.gridW}×${demData.gridH} texels, ${Math.round(demData.minH)}m à ${Math.round(demData.maxH)}m).`;
            progressBar.style.width = '80%';
            progressCount.innerText = "Étape 2/3 (80%)";
            await new Promise(r => setTimeout(r, 30));

            const compiledPayload = {
                mode: 'relief',
                grid: demData.grid,
                gridW: demData.gridW,
                gridH: demData.gridH,
                minH: demData.minH,
                maxH: demData.maxH,
                worldWidthMeters: demData.worldWidthMeters,
                worldHeightMeters: demData.worldHeightMeters,
                contours: null,
                contourGridW: null,
                contourGridH: null,
                peaks: [],
                cities: [],
                bbox: { ...appState.currentBBox },
                center: { ...appState.currentCenter }
            };

            renderer.setElevationData(compiledPayload);
            appState.compiledData = compiledPayload;
            appState.showReliefLayer = true;

            progressBar.style.width = '100%';
            progressCount.innerText = "Relief prêt !";
            modal.classList.remove('show');
            appState.toponymyReady = false;
            appState.toponymyLoading = true;
            appState.toponymyError = null;

            enterStudioMode();
            loadToponymyInBackground(demData.grid, demData.gridW, demData.gridH, demData.minH, demData.maxH);
            return;
        } catch (err) {
            console.error("Erreur durant la compilation du relief 3D :", err);
            alert(`Erreur Relief Ombré : ${err.message}`);
            modal.classList.remove('show');
            return;
        }
    }

    // 1.quater Branche Mode Mix (Composition libre : Relief 3D + Courbes + Eau + Routes)
    if (appState.activeMode === 'mix') {
        const mix = appState.mixSettings || {};
        const hasRelief = !!mix.includeRelief;
        const hasContours = !!mix.includeContours;
        const hasWater = !!mix.includeWater;
        const hasRoads = !!mix.includeRoads;

        if (!hasRelief && !hasContours && !hasWater && !hasRoads) {
            modal.classList.remove('show');
            alert("Sélectionnez au moins un calque dans le panneau Mode Mix.");
            return;
        }

        const renderer = hasRelief ? getReliefRenderer() : null;
        if (hasRelief && !renderer) {
            alert("WebGL2 est requis lorsque le calque Relief Ombré 3D est actif en Mode Mix.");
            modal.classList.remove('show');
            return;
        }

        try {
            let grid = null, gridW = null, gridH = null, minH = 0, maxH = 0, worldWidthMeters = 0, worldHeightMeters = 0;
            let contours = null, contourGridW = null, contourGridH = null, contourLabels = [];
            let vectorResult = null;

            if (hasRelief || hasContours) {
                stepTitle.innerText = "Mode Mix : Téléchargement du relief MNT...";
                stepDetail.innerText = "Acquisition altimétrique haute définition pour le relief et les courbes.";
                progressBar.style.width = '25%';
                progressCount.innerText = "Étape 1/3 (25%)";
                await new Promise(r => setTimeout(r, 40));

                const demMaxSize = hasRelief ? (mix.demSize || appState.reliefDemSize || 1600) : 700;
                const frameScaleBoost = (appState.frameScale && appState.frameScale < 0.55) ? 1 : 0;
                const zoomBoost = (hasRelief && demMaxSize >= 2000 ? 2 : 1) + frameScaleBoost;
                const targetZoom = Math.min(hasRelief ? 15 : 14, appState.map.getZoom() + zoomBoost);

                const demData = hasRelief
                    ? await fetchReliefElevationData(appState.currentBBox, targetZoom, demMaxSize)
                    : await fetchElevationGrid(appState.currentBBox, targetZoom, demMaxSize);

                grid = demData.grid;
                gridW = demData.gridW;
                gridH = demData.gridH;
                minH = demData.minH;
                maxH = demData.maxH;
                worldWidthMeters = demData.worldWidthMeters;
                worldHeightMeters = demData.worldHeightMeters;

                if (hasContours) {
                    stepTitle.innerText = "Vectorisation des courbes de niveau...";
                    stepDetail.innerText = `Calcul des isocontours (Pas de ${appState.contourStep}m).`;
                    progressBar.style.width = '50%';
                    progressCount.innerText = "Étape 2/3 (50%)";
                    await new Promise(r => setTimeout(r, 30));

                    const tempFormat = POSTER_FORMATS[appState.formatKey] || POSTER_FORMATS['a4-portrait'];
                    const tempDim = tempFormat.hd;

                    if (gridW > 950) {
                        const cStep = Math.ceil(gridW / 700);
                        contourGridW = Math.floor((gridW - 1) / cStep) + 1;
                        contourGridH = Math.floor((gridH - 1) / cStep) + 1;
                        const cGrid = new Float32Array(contourGridW * contourGridH);
                        for (let y = 0; y < contourGridH; y++) {
                            const sy = Math.min(gridH - 1, y * cStep);
                            for (let x = 0; x < contourGridW; x++) {
                                cGrid[y * contourGridW + x] = grid[sy * gridW + Math.min(gridW - 1, x * cStep)];
                            }
                        }
                        contours = computeMarchingSquaresContours(cGrid, contourGridW, contourGridH, appState.contourStep);
                    } else {
                        contourGridW = gridW;
                        contourGridH = gridH;
                        contours = computeMarchingSquaresContours(grid, contourGridW, contourGridH, appState.contourStep);
                    }

                    const cScaleX = tempDim.width / Math.max(1, contourGridW - 1);
                    const cScaleY = tempDim.height / Math.max(1, contourGridH - 1);
                    contourLabels = generateContourLabelsData(contours, 0, 0, cScaleX, cScaleY, tempDim.width);
                }
            }

            if (hasWater || hasRoads) {
                stepTitle.innerText = "Mode Mix : Téléchargement hydrographie & routes...";
                stepDetail.innerText = "Extraction vectorielle OpenFreeMap (fleuves, lacs, axes routiers)...";
                progressBar.style.width = '75%';
                progressCount.innerText = "Étape 3/3 (75%)";
                await new Promise(r => setTimeout(r, 40));

                vectorResult = await fetchUrbanRoadsAndWaterways(appState.currentBBox, mix.roadsDensity || appState.roadsDensity || 'standard', {
                    includeWaterways: hasWater,
                    includeWaterbodies: hasWater,
                    includeMotorways: hasRoads,
                    includePrimary: hasRoads,
                    includeResidential: hasRoads
                });
            }

            const compiledPayload = {
                mode: 'mix',
                hasRelief,
                hasContours,
                hasWater,
                hasRoads,
                grid,
                gridW,
                gridH,
                minH,
                maxH,
                worldWidthMeters,
                worldHeightMeters,
                contours,
                contourGridW,
                contourGridH,
                contourLabels,
                waterways: vectorResult ? vectorResult.waterways : [],
                waterBodies: vectorResult ? vectorResult.waterBodies : [],
                motorways: vectorResult ? vectorResult.motorways : [],
                roadsMajor: vectorResult ? vectorResult.roadsMajor : [],
                roadsMinor: vectorResult ? vectorResult.roadsMinor : [],
                peaks: [],
                cities: (!grid && vectorResult && vectorResult.cities) ? vectorResult.cities : [],
                bbox: { ...appState.currentBBox },
                center: { ...appState.currentCenter }
            };

            if (hasRelief && renderer && grid) {
                renderer.setElevationData(compiledPayload);
            }

            appState.showReliefLayer = hasRelief;
            appState.reliefShowContours = hasContours;
            appState.showWaterBodies = hasWater;
            appState.showWaterways = hasWater;
            appState.showMotorways = hasRoads;
            appState.showRoadsMajor = hasRoads;
            appState.showRoadsMinor = hasRoads;
            appState.compiledData = compiledPayload;

            progressBar.style.width = '100%';
            progressCount.innerText = "Mix prêt !";
            modal.classList.remove('show');
            appState.toponymyReady = false;
            appState.toponymyLoading = true;
            appState.toponymyError = null;

            enterStudioMode();
            if (grid) {
                loadToponymyInBackground(grid, gridW, gridH, minH, maxH);
            } else {
                loadRoadsToponymyInBackground();
            }
            return;
        } catch (err) {
            console.error("Erreur durant la compilation Mode Mix :", err);
            alert(`Erreur Mode Mix : ${err.message}`);
            modal.classList.remove('show');
            return;
        }
    }

    // 2. Branche classique : Mode Vectoriel (MNT, Isocontours DEM, Toponymie)
    stepTitle.innerText = "Compilation topographique en cours...";
    stepDetail.innerText = "Telechargement du Modele Numerique de Terrain (MNT mondial).";
    progressBar.style.width = '20%';
    progressCount.innerText = "Etape 1/4 (20%)";

    try {
        const targetZoom = Math.min(14, appState.map.getZoom() + 1);
        const demSampleSize = 700;
        const { grid, gridW, gridH, minH, maxH, worldWidthMeters, worldHeightMeters } = await fetchElevationGrid(appState.currentBBox, targetZoom, demSampleSize);

        stepTitle.innerText = "Vectorisation des isocontours (Marching Squares)...";
        stepDetail.innerText = `Calcul des courbes entre ${Math.round(minH)}m et ${Math.round(maxH)}m (Pas de ${appState.contourStep}m).`;
        progressBar.style.width = '50%';
        progressCount.innerText = "Etape 2/4 (50%)";
        await new Promise(r => setTimeout(r, 60));

        // Isocontours Marching Squares
        const contours = computeMarchingSquaresContours(grid, gridW, gridH, appState.contourStep);

        // Donnees d'altitudes sur les lignes
        const tempFormat = POSTER_FORMATS[appState.formatKey];
        const tempDim = tempFormat.hd;
        const scaleX = tempDim.width / (gridW - 1);
        const scaleY = tempDim.height / (gridH - 1);
        const contourLabels = generateContourLabelsData(contours, 0, 0, scaleX, scaleY, tempDim.width);

        // Mise en cache des donnees compilees
        appState.compiledData = {
            mode: 'vector',
            contours,
            peaks: [],
            cities: [],
            contourLabels,
            grid,
            gridW,
            gridH,
            minH,
            maxH,
            worldWidthMeters,
            worldHeightMeters,
            hsCanvas: null,
            bbox: { ...appState.currentBBox },
            center: { ...appState.currentCenter }
        };

        progressBar.style.width = '100%';
        progressCount.innerText = "Carte prête";
        modal.classList.remove('show');
        appState.toponymyReady = false;
        appState.toponymyLoading = true;
        appState.toponymyError = null;

        // Bascule vers la Page Studio
        enterStudioMode();
        loadToponymyInBackground(grid, gridW, gridH, minH, maxH);

    } catch (err) {
        console.error("Erreur durant la compilation :", err);
        alert(`Une erreur est survenue lors du calcul : ${err.message}`);
        modal.classList.remove('show');
    }
}

async function loadToponymyInBackground(grid, gridW, gridH, minH, maxH) {
    const requestId = ++appState.toponymyRequestId;
    const bbox = appState.currentBBox;
    const minAlt = Math.max(40, minH + (maxH - minH) * 0.12);
    updateToponymyStatus('loading');

    try {
        // Phase 1 quasi-instantanee (< 250 ms) : tuiles MVT OpenFreeMap CDN + catalogues locaux
        const fastMvt = await fetchFastMvtToponymy(bbox, gridW, gridH);
        if (requestId !== appState.toponymyRequestId || !appState.compiledData) return;

        const fastPeaks = [...(fastMvt.peaks || [])];
        for (const cat of KNOWN_SUMMITS_CATALOG) {
            if (cat.lat <= bbox.north && cat.lat >= bbox.south && cat.lng >= bbox.west && cat.lng <= bbox.east) {
                const proj = projectLatLngToPosterNorm(cat.lat, cat.lng, bbox);
                if (proj.x < 0.02 || proj.x > 0.98 || proj.y < 0.02 || proj.y > 0.98) continue;
                const catNorm = normalizeToponymName(cat.name);
                if (!fastPeaks.some(p =>
                    (catNorm && normalizeToponymName(p.name) === catNorm) ||
                    haversineDistanceMeters(p.lat, p.lng, cat.lat, cat.lng) < 700
                )) {
                    fastPeaks.push({
                        gridX: proj.x * (gridW - 1),
                        gridY: proj.y * (gridH - 1),
                        lat: cat.lat,
                        lng: cat.lng,
                        alt: cat.alt,
                        name: cat.name,
                        isNamed: true,
                        sourcePriority: 1
                    });
                }
            }
        }
        for (const p of fastPeaks) {
            if (!p.alt || p.alt <= 0) {
                const ix = Math.min(gridW - 1, Math.max(0, Math.round(p.gridX)));
                const iy = Math.min(gridH - 1, Math.max(0, Math.round(p.gridY)));
                p.alt = Math.round(grid[iy * gridW + ix]);
            }
        }
        const filteredFastPeaks = deduplicateAndSelectPeaks(fastPeaks.filter(p => p.alt >= minAlt), gridW, 22);

        const fastCities = [...(fastMvt.cities || [])];
        for (const cat of KNOWN_CITIES_CATALOG) {
            if (cat.lat <= bbox.north && cat.lat >= bbox.south && cat.lng >= bbox.west && cat.lng <= bbox.east) {
                const proj = projectLatLngToPosterNorm(cat.lat, cat.lng, bbox);
                if (proj.x < 0.02 || proj.x > 0.98 || proj.y < 0.02 || proj.y > 0.98) continue;
                const catNorm = normalizeToponymName(cat.name);
                if (!fastCities.some(c => normalizeToponymName(c.name) === catNorm)) {
                    fastCities.push({
                        gridX: proj.x * (gridW - 1),
                        gridY: proj.y * (gridH - 1),
                        lat: cat.lat,
                        lng: cat.lng,
                        name: cat.name,
                        type: cat.type,
                        score: cat.type === 'city' ? 4 : (cat.type === 'town' ? 3 : 2),
                        population: cat.population || 0
                    });
                }
            }
        }

        fastCities.sort((a, b) => (b.score - a.score) || (b.population - a.population));
        const spacedFastCities = [];
        const minCitySpace = Math.max(16, Math.round(gridW * 0.03));
        for (const fc of fastCities) {
            const fcNorm = normalizeToponymName(fc.name);
            if (!spacedFastCities.some(sc =>
                (fcNorm && normalizeToponymName(sc.name) === fcNorm) ||
                Math.hypot(sc.gridX - fc.gridX, sc.gridY - fc.gridY) < minCitySpace
            )) {
                spacedFastCities.push(fc);
                if (spacedFastCities.length >= 45) break;
            }
        }

        appState.compiledData.peaks = filteredFastPeaks;
        appState.compiledData.cities = spacedFastCities;
        appState.toponymyReady = true;
        appState.toponymyLoading = false;
        updateToponymyStatus('ready', appState.compiledData.peaks.length, appState.compiledData.cities.length);
        renderStudioPreview();

        // Phase 2 (enrichissement silencieux en parallele : geo.api.gouv + Overpass rapide)
        const [peaksResult, citiesResult] = await Promise.allSettled([
            extractMountainPeaks(grid, gridW, gridH, bbox, minAlt),
            fetchCitiesAndVillages(bbox, gridW, gridH)
        ]);
        if (requestId !== appState.toponymyRequestId || !appState.compiledData) return;

        const extraPeaks = peaksResult.status === 'fulfilled' ? peaksResult.value : [];
        const extraCities = citiesResult.status === 'fulfilled' ? citiesResult.value : [];

        // Fusion unifiee avec dedoublonnage par nom normalise + priorite source (OSM > MVT > Catalogue)
        const combinedPeaks = deduplicateAndSelectPeaks([...extraPeaks, ...filteredFastPeaks], gridW, 22);

        const mergedCities = [...extraCities];
        const minCityMergeSpace = Math.max(14, Math.round(gridW * 0.025));
        for (const fc of spacedFastCities) {
            const fcNorm = normalizeToponymName(fc.name);
            if (!mergedCities.some(c =>
                (fcNorm && normalizeToponymName(c.name) === fcNorm) ||
                Math.hypot(c.gridX - fc.gridX, c.gridY - fc.gridY) < minCityMergeSpace
            )) {
                mergedCities.push(fc);
            }
        }

        appState.compiledData.peaks = combinedPeaks;
        appState.compiledData.cities = mergedCities.slice(0, 45);
        updateToponymyStatus('ready', appState.compiledData.peaks.length, appState.compiledData.cities.length);
        renderStudioPreview();
    } catch (err) {
        if (requestId !== appState.toponymyRequestId) return;
        appState.toponymyReady = true;
        appState.toponymyLoading = false;
        appState.toponymyError = err;
        updateToponymyStatus('error');
    }
}

async function loadRoadsToponymyInBackground() {
    const requestId = ++appState.toponymyRequestId;

    // Si des communes et lieux sont déjà extraits des tuiles MVT, le plan est immédiatement prêt pour l'export
    if (appState.compiledData && appState.compiledData.cities && appState.compiledData.cities.length > 0) {
        appState.toponymyReady = true;
        appState.toponymyLoading = false;
        updateToponymyStatus('ready', 0, appState.compiledData.cities.length);
        renderStudioPreview();
    } else {
        updateToponymyStatus('loading');
    }

    try {
        const extraCities = await fetchCitiesAndVillages(appState.currentBBox, 1000, 1000);
        if (requestId !== appState.toponymyRequestId || !appState.compiledData) return;

        if (!appState.compiledData.cities) appState.compiledData.cities = [];
        const existingNames = new Set(appState.compiledData.cities.map(c => (c.name || '').toLowerCase()));
        if (Array.isArray(extraCities)) {
            for (const c of extraCities) {
                if (c && c.name && !existingNames.has(c.name.toLowerCase())) {
                    appState.compiledData.cities.push(c);
                    existingNames.add(c.name.toLowerCase());
                }
            }
        }
        appState.toponymyReady = true;
        appState.toponymyLoading = false;
        updateToponymyStatus('ready', 0, appState.compiledData.cities.length);
        renderStudioPreview();
    } catch (err) {
        if (requestId !== appState.toponymyRequestId || !appState.compiledData) return;
        appState.toponymyReady = true;
        appState.toponymyLoading = false;
        updateToponymyStatus('ready', 0, (appState.compiledData.cities || []).length);
        renderStudioPreview();
    }
}

function updateToponymyStatus(status, peaksCount = 0, citiesCount = 0) {
    const statusEl = document.getElementById('studio-toponymy-status');
    const exportButtons = document.querySelectorAll('[data-requires-toponymy]');
    if (!statusEl) return;
    if (status === 'ready' && appState.compiledData) {
        peaksCount = appState.compiledData.peaks ? appState.compiledData.peaks.length : peaksCount;
        citiesCount = appState.compiledData.cities ? appState.compiledData.cities.length : citiesCount;
    }

    const noElevGrid = appState.compiledData && (appState.compiledData.mode === 'roads' || (appState.compiledData.mode === 'mix' && !appState.compiledData.grid));
    statusEl.className = `studio-toponymy-status ${status}`;
    if (status === 'loading') {
        statusEl.innerHTML = noElevGrid
            ? '<span class="status-dot"></span><span>Recherche des communes et quartiers en arrière-plan…</span>'
            : '<span class="status-dot"></span><span>Recherche des villes et sommets en arrière-plan…</span>';
    } else if (status === 'ready') {
        statusEl.innerHTML = noElevGrid
            ? `<span class="status-dot"></span><span>Plan prêt · ${citiesCount} communes & quartiers</span>`
            : `<span class="status-dot"></span><span>Toponymie prête · ${citiesCount} villes, ${peaksCount} sommets</span>`;
    } else {
        statusEl.innerHTML = '<span class="status-dot"></span><span>Toponymie indisponible · export immédiat possible</span>';
    }
    exportButtons.forEach(button => {
        button.disabled = status !== 'ready';
        button.setAttribute('aria-disabled', status !== 'ready' ? 'true' : 'false');
    });
}

function generateContourLabelsData(contours, mapX, mapY, scaleX, scaleY, canvasW) {
    const placedLabels = [];
    const minDistance = canvasW * 0.16;

    for (const c of contours) {
        if (!c.isMajor) continue;
        const altText = `${c.elevation} m`;

        for (const polyline of c.polylines) {
            const smoothed = smoothPolyline(polyline, appState.smoothingLevel);
            if (smoothed.length < 25) continue;

            const sampleIndices = [];
            if (smoothed.length > 80) {
                sampleIndices.push(Math.floor(smoothed.length * 0.3));
                sampleIndices.push(Math.floor(smoothed.length * 0.7));
            } else {
                sampleIndices.push(Math.floor(smoothed.length * 0.5));
            }

            for (const idx of sampleIndices) {
                const pPrev = smoothed[Math.max(0, idx - 2)];
                const pNext = smoothed[Math.min(smoothed.length - 1, idx + 2)];
                const pCurr = smoothed[idx];

                const px = mapX + pCurr[0] * scaleX;
                const py = mapY + pCurr[1] * scaleY;

                const isTooClose = placedLabels.some(pl => Math.hypot(pl.x - px, pl.y - py) < minDistance);
                if (isTooClose) continue;

                const dx = (pNext[0] - pPrev[0]) * scaleX;
                const dy = (pNext[1] - pPrev[1]) * scaleY;
                let angle = Math.atan2(dy, dx);
                if (angle > Math.PI / 2) angle -= Math.PI;
                if (angle < -Math.PI / 2) angle += Math.PI;

                placedLabels.push({ x: px, y: py, gridX: pCurr[0], gridY: pCurr[1], altText, angle });
            }
        }
    }
    return placedLabels;
}

function updateAlphaStageAppearance() {
    const viewport = document.querySelector('.studio-viewport');
    const bar = document.getElementById('alpha-tone-bar');
    const btnLight = document.getElementById('btn-alpha-light');
    const btnDark = document.getElementById('btn-alpha-dark');
    const colors = appState.customColors || {};
    const isTransparent = !!(colors.isTransparent || colors.isMapTransparent || colors.bg === 'transparent' || colors.mapBg === 'transparent');
    const tone = appState.alphaTone === 'dark' ? 'dark' : 'light';

    if (bar) {
        bar.style.display = isTransparent ? 'flex' : 'none';
    }
    if (btnLight) btnLight.classList.toggle('active', tone === 'light');
    if (btnDark) btnDark.classList.toggle('active', tone === 'dark');

    if (viewport) {
        viewport.classList.toggle('alpha-stage-light', isTransparent && tone === 'light');
        viewport.classList.toggle('alpha-stage-dark', isTransparent && tone === 'dark');
    }
}

function enterStudioMode() {
    document.getElementById('view-map').style.display = 'none';
    document.getElementById('view-studio').style.display = 'flex';

    const data = appState.compiledData;
    const mode = data ? data.mode : appState.activeMode;
    const isRaster = mode === 'raster';
    const isRoads = mode === 'roads';
    const isRelief = mode === 'relief';
    const isMix = mode === 'mix';

    const hasRelief = !isRaster && (isRelief || (isMix && !!(data && data.hasRelief)));
    const hasContours = !isRaster && ((mode === 'vector') || (isMix && !!(data && data.hasContours)));
    const hasWater = !isRaster && (isRoads || (isMix && !!(data && data.hasWater)));
    const hasRoads = !isRaster && (isRoads || (isMix && !!(data && data.hasRoads)));

    // Affichage des blocs couleurs selon les calques compilés
    const topoColors = document.getElementById('studio-colors-topo');
    const roadsColors = document.getElementById('studio-colors-roads');
    const reliefColors = document.getElementById('studio-colors-relief');
    const reliefControls = document.getElementById('studio-relief-controls');

    if (topoColors) {
        topoColors.style.display = (hasContours || ((isRelief || isMix) && appState.reliefShowContours)) ? 'block' : 'none';
    }
    if (roadsColors) {
        roadsColors.style.display = (hasWater || hasRoads) ? 'block' : 'none';
        const setInputRowVisible = (elId, visible) => {
            const el = document.getElementById(elId);
            const row = el && el.closest('.color-picker-row, .stroke-slider-row');
            if (row) row.style.display = visible ? 'flex' : 'none';
        };
        setInputRowVisible('color-roads-waterbody', hasWater);
        setInputRowVisible('color-roads-water', hasWater);
        setInputRowVisible('input-stroke-water', hasWater);
        setInputRowVisible('color-roads-major', hasRoads);
        setInputRowVisible('input-stroke-roads-major', hasRoads);
        setInputRowVisible('color-roads-minor', hasRoads);
        setInputRowVisible('input-stroke-roads-minor', hasRoads);
    }
    if (reliefColors) {
        reliefColors.style.display = hasRelief ? 'flex' : 'none';
        if (hasRelief) {
            reliefColors.style.flexDirection = 'column';
            reliefColors.style.gap = '8px';
        }
    }
    if (reliefControls) reliefControls.style.display = hasRelief ? 'flex' : 'none';

    // Affichage des calques selon les couches actives (interface épurée par mode)
    const topoToggles = document.getElementById('studio-toggles-topo');
    const roadsToggles = document.getElementById('studio-toggles-roads');
    const reliefToggles = document.getElementById('studio-toggles-relief');
    if (topoToggles) topoToggles.style.display = hasContours ? 'block' : 'none';
    if (roadsToggles) {
        roadsToggles.style.display = (hasWater || hasRoads) ? 'block' : 'none';
        const setRow = (id, vis) => {
            const r = document.getElementById(id);
            if (r) r.style.display = vis ? 'flex' : 'none';
        };
        setRow('row-toggle-waterbodies', hasWater);
        setRow('row-toggle-waterways', hasWater);
        setRow('row-toggle-motorways', hasRoads);
        setRow('row-toggle-roads-major', hasRoads);
        setRow('row-toggle-roads-minor', hasRoads);
    }
    if (reliefToggles) {
        const showOptContoursToggle = isRelief || (isMix && !hasContours && !!(data && data.grid));
        reliefToggles.style.display = (hasRelief || showOptContoursToggle) ? 'block' : 'none';
        const rowMixRel = document.getElementById('row-toggle-mix-relief');
        if (rowMixRel) rowMixRel.style.display = (isMix && hasRelief) ? 'flex' : 'none';
        const rowRelCont = document.getElementById('row-toggle-relief-contours');
        if (rowRelCont) rowRelCont.style.display = showOptContoursToggle ? 'flex' : 'none';
    }

    const rowPeaks = document.getElementById('row-toggle-peaks');
    if (rowPeaks) rowPeaks.style.display = (!isRaster && data && data.grid) ? 'flex' : 'none';

    document.querySelectorAll('.stroke-slider-row').forEach(el => {
        if (el.closest('#studio-gpx-group') || el.closest('#studio-colors-roads')) return;
        const inTopo = el.closest('#studio-colors-topo');
        if (inTopo) {
            el.style.display = hasContours ? 'flex' : 'none';
        }
    });

    const majorFreqRow = document.getElementById('studio-major-freq-row');
    if (majorFreqRow) majorFreqRow.style.display = hasContours ? 'block' : 'none';

    if (!appState.paletteCustomModified && typeof appState.applyResolvedPreset === 'function') {
        appState.applyResolvedPreset(appState.activePaletteKey || 'gold', false);
    }

    syncStudioInputsFromState();
    updateAlphaStageAppearance();
    updateGpxUiPanels();
    updateToponymyStatus(appState.toponymyLoading ? 'loading' : appState.toponymyReady ? 'ready' : 'error');
    renderStudioPreview();
}

function leaveStudioMode() {
    document.getElementById('view-studio').style.display = 'none';
    document.getElementById('view-map').style.display = 'block';

    setTimeout(() => {
        if (appState.map) {
            appState.map.invalidateSize();
            updateFrameDimensions();
        }
    }, 100);
}

function isColorDark(hexColor) {
    if (!hexColor || hexColor === 'transparent') return true;
    let c = hexColor.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    if (isNaN(num)) return true;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness < 128;
}

function syncStudioInputsFromState() {
    const colors = appState.customColors;
    
    // Fond 1 : Fond de l'affiche
    const colorBg = document.getElementById('color-bg');
    const hexBg = document.getElementById('hex-bg');
    const checkBgTrans = document.getElementById('check-bg-transparent');
    if (colorBg && hexBg) {
        colorBg.value = colors.bg === 'transparent' ? '#14382c' : colors.bg;
        hexBg.value = colors.bg;
        if (checkBgTrans) checkBgTrans.checked = !!colors.isTransparent;
    }

    // Bouton de liaison des fonds
    const btnLink = document.getElementById('btn-toggle-link-bgs');
    const labelLink = document.getElementById('label-link-bgs');
    if (btnLink) {
        const isLinked = !!colors.linkBgs;
        btnLink.classList.toggle('active', isLinked);
        btnLink.classList.toggle('unlinked', !isLinked);
        if (labelLink) labelLink.innerText = isLinked ? 'Fonds lies (identiques)' : 'Fonds independants';
        btnLink.title = isLinked ? "Cliquer pour dissocier le fond des lignes de l'affiche" : "Cliquer pour lier et synchroniser les deux fonds";
    }

    // Fond 2 : Fond des lignes (zone carte topo / routes)
    const colorMapBg = document.getElementById('color-map-bg');
    const hexMapBg = document.getElementById('hex-map-bg');
    const checkMapBgTrans = document.getElementById('check-map-bg-transparent');
    if (colorMapBg && hexMapBg) {
        const mBg = colors.mapBg || colors.bg || '#14382c';
        colorMapBg.value = mBg === 'transparent' ? '#14382c' : mBg;
        hexMapBg.value = mBg;
        if (checkMapBgTrans) checkMapBgTrans.checked = !!colors.isMapTransparent;
    }

    const colorMajor = document.getElementById('color-major');
    const hexMajor = document.getElementById('hex-major');
    if (colorMajor && hexMajor) {
        const mVal = colors.primary || colors.majorColor || '#E5C158';
        colorMajor.value = mVal;
        hexMajor.value = mVal;
    }

    const colorMinor = document.getElementById('color-minor');
    const hexMinor = document.getElementById('hex-minor');
    if (colorMinor && hexMinor) {
        const minVal = colors.secondary || colors.minorColor || '#A68938';
        colorMinor.value = minVal.startsWith('#') ? minVal : '#A68938';
        hexMinor.value = minVal;
    }

    // Sélecteur unifié Fleuves & Eau dans Couleurs Directes
    const colorWater = document.getElementById('color-water');
    const hexWater = document.getElementById('hex-water');
    const wColorVal = colors.water || colors.waterFillColor || colors.waterColor || '#181F29';
    if (colorWater && hexWater) {
        colorWater.value = wColorVal.startsWith('#') ? wColorVal : '#181F29';
        hexWater.value = wColorVal;
    }

    // Inputs Couleurs & Sliders pour Routes & Fleuves
    const cWater = document.getElementById('color-roads-water');
    const hWater = document.getElementById('hex-roads-water');
    if (cWater && hWater) {
        cWater.value = wColorVal.startsWith('#') ? wColorVal : '#181F29';
        hWater.value = wColorVal;
    }

    const cWaterBody = document.getElementById('color-roads-waterbody');
    const hWaterBody = document.getElementById('hex-roads-waterbody');
    if (cWaterBody && hWaterBody) {
        cWaterBody.value = wColorVal.startsWith('#') ? wColorVal : '#181F29';
        hWaterBody.value = wColorVal;
    }

    const cRoadsMajor = document.getElementById('color-roads-major');
    const hRoadsMajor = document.getElementById('hex-roads-major');
    if (cRoadsMajor && hRoadsMajor) {
        const majVal = colors.primary || colors.roadsMajorColor || '#E5C158';
        cRoadsMajor.value = majVal;
        hRoadsMajor.value = majVal;
    }

    const cRoadsMinor = document.getElementById('color-roads-minor');
    const hRoadsMinor = document.getElementById('hex-roads-minor');
    if (cRoadsMinor && hRoadsMinor) {
        const minVal = colors.secondary || colors.roadsMinorColor || '#A68938';
        cRoadsMinor.value = minVal.startsWith('#') ? minVal : '#A68938';
        hRoadsMinor.value = minVal;
    }

    const sWater = document.getElementById('input-stroke-water');
    const lWater = document.getElementById('label-stroke-water');
    if (sWater && lWater) {
        sWater.value = colors.waterWidth || 2.8;
        lWater.innerText = `${colors.waterWidth || 2.8}px`;
    }

    const sRoadsMaj = document.getElementById('input-stroke-roads-major');
    const lRoadsMaj = document.getElementById('label-stroke-roads-major');
    if (sRoadsMaj && lRoadsMaj) {
        sRoadsMaj.value = colors.roadsMajorWidth || 2.0;
        lRoadsMaj.innerText = `${colors.roadsMajorWidth || 2.0}px`;
    }

    const sRoadsMin = document.getElementById('input-stroke-roads-minor');
    const lRoadsMin = document.getElementById('label-stroke-roads-minor');
    if (sRoadsMin && lRoadsMin) {
        sRoadsMin.value = colors.roadsMinorWidth || 0.8;
        lRoadsMin.innerText = `${colors.roadsMinorWidth || 0.8}px`;
    }

    const colorCities = document.getElementById('color-cities');
    const hexCities = document.getElementById('hex-cities');
    if (colorCities && hexCities) {
        colorCities.value = colors.citiesColor;
        hexCities.value = colors.citiesColor;
    }

    const colorPeaks = document.getElementById('color-peaks');
    const hexPeaks = document.getElementById('hex-peaks');
    if (colorPeaks && hexPeaks) {
        colorPeaks.value = colors.peaksColor;
        hexPeaks.value = colors.peaksColor;
    }

    const colorText = document.getElementById('color-text');
    const hexText = document.getElementById('hex-text');
    if (colorText && hexText) {
        colorText.value = colors.textColor;
        hexText.value = colors.textColor;
    }

    const inputStrokeMajor = document.getElementById('input-stroke-major');
    const labelStrokeMajor = document.getElementById('label-stroke-major');
    if (inputStrokeMajor && labelStrokeMajor) {
        inputStrokeMajor.value = colors.majorWidth;
        labelStrokeMajor.innerText = `${colors.majorWidth}px`;
    }

    const inputStrokeMinor = document.getElementById('input-stroke-minor');
    const labelStrokeMinor = document.getElementById('label-stroke-minor');
    if (inputStrokeMinor && labelStrokeMinor) {
        inputStrokeMinor.value = colors.minorWidth;
        labelStrokeMinor.innerText = `${colors.minorWidth}px`;
    }

    const studioTitle = document.getElementById('studio-input-title');
    if (studioTitle) studioTitle.value = appState.titleText;

    const studioSub = document.getElementById('studio-input-subtitle');
    if (studioSub) studioSub.value = appState.subtitleText;

    const studioFont = document.getElementById('studio-select-font');
    if (studioFont) studioFont.value = appState.fontFamily;

    document.querySelectorAll('[data-studio-layout]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.studioLayout === appState.layoutMode);
    });

    const tMajor = document.getElementById('studio-toggle-major');
    if (tMajor) tMajor.checked = appState.showMajorContours;

    const sFreq = document.getElementById('studio-select-major-frequency');
    const sFreqBadge = document.getElementById('studio-major-freq-badge');
    if (sFreq) {
        const curM = appState.majorMultiplier !== undefined ? appState.majorMultiplier : 4;
        sFreq.value = String(curM);
        if (sFreqBadge) {
            sFreqBadge.innerText = (curM === 0 || curM === '0') ? "Fines" : (curM === 1 || curM === '1' ? "Gras" : `×${curM}`);
        }
    }

    const tMinor = document.getElementById('studio-toggle-minor');
    if (tMinor) tMinor.checked = appState.showContours;

    const tLabels = document.getElementById('studio-toggle-contour-labels');
    if (tLabels) tLabels.checked = appState.showContourLabels;

    const tPeaks = document.getElementById('studio-toggle-peaks');
    if (tPeaks) tPeaks.checked = appState.showPeaks;

    // Toggles Routes & Fleuves
    const tWaterways = document.getElementById('studio-toggle-waterways');
    if (tWaterways) tWaterways.checked = appState.showWaterways !== false;

    const tWaterbodies = document.getElementById('studio-toggle-waterbodies');
    if (tWaterbodies) tWaterbodies.checked = appState.showWaterBodies !== false;

    const tMotorways = document.getElementById('studio-toggle-motorways');
    if (tMotorways) tMotorways.checked = appState.showMotorways !== false;

    const tRoadsMajor = document.getElementById('studio-toggle-roads-major');
    if (tRoadsMajor) tRoadsMajor.checked = appState.showRoadsMajor !== false;

    const tRoadsMinor = document.getElementById('studio-toggle-roads-minor');
    if (tRoadsMinor) tRoadsMinor.checked = appState.showRoadsMinor !== false;

    const tCities = document.getElementById('studio-toggle-cities');
    if (tCities) tCities.checked = appState.showLabels;

    const sCitiesLevel = document.getElementById('studio-select-cities-level');
    if (sCitiesLevel) sCitiesLevel.value = appState.citiesLevel || 'villages';
    const rCitiesLevel = document.getElementById('row-cities-level');
    if (rCitiesLevel) rCitiesLevel.style.display = appState.showLabels ? 'block' : 'none';

    const tScale = document.getElementById('studio-toggle-scale');
    if (tScale) tScale.checked = appState.showScaleNorth;

    const tMixRel = document.getElementById('studio-toggle-mix-relief');
    if (tMixRel) tMixRel.checked = appState.showReliefLayer !== false;

    syncReliefInputsFromState();
    updateAlphaStageAppearance();
}

function updateReliefCompassUI(azimuthDeg) {
    const sun = document.getElementById('studio-compass-sun');
    const ray = document.getElementById('studio-compass-ray');
    const az = ((Number(azimuthDeg) || 0) % 360 + 360) % 360;
    const rad = az * Math.PI / 180;
    if (sun) {
        const sx = 36 + Math.sin(rad) * 24;
        const sy = 36 - Math.cos(rad) * 24;
        sun.style.left = `${sx.toFixed(1)}px`;
        sun.style.top = `${sy.toFixed(1)}px`;
    }
    if (ray) {
        ray.style.transform = `translateY(-50%) rotate(${(az - 90).toFixed(1)}deg)`;
    }
}

function syncReliefInputsFromState() {
    const r = appState.relief;
    const setColorPair = (cId, hId, val) => {
        const cEl = document.getElementById(cId);
        const hEl = document.getElementById(hId);
        if (cEl && val && val.startsWith('#')) cEl.value = val;
        if (hEl && val) hEl.value = val.toUpperCase();
    };
    setColorPair('color-relief-shadow', 'hex-relief-shadow', r.shadowColor);
    setColorPair('color-relief-highlight', 'hex-relief-highlight', r.highlightColor);

    const selColorMode = document.getElementById('select-relief-color-mode');
    if (selColorMode) selColorMode.value = String(r.alphaMode || 0);

    const selBlendMode = document.getElementById('select-relief-blend-mode');
    if (selBlendMode) selBlendMode.value = r.blendMode || 'source-over';

    const setRange = (inId, lblId, val, fmt) => {
        const el = document.getElementById(inId);
        const lb = document.getElementById(lblId);
        if (el) el.value = val;
        if (lb) lb.innerText = fmt(val);
    };

    setRange('input-relief-plain', 'label-relief-plain', r.plainLevel, v => `${Math.round(v * 100)}%`);
    setRange('input-relief-contrast', 'label-relief-contrast', r.contrast, v => Number(v).toFixed(2));
    setRange('input-relief-gamma', 'label-relief-gamma', r.gamma, v => Number(v).toFixed(2));
    setRange('input-studio-relief-z', 'label-studio-relief-z', r.zFactor, v => `${Number(v).toFixed(1)}×`);
    setRange('input-studio-relief-azimuth', 'label-studio-relief-azimuth', r.azimuth, formatAzimuthLabel);
    setRange('input-studio-relief-elevation', 'label-studio-relief-elevation', r.elevation, v => `${Math.round(v)}°`);
    setRange('input-studio-relief-softness', 'label-studio-relief-softness', r.shadowSoftness, v => `${Math.round(v * 100)}%`);
    setRange('input-studio-relief-ao', 'label-studio-relief-ao', r.aoStrength, v => `${Math.round(v * 100)}%`);
    setRange('input-studio-relief-smooth', 'label-studio-relief-smooth', r.smooth, v => `${Math.round(v * 100)}%`);
    setRange('input-studio-relief-hypso', 'label-studio-relief-hypso', r.hypsoTint, v => `${Math.round(v * 100)}%`);

    updateReliefCompassUI(r.azimuth);

    const tShadows = document.getElementById('studio-toggle-relief-shadows');
    if (tShadows) tShadows.checked = r.enableShadows !== false;
    const rowSoft = document.getElementById('row-relief-softness');
    if (rowSoft) rowSoft.style.opacity = r.enableShadows !== false ? '1' : '0.45';

    const tRelContours = document.getElementById('studio-toggle-relief-contours');
    if (tRelContours) tRelContours.checked = !!appState.reliefShowContours;
}

function getCoverDrawRect(mapX, mapY, mapW, mapH, data, format) {
    let sourceRatio = (data && data.sourceRatio) || 0;
    if (!sourceRatio && data && data.bbox && data.bbox.uVec && data.bbox.vVec) {
        const uw = Math.hypot(data.bbox.uVec.x, data.bbox.uVec.y);
        const vh = Math.hypot(data.bbox.vVec.x, data.bbox.vVec.y);
        if (uw > 0 && vh > 0) sourceRatio = uw / vh;
    }
    if (!sourceRatio && data && data.rasterCanvas && data.mapW && data.mapH) {
        sourceRatio = data.mapW / data.mapH;
    }
    if (!sourceRatio) {
        sourceRatio = (format && format.ratio) || (mapW / Math.max(1, mapH));
    }

    const targetRatio = mapW / Math.max(1, mapH);
    let drawW, drawH, drawX, drawY;
    if (targetRatio > sourceRatio) {
        drawW = mapW;
        drawH = mapW / sourceRatio;
        drawX = mapX;
        drawY = mapY + (mapH - drawH) * 0.5;
    } else {
        drawH = mapH;
        drawW = mapH * sourceRatio;
        drawX = mapX + (mapW - drawW) * 0.5;
        drawY = mapY;
    }
    return { drawX, drawY, drawW, drawH, sourceRatio };
}

function getPosterLayoutMetrics(canvasW, canvasH, layout) {
    let mapX = 0, mapY = 0, mapW = canvasW, mapH = canvasH;
    let marginX = 0, marginY = 0, cartoucheH = 0;

    if (layout === 'poster') {
        marginX = Math.round(canvasW * 0.045);
        marginY = Math.round(canvasH * 0.045);
        cartoucheH = computePosterCartoucheHeight(layout, canvasW, canvasH);
        mapX = marginX;
        mapY = marginY;
        mapW = canvasW - (marginX * 2);
        mapH = canvasH - (marginY * 2) - cartoucheH;
    } else if (layout === 'poster-fullbleed') {
        cartoucheH = computePosterCartoucheHeight(layout, canvasW, canvasH);
        mapX = 0;
        mapY = 0;
        mapW = canvasW;
        mapH = canvasH - cartoucheH;
    } else if (layout === 'minimal') {
        marginX = Math.round(canvasW * 0.035);
        marginY = Math.round(canvasH * 0.035);
    }

    return { mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH };
}

function renderWaterLayerOnCanvas(ctx, data, mapX, mapY, mapW, mapH, canvasW, format, colors) {
    const previewBaseW = (format.ratio >= 1 ? 1800 : Math.round(1800 * format.ratio));
    const scaleRatio = canvasW / previewBaseW;
    const waterColorToUse = colors.water || colors.waterFillColor || colors.waterColor || '#181F29';

    if (appState.showWaterBodies && data.waterBodies && data.waterBodies.length > 0 && waterColorToUse && waterColorToUse !== 'transparent') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.fillStyle = waterColorToUse;
        ctx.beginPath();
        for (const poly of data.waterBodies) {
            if (!poly.points || poly.points.length < 3) continue;
            ctx.moveTo(mapX + poly.points[0].x * mapW, mapY + poly.points[0].y * mapH);
            for (let i = 1; i < poly.points.length; i++) {
                ctx.lineTo(mapX + poly.points[i].x * mapW, mapY + poly.points[i].y * mapH);
            }
            ctx.closePath();
        }
        ctx.fill();

        const hasDistinctOutline = colors.waterColor && colors.waterColor !== 'transparent' && colors.waterColor !== waterColorToUse;
        ctx.strokeStyle = hasDistinctOutline ? colors.waterColor : waterColorToUse;
        ctx.lineWidth = hasDistinctOutline
            ? Math.max(0.6, ((colors.waterWidth || 2.4) * 0.4) * scaleRatio)
            : Math.max(0.65, 0.75 * scaleRatio);
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
    }

    if (appState.showWaterways && data.waterways && data.waterways.length > 0 && waterColorToUse && waterColorToUse !== 'transparent') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.strokeStyle = waterColorToUse;
        ctx.lineWidth = Math.max(0.8, ((colors.waterWidth || 2.4) * 0.85) * scaleRatio);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.90;
        ctx.beginPath();
        for (const way of data.waterways) {
            if (!way.points || way.points.length < 2) continue;
            ctx.moveTo(mapX + way.points[0].x * mapW, mapY + way.points[0].y * mapH);
            for (let i = 1; i < way.points.length; i++) {
                ctx.lineTo(mapX + way.points[i].x * mapW, mapY + way.points[i].y * mapH);
            }
        }
        ctx.stroke();
        ctx.restore();
    }
}

function renderRoadsLayerOnCanvas(ctx, data, mapX, mapY, mapW, mapH, canvasW, format, colors, mapBg) {
    const previewBaseW = (format.ratio >= 1 ? 1800 : Math.round(1800 * format.ratio));
    const scaleRatio = canvasW / previewBaseW;
    const primaryColor = colors.primary || colors.roadsMajorColor || '#E5C158';
    const secondaryColor = colors.secondary || colors.roadsMinorColor || '#A68938';

    if (appState.showRoadsMinor && data.roadsMinor && data.roadsMinor.length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = Math.max(0.35, ((colors.roadsMinorWidth || 0.8) * 0.75) * scaleRatio);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.90;
        ctx.beginPath();
        for (const way of data.roadsMinor) {
            if (!way.points || way.points.length < 2) continue;
            ctx.moveTo(mapX + way.points[0].x * mapW, mapY + way.points[0].y * mapH);
            for (let i = 1; i < way.points.length; i++) {
                ctx.lineTo(mapX + way.points[i].x * mapW, mapY + way.points[i].y * mapH);
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    if (appState.showRoadsMajor && data.roadsMajor && data.roadsMajor.length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = Math.max(1.0, (colors.roadsMajorWidth || 2.0) * scaleRatio);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.90;
        ctx.beginPath();
        for (const way of data.roadsMajor) {
            if (!way.points || way.points.length < 2) continue;
            ctx.moveTo(mapX + way.points[0].x * mapW, mapY + way.points[0].y * mapH);
            for (let i = 1; i < way.points.length; i++) {
                ctx.lineTo(mapX + way.points[i].x * mapW, mapY + way.points[i].y * mapH);
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    if (appState.showMotorways && data.motorways && data.motorways.length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = Math.max(1.6, ((colors.roadsMajorWidth || 2.0) * 1.45) * scaleRatio);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 1.0;
        if (mapBg && mapBg !== 'transparent' && isColorDark(mapBg)) {
            ctx.shadowColor = primaryColor;
            ctx.shadowBlur = Math.round(4 * scaleRatio);
        }
        ctx.beginPath();
        for (const way of data.motorways) {
            if (!way.points || way.points.length < 2) continue;
            ctx.moveTo(mapX + way.points[0].x * mapW, mapY + way.points[0].y * mapH);
            for (let i = 1; i < way.points.length; i++) {
                ctx.lineTo(mapX + way.points[i].x * mapW, mapY + way.points[i].y * mapH);
            }
        }
        ctx.stroke();
        ctx.restore();
    }
}

function renderContoursLayerOnCanvas(ctx, data, mapX, mapY, mapW, mapH, canvasW, font, format, colors, { subtleReliefOverlay = false } = {}) {
    if (!data.contours || data.contours.length === 0) return;
    const previewBaseW = (format.ratio >= 1 ? 1800 : Math.round(1800 * format.ratio));
    const scaleRatio = canvasW / previewBaseW;
    const cScaleX = mapW / Math.max(1, (data.contourGridW || data.gridW) - 1);
    const cScaleY = mapH / Math.max(1, (data.contourGridH || data.gridH) - 1);
    const step = appState.contourStep || 50;
    const multiplier = appState.majorMultiplier !== undefined ? appState.majorMultiplier : 4;

    if (subtleReliefOverlay || appState.showContours) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = subtleReliefOverlay
            ? (colors.majorColor || appState.relief.highlightColor || '#FFFFFF')
            : colors.minorColor;
        ctx.lineWidth = Math.max(subtleReliefOverlay ? 0.7 : 0.5, (colors.minorWidth !== undefined ? colors.minorWidth : 0.85) * scaleRatio);
        ctx.globalAlpha = subtleReliefOverlay ? 0.42 : 0.90;
        ctx.beginPath();
        for (const c of data.contours) {
            if (subtleReliefOverlay || !isContourMajor(c, step, multiplier)) {
                for (const poly of c.polylines) {
                    const sm = smoothPolyline(poly, appState.smoothingLevel);
                    if (sm.length < 2) continue;
                    ctx.moveTo(mapX + sm[0][0] * cScaleX, mapY + sm[0][1] * cScaleY);
                    for (let i = 1; i < sm.length; i++) {
                        ctx.lineTo(mapX + sm[i][0] * cScaleX, mapY + sm[i][1] * cScaleY);
                    }
                }
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    if (subtleReliefOverlay || appState.showMajorContours) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = subtleReliefOverlay
            ? (colors.majorColor || appState.relief.highlightColor || '#FFFFFF')
            : colors.majorColor;
        ctx.lineWidth = Math.max(1.1, (colors.majorWidth !== undefined ? colors.majorWidth : 1.7) * scaleRatio);
        ctx.globalAlpha = subtleReliefOverlay ? 0.68 : 1.0;
        ctx.beginPath();
        for (const c of data.contours) {
            if (isContourMajor(c, step, multiplier)) {
                for (const poly of c.polylines) {
                    const sm = smoothPolyline(poly, appState.smoothingLevel);
                    if (sm.length < 2) continue;
                    ctx.moveTo(mapX + sm[0][0] * cScaleX, mapY + sm[0][1] * cScaleY);
                    for (let i = 1; i < sm.length; i++) {
                        ctx.lineTo(mapX + sm[i][0] * cScaleX, mapY + sm[i][1] * cScaleY);
                    }
                }
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    if (!subtleReliefOverlay && appState.showContourLabels && data.contourLabels && data.contourLabels.length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        const fontSize = Math.max(8.5, Math.round(canvasW * 0.0062));
        ctx.font = `600 ${fontSize}px '${font}', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const labelPadBg = (colors.bg && colors.bg !== 'transparent' && !colors.isTransparent && !data.hasRelief);

        for (const l of data.contourLabels) {
            const px = mapX + l.gridX * cScaleX;
            const py = mapY + l.gridY * cScaleY;
            if (px < mapX - 5 || px > mapX + mapW + 5 || py < mapY - 5 || py > mapY + mapH + 5) continue;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(l.angle);
            const tw = ctx.measureText(l.altText).width;
            if (labelPadBg) {
                ctx.fillStyle = colors.bg;
                ctx.fillRect(-tw / 2 - 4, -fontSize / 2 - 2, tw + 8, fontSize + 4);
            } else {
                ctx.strokeStyle = isColorDark(colors.majorColor || '#ffffff') ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)';
                ctx.lineWidth = 3;
                ctx.strokeText(l.altText, 0, 0);
            }
            ctx.fillStyle = colors.majorColor || colors.textColor;
            ctx.fillText(l.altText, 0, 0);
            ctx.restore();
        }
        ctx.restore();
    }
}

function getFilteredCities(cities) {
    if (!cities || cities.length === 0) return [];
    const level = appState.citiesLevel || 'villages';
    if (level === 'all') return cities.slice(0, 45);

    const filtered = cities.filter(c => {
        if (!c) return false;
        const t = (c.type || '').toLowerCase();
        const pop = c.population || 0;
        const score = c.score || 0;

        if (level === 'major') {
            return t === 'city' || pop >= 30000 || score >= 4;
        }
        if (level === 'towns') {
            return t === 'city' || t === 'town' || pop >= 2500 || score >= 2;
        }
        // 'villages' : exclut les quartiers / micro-lieux-dits urbains
        return t !== 'suburb' && t !== 'quarter' && t !== 'neighbourhood' && t !== 'hamlet' && t !== 'isolated_dwelling';
    });

    const maxCount = level === 'major' ? 12 : (level === 'towns' ? 20 : 28);
    if (filtered.length === 0 && level !== 'villages') {
        return cities.slice(0, Math.min(8, maxCount));
    }
    return filtered.slice(0, maxCount);
}

function renderToponymyLayersOnCanvas(ctx, data, drawX, drawY, drawW, drawH, canvasW, colors, layout, clipBounds = null) {
    const occupiedBoxes = [];
    const clipX = clipBounds ? clipBounds.mapX : drawX;
    const clipY = clipBounds ? clipBounds.mapY : drawY;
    const clipW = clipBounds ? clipBounds.mapW : drawW;
    const clipH = clipBounds ? clipBounds.mapH : drawH;
    const customBounds = { minX: clipX + 4, minY: clipY + 4, maxX: clipX + clipW - 4, maxY: clipY + clipH - 4 };

    ctx.save();
    ctx.beginPath();
    ctx.rect(clipX, clipY, clipW, clipH);
    ctx.clip();

    if (appState.showPeaks && data.grid && data.peaks && data.peaks.length > 0) {
        const scaleX = drawW / Math.max(1, data.gridW - 1);
        const scaleY = drawH / Math.max(1, data.gridH - 1);
        drawMountainPeaksOnCanvas(ctx, data.peaks, drawX, drawY, scaleX, scaleY, canvasW, {
            peakColor: colors.peaksColor,
            textColor: colors.textColor,
            bg: colors.isTransparent ? 'transparent' : colors.bg
        }, clipW, clipH, occupiedBoxes, customBounds);
    }

    const filteredCities = getFilteredCities(data.cities);
    if (appState.showLabels && layout !== 'pure' && filteredCities.length > 0) {
        const cityScaleX = data.gridW ? (drawW / Math.max(1, data.gridW - 1)) : (drawW / 1000);
        const cityScaleY = data.gridH ? (drawH / Math.max(1, data.gridH - 1)) : (drawH / 1000);
        drawCitiesOnCanvas(ctx, filteredCities, drawX, drawY, cityScaleX, cityScaleY, canvasW, {
            textColor: colors.citiesColor || '#ffffff',
            bg: colors.isTransparent ? 'transparent' : colors.bg
        }, clipW, clipH, occupiedBoxes, customBounds);
    }

    ctx.restore();
}

function renderStudioNonReliefLayers(ctx, data, metrics, canvasW, canvasH, format, colors, font, layout, mapBg) {
    const { mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH } = metrics;
    const { drawX, drawY, drawW, drawH } = getCoverDrawRect(mapX, mapY, mapW, mapH, data, format);
    const mode = data.mode;
    const isRoads = mode === 'roads';
    const isRelief = mode === 'relief';
    const isMix = mode === 'mix';

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX, mapY, mapW, mapH);
    ctx.clip();

    if (mode === 'raster') {
        if (data.rasterCanvas) {
            ctx.drawImage(data.rasterCanvas, drawX, drawY, drawW, drawH);
        }
    } else {
        if (isRoads || (isMix && data.hasWater)) {
            renderWaterLayerOnCanvas(ctx, data, drawX, drawY, drawW, drawH, canvasW, format, colors);
        }

        const hasFullContours = (mode === 'vector') || (isMix && data.hasContours);
        const hasOptionalContours = (isRelief || (isMix && !data.hasContours && data.grid)) && appState.reliefShowContours;
        if (hasFullContours) {
            renderContoursLayerOnCanvas(ctx, data, drawX, drawY, drawW, drawH, canvasW, font, format, colors, { subtleReliefOverlay: false });
        } else if (hasOptionalContours) {
            ensureReliefContoursComputed();
            renderContoursLayerOnCanvas(ctx, data, drawX, drawY, drawW, drawH, canvasW, font, format, colors, { subtleReliefOverlay: true });
        }

        if (isRoads || (isMix && data.hasRoads)) {
            renderRoadsLayerOnCanvas(ctx, data, drawX, drawY, drawW, drawH, canvasW, format, colors, mapBg);
        }

        renderToponymyLayersOnCanvas(ctx, data, drawX, drawY, drawW, drawH, canvasW, colors, layout, { mapX, mapY, mapW, mapH });
    }

    ctx.restore();

    drawStudioPosterDecorations(ctx, data, mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH, canvasW, canvasH, layout, colors, format, { drawX, drawY, drawW, drawH });
}

function renderStudioPreview(exportResolution = null) {
    if (!appState.compiledData) return;

    const format = POSTER_FORMATS[appState.formatKey];
    const targetDim = exportResolution ? format[exportResolution] : null;

    let canvasW, canvasH;
    let targetCanvas;

    if (exportResolution) {
        canvasW = targetDim.width;
        canvasH = targetDim.height;
        targetCanvas = document.createElement('canvas');
        targetCanvas.width = canvasW;
        targetCanvas.height = canvasH;
    } else {
        targetCanvas = document.getElementById('studio-live-canvas');
        if (!targetCanvas) return;
        const ratio = format.ratio;
        canvasW = ratio >= 1 ? 1800 : Math.round(1800 * ratio);
        canvasH = ratio >= 1 ? Math.round(1800 / ratio) : 1800;
        targetCanvas.width = canvasW;
        targetCanvas.height = canvasH;
    }

    const ctx = targetCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const colors = appState.customColors;
    const font = appState.fontFamily;
    const layout = appState.layoutMode;
    const data = appState.compiledData;

    if (!colors.isTransparent && colors.bg !== 'transparent') {
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, canvasW, canvasH);
    } else {
        ctx.clearRect(0, 0, canvasW, canvasH);
    }

    const metrics = getPosterLayoutMetrics(canvasW, canvasH, layout);
    const { mapX, mapY, mapW, mapH } = metrics;
    const cover = getCoverDrawRect(mapX, mapY, mapW, mapH, data, format);

    const mapBg = colors.mapBg || colors.bg;
    const isMapTrans = colors.isMapTransparent || mapBg === 'transparent';
    if (isMapTrans) {
        ctx.clearRect(mapX, mapY, mapW, mapH);
    } else if (mapBg !== colors.bg || colors.isTransparent) {
        ctx.fillStyle = mapBg;
        ctx.fillRect(mapX, mapY, mapW, mapH);
    }

    const shouldRenderRelief = data.grid && (data.mode === 'relief' || (data.mode === 'mix' && data.hasRelief && appState.showReliefLayer !== false));
    if (shouldRenderRelief) {
        const renderer = getReliefRenderer();
        if (renderer) {
            if (renderer._lastElevationPayload !== data) {
                renderer.setElevationData(data);
            }
            const rotDeg = (data.bbox && data.bbox.rotationDeg) || 0;
            const effectiveAzimuth = (((appState.relief.azimuth || 315) - rotDeg) % 360 + 360) % 360;
            const effectiveAlphaMode = (isMapTrans && appState.relief.alphaMode === 0) ? 1 : appState.relief.alphaMode;
            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX, mapY, mapW, mapH);
            ctx.clip();
            renderer.renderToCanvas2D(ctx, cover.drawX, cover.drawY, cover.drawW, cover.drawH, {
                ...appState.relief,
                azimuth: effectiveAzimuth,
                alphaMode: effectiveAlphaMode,
                compositeOperation: appState.relief.blendMode || 'source-over',
                shadowSteps: exportResolution ? 96 : 56
            });
            ctx.restore();
        }
    }

    renderStudioNonReliefLayers(ctx, data, metrics, canvasW, canvasH, format, colors, font, layout, mapBg);

    if (exportResolution) {
        return targetCanvas;
    } else {
        adjustStudioCanvasFit();
    }
}

function drawStudioPosterDecorations(ctx, data, mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH, canvasW, canvasH, layout, colors, format, coverRect = null) {
    const gpxBBox = (data && data.bbox) || appState.currentBBox;
    if (appState.gpxTrack && appState.showGpxTrack && gpxBBox) {
        const gRect = coverRect || getCoverDrawRect(mapX, mapY, mapW, mapH, data, format);
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
        drawGpxTrackOnCanvas(ctx, gpxBBox, gRect.drawX, gRect.drawY, gRect.drawW, gRect.drawH, canvasW, format);
        ctx.restore();
    }

    if (layout === 'poster') {
        const themeMock = {
            textColor: colors.textColor,
            subtleLine: isColorDark(colors.bg) ? 'rgba(255, 255, 255, 0.22)' : 'rgba(0, 0, 0, 0.20)',
            bg: colors.isTransparent ? 'transparent' : colors.bg
        };
        drawPosterArtCartouche(ctx, mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH, canvasW, canvasH, themeMock);
    } else if (layout === 'poster-fullbleed') {
        const themeMock = {
            textColor: colors.textColor,
            subtleLine: isColorDark(colors.bg) ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.20)',
            bg: colors.isTransparent ? 'transparent' : colors.bg
        };
        drawPosterFullbleedCartouche(ctx, mapX, mapY, mapW, mapH, cartoucheH, canvasW, canvasH, themeMock);
    } else if (layout === 'minimal') {
        const themeMock = {
            textColor: colors.textColor,
            bg: colors.isTransparent ? 'transparent' : colors.bg
        };
        drawMinimalEditorialLayout(ctx, marginX, marginY, canvasW, canvasH, themeMock);
    }
}

async function refreshStudioPreviewForFont() {
    const renderToken = ++studioFontRenderToken;
    const fontFamily = appState.fontFamily;
    await Promise.all([
        document.fonts.load(`500 32px "${fontFamily}"`),
        document.fonts.load(`800 32px "${fontFamily}"`)
    ]);
    if (renderToken === studioFontRenderToken) {
        renderStudioPreview();
    }
}

function adjustStudioCanvasFit() {
    const stage = document.getElementById('studio-stage');
    const wrapper = document.getElementById('studio-canvas-wrapper');
    const canvas = document.getElementById('studio-live-canvas');
    if (!stage || !wrapper || !canvas) return;

    const stageW = stage.clientWidth - 48;
    const stageH = stage.clientHeight - 48;
    const canvasW = canvas.width;
    const canvasH = canvas.height;

    if (appState.studioZoom === 'fit') {
        const scale = Math.min(stageW / canvasW, stageH / canvasH);
        wrapper.style.transform = `scale(${scale})`;
        wrapper.style.transformOrigin = 'center center';
        canvas.style.display = 'block';
        const zLabel = document.getElementById('zoom-level-text');
        if (zLabel) zLabel.innerText = `${Math.round(scale * 100)}%`;
    } else if (appState.studioZoom === '100%') {
        wrapper.style.transform = `scale(1)`;
        const zLabel = document.getElementById('zoom-level-text');
        if (zLabel) zLabel.innerText = '100%';
    } else {
        const scale = typeof appState.studioZoom === 'number' ? appState.studioZoom : 1;
        wrapper.style.transform = `scale(${scale})`;
        const zLabel = document.getElementById('zoom-level-text');
        if (zLabel) zLabel.innerText = `${Math.round(scale * 100)}%`;
    }
}

async function exportFromStudio(type = 'png') {
    if (!appState.compiledData) {
        alert("Veuillez d'abord compiler les données de la carte.");
        return;
    }
    if (!appState.toponymyReady) {
        alert("Veuillez patienter jusqu'à la fin du chargement des villes et sommets avant d'exporter.");
        return;
    }

    const modal = document.getElementById('progress-modal');
    const stepTitle = document.getElementById('progress-step-title');
    const stepDetail = document.getElementById('progress-step-detail');
    const progressBar = document.getElementById('progress-bar-fill');
    const progressCount = document.getElementById('progress-count-label');

    modal.dataset.loaderMode = (appState.compiledData && appState.compiledData.mode) || appState.activeMode || 'vector';
    modal.classList.add('show');
    stepTitle.innerText = "Génération du fichier haute résolution...";
    stepDetail.innerText = "Exportation vectorielle et rendu en cours.";
    progressBar.style.width = '60%';
    progressCount.innerText = "60%";

    await new Promise(r => setTimeout(r, 60));

    const cleanTitle = (appState.titleText || 'skylense-studio')
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const format = POSTER_FORMATS[appState.formatKey];
    const dim = format[appState.resolutionKey];
    const canvasW = dim.width;
    const canvasH = dim.height;

    let marginX = 0, marginY = 0, cartoucheH = 0;
    let mapX = 0, mapY = 0, mapW = canvasW, mapH = canvasH;
    const layout = appState.layoutMode;

    if (layout === 'poster') {
        marginX = Math.round(canvasW * 0.045);
        marginY = Math.round(canvasH * 0.045);
        cartoucheH = computePosterCartoucheHeight(layout, canvasW, canvasH);
        mapX = marginX;
        mapY = marginY;
        mapW = canvasW - (marginX * 2);
        mapH = canvasH - (marginY * 2) - cartoucheH;
    } else if (layout === 'poster-fullbleed') {
        cartoucheH = computePosterCartoucheHeight(layout, canvasW, canvasH);
        mapX = 0;
        mapY = 0;
        mapW = canvasW;
        mapH = canvasH - cartoucheH;
    }

    try {
        if (type === 'svg') {
            const svgData = generatePureSVG(
                appState.compiledData,
                mapW, mapH, mapX, mapY, canvasW, canvasH,
                appState.customColors,
                appState.fontFamily
            );
            const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            downloadBlob(blob, `skylense-studio-${cleanTitle}.svg`);
        } else {
            let offscreenCanvas;
            const colors = appState.customColors;
            const data = appState.compiledData;
            const renderer = getReliefRenderer();
            const needsTiledWebGL2 = !!(renderer && data.grid && (
                data.mode === 'relief' ||
                (data.mode === 'mix' && data.hasRelief && appState.showReliefLayer !== false)
            ));

            if (data.mode === 'raster') {
                offscreenCanvas = document.createElement('canvas');
                offscreenCanvas.width = canvasW;
                offscreenCanvas.height = canvasH;
                const oCtx = offscreenCanvas.getContext('2d');
                oCtx.imageSmoothingEnabled = true;
                oCtx.imageSmoothingQuality = 'high';

                if (!colors.isTransparent && colors.bg !== 'transparent') {
                    oCtx.fillStyle = colors.bg;
                    oCtx.fillRect(0, 0, canvasW, canvasH);
                }
                const mapBg = colors.mapBg || colors.bg;
                if (!colors.isMapTransparent && mapBg !== 'transparent' && mapBg !== colors.bg) {
                    oCtx.fillStyle = mapBg;
                    oCtx.fillRect(mapX, mapY, mapW, mapH);
                }

                await renderRasterTilesEngine(oCtx, mapX, mapY, mapW, mapH, canvasW);
                drawStudioPosterDecorations(oCtx, data, mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH, canvasW, canvasH, layout, colors, format);
            } else if (needsTiledWebGL2) {
                // Export haute résolution tuilé GPU (contourne MAX_TEXTURE_SIZE / 4096px jusqu'à 50 Mpx, modes Relief & Mix)
                offscreenCanvas = document.createElement('canvas');
                offscreenCanvas.width = canvasW;
                offscreenCanvas.height = canvasH;
                const oCtx = offscreenCanvas.getContext('2d');
                oCtx.imageSmoothingEnabled = true;
                oCtx.imageSmoothingQuality = 'high';

                if (!colors.isTransparent && colors.bg !== 'transparent') {
                    oCtx.fillStyle = colors.bg;
                    oCtx.fillRect(0, 0, canvasW, canvasH);
                }
                const mapBg = colors.mapBg || colors.bg;
                const isMapTrans = colors.isMapTransparent || mapBg === 'transparent';
                if (isMapTrans) {
                    oCtx.clearRect(mapX, mapY, mapW, mapH);
                } else if (mapBg !== colors.bg || colors.isTransparent) {
                    oCtx.fillStyle = mapBg;
                    oCtx.fillRect(mapX, mapY, mapW, mapH);
                }

                if (renderer._lastElevationPayload !== data) {
                    renderer.setElevationData(data);
                }

                stepTitle.innerText = "Rendu GPU du Relief Ombré (Tuiles HD)...";
                const rotDeg = (data.bbox && data.bbox.rotationDeg) || 0;
                const effectiveAzimuth = (((appState.relief.azimuth || 315) - rotDeg) % 360 + 360) % 360;
                const effectiveAlphaMode = (isMapTrans && appState.relief.alphaMode === 0) ? 1 : appState.relief.alphaMode;
                const cover = getCoverDrawRect(mapX, mapY, mapW, mapH, data, format);

                oCtx.save();
                oCtx.beginPath();
                oCtx.rect(mapX, mapY, mapW, mapH);
                oCtx.clip();

                await renderer.renderTiledToCanvas2D(oCtx, cover.drawX, cover.drawY, cover.drawW, cover.drawH, {
                    ...appState.relief,
                    azimuth: effectiveAzimuth,
                    alphaMode: effectiveAlphaMode,
                    compositeOperation: appState.relief.blendMode || 'source-over',
                    exportShadowSteps: appState.resolutionKey === '50mp' ? 112 : 96
                }, (done, total) => {
                    const pct = 20 + Math.round((done / total) * 65);
                    progressBar.style.width = `${pct}%`;
                    progressCount.innerText = `Tuile GPU ${done}/${total} (${pct}%)`;
                    stepDetail.innerText = `Assemblage haute définition ${canvasW}×${canvasH} px sans perte...`;
                });

                oCtx.restore();

                const metrics = { mapX, mapY, mapW, mapH, marginX, marginY, cartoucheH };
                renderStudioNonReliefLayers(oCtx, data, metrics, canvasW, canvasH, format, colors, appState.fontFamily, layout, mapBg);
            } else {
                offscreenCanvas = renderStudioPreview(appState.resolutionKey);
            }

            stepTitle.innerText = "Encodage du fichier final...";
            progressBar.style.width = '90%';
            progressCount.innerText = "90%";
            await new Promise(r => setTimeout(r, 20));

            if (type === 'pdf') {
                const { jsPDF } = window.jspdf;
                const isLandscape = canvasW > canvasH;
                const pdf = new jsPDF({
                    orientation: isLandscape ? 'landscape' : 'portrait',
                    unit: 'mm',
                    format: appState.formatKey === 'square' ? [210, 210] : (appState.formatKey === 'panorama' ? [420, 180] : 'a4')
                });
                const pdfW = pdf.internal.pageSize.getWidth();
                const pdfH = pdf.internal.pageSize.getHeight();
                const usePngForPdf = !!colors.isTransparent;
                const imgData = usePngForPdf
                    ? offscreenCanvas.toDataURL('image/png')
                    : offscreenCanvas.toDataURL('image/jpeg', 0.96);
                pdf.addImage(imgData, usePngForPdf ? 'PNG' : 'JPEG', 0, 0, pdfW, pdfH);
                pdf.save(`skylense-studio-${cleanTitle}.pdf`);
            } else {
                // PNG Haute Définition
                await new Promise((resolve, reject) => {
                    offscreenCanvas.toBlob((blob) => {
                        if (blob) {
                            downloadBlob(blob, `skylense-studio-${cleanTitle}.png`);
                            resolve();
                        } else {
                            reject(new Error("Échec de l'encodage PNG haute résolution (taille mémoire dépassée sur ce navigateur)."));
                        }
                    }, 'image/png');
                });
            }
        }

        progressBar.style.width = '100%';
        progressCount.innerText = "Téléchargé !";
        setTimeout(() => modal.classList.remove('show'), 500);

    } catch (err) {
        console.error("Erreur d'exportation studio :", err);
        alert(`Erreur d'exportation : ${err.message}`);
        modal.classList.remove('show');
    }
}

function setupStudioEventListeners() {
    // 1. Bouton Retour Carte & Bascule Thème Studio
    const btnBack = document.getElementById('btn-studio-back');
    if (btnBack) btnBack.addEventListener('click', leaveStudioMode);

    const btnStudioTheme = document.getElementById('studio-btn-theme-toggle');
    if (btnStudioTheme) btnStudioTheme.addEventListener('click', toggleUiTheme);

    // 2. Palettes prédéfinies en 1 clic — adaptées spécifiquement à chaque mode (Topo, Routes, Relief, Mix, Alpha neutre)
    const presetPalettes = {
        gold: {
            name: "Noir & Or",
            bg: "#121315",
            water: "#1C232E",
            primary: "#D4AF37",
            secondary: "#7D6B43",
            text: "#DFC37E",
            relief: { shadow: "#07080A", highlight: "#D4B66A", plainLevel: 0.16, contrast: 1.25, gamma: 1.15, alphaMode: 0 },
            byMode: {
                roads: { bg: "#0E1014", water: "#182433", primary: "#E2BE57", secondary: "#6E5E3D", text: "#ECD184" },
                mix: { bg: "#101215", water: "#1A293B", primary: "#E5C362", secondary: "#917B47", text: "#ECD184", relief: { shadow: "#07080A", highlight: "#4A4130", plainLevel: 0.18, contrast: 1.22, gamma: 1.12, alphaMode: 0 } }
            }
        },
        'gold-white': {
            name: "Or & Blanc",
            bg: "#FAF8F5",
            water: "#DCE5ED",
            primary: "#9C6D05",
            secondary: "#C4A874",
            text: "#1C1917",
            relief: { shadow: "#684B19", highlight: "#FAF8F5", plainLevel: 0.86, contrast: 1.20, gamma: 0.85, alphaMode: 0 },
            byMode: {
                roads: { bg: "#FAF8F5", water: "#D2E0EC", primary: "#9C6D05", secondary: "#C8B899", text: "#1C1917" },
                mix: { bg: "#FAF8F5", water: "#CCE0EE", primary: "#946502", secondary: "#B39660", text: "#1C1917", relief: { shadow: "#8E7751", highlight: "#FAF8F5", plainLevel: 0.87, contrast: 1.16, gamma: 0.86, alphaMode: 0 } }
            }
        },
        'gold-navy': {
            name: "Or & Bleu Nuit",
            bg: "#0A1128",
            water: "#14244A",
            primary: "#EBC454",
            secondary: "#8E773A",
            text: "#F5D87F",
            relief: { shadow: "#050A18", highlight: "#EBC454", plainLevel: 0.18, contrast: 1.25, gamma: 1.15, alphaMode: 0 },
            byMode: {
                roads: { bg: "#091024", water: "#142857", primary: "#F0C95A", secondary: "#796838", text: "#F7DC88" },
                mix: { bg: "#091024", water: "#152C60", primary: "#F2CA58", secondary: "#9E8640", text: "#F7DC88", relief: { shadow: "#040814", highlight: "#354970", plainLevel: 0.20, contrast: 1.22, gamma: 1.12, alphaMode: 0 } }
            }
        },
        philadelphia: {
            name: "Philadelphie",
            bg: "#182232",
            water: "#263854",
            primary: "#FFFFFF",
            secondary: "#8FA3BF",
            text: "#FFFFFF",
            relief: { shadow: "#0E1520", highlight: "#D6E2F0", plainLevel: 0.22, contrast: 1.22, gamma: 1.10, alphaMode: 0 },
            byMode: {
                roads: { bg: "#152030", water: "#253D61", primary: "#F8FAFC", secondary: "#7D94B3", text: "#FFFFFF" },
                mix: { bg: "#162030", water: "#294670", primary: "#FFFFFF", secondary: "#9EB2CE", text: "#FFFFFF", relief: { shadow: "#0B111B", highlight: "#4E6585", plainLevel: 0.24, contrast: 1.20, gamma: 1.08, alphaMode: 0 } }
            }
        },
        slate: {
            name: "Ardoise",
            bg: "#1E2022",
            water: "#2D343D",
            primary: "#F1F5F9",
            secondary: "#848D99",
            text: "#F8FAFC",
            relief: { shadow: "#111315", highlight: "#E2E8F0", plainLevel: 0.22, contrast: 1.20, gamma: 1.08, alphaMode: 0 },
            byMode: {
                roads: { bg: "#1A1C1E", water: "#2A3440", primary: "#F3F4F6", secondary: "#707985", text: "#FFFFFF" },
                mix: { bg: "#1C1E20", water: "#2F3C4A", primary: "#F8FAFC", secondary: "#9BA4B0", text: "#F8FAFC", relief: { shadow: "#0E1012", highlight: "#525963", plainLevel: 0.22, contrast: 1.20, gamma: 1.08, alphaMode: 0 } }
            }
        },
        blueprint: {
            name: "Blueprint",
            bg: "#0F294A",
            water: "#1C477D",
            primary: "#FFFFFF",
            secondary: "#7FB0EB",
            text: "#FFFFFF",
            relief: { shadow: "#081930", highlight: "#98C4F7", plainLevel: 0.20, contrast: 1.22, gamma: 1.12, alphaMode: 0 },
            byMode: {
                roads: { bg: "#0D2645", water: "#1A4982", primary: "#FFFFFF", secondary: "#6C9FDB", text: "#FFFFFF" },
                mix: { bg: "#0E2747", water: "#1E518F", primary: "#FFFFFF", secondary: "#8BC0FA", text: "#FFFFFF", relief: { shadow: "#07162B", highlight: "#2E5B94", plainLevel: 0.22, contrast: 1.22, gamma: 1.10, alphaMode: 0 } }
            }
        },
        minimal: {
            name: "Minimal",
            bg: "#FFFFFF",
            water: "#E1E6EC",
            primary: "#262626",
            secondary: "#949494",
            text: "#1F1F1F",
            relief: { shadow: "#2B3038", highlight: "#FFFFFF", plainLevel: 0.88, contrast: 1.18, gamma: 0.85, alphaMode: 0 },
            byMode: {
                roads: { bg: "#FFFFFF", water: "#DCE3EC", primary: "#1E1E1E", secondary: "#A3A3A3", text: "#1E1E1E" },
                mix: { bg: "#FFFFFF", water: "#D4DFEC", primary: "#1F1F1F", secondary: "#737373", text: "#1F1F1F", relief: { shadow: "#8C9199", highlight: "#FFFFFF", plainLevel: 0.88, contrast: 1.15, gamma: 0.86, alphaMode: 0 } }
            }
        },
        sepia: {
            name: "Sépia",
            bg: "#F4EFE6",
            water: "#DAD0C1",
            primary: "#3E2F26",
            secondary: "#8A7662",
            text: "#2E221B",
            relief: { shadow: "#3E2F26", highlight: "#F7F3EA", plainLevel: 0.86, contrast: 1.18, gamma: 0.86, alphaMode: 0 },
            byMode: {
                roads: { bg: "#F4EFE6", water: "#D6CCBA", primary: "#3A2B22", secondary: "#9E8974", text: "#2E221B" },
                mix: { bg: "#F4EFE6", water: "#CFC3AF", primary: "#3A2B22", secondary: "#7A6754", text: "#2E221B", relief: { shadow: "#7F6C59", highlight: "#F7F3EA", plainLevel: 0.86, contrast: 1.15, gamma: 0.86, alphaMode: 0 } }
            }
        },
        emerald: {
            name: "Émeraude",
            bg: "#0F2922",
            water: "#1A4539",
            primary: "#ECFDF5",
            secondary: "#6FB3A0",
            text: "#D1FAE5",
            relief: { shadow: "#071713", highlight: "#8ED1BD", plainLevel: 0.20, contrast: 1.22, gamma: 1.12, alphaMode: 0 },
            byMode: {
                roads: { bg: "#0D261F", water: "#1A4C3E", primary: "#ECFDF5", secondary: "#5D9E8C", text: "#D1FAE5" },
                mix: { bg: "#0E2720", water: "#1C5445", primary: "#ECFDF5", secondary: "#84C4B2", text: "#D1FAE5", relief: { shadow: "#061410", highlight: "#2B5E4E", plainLevel: 0.22, contrast: 1.20, gamma: 1.10, alphaMode: 0 } }
            }
        },
        terracotta: {
            name: "Terracotta",
            bg: "#F7EFEA",
            water: "#E0CBC1",
            primary: "#8A2B0E",
            secondary: "#B87C66",
            text: "#6E220B",
            relief: { shadow: "#7A240B", highlight: "#FAF3EE", plainLevel: 0.85, contrast: 1.20, gamma: 0.86, alphaMode: 0 },
            byMode: {
                roads: { bg: "#F7EFEA", water: "#DEC6BB", primary: "#8A2B0E", secondary: "#C48E79", text: "#6E220B" },
                mix: { bg: "#F7EFEA", water: "#D9C0B5", primary: "#7D240A", secondary: "#A86E58", text: "#6E220B", relief: { shadow: "#A46955", highlight: "#FAF3EE", plainLevel: 0.86, contrast: 1.16, gamma: 0.86, alphaMode: 0 } }
            }
        },
        nordic: {
            name: "Nordique",
            bg: "#ECEFF4",
            water: "#CCD8E7",
            primary: "#242933",
            secondary: "#6B82A1",
            text: "#242933",
            relief: { shadow: "#242933", highlight: "#F2F5F9", plainLevel: 0.86, contrast: 1.18, gamma: 0.86, alphaMode: 0 },
            byMode: {
                roads: { bg: "#ECEFF4", water: "#C2D2E5", primary: "#1E242E", secondary: "#7D91AD", text: "#242933" },
                mix: { bg: "#ECEFF4", water: "#BCCCE0", primary: "#242933", secondary: "#5C718D", text: "#242933", relief: { shadow: "#6F7D91", highlight: "#F4F7FA", plainLevel: 0.86, contrast: 1.15, gamma: 0.86, alphaMode: 0 } }
            }
        },
        alpha: {
            name: "Alpha",
            bg: "transparent",
            water: "rgba(18, 18, 18, 0.22)",
            primary: "#111111",
            secondary: "#595959",
            text: "#111111",
            relief: { shadow: "#0A0A0A", highlight: "#FFFFFF", plainLevel: 0.50, contrast: 1.25, gamma: 1.00, alphaMode: 2 }
        }
    };

    function getAlphaNeutralPalette(tone) {
        if (tone === 'dark') {
            return {
                bg: "transparent",
                water: "rgba(255, 255, 255, 0.22)",
                primary: "#FFFFFF",
                secondary: "#A8A8A8",
                text: "#FFFFFF",
                relief: { shadow: "#000000", highlight: "#F5F5F5", plainLevel: 0.50, contrast: 1.28, gamma: 0.96, alphaMode: 1 }
            };
        }
        return {
            bg: "transparent",
            water: "rgba(18, 18, 18, 0.22)",
            primary: "#111111",
            secondary: "#595959",
            text: "#111111",
            relief: { shadow: "#0A0A0A", highlight: "#FFFFFF", plainLevel: 0.50, contrast: 1.25, gamma: 1.00, alphaMode: 2 }
        };
    }

    function resolvePaletteForMode(palKey, compiledData, alphaTone) {
        if (palKey === 'alpha') {
            return getAlphaNeutralPalette(alphaTone);
        }
        const pal = presetPalettes[palKey];
        if (!pal) return null;

        const rawMode = (compiledData && compiledData.mode) || appState.activeMode || 'vector';
        let modeBucket = rawMode;
        if (rawMode === 'mix') {
            modeBucket = (compiledData && compiledData.hasRelief)
                ? 'mix'
                : (compiledData && compiledData.hasRoads ? 'roads' : 'vector');
        }

        const ov = (pal.byMode && pal.byMode[modeBucket]) ? pal.byMode[modeBucket] : {};
        return {
            bg: ov.bg || pal.bg,
            water: ov.water || pal.water,
            primary: ov.primary || pal.primary,
            secondary: ov.secondary || pal.secondary,
            text: ov.text || pal.text,
            relief: ov.relief || pal.relief
        };
    }

    function applyResolvedPreset(palKey, triggerRender = true) {
        const resolved = resolvePaletteForMode(palKey, appState.compiledData, appState.alphaTone);
        if (!resolved) return;

        appState.activePaletteKey = palKey;
        const isTrans = resolved.bg === 'transparent';
        appState.customColors.bg = resolved.bg;
        appState.customColors.mapBg = resolved.bg;
        appState.customColors.isTransparent = isTrans;
        appState.customColors.isMapTransparent = isTrans;
        appState.customColors.majorColor = resolved.primary;
        appState.customColors.roadsMajorColor = resolved.primary;
        appState.customColors.minorColor = resolved.secondary;
        appState.customColors.roadsMinorColor = resolved.secondary;
        appState.customColors.water = resolved.water;
        appState.customColors.waterColor = resolved.water;
        appState.customColors.waterFillColor = resolved.water;
        appState.customColors.textColor = resolved.text;
        appState.customColors.citiesColor = resolved.text;
        appState.customColors.peaksColor = resolved.primary;

        if (resolved.relief) {
            appState.relief.shadowColor = resolved.relief.shadow;
            appState.relief.highlightColor = resolved.relief.highlight;
            appState.relief.plainLevel = resolved.relief.plainLevel;
            appState.relief.contrast = resolved.relief.contrast;
            appState.relief.gamma = resolved.relief.gamma;
            appState.relief.alphaMode = resolved.relief.alphaMode;
        }

        document.querySelectorAll('.palette-chip').forEach(c => {
            c.classList.toggle('active', c.dataset.palette === palKey);
        });

        if (triggerRender) {
            syncStudioInputsFromState();
            renderStudioPreview();
        }
    }

    appState.applyResolvedPreset = applyResolvedPreset;

    document.querySelectorAll('.palette-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            appState.paletteCustomModified = false;
            applyResolvedPreset(chip.dataset.palette, true);
        });
    });

    // Mode Alpha : choix du fond d'aperçu Clair (encre sombre) ou Sombre (encre blanche), sans bleu
    document.querySelectorAll('#alpha-tone-bar [data-alpha-tone]').forEach(btn => {
        btn.addEventListener('click', () => {
            const tone = btn.dataset.alphaTone === 'dark' ? 'dark' : 'light';
            appState.alphaTone = tone;
            const alphaPal = getAlphaNeutralPalette(tone);
            const wasFullTrans = appState.customColors.isTransparent;
            const wasMapTrans = appState.customColors.isMapTransparent;

            appState.customColors.majorColor = alphaPal.primary;
            appState.customColors.roadsMajorColor = alphaPal.primary;
            appState.customColors.minorColor = alphaPal.secondary;
            appState.customColors.roadsMinorColor = alphaPal.secondary;
            appState.customColors.water = alphaPal.water;
            appState.customColors.waterColor = alphaPal.water;
            appState.customColors.waterFillColor = alphaPal.water;
            appState.customColors.textColor = alphaPal.text;
            appState.customColors.citiesColor = alphaPal.text;
            appState.customColors.peaksColor = alphaPal.primary;
            appState.relief.shadowColor = alphaPal.relief.shadow;
            appState.relief.highlightColor = alphaPal.relief.highlight;
            appState.relief.plainLevel = alphaPal.relief.plainLevel;
            appState.relief.contrast = alphaPal.relief.contrast;
            appState.relief.gamma = alphaPal.relief.gamma;
            appState.relief.alphaMode = alphaPal.relief.alphaMode;
            if (!wasFullTrans && !wasMapTrans) {
                appState.customColors.bg = 'transparent';
                appState.customColors.mapBg = 'transparent';
                appState.customColors.isTransparent = true;
                appState.customColors.isMapTransparent = true;
            }

            syncStudioInputsFromState();
            updateAlphaStageAppearance();
            renderStudioPreview();
        });
    });

    // Application d'une couleur au modèle d'état avec support des fonds liés
    function applyStudioColor(key, val) {
        appState.paletteCustomModified = true;
        appState.customColors[key] = val;
        if (key === 'bg') {
            appState.customColors.isTransparent = false;
            const cBg = document.getElementById('color-bg');
            const hBg = document.getElementById('hex-bg');
            if (cBg && cBg.value !== val) cBg.value = val;
            if (hBg && hBg.value !== val.toUpperCase()) hBg.value = val.toUpperCase();
            if (appState.customColors.linkBgs) {
                appState.customColors.mapBg = val;
                const cMap = document.getElementById('color-map-bg');
                const hMap = document.getElementById('hex-map-bg');
                if (cMap) cMap.value = val;
                if (hMap) hMap.value = val.toUpperCase();
            }
        } else if (key === 'mapBg') {
            appState.customColors.isMapTransparent = false;
            const cMap = document.getElementById('color-map-bg');
            const hMap = document.getElementById('hex-map-bg');
            if (cMap && cMap.value !== val) cMap.value = val;
            if (hMap && hMap.value !== val.toUpperCase()) hMap.value = val.toUpperCase();
            if (appState.customColors.linkBgs) {
                appState.customColors.bg = val;
                const cBg = document.getElementById('color-bg');
                const hBg = document.getElementById('hex-bg');
                if (cBg) cBg.value = val;
                if (hBg) hBg.value = val.toUpperCase();
            }
        } else if (key === 'water') {
            appState.customColors.water = val;
            appState.customColors.waterFillColor = val;
            appState.customColors.waterColor = val;
            const cWat = document.getElementById('color-water');
            const hWat = document.getElementById('hex-water');
            if (cWat && cWat.value !== val) cWat.value = val.startsWith('#') ? val : '#161B22';
            if (hWat && hWat.value !== val) hWat.value = val;
            const cWb = document.getElementById('color-roads-waterbody');
            const hWb = document.getElementById('hex-roads-waterbody');
            if (cWb) cWb.value = val.startsWith('#') ? val : '#161B22';
            if (hWb) hWb.value = val;
            const cW = document.getElementById('color-roads-water');
            const hW = document.getElementById('hex-roads-water');
            if (cW) cW.value = val.startsWith('#') ? val : '#161B22';
            if (hW) hW.value = val;
        } else if (key === 'waterFillColor' || key === 'waterColor') {
            appState.customColors.water = val;
            appState.customColors.waterFillColor = val;
            appState.customColors.waterColor = val;
            const cWat = document.getElementById('color-water');
            const hWat = document.getElementById('hex-water');
            if (cWat && cWat.value !== val) cWat.value = val.startsWith('#') ? val : '#161B22';
            if (hWat && hWat.value !== val) hWat.value = val;
        } else if (key === 'majorColor' || key === 'roadsMajorColor') {
            appState.customColors.majorColor = val;
            appState.customColors.roadsMajorColor = val;
            const cMaj = document.getElementById('color-major');
            const hMaj = document.getElementById('hex-major');
            if (cMaj && cMaj.value !== val) cMaj.value = val;
            if (hMaj && hMaj.value !== val.toUpperCase()) hMaj.value = val.toUpperCase();
            const cRm = document.getElementById('color-roads-major');
            const hRm = document.getElementById('hex-roads-major');
            if (cRm && cRm.value !== val) cRm.value = val;
            if (hRm && hRm.value !== val.toUpperCase()) hRm.value = val.toUpperCase();
        } else if (key === 'minorColor' || key === 'roadsMinorColor') {
            appState.customColors.minorColor = val;
            appState.customColors.roadsMinorColor = val;
            const cMin = document.getElementById('color-minor');
            const hMin = document.getElementById('hex-minor');
            if (cMin && cMin.value !== val) cMin.value = val;
            if (hMin && hMin.value !== val.toUpperCase()) hMin.value = val.toUpperCase();
            const cRmin = document.getElementById('color-roads-minor');
            const hRmin = document.getElementById('hex-roads-minor');
            if (cRmin && cRmin.value !== val) cRmin.value = val;
            if (hRmin && hRmin.value !== val.toUpperCase()) hRmin.value = val.toUpperCase();
        } else if (key === 'reliefShadowColor') {
            appState.relief.shadowColor = val;
        } else if (key === 'reliefHighlightColor') {
            appState.relief.highlightColor = val;
        }
        renderStudioPreview();
    }

    // 3. Sélecteurs de couleur ultra-réactifs sans saccade ni lag (validation sur change / OK)
    function bindColorInput(colorId, hexId, key) {
        const cIn = document.getElementById(colorId);
        const hIn = document.getElementById(hexId);
        if (!cIn || !hIn) return;

        // Pendant le glissement dans le nuancier : mise à jour instantanée du texte HEX (0ms lag, aucun recalcul lourd)
        cIn.addEventListener('input', (e) => {
            const val = e.target.value;
            hIn.value = val.toUpperCase();
        });

        // Dès que l'utilisateur valide / relâche / clique OK / ferme le picker : validation et rendu du canvas
        cIn.addEventListener('change', (e) => {
            const val = e.target.value;
            hIn.value = val.toUpperCase();
            applyStudioColor(key, val);
        });

        // Champ texte HEX : mise à jour visuelle du sélecteur sans lag
        hIn.addEventListener('input', (e) => {
            let val = e.target.value.trim();
            if (!val.startsWith('#')) val = '#' + val;
            if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                cIn.value = val;
            }
        });

        // Champ texte HEX : validation sur Entrée ou perte de focus
        hIn.addEventListener('change', (e) => {
            let val = e.target.value.trim();
            if (!val.startsWith('#')) val = '#' + val;
            if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                cIn.value = val;
                applyStudioColor(key, val);
            }
        });
    }

    bindColorInput('color-bg', 'hex-bg', 'bg');
    bindColorInput('color-map-bg', 'hex-map-bg', 'mapBg');
    bindColorInput('color-water', 'hex-water', 'water');
    bindColorInput('color-major', 'hex-major', 'majorColor');
    bindColorInput('color-minor', 'hex-minor', 'minorColor');
    bindColorInput('color-roads-water', 'hex-roads-water', 'waterColor');
    bindColorInput('color-roads-waterbody', 'hex-roads-waterbody', 'waterFillColor');
    bindColorInput('color-roads-major', 'hex-roads-major', 'roadsMajorColor');
    bindColorInput('color-roads-minor', 'hex-roads-minor', 'roadsMinorColor');
    bindColorInput('color-cities', 'hex-cities', 'citiesColor');
    bindColorInput('color-peaks', 'hex-peaks', 'peaksColor');
    bindColorInput('color-text', 'hex-text', 'textColor');
    bindColorInput('color-relief-shadow', 'hex-relief-shadow', 'reliefShadowColor');
    bindColorInput('color-relief-highlight', 'hex-relief-highlight', 'reliefHighlightColor');

    // Mise à jour temps réel à 60fps pendant le glissement des color pickers Relief
    const cRelSh = document.getElementById('color-relief-shadow');
    const cRelHi = document.getElementById('color-relief-highlight');
    if (cRelSh) {
        cRelSh.addEventListener('input', (e) => {
            appState.paletteCustomModified = true;
            appState.relief.shadowColor = e.target.value;
            scheduleStudioPreviewRender();
        });
    }
    if (cRelHi) {
        cRelHi.addEventListener('input', (e) => {
            appState.paletteCustomModified = true;
            appState.relief.highlightColor = e.target.value;
            scheduleStudioPreviewRender();
        });
    }

    // Bouton de liaison des fonds
    const btnToggleLink = document.getElementById('btn-toggle-link-bgs');
    if (btnToggleLink) {
        btnToggleLink.addEventListener('click', () => {
            appState.customColors.linkBgs = !appState.customColors.linkBgs;
            if (appState.customColors.linkBgs) {
                appState.customColors.mapBg = appState.customColors.bg;
                appState.customColors.isMapTransparent = appState.customColors.isTransparent;
            }
            syncStudioInputsFromState();
            renderStudioPreview();
        });
    }

    // Case à cocher fond affiche transparent
    const checkBgTrans = document.getElementById('check-bg-transparent');
    if (checkBgTrans) {
        checkBgTrans.addEventListener('change', (e) => {
            appState.paletteCustomModified = true;
            appState.customColors.isTransparent = e.target.checked;
            if (appState.customColors.linkBgs) {
                appState.customColors.isMapTransparent = e.target.checked;
                const checkMap = document.getElementById('check-map-bg-transparent');
                if (checkMap) checkMap.checked = e.target.checked;
                const hasReliefData = appState.compiledData && (appState.compiledData.mode === 'relief' || (appState.compiledData.mode === 'mix' && appState.compiledData.hasRelief));
                if (hasReliefData) {
                    appState.relief.alphaMode = e.target.checked ? (appState.alphaTone === 'dark' ? 1 : 2) : 0;
                    syncReliefInputsFromState();
                }
            }
            updateAlphaStageAppearance();
            renderStudioPreview();
        });
    }

    // Case à cocher fond carte transparent
    const checkMapTrans = document.getElementById('check-map-bg-transparent');
    if (checkMapTrans) {
        checkMapTrans.addEventListener('change', (e) => {
            appState.paletteCustomModified = true;
            appState.customColors.isMapTransparent = e.target.checked;
            if (appState.customColors.linkBgs) {
                appState.customColors.isTransparent = e.target.checked;
                const checkBg = document.getElementById('check-bg-transparent');
                if (checkBg) checkBg.checked = e.target.checked;
            }
            const hasReliefData = appState.compiledData && (appState.compiledData.mode === 'relief' || (appState.compiledData.mode === 'mix' && appState.compiledData.hasRelief));
            if (hasReliefData) {
                appState.relief.alphaMode = e.target.checked ? (appState.alphaTone === 'dark' ? 1 : 2) : 0;
                syncReliefInputsFromState();
            }
            updateAlphaStageAppearance();
            renderStudioPreview();
        });
    }

    // Épaisseurs de trait Topo
    const strokeMaj = document.getElementById('input-stroke-major');
    const strokeMin = document.getElementById('input-stroke-minor');
    if (strokeMaj) {
        strokeMaj.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            appState.customColors.majorWidth = v;
            document.getElementById('label-stroke-major').innerText = `${v}px`;
            renderStudioPreview();
        });
    }
    if (strokeMin) {
        strokeMin.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            appState.customColors.minorWidth = v;
            document.getElementById('label-stroke-minor').innerText = `${v}px`;
            renderStudioPreview();
        });
    }

    // Épaisseurs de trait Routes & Fleuves
    const strokeWater = document.getElementById('input-stroke-water');
    const labelWater = document.getElementById('label-stroke-water');
    if (strokeWater && labelWater) {
        strokeWater.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            appState.customColors.waterWidth = v;
            labelWater.innerText = `${v}px`;
            renderStudioPreview();
        });
    }

    const strokeRoadsMaj = document.getElementById('input-stroke-roads-major');
    const labelRoadsMaj = document.getElementById('label-stroke-roads-major');
    if (strokeRoadsMaj && labelRoadsMaj) {
        strokeRoadsMaj.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            appState.customColors.roadsMajorWidth = v;
            labelRoadsMaj.innerText = `${v}px`;
            renderStudioPreview();
        });
    }

    const strokeRoadsMin = document.getElementById('input-stroke-roads-minor');
    const labelRoadsMin = document.getElementById('label-stroke-roads-minor');
    if (strokeRoadsMin && labelRoadsMin) {
        strokeRoadsMin.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            appState.customColors.roadsMinorWidth = v;
            labelRoadsMin.innerText = `${v}px`;
            renderStudioPreview();
        });
    }

    // Typographie & textes studio
    const studioFont = document.getElementById('studio-select-font');
    if (studioFont) {
        studioFont.addEventListener('change', (e) => {
            appState.fontFamily = e.target.value;
            const mapFont = document.getElementById('select-font');
            if (mapFont) mapFont.value = e.target.value;
            refreshStudioPreviewForFont();
        });
    }

    const studioTitle = document.getElementById('studio-input-title');
    if (studioTitle) {
        studioTitle.addEventListener('input', (e) => {
            appState.titleText = e.target.value;
            const mapTitle = document.getElementById('input-title');
            if (mapTitle) mapTitle.value = e.target.value;
            renderStudioPreview();
        });
    }

    const studioSub = document.getElementById('studio-input-subtitle');
    if (studioSub) {
        studioSub.addEventListener('input', (e) => {
            appState.subtitleText = e.target.value;
            const mapSub = document.getElementById('input-subtitle');
            if (mapSub) mapSub.value = e.target.value;
            renderStudioPreview();
        });
    }

    const btnStudioGps = document.getElementById('studio-btn-gps-auto');
    if (btnStudioGps) {
        btnStudioGps.addEventListener('click', () => {
            if (appState.currentCenter) {
                const latStr = `${appState.currentCenter.lat.toFixed(3)}° N`;
                const lngStr = `${appState.currentCenter.lng.toFixed(3)}° E`;
                const newSub = `${latStr}, ${lngStr} — FRANCE`;
                if (studioSub) studioSub.value = newSub;
                appState.subtitleText = newSub;
                renderStudioPreview();
            }
        });
    }

    // Disposition studio (poster / minimal / pure)
    document.querySelectorAll('[data-studio-layout]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-studio-layout]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            appState.layoutMode = btn.dataset.studioLayout;
            renderStudioPreview();
        });
    });

    // Calques studio
    const mapToggle = (id, key) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', (e) => {
                appState[key] = e.target.checked;
                renderStudioPreview();
            });
        }
    };
    // Calques studio Topo
    mapToggle('studio-toggle-major', 'showMajorContours');
    mapToggle('studio-toggle-minor', 'showContours');
    mapToggle('studio-toggle-contour-labels', 'showContourLabels');
    mapToggle('studio-toggle-peaks', 'showPeaks');
    mapToggle('studio-toggle-mix-relief', 'showReliefLayer');

    // Calques studio Routes & Fleuves
    mapToggle('studio-toggle-waterways', 'showWaterways');
    mapToggle('studio-toggle-waterbodies', 'showWaterBodies');
    mapToggle('studio-toggle-motorways', 'showMotorways');
    mapToggle('studio-toggle-roads-major', 'showRoadsMajor');
    mapToggle('studio-toggle-roads-minor', 'showRoadsMinor');

    // Calques communs
    const tCities = document.getElementById('studio-toggle-cities');
    if (tCities) {
        tCities.addEventListener('change', (e) => {
            appState.showLabels = e.target.checked;
            const rCitiesLevel = document.getElementById('row-cities-level');
            if (rCitiesLevel) rCitiesLevel.style.display = e.target.checked ? 'block' : 'none';
            renderStudioPreview();
        });
    }
    const selCitiesLevel = document.getElementById('studio-select-cities-level');
    if (selCitiesLevel) {
        selCitiesLevel.addEventListener('change', (e) => {
            appState.citiesLevel = e.target.value || 'villages';
            renderStudioPreview();
        });
    }
    mapToggle('studio-toggle-scale', 'showScaleNorth');

    // Calques & Paramètres Temps Réel Relief Ombré GPU
    const bindReliefSlider = (inId, lblId, key, fmt) => {
        const el = document.getElementById(inId);
        const lb = document.getElementById(lblId);
        if (!el) return;
        el.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            appState.relief[key] = val;
            if (lb) lb.innerText = fmt(val);
            if (key === 'azimuth') updateReliefCompassUI(val);
            scheduleStudioPreviewRender();
        });
    };

    bindReliefSlider('input-relief-plain', 'label-relief-plain', 'plainLevel', v => `${Math.round(v * 100)}%`);
    bindReliefSlider('input-relief-contrast', 'label-relief-contrast', 'contrast', v => v.toFixed(2));
    bindReliefSlider('input-relief-gamma', 'label-relief-gamma', 'gamma', v => v.toFixed(2));
    bindReliefSlider('input-studio-relief-z', 'label-studio-relief-z', 'zFactor', v => `${v.toFixed(1)}×`);
    bindReliefSlider('input-studio-relief-azimuth', 'label-studio-relief-azimuth', 'azimuth', formatAzimuthLabel);
    bindReliefSlider('input-studio-relief-elevation', 'label-studio-relief-elevation', 'elevation', v => `${Math.round(v)}°`);
    bindReliefSlider('input-studio-relief-softness', 'label-studio-relief-softness', 'shadowSoftness', v => `${Math.round(v * 100)}%`);
    bindReliefSlider('input-studio-relief-ao', 'label-studio-relief-ao', 'aoStrength', v => `${Math.round(v * 100)}%`);
    bindReliefSlider('input-studio-relief-smooth', 'label-studio-relief-smooth', 'smooth', v => `${Math.round(v * 100)}%`);
    bindReliefSlider('input-studio-relief-hypso', 'label-studio-relief-hypso', 'hypsoTint', v => `${Math.round(v * 100)}%`);

    const selReliefColorMode = document.getElementById('select-relief-color-mode');
    if (selReliefColorMode) {
        selReliefColorMode.addEventListener('change', (e) => {
            appState.paletteCustomModified = true;
            appState.relief.alphaMode = parseInt(e.target.value, 10) || 0;
            updateAlphaStageAppearance();
            renderStudioPreview();
        });
    }

    const selReliefBlendMode = document.getElementById('select-relief-blend-mode');
    if (selReliefBlendMode) {
        selReliefBlendMode.addEventListener('change', (e) => {
            appState.relief.blendMode = e.target.value || 'source-over';
            renderStudioPreview();
        });
    }

    const tReliefShadows = document.getElementById('studio-toggle-relief-shadows');
    if (tReliefShadows) {
        tReliefShadows.addEventListener('change', (e) => {
            appState.relief.enableShadows = e.target.checked;
            const rowSoft = document.getElementById('row-relief-softness');
            if (rowSoft) rowSoft.style.opacity = e.target.checked ? '1' : '0.45';
            renderStudioPreview();
        });
    }

    const tReliefContours = document.getElementById('studio-toggle-relief-contours');
    if (tReliefContours) {
        tReliefContours.addEventListener('change', (e) => {
            appState.reliefShowContours = e.target.checked;
            const topoColors = document.getElementById('studio-colors-topo');
            const data = appState.compiledData;
            if (topoColors && data) {
                topoColors.style.display = (data.hasContours || appState.reliefShowContours) ? 'block' : 'none';
            }
            renderStudioPreview();
        });
    }

    // Boussole solaire interactive (clic & glisser pour orienter l'azimut 0-360°)
    const compassEl = document.getElementById('studio-relief-compass');
    if (compassEl) {
        let draggingCompass = false;
        const updateAzimuthFromPointer = (ev) => {
            const rect = compassEl.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.5;
            const cy = rect.top + rect.height * 0.5;
            const dx = ev.clientX - cx;
            const dy = ev.clientY - cy;
            const deg = Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI) + 360) % 360);
            appState.relief.azimuth = deg;
            const azSlider = document.getElementById('input-studio-relief-azimuth');
            const azLabel = document.getElementById('label-studio-relief-azimuth');
            if (azSlider) azSlider.value = deg;
            if (azLabel) azLabel.innerText = formatAzimuthLabel(deg);
            updateReliefCompassUI(deg);
            scheduleStudioPreviewRender();
        };

        compassEl.addEventListener('pointerdown', (e) => {
            draggingCompass = true;
            compassEl.setPointerCapture(e.pointerId);
            updateAzimuthFromPointer(e);
        });
        compassEl.addEventListener('pointermove', (e) => {
            if (draggingCompass) updateAzimuthFromPointer(e);
        });
        const stopCompassDrag = () => { draggingCompass = false; };
        compassEl.addEventListener('pointerup', stopCompassDrag);
        compassEl.addEventListener('pointercancel', stopCompassDrag);
    }

    // Sélecteur de fréquence des courbes maîtresses dans le Studio
    const studioFreqSelect = document.getElementById('studio-select-major-frequency');
    const studioFreqBadge = document.getElementById('studio-major-freq-badge');
    if (studioFreqSelect) {
        studioFreqSelect.addEventListener('change', (e) => {
            const val = parseInt(e.target.value, 10);
            appState.majorMultiplier = isNaN(val) ? 4 : val;
            if (studioFreqBadge) {
                studioFreqBadge.innerText = (val === 0 || val === '0') ? "Fines" : (val === 1 || val === '1' ? "Gras" : `×${val}`);
            }
            const mapFreq = document.getElementById('select-major-frequency');
            if (mapFreq) mapFreq.value = String(appState.majorMultiplier);
            const mapBadge = document.getElementById('major-frequency-label');
            if (mapBadge) {
                mapBadge.innerText = (val === 0 || val === '0') ? "Toutes fines" : (val === 1 || val === '1' ? "Toutes" : `×${val}`);
            }
            renderStudioPreview();
        });
    }

    // Résolution studio
    document.querySelectorAll('[data-studio-res]').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('[data-studio-res]').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            appState.resolutionKey = card.dataset.studioRes;
        });
    });

    // Zoom controls
    const btnFit = document.getElementById('btn-zoom-fit');
    const btn100 = document.getElementById('btn-zoom-100');
    const btnIn = document.getElementById('btn-zoom-in');
    const btnOut = document.getElementById('btn-zoom-out');

    if (btnFit) {
        btnFit.addEventListener('click', () => {
            appState.studioZoom = 'fit';
            btnFit.classList.add('active');
            btn100.classList.remove('active');
            adjustStudioCanvasFit();
        });
    }
    if (btn100) {
        btn100.addEventListener('click', () => {
            appState.studioZoom = '100%';
            btn100.classList.add('active');
            btnFit.classList.remove('active');
            adjustStudioCanvasFit();
        });
    }
    if (btnIn) {
        btnIn.addEventListener('click', () => {
            let cur = typeof appState.studioZoom === 'number' ? appState.studioZoom : 0.5;
            appState.studioZoom = Math.min(2.5, cur * 1.25);
            btnFit.classList.remove('active');
            btn100.classList.remove('active');
            adjustStudioCanvasFit();
        });
    }
    if (btnOut) {
        btnOut.addEventListener('click', () => {
            let cur = typeof appState.studioZoom === 'number' ? appState.studioZoom : 0.5;
            appState.studioZoom = Math.max(0.15, cur * 0.8);
            btnFit.classList.remove('active');
            btn100.classList.remove('active');
            adjustStudioCanvasFit();
        });
    }

    // Export buttons
    const bindExport = (id, type) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => exportFromStudio(type));
    };

    bindExport('studio-export-png-btn', 'png');
    bindExport('btn-final-export-png', 'png');
    bindExport('studio-export-svg-btn', 'svg');
    bindExport('btn-final-export-svg', 'svg');
    bindExport('studio-export-pdf-btn', 'pdf');
    bindExport('btn-final-export-pdf', 'pdf');

    window.addEventListener('resize', () => {
        if (document.getElementById('view-studio').style.display !== 'none') {
            adjustStudioCanvasFit();
        }
    });
}

/**
 * ------------------------------------------------------------------------------
 * 15. INITIALISATION AU CHARGEMENT DE LA PAGE
 * ------------------------------------------------------------------------------
 */
window.addEventListener('DOMContentLoaded', () => {
    initUiTheme();
    initMap();
    setupEventListeners();
    setupStudioEventListeners();
    setupGpxDropAndControls();

    const requestedPlace = new URLSearchParams(window.location.search).get('ville');
    if (requestedPlace) {
        const searchInput = document.getElementById('input-search');
        if (searchInput) searchInput.value = requestedPlace;
        window.setTimeout(() => searchLocation(requestedPlace), 250);
    }
});

/**
 * ------------------------------------------------------------------------------
 * 16. MODULE IMPORT & RENDU GPX / STRAVA
 * ------------------------------------------------------------------------------
 */
function gpxLngToNormX(lng) {
    return (lng + 180) / 360;
}

function gpxLatToNormY(lat) {
    const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
    const rad = clamped * Math.PI / 180;
    return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2;
}

function projectGpxPoint(lat, lon, bbox) {
    return projectLatLngToPosterNorm(lat, lon, bbox);
}

function parseGpxContent(xmlText, fileName = 'Parcours Strava') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
        throw new Error('Fichier GPX invalide ou corrompu.');
    }

    const segments = [];
    const trkSegs = doc.querySelectorAll('trkseg');
    trkSegs.forEach(seg => {
        const pts = [];
        seg.querySelectorAll('trkpt').forEach(pt => {
            const lat = parseFloat(pt.getAttribute('lat'));
            const lon = parseFloat(pt.getAttribute('lon'));
            if (!isNaN(lat) && !isNaN(lon)) {
                const eleNode = pt.querySelector('ele');
                const ele = eleNode ? parseFloat(eleNode.textContent) : null;
                pts.push({ lat, lon, ele: isNaN(ele) ? null : ele });
            }
        });
        if (pts.length >= 2) segments.push(pts);
    });

    if (segments.length === 0) {
        doc.querySelectorAll('rte').forEach(rte => {
            const pts = [];
            rte.querySelectorAll('rtept').forEach(pt => {
                const lat = parseFloat(pt.getAttribute('lat'));
                const lon = parseFloat(pt.getAttribute('lon'));
                if (!isNaN(lat) && !isNaN(lon)) {
                    const eleNode = pt.querySelector('ele');
                    const ele = eleNode ? parseFloat(eleNode.textContent) : null;
                    pts.push({ lat, lon, ele: isNaN(ele) ? null : ele });
                }
            });
            if (pts.length >= 2) segments.push(pts);
        });
    }

    if (segments.length === 0) {
        throw new Error('Aucun tracé GPS (<trkpt> ou <rtept>) trouvé dans ce fichier GPX.');
    }

    let north = -90, south = 90, east = -180, west = 180;
    let totalMeters = 0;
    let elevationGainM = 0;
    let totalPoints = 0;

    for (const seg of segments) {
        let lastEle = null;
        for (let i = 0; i < seg.length; i++) {
            const p = seg[i];
            totalPoints++;
            if (p.lat > north) north = p.lat;
            if (p.lat < south) south = p.lat;
            if (p.lon > east) east = p.lon;
            if (p.lon < west) west = p.lon;

            if (i > 0) {
                totalMeters += haversineDistanceMeters(seg[i - 1].lat, seg[i - 1].lon, p.lat, p.lon);
            }
            if (p.ele !== null) {
                if (lastEle === null) {
                    lastEle = p.ele;
                } else {
                    const diff = p.ele - lastEle;
                    if (diff >= 3) {
                        elevationGainM += diff;
                        lastEle = p.ele;
                    } else if (diff <= -3) {
                        lastEle = p.ele;
                    }
                }
            }
        }
    }

    // Allégement doux si trace très dense (> 6000 pts) tout en gardant la géométrie fidèle
    const maxTotalPts = 6000;
    const stride = totalPoints > maxTotalPts ? Math.ceil(totalPoints / maxTotalPts) : 1;
    const renderSegments = stride === 1 ? segments : segments.map(seg => {
        const out = [];
        for (let i = 0; i < seg.length; i++) {
            if (i === 0 || i === seg.length - 1 || i % stride === 0) {
                out.push(seg[i]);
            }
        }
        return out;
    });

    const nameEl = doc.querySelector('trk > name') || doc.querySelector('metadata > name') || doc.querySelector('rte > name');
    const fallbackName = fileName.replace(/\.gpx$/i, '').trim() || 'PARCOURS STRAVA';
    const trackName = (nameEl && nameEl.textContent.trim()) ? nameEl.textContent.trim() : fallbackName;

    return {
        name: trackName,
        segments: renderSegments,
        bounds: { north, south, east, west },
        distanceKm: totalMeters / 1000,
        elevationGainM: Math.round(elevationGainM),
        pointCount: totalPoints
    };
}

function renderGpxOnLeafletMap() {
    if (!appState.map) return;
    if (appState.gpxMapLayer) {
        appState.map.removeLayer(appState.gpxMapLayer);
        appState.gpxMapLayer = null;
    }
    if (!appState.gpxTrack) return;

    const group = L.featureGroup();
    const color = appState.gpxColor || '#FC4C02';

    for (const seg of appState.gpxTrack.segments) {
        const latlngs = seg.map(p => [p.lat, p.lon]);
        L.polyline(latlngs, { color: '#000000', weight: 6, opacity: 0.45, lineCap: 'round', lineJoin: 'round' }).addTo(group);
        L.polyline(latlngs, { color, weight: 3.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(group);
    }

    const firstSeg = appState.gpxTrack.segments[0];
    const lastSeg = appState.gpxTrack.segments[appState.gpxTrack.segments.length - 1];
    if (firstSeg && firstSeg.length > 0) {
        const start = firstSeg[0];
        L.circleMarker([start.lat, start.lon], { radius: 6, color: '#ffffff', weight: 2, fillColor: '#22c55e', fillOpacity: 1 }).addTo(group);
    }
    if (lastSeg && lastSeg.length > 0) {
        const end = lastSeg[lastSeg.length - 1];
        L.circleMarker([end.lat, end.lon], { radius: 6, color: '#ffffff', weight: 2, fillColor: color, fillOpacity: 1 }).addTo(group);
    }

    group.addTo(appState.map);
    appState.gpxMapLayer = group;
}

function fitMapToGpxTrack() {
    if (!appState.map || !appState.gpxTrack) return;
    const b = appState.gpxTrack.bounds;
    const bounds = L.latLngBounds([b.south, b.west], [b.north, b.east]);
    const mapElem = document.getElementById('map');
    const frameElem = document.getElementById('crop-frame');
    let padTL = [64, 64];
    let padBR = [64, 64];
    if (mapElem && frameElem) {
        const mRect = mapElem.getBoundingClientRect();
        const fRect = frameElem.getBoundingClientRect();
        if (fRect.width > 0 && fRect.height > 0) {
            padTL = [
                Math.max(24, Math.round(fRect.left - mRect.left + 28)),
                Math.max(24, Math.round(fRect.top - mRect.top + 28))
            ];
            padBR = [
                Math.max(24, Math.round(mRect.right - fRect.right + 28)),
                Math.max(24, Math.round(mRect.bottom - fRect.bottom + 28))
            ];
        }
    }
    appState.map.fitBounds(bounds, {
        paddingTopLeft: padTL,
        paddingBottomRight: padBR,
        maxZoom: 15,
        animate: true
    });
}

function doesGpxIntersectBBox(track, bbox) {
    if (!track || !bbox) return true;
    const b = track.bounds;
    return !(b.east < bbox.west || b.west > bbox.east || b.north < bbox.south || b.south > bbox.north);
}

function updateGpxUiPanels() {
    const track = appState.gpxTrack;
    const mapUploadBtn = document.getElementById('gpx-upload-btn');
    const mapStats = document.getElementById('gpx-map-stats');
    const mapName = document.getElementById('gpx-track-name');
    const mapDist = document.getElementById('gpx-metric-dist');
    const mapElev = document.getElementById('gpx-metric-elev');

    if (mapUploadBtn && mapStats) {
        mapUploadBtn.style.display = track ? 'none' : 'flex';
        mapStats.style.display = track ? 'flex' : 'none';
    }
    if (track) {
        if (mapName) mapName.textContent = track.name;
        if (mapDist) mapDist.textContent = `${track.distanceKm.toFixed(1)} km`;
        if (mapElev) mapElev.textContent = `+${track.elevationGainM} m`;
    }

    const stEmpty = document.getElementById('studio-gpx-empty');
    const stCtrls = document.getElementById('studio-gpx-controls');
    const stBadge = document.getElementById('studio-gpx-badge');
    const stName = document.getElementById('studio-gpx-name');
    const stDist = document.getElementById('studio-gpx-dist');
    const stElev = document.getElementById('studio-gpx-elev');
    const stOob = document.getElementById('studio-gpx-out-of-bounds');

    if (stEmpty && stCtrls) {
        stEmpty.style.display = track ? 'none' : 'block';
        stCtrls.style.display = track ? 'flex' : 'none';
    }
    if (stBadge) {
        stBadge.textContent = track ? `${track.distanceKm.toFixed(1)} km` : 'Optionnel';
    }
    if (track) {
        if (stName) stName.textContent = track.name;
        if (stDist) stDist.textContent = `${track.distanceKm.toFixed(1)} km`;
        if (stElev) stElev.textContent = `+${track.elevationGainM} m D+`;
        if (stOob) {
            const compiledBBox = appState.compiledData && appState.compiledData.bbox;
            stOob.style.display = (compiledBBox && !doesGpxIntersectBBox(track, compiledBBox)) ? 'block' : 'none';
        }
    }

    const tGpx = document.getElementById('studio-toggle-gpx');
    const cGpx = document.getElementById('color-gpx');
    const hGpx = document.getElementById('hex-gpx');
    const sGpx = document.getElementById('input-stroke-gpx');
    const lGpx = document.getElementById('label-stroke-gpx');
    const tMarkers = document.getElementById('studio-toggle-gpx-markers');
    const tHalo = document.getElementById('studio-toggle-gpx-halo');

    if (tGpx) tGpx.checked = !!appState.showGpxTrack;
    if (cGpx) cGpx.value = appState.gpxColor;
    if (hGpx) hGpx.value = appState.gpxColor.toUpperCase();
    if (sGpx) sGpx.value = appState.gpxWidth;
    if (lGpx) lGpx.textContent = `${appState.gpxWidth}px`;
    if (tMarkers) tMarkers.checked = !!appState.showGpxMarkers;
    if (tHalo) tHalo.checked = !!appState.showGpxHalo;
}

function clearGpxTrack() {
    appState.gpxTrack = null;
    if (appState.gpxMapLayer && appState.map) {
        appState.map.removeLayer(appState.gpxMapLayer);
        appState.gpxMapLayer = null;
    }
    updateGpxUiPanels();
    if (document.getElementById('view-studio').style.display !== 'none') {
        renderStudioPreview();
    }
}

async function handleGpxFile(file) {
    if (!file) return;
    if (!/\.gpx$/i.test(file.name) && file.type !== 'application/gpx+xml' && file.type !== 'text/xml') {
        alert('Veuillez déposer un fichier .gpx (export Strava, Garmin, Komoot...).');
        return;
    }

    try {
        const xmlText = await file.text();
        const parsed = parseGpxContent(xmlText, file.name);
        appState.gpxTrack = parsed;
        appState.showGpxTrack = true;

        renderGpxOnLeafletMap();

        const isStudioView = document.getElementById('view-studio').style.display !== 'none';
        if (!isStudioView) {
            fitMapToGpxTrack();
            const upperName = parsed.name.toUpperCase();
            appState.titleText = upperName;
            const statsSub = `${parsed.distanceKm.toFixed(1)} KM · +${parsed.elevationGainM} M D+`;
            appState.subtitleText = statsSub;
            const inTitle = document.getElementById('input-title');
            const inSub = document.getElementById('input-subtitle');
            if (inTitle) inTitle.value = upperName;
            if (inSub) inSub.value = statsSub;
            updateLivePreview();
        } else {
            renderStudioPreview();
        }

        updateGpxUiPanels();
    } catch (err) {
        console.error('Erreur lecture GPX :', err);
        alert(`Impossible de lire ce fichier GPX : ${err.message}`);
    }
}

function drawGpxTrackOnCanvas(ctx, bbox, mapX, mapY, mapW, mapH, canvasW, format) {
    const track = appState.gpxTrack;
    if (!track || !bbox || !track.segments || track.segments.length === 0) return;

    const previewBaseW = (format.ratio >= 1 ? 1800 : Math.round(1800 * format.ratio));
    const scaleRatio = canvasW / previewBaseW;
    const strokeW = Math.max(1.2, (appState.gpxWidth || 3.2) * scaleRatio);
    const trackColor = appState.gpxColor || '#FC4C02';

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX, mapY, mapW, mapH);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawPaths = () => {
        ctx.beginPath();
        for (const seg of track.segments) {
            if (!seg || seg.length < 2) continue;
            const p0 = projectGpxPoint(seg[0].lat, seg[0].lon, bbox);
            ctx.moveTo(mapX + p0.x * mapW, mapY + p0.y * mapH);
            for (let i = 1; i < seg.length; i++) {
                const pt = projectGpxPoint(seg[i].lat, seg[i].lon, bbox);
                ctx.lineTo(mapX + pt.x * mapW, mapY + pt.y * mapH);
            }
        }
    };

    if (appState.showGpxHalo) {
        drawPaths();
        ctx.strokeStyle = isColorDark(trackColor) ? 'rgba(255, 255, 255, 0.78)' : 'rgba(10, 12, 16, 0.68)';
        ctx.lineWidth = strokeW + 3.2 * scaleRatio;
        ctx.stroke();
    }

    drawPaths();
    ctx.strokeStyle = trackColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    if (appState.showGpxMarkers) {
        const firstSeg = track.segments[0];
        const lastSeg = track.segments[track.segments.length - 1];
        const markerR = Math.max(4, strokeW * 1.65);

        if (firstSeg && firstSeg.length > 0) {
            const pStart = projectGpxPoint(firstSeg[0].lat, firstSeg[0].lon, bbox);
            const sx = mapX + pStart.x * mapW;
            const sy = mapY + pStart.y * mapH;
            ctx.beginPath();
            ctx.arc(sx, sy, markerR, 0, Math.PI * 2);
            ctx.fillStyle = '#22c55e';
            ctx.fill();
            ctx.lineWidth = Math.max(1.5, strokeW * 0.6);
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
        }
        if (lastSeg && lastSeg.length > 0) {
            const lastPt = lastSeg[lastSeg.length - 1];
            const pEnd = projectGpxPoint(lastPt.lat, lastPt.lon, bbox);
            const ex = mapX + pEnd.x * mapW;
            const ey = mapY + pEnd.y * mapH;
            ctx.beginPath();
            ctx.arc(ex, ey, markerR, 0, Math.PI * 2);
            ctx.fillStyle = trackColor;
            ctx.fill();
            ctx.lineWidth = Math.max(1.5, strokeW * 0.6);
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
        }
    }

    ctx.restore();
}

function buildGpxSvgLayer(bbox, mapW, mapH, canvasW, format) {
    const track = appState.gpxTrack;
    if (!track || !bbox || !track.segments || track.segments.length === 0) return '';

    const previewBaseW = (format.ratio >= 1 ? 1800 : Math.round(1800 * format.ratio));
    const scaleRatio = canvasW / previewBaseW;
    const strokeW = Math.max(1.2, (appState.gpxWidth || 3.2) * scaleRatio);
    const trackColor = appState.gpxColor || '#FC4C02';

    let dAll = '';
    for (const seg of track.segments) {
        if (!seg || seg.length < 2) continue;
        for (let i = 0; i < seg.length; i++) {
            const pt = projectGpxPoint(seg[i].lat, seg[i].lon, bbox);
            const sx = (pt.x * mapW).toFixed(1);
            const sy = (pt.y * mapH).toFixed(1);
            dAll += (i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`);
        }
    }
    if (!dAll) return '';

    let svg = `    <g id="trace-gpx" fill="none" stroke-linecap="round" stroke-linejoin="round">\n`;
    if (appState.showGpxHalo) {
        const haloColor = isColorDark(trackColor) ? '#FFFFFF' : '#0A0C10';
        const haloW = (strokeW + 3.2 * scaleRatio).toFixed(2);
        svg += `      <path d="${dAll}" stroke="${haloColor}" stroke-opacity="0.72" stroke-width="${haloW}"/>\n`;
    }
    svg += `      <path d="${dAll}" stroke="${escapeXmlAttr(trackColor)}" stroke-width="${strokeW.toFixed(2)}"/>\n`;

    if (appState.showGpxMarkers) {
        const firstSeg = track.segments[0];
        const lastSeg = track.segments[track.segments.length - 1];
        const markerR = Math.max(4, strokeW * 1.65).toFixed(1);
        const markerStroke = Math.max(1.5, strokeW * 0.6).toFixed(2);

        if (firstSeg && firstSeg.length > 0) {
            const pStart = projectGpxPoint(firstSeg[0].lat, firstSeg[0].lon, bbox);
            svg += `      <circle cx="${(pStart.x * mapW).toFixed(1)}" cy="${(pStart.y * mapH).toFixed(1)}" r="${markerR}" fill="#22c55e" stroke="#ffffff" stroke-width="${markerStroke}"/>\n`;
        }
        if (lastSeg && lastSeg.length > 0) {
            const lastPt = lastSeg[lastSeg.length - 1];
            const pEnd = projectGpxPoint(lastPt.lat, lastPt.lon, bbox);
            svg += `      <circle cx="${(pEnd.x * mapW).toFixed(1)}" cy="${(pEnd.y * mapH).toFixed(1)}" r="${markerR}" fill="${escapeXmlAttr(trackColor)}" stroke="#ffffff" stroke-width="${markerStroke}"/>\n`;
        }
    }

    svg += `    </g>\n`;
    return svg;
}

function setupGpxDropAndControls() {
    const fileInput = document.getElementById('gpx-file-input');
    const mapUploadBtn = document.getElementById('gpx-upload-btn');
    const studioDropzone = document.getElementById('studio-gpx-dropzone');
    const studioReplaceBtn = document.getElementById('studio-gpx-replace');
    const globalOverlay = document.getElementById('gpx-global-drop-overlay');

    const openPicker = () => {
        if (fileInput) {
            fileInput.value = '';
            fileInput.click();
        }
    };

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                handleGpxFile(e.target.files[0]);
            }
        });
    }

    [mapUploadBtn, studioDropzone, studioReplaceBtn].forEach(el => {
        if (!el) return;
        el.addEventListener('click', openPicker);
    });

    // Drag & Drop sur la fenêtre entière (Vue Carte + Vue Studio)
    let dragCounter = 0;
    window.addEventListener('dragenter', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
        dragCounter++;
        if (globalOverlay) globalOverlay.classList.add('show');
    });

    window.addEventListener('dragover', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
    });

    window.addEventListener('dragleave', () => {
        dragCounter = Math.max(0, dragCounter - 1);
        if (dragCounter === 0) {
            if (globalOverlay) globalOverlay.classList.remove('show');
        }
    });

    window.addEventListener('drop', (e) => {
        e.preventDefault();
        dragCounter = 0;
        if (globalOverlay) globalOverlay.classList.remove('show');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleGpxFile(e.dataTransfer.files[0]);
        }
    });

    const btnFit = document.getElementById('gpx-btn-fit');
    if (btnFit) btnFit.addEventListener('click', fitMapToGpxTrack);

    const btnClearMap = document.getElementById('gpx-btn-clear');
    const btnClearStudio = document.getElementById('studio-gpx-clear');
    if (btnClearMap) btnClearMap.addEventListener('click', clearGpxTrack);
    if (btnClearStudio) btnClearStudio.addEventListener('click', clearGpxTrack);

    // Contrôles Studio GPX
    const tGpx = document.getElementById('studio-toggle-gpx');
    if (tGpx) {
        tGpx.addEventListener('change', (e) => {
            appState.showGpxTrack = e.target.checked;
            renderStudioPreview();
        });
    }

    const tMarkers = document.getElementById('studio-toggle-gpx-markers');
    if (tMarkers) {
        tMarkers.addEventListener('change', (e) => {
            appState.showGpxMarkers = e.target.checked;
            renderStudioPreview();
        });
    }

    const tHalo = document.getElementById('studio-toggle-gpx-halo');
    if (tHalo) {
        tHalo.addEventListener('change', (e) => {
            appState.showGpxHalo = e.target.checked;
            renderStudioPreview();
        });
    }

    const cGpx = document.getElementById('color-gpx');
    const hGpx = document.getElementById('hex-gpx');
    const setGpxColor = (val) => {
        appState.gpxColor = val;
        if (cGpx) cGpx.value = val;
        if (hGpx) hGpx.value = val.toUpperCase();
        renderGpxOnLeafletMap();
        renderStudioPreview();
    };
    if (cGpx && hGpx) {
        cGpx.addEventListener('input', (e) => { hGpx.value = e.target.value.toUpperCase(); });
        cGpx.addEventListener('change', (e) => setGpxColor(e.target.value));
        hGpx.addEventListener('change', (e) => {
            let v = e.target.value.trim();
            if (!v.startsWith('#')) v = '#' + v;
            if (/^#[0-9A-Fa-f]{6}$/.test(v)) setGpxColor(v);
        });
    }

    document.querySelectorAll('[data-gpx-color]').forEach(dot => {
        dot.addEventListener('click', () => setGpxColor(dot.dataset.gpxColor));
    });

    const sGpx = document.getElementById('input-stroke-gpx');
    const lGpx = document.getElementById('label-stroke-gpx');
    if (sGpx && lGpx) {
        sGpx.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            appState.gpxWidth = v;
            lGpx.textContent = `${v}px`;
            renderStudioPreview();
        });
    }

    const btnStatsSub = document.getElementById('studio-gpx-apply-stats');
    if (btnStatsSub) {
        btnStatsSub.addEventListener('click', () => {
            if (!appState.gpxTrack) return;
            const statsSub = `${appState.gpxTrack.distanceKm.toFixed(1)} KM · +${appState.gpxTrack.elevationGainM} M D+`;
            appState.subtitleText = statsSub;
            const stSub = document.getElementById('studio-input-subtitle');
            const mpSub = document.getElementById('input-subtitle');
            if (stSub) stSub.value = statsSub;
            if (mpSub) mpSub.value = statsSub;
            renderStudioPreview();
        });
    }
}
