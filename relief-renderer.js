/**
 * ==============================================================================
 * SKYLENSE STUDIO — MOTEUR WEBGL2 RELIEF OMBRÉ (SHADED RELIEF)
 * Pipeline GPU 2D temps réel & export tuilé haute définition (50 Mpx)
 * - Interpolation bicubique Catmull-Rom sur texture flottante R32F
 * - Normales Sobel C1 + Exagération verticale (zFactor)
 * - Ombres portées par Ray-marching 2D avec pénombre douce
 * - Ambient Occlusion multi-rayons (creux et vallées)
 * - Colorisation Duotone linéaire & mode Calque Alpha (Multiply / Overlay)
 * ==============================================================================
 */

(function (global) {
    'use strict';

    const RELIEF_VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPosition;
uniform vec4 uUvRect; // (uOffset, vOffset, uScale, vScale) pour rendu complet ou tuilé

out vec2 vUv;

void main() {
    // aPosition en [-1, 1] -> uvLocal en [0, 1] avec Y=0 en haut (Nord) et Y=1 en bas (Sud)
    vec2 uvLocal = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
    vUv = uUvRect.xy + uvLocal * uUvRect.zw;
    gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

    const RELIEF_FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

in vec2 vUv;
out vec4 fragColor;

uniform highp sampler2D uHeightmap;
uniform vec2 uTexSize;            // Dimensions de la heightmap en texels
uniform vec2 uWorldSizeMeters;    // Emprise physique (largeur, hauteur) en mètres
uniform vec2 uTexelMeters;        // Taille physique d'un texel (dx, dy) en mètres
uniform float uMinElevation;      // Altitude minimale de la matrice (m)
uniform float uMaxElevation;      // Altitude maximale de la matrice (m)

// Paramètres d'éclairage et de géométrie du relief
uniform float uZFactor;           // Exagération verticale (défaut ~2.2)
uniform float uAzimuth;           // Azimut solaire en degrés (0=N, 90=E, 180=S, 270=O, 315=N-O)
uniform float uElevation;         // Hauteur du soleil en degrés (5..85, défaut 30)
uniform float uSmooth;            // Lissage micro-relief des pentes (0..1)
uniform float uEnableShadows;     // 1.0 = ombres portées actives, 0.0 = désactivées
uniform float uShadowSoftness;    // Pénombre angulaire des ombres portées (radians)
uniform int   uShadowSteps;       // Nombre de pas de ray-marching (ex: 64 aperçu, 96 export)
uniform float uAoStrength;        // Intensité de l'Ambient Occlusion dans les creux (0..1)

// Paramètres de palette et de colorisation
uniform vec3  uColorShadow;       // Couleur des ombres / creux (sRGB 0..1)
uniform vec3  uColorHighlight;    // Couleur des lumières / crêtes (sRGB 0..1)
uniform float uPlainLevel;        // Position des plaines plates entre ombre et lumière (0..1)
uniform float uContrast;          // Contraste du relief
uniform float uGamma;             // Gamma / propreté des plaines
uniform float uHypsoTint;         // Léger gradient altimétrique (0..0.35)
uniform int   uAlphaMode;         // 0 = Duotone opaque, 1 = Calque Alpha (Ombres+Lumières), 2 = Calque Ombres (Multiply)

const float PI = 3.14159265359;

float fetchHeightTexel(ivec2 coord) {
    ivec2 maxCoord = ivec2(uTexSize) - 1;
    ivec2 clamped = clamp(coord, ivec2(0), maxCoord);
    return texelFetch(uHeightmap, clamped, 0).r;
}

// Poids d'interpolation bicubique Catmull-Rom (tau = 0.5, dérivée continue C1)
vec4 catmullRomWeights(float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return vec4(
        -0.5 * t + t2 - 0.5 * t3,
         1.0 - 2.5 * t2 + 1.5 * t3,
         0.5 * t + 2.0 * t2 - 1.5 * t3,
        -0.5 * t2 + 0.5 * t3
    );
}

// Échantillonnage bilinéaire manuel (compatible R32F sans extension OES_texture_float_linear)
float sampleHeightBilinear(vec2 uv) {
    vec2 texPos = uv * uTexSize - 0.5;
    ivec2 i0 = ivec2(floor(texPos));
    vec2 f = fract(texPos);
    float h00 = fetchHeightTexel(i0);
    float h10 = fetchHeightTexel(i0 + ivec2(1, 0));
    float h01 = fetchHeightTexel(i0 + ivec2(0, 1));
    float h11 = fetchHeightTexel(i0 + ivec2(1, 1));
    return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
}

// Évaluation bicubique Catmull-Rom + Sobel 3x3 sur bloc partagé 6x6 (36 texelFetch au lieu de 144)
void computeBicubicSobel(vec2 uv, out float centerH, out vec3 normal) {
    vec2 texPos = uv * uTexSize - 0.5;
    ivec2 i0 = ivec2(floor(texPos));
    vec2 f = fract(texPos);

    vec4 wx = catmullRomWeights(f.x);
    vec4 wy = catmullRomWeights(f.y);

    vec3 rx[6];
    for (int j = 0; j < 6; j++) {
        int ty = i0.y + j - 2;
        float t0 = fetchHeightTexel(ivec2(i0.x - 2, ty));
        float t1 = fetchHeightTexel(ivec2(i0.x - 1, ty));
        float t2 = fetchHeightTexel(ivec2(i0.x,     ty));
        float t3 = fetchHeightTexel(ivec2(i0.x + 1, ty));
        float t4 = fetchHeightTexel(ivec2(i0.x + 2, ty));
        float t5 = fetchHeightTexel(ivec2(i0.x + 3, ty));

        rx[j] = vec3(
            wx.x * t0 + wx.y * t1 + wx.z * t2 + wx.w * t3,
            wx.x * t1 + wx.y * t2 + wx.z * t3 + wx.w * t4,
            wx.x * t2 + wx.y * t3 + wx.z * t4 + wx.w * t5
        );
    }

    vec3 rowNorth  = wy.x * rx[0] + wy.y * rx[1] + wy.z * rx[2] + wy.w * rx[3];
    vec3 rowCenter = wy.x * rx[1] + wy.y * rx[2] + wy.z * rx[3] + wy.w * rx[4];
    vec3 rowSouth  = wy.x * rx[2] + wy.y * rx[3] + wy.z * rx[4] + wy.w * rx[5];

    centerH = rowCenter.y;

    // Opérateur de Sobel 3x3 sur la surface bicubique C1
    float tl = rowNorth.x;  float tc = rowNorth.y;  float tr = rowNorth.z;
    float ml = rowCenter.x;                         float mr = rowCenter.z;
    float bl = rowSouth.x;  float bc = rowSouth.y;  float br = rowSouth.z;

    float sobelX = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
    float sobelV = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);

    float dZdEast  = (sobelX / (8.0 * uTexelMeters.x)) * uZFactor;
    float dZdNorth = (-sobelV / (8.0 * uTexelMeters.y)) * uZFactor;

    vec3 fineNormal = normalize(vec3(-dZdEast, -dZdNorth, 1.0));

    // Lissage optionnel pour atténuer les marches DEM sans flouter les crêtes
    if (uSmooth > 0.005) {
        float spread = 2.25;
        vec2 du = vec2(spread / uTexSize.x, 0.0);
        vec2 dv = vec2(0.0, spread / uTexSize.y);
        float hE = sampleHeightBilinear(uv + du);
        float hW = sampleHeightBilinear(uv - du);
        float hS = sampleHeightBilinear(uv + dv);
        float hN = sampleHeightBilinear(uv - dv);
        float cDzX = ((hE - hW) / (2.0 * spread * uTexelMeters.x)) * uZFactor;
        float cDzY = ((hN - hS) / (2.0 * spread * uTexelMeters.y)) * uZFactor;
        vec3 coarseNormal = normalize(vec3(-cDzX, -cDzY, 1.0));
        normal = normalize(mix(fineNormal, coarseNormal, uSmooth * 0.65));
    } else {
        normal = fineNormal;
    }
}

// Ombres portées par Ray-marching 2D (horizon max + pénombre douce sans banding)
float computeCastShadow(vec2 uv, float centerH, vec3 sunDir, float elRad) {
    float zOrigin = centerH * uZFactor;
    float maxZ = uMaxElevation * uZFactor;
    float minTexMeters = min(uTexelMeters.x, uTexelMeters.y);

    if (zOrigin >= maxZ - 0.05) {
        return 1.0;
    }

    vec2 sunHoriz = sunDir.xy;
    float horizLen = length(sunHoriz);
    if (horizLen < 1e-4) {
        return 1.0;
    }
    vec2 dirWorld = sunHoriz / horizLen;
    vec2 uvPerMeter = vec2(dirWorld.x / uWorldSizeMeters.x, -dirWorld.y / uWorldSizeMeters.y);

    float tanEl = tan(elRad);
    float softSlack = clamp(uShadowSoftness, 0.015, 0.30);
    float minSlopeThresh = max(tanEl - softSlack, 0.025);

    float maxNeededMeters = (maxZ - zOrigin) / minSlopeThresh;
    float hardCapMeters = min(minTexMeters * 300.0, max(uWorldSizeMeters.x, uWorldSizeMeters.y) * 0.48);
    float maxDistMeters = min(maxNeededMeters, hardCapMeters);

    if (maxDistMeters <= minTexMeters * 1.1) {
        return 1.0;
    }

    float startMeters = minTexMeters * 1.15;
    float zStart = zOrigin + max(0.05, minTexMeters * 0.012);
    float maxOccSlope = -1000.0;
    int steps = clamp(uShadowSteps, 8, 128);

    for (int i = 0; i < 128; i++) {
        if (i >= steps) break;

        float frac = float(i + 1) / float(steps);
        // Progression quadratique : pas fins près des crêtes, large portée dans les vallées
        float distMeters = mix(startMeters, maxDistMeters, frac * frac);
        vec2 rayUv = uv + uvPerMeter * distMeters;

        if (rayUv.x < 0.0 || rayUv.x > 1.0 || rayUv.y < 0.0 || rayUv.y > 1.0) {
            break;
        }
        if (zStart + distMeters * minSlopeThresh > maxZ) {
            break;
        }

        float sampleZ = sampleHeightBilinear(rayUv) * uZFactor;
        float occSlope = (sampleZ - zStart) / distMeters;
        maxOccSlope = max(maxOccSlope, occSlope);
    }

    return 1.0 - smoothstep(tanEl - softSlack, tanEl + softSlack * 0.35, maxOccSlope);
}

// Ambient Occlusion hémisphérique multi-rayons (assombrit creux et ravins, plaines = 1.0)
float computeAmbientOcclusion(vec2 uv, float centerH) {
    float minTexMeters = min(uTexelMeters.x, uTexelMeters.y);
    float r0 = minTexMeters * 2.2;
    float r1 = minTexMeters * 7.5;
    float r2 = minTexMeters * 21.0;
    float zCenter = centerH * uZFactor;

    float occSum = 0.0;
    for (int k = 0; k < 8; k++) {
        float ang = float(k) * (PI * 0.25);
        vec2 dir = vec2(cos(ang), sin(ang));
        vec2 uvPerMeter = vec2(dir.x / uWorldSizeMeters.x, -dir.y / uWorldSizeMeters.y);

        float maxSin = 0.0;

        vec2 uv0 = uv + uvPerMeter * r0;
        if (uv0.x >= 0.0 && uv0.x <= 1.0 && uv0.y >= 0.0 && uv0.y <= 1.0) {
            float dh0 = sampleHeightBilinear(uv0) * uZFactor - zCenter;
            if (dh0 > 0.0) maxSin = max(maxSin, dh0 / sqrt(dh0 * dh0 + r0 * r0));
        }

        vec2 uv1 = uv + uvPerMeter * r1;
        if (uv1.x >= 0.0 && uv1.x <= 1.0 && uv1.y >= 0.0 && uv1.y <= 1.0) {
            float dh1 = sampleHeightBilinear(uv1) * uZFactor - zCenter;
            if (dh1 > 0.0) maxSin = max(maxSin, dh1 / sqrt(dh1 * dh1 + r1 * r1));
        }

        vec2 uv2 = uv + uvPerMeter * r2;
        if (uv2.x >= 0.0 && uv2.x <= 1.0 && uv2.y >= 0.0 && uv2.y <= 1.0) {
            float dh2 = sampleHeightBilinear(uv2) * uZFactor - zCenter;
            if (dh2 > 0.0) maxSin = max(maxSin, dh2 / sqrt(dh2 * dh2 + r2 * r2));
        }

        occSum += maxSin;
    }

    float avgOcc = occSum * 0.125;
    return clamp(1.0 - avgOcc * (1.45 * uAoStrength), 0.12, 1.0);
}

void main() {
    float centerH;
    vec3 normal;
    computeBicubicSobel(vUv, centerH, normal);

    float azRad = radians(uAzimuth);
    float elRad = radians(clamp(uElevation, 3.0, 88.0));

    // Vecteur lumière dans le repère (Est +X, Nord +Y, Haut +Z)
    vec3 sunDir = normalize(vec3(
        sin(azRad) * cos(elRad),
        cos(azRad) * cos(elRad),
        sin(elRad)
    ));
    vec3 backFillDir = normalize(vec3(-sunDir.x, -sunDir.y, 0.85));

    float ndotl = max(dot(normal, sunDir), 0.0);
    float backSculpt = clamp(dot(normal, backFillDir), 0.0, 1.0);

    float shadow = (uEnableShadows > 0.5) ? computeCastShadow(vUv, centerH, sunDir, elRad) : 1.0;
    float ao = (uAoStrength > 0.005) ? computeAmbientOcclusion(vUv, centerH) : 1.0;

    float directLight = ndotl * shadow;
    float skyFill = (0.55 + 0.45 * normal.z) * ao;
    float rimFill = backSculpt * 0.14 * ao;
    float rawLight = directLight * 0.72 + skyFill * 0.24 + rimFill;

    // Référence analytique sur terrain parfaitement plat (normal = (0,0,1), shadow = 1, ao = 1)
    float flatDirect = sin(elRad);
    float flatBack = clamp(backFillDir.z, 0.0, 1.0);
    float flatLight = flatDirect * 0.72 + 1.0 * 0.24 + flatBack * 0.14;

    float sunGain = clamp((rawLight - flatLight) / max(1.0 - flatLight, 0.22), 0.0, 1.0);
    float shadowDrop = clamp((flatLight - rawLight) / max(flatLight, 0.22), 0.0, 1.0);

    if (uAlphaMode == 0) {
        // Mode Duotone / Palette : interpolation perceptuelle linéaire entre Shadow et Highlight
        float elevNorm = clamp((centerH - uMinElevation) / max(uMaxElevation - uMinElevation, 1.0), 0.0, 1.0);
        float baseTone = clamp(uPlainLevel + (elevNorm - 0.35) * uHypsoTint, 0.02, 0.98);

        float t = (rawLight >= flatLight)
            ? mix(baseTone, 1.0, sunGain)
            : mix(baseTone, 0.0, shadowDrop);

        t = clamp((t - baseTone) * uContrast + baseTone, 0.0, 1.0);
        t = pow(max(t, 0.0), max(uGamma, 0.1));

        vec3 shadowLin = pow(clamp(uColorShadow, 0.0, 1.0), vec3(2.2));
        vec3 highlightLin = pow(clamp(uColorHighlight, 0.0, 1.0), vec3(2.2));
        vec3 outLin = mix(shadowLin, highlightLin, t);
        vec3 outSrgb = pow(outLin, vec3(1.0 / 2.2));

        fragColor = vec4(outSrgb, 1.0);
    } else if (uAlphaMode == 1) {
        // Mode Calque Alpha complet : plaines transparentes (alpha=0), ombres et lumières alpha
        float sAlpha = clamp(pow(clamp(shadowDrop * uContrast, 0.0, 1.0), max(uGamma, 0.1)), 0.0, 0.94);
        float hAlpha = clamp(pow(clamp(sunGain * uContrast, 0.0, 1.0), max(uGamma, 0.1)), 0.0, 0.88);
        if (shadowDrop >= sunGain) {
            fragColor = vec4(uColorShadow * sAlpha, sAlpha);
        } else {
            fragColor = vec4(uColorHighlight * hAlpha, hAlpha);
        }
    } else {
        // Mode Calque Ombres seules (prêt pour fusion Multiply sans ternir les lumières)
        float sAlpha = clamp(pow(clamp(shadowDrop * uContrast, 0.0, 1.0), max(uGamma, 0.1)), 0.0, 0.94);
        fragColor = vec4(uColorShadow * sAlpha, sAlpha);
    }
}
`;

    function hexToVec3(hex, fallback = [0.5, 0.5, 0.5]) {
        if (!hex || typeof hex !== 'string' || hex === 'transparent') return fallback;
        let clean = hex.trim().replace('#', '');
        if (clean.length === 3) {
            clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
        }
        if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return fallback;
        return [
            parseInt(clean.slice(0, 2), 16) / 255,
            parseInt(clean.slice(2, 4), 16) / 255,
            parseInt(clean.slice(4, 6), 16) / 255
        ];
    }

    function compileShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const info = gl.getShaderInfoLog(shader) || 'Erreur inconnue de compilation GLSL';
            gl.deleteShader(shader);
            throw new Error(info);
        }
        return shader;
    }

    function createProgram(gl, vertSrc, fragSrc) {
        const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const info = gl.getProgramInfoLog(program) || 'Erreur de linkage du programme WebGL2';
            gl.deleteProgram(program);
            throw new Error(info);
        }
        return program;
    }

    class ReliefRenderer {
        constructor() {
            this.canvas = document.createElement('canvas');
            this.canvas.width = 512;
            this.canvas.height = 512;

            this.gl = null;
            this.program = null;
            this.vao = null;
            this.vbo = null;
            this.heightTexture = null;
            this.uniforms = {};
            this.elevationMeta = null;
            this.maxTextureSize = 4096;
            this.maxTileSize = 1024;
            this.contextLost = false;

            this._initWebGL2();
        }

        static isSupported() {
            try {
                const testCanvas = document.createElement('canvas');
                return !!testCanvas.getContext('webgl2');
            } catch (e) {
                return false;
            }
        }

        _initWebGL2() {
            const gl = this.canvas.getContext('webgl2', {
                alpha: true,
                premultipliedAlpha: true,
                preserveDrawingBuffer: true,
                antialias: false,
                depth: false,
                stencil: false,
                powerPreference: 'high-performance'
            });
            if (!gl) {
                throw new Error('WebGL2 est requis pour le rendu Relief Ombré GPU.');
            }
            this.gl = gl;

            this.canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                this.contextLost = true;
            }, false);

            this.canvas.addEventListener('webglcontextrestored', () => {
                this.contextLost = false;
                this._buildPipeline();
                if (this._lastElevationPayload) {
                    this.setElevationData(this._lastElevationPayload);
                }
            }, false);

            this._buildPipeline();
        }

        _buildPipeline() {
            const gl = this.gl;
            this.program = createProgram(gl, RELIEF_VERTEX_SHADER, RELIEF_FRAGMENT_SHADER);

            // Quad plein écran [-1, 1] x [-1, 1]
            const quadVertices = new Float32Array([
                -1, -1,
                 1, -1,
                -1,  1,
                 1,  1
            ]);
            this.vao = gl.createVertexArray();
            gl.bindVertexArray(this.vao);

            this.vbo = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
            gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.bindVertexArray(null);

            const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
            const maxRb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096;
            const maxVp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096, 4096];
            this.maxTextureSize = maxTex;
            this.maxTileSize = Math.min(1024, maxTex, maxRb, maxVp[0] || 4096, maxVp[1] || 4096);

            const names = [
                'uUvRect', 'uHeightmap', 'uTexSize', 'uWorldSizeMeters', 'uTexelMeters',
                'uMinElevation', 'uMaxElevation', 'uZFactor', 'uAzimuth', 'uElevation',
                'uSmooth', 'uEnableShadows', 'uShadowSoftness', 'uShadowSteps',
                'uAoStrength', 'uColorShadow', 'uColorHighlight', 'uPlainLevel',
                'uContrast', 'uGamma', 'uHypsoTint', 'uAlphaMode'
            ];
            this.uniforms = {};
            for (const name of names) {
                this.uniforms[name] = gl.getUniformLocation(this.program, name);
            }
        }

        /**
         * Charge ou met à jour la matrice altimétrique Float32Array en texture R32F GPU
         */
        setElevationData(payload) {
            const { grid, gridW, gridH, minH, maxH, worldWidthMeters, worldHeightMeters } = payload;
            if (!grid || !gridW || !gridH) {
                throw new Error('Grille DEM invalide pour ReliefRenderer.');
            }
            this._lastElevationPayload = payload;

            const gl = this.gl;
            if (this.heightTexture) {
                gl.deleteTexture(this.heightTexture);
            }

            const tex = gl.createTexture();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);

            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

            const floatGrid = grid instanceof Float32Array ? grid : new Float32Array(grid);
            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.R32F,
                gridW,
                gridH,
                0,
                gl.RED,
                gl.FLOAT,
                floatGrid
            );

            this.heightTexture = tex;
            const safeW = Math.max(10, worldWidthMeters || (gridW * 25));
            const safeH = Math.max(10, worldHeightMeters || (gridH * 25));

            this.elevationMeta = {
                gridW,
                gridH,
                minH: Number.isFinite(minH) ? minH : 0,
                maxH: Number.isFinite(maxH) ? maxH : 1000,
                worldWidthMeters: safeW,
                worldHeightMeters: safeH,
                texelMetersX: safeW / Math.max(1, gridW - 1),
                texelMetersY: safeH / Math.max(1, gridH - 1)
            };
        }

        _bindAndSetUniforms(params, uvRect, shadowSteps) {
            const gl = this.gl;
            const meta = this.elevationMeta;
            const u = this.uniforms;

            gl.useProgram(this.program);
            gl.bindVertexArray(this.vao);

            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this.heightTexture);
            gl.uniform1i(u.uHeightmap, 0);

            gl.uniform4f(u.uUvRect, uvRect[0], uvRect[1], uvRect[2], uvRect[3]);
            gl.uniform2f(u.uTexSize, meta.gridW, meta.gridH);
            gl.uniform2f(u.uWorldSizeMeters, meta.worldWidthMeters, meta.worldHeightMeters);
            gl.uniform2f(u.uTexelMeters, meta.texelMetersX, meta.texelMetersY);
            gl.uniform1f(u.uMinElevation, meta.minH);
            gl.uniform1f(u.uMaxElevation, meta.maxH);

            gl.uniform1f(u.uZFactor, params.zFactor !== undefined ? params.zFactor : 2.2);
            gl.uniform1f(u.uAzimuth, params.azimuth !== undefined ? params.azimuth : 315);
            gl.uniform1f(u.uElevation, params.elevation !== undefined ? params.elevation : 30);
            gl.uniform1f(u.uSmooth, params.smooth !== undefined ? params.smooth : 0.15);
            gl.uniform1f(u.uEnableShadows, params.enableShadows === false ? 0.0 : 1.0);
            gl.uniform1f(u.uShadowSoftness, params.shadowSoftness !== undefined ? params.shadowSoftness : 0.08);
            gl.uniform1i(u.uShadowSteps, shadowSteps);
            gl.uniform1f(u.uAoStrength, params.aoStrength !== undefined ? params.aoStrength : 0.55);

            const shadowRgb = hexToVec3(params.shadowColor, [0.07, 0.08, 0.10]);
            const highlightRgb = hexToVec3(params.highlightColor, [0.96, 0.94, 0.90]);
            gl.uniform3f(u.uColorShadow, shadowRgb[0], shadowRgb[1], shadowRgb[2]);
            gl.uniform3f(u.uColorHighlight, highlightRgb[0], highlightRgb[1], highlightRgb[2]);

            gl.uniform1f(u.uPlainLevel, params.plainLevel !== undefined ? params.plainLevel : 0.50);
            gl.uniform1f(u.uContrast, params.contrast !== undefined ? params.contrast : 1.18);
            gl.uniform1f(u.uGamma, params.gamma !== undefined ? params.gamma : 1.0);
            gl.uniform1f(u.uHypsoTint, params.hypsoTint !== undefined ? params.hypsoTint : 0.08);

            let alphaModeInt = 0;
            if (params.alphaMode === 1 || params.alphaMode === 'alpha') alphaModeInt = 1;
            else if (params.alphaMode === 2 || params.alphaMode === 'multiply') alphaModeInt = 2;
            gl.uniform1i(u.uAlphaMode, alphaModeInt);
        }

        _renderSingleRect(dstCtx, dstX, dstY, width, height, uvRect, params, shadowSteps) {
            const gl = this.gl;
            const w = Math.max(1, Math.round(width));
            const h = Math.max(1, Math.round(height));

            if (this.canvas.width !== w || this.canvas.height !== h) {
                this.canvas.width = w;
                this.canvas.height = h;
            }

            gl.viewport(0, 0, w, h);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            this._bindAndSetUniforms(params, uvRect, shadowSteps);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.bindVertexArray(null);

            dstCtx.drawImage(this.canvas, 0, 0, w, h, dstX, dstY, width, height);
        }

        /**
         * Rendu synchrone rapide pour l'aperçu temps réel (ou export inférieur à maxTileSize)
         */
        renderToCanvas2D(targetCtx, mapX, mapY, mapW, mapH, params = {}) {
            if (!this.heightTexture || !this.elevationMeta || this.contextLost) return false;
            const w = Math.max(1, Math.round(mapW));
            const h = Math.max(1, Math.round(mapH));
            const shadowSteps = params.shadowSteps || 56;
            const tileLimit = Math.min(2048, this.maxTileSize * 2, this.maxTextureSize);

            targetCtx.save();
            targetCtx.beginPath();
            targetCtx.rect(mapX, mapY, mapW, mapH);
            targetCtx.clip();

            if (params.compositeOperation && params.compositeOperation !== 'source-over') {
                targetCtx.globalCompositeOperation = params.compositeOperation;
            }
            if (params.opacity !== undefined && params.opacity < 1.0) {
                targetCtx.globalAlpha = params.opacity;
            }

            if (w <= tileLimit && h <= tileLimit) {
                this._renderSingleRect(targetCtx, mapX, mapY, w, h, [0, 0, 1, 1], params, shadowSteps);
            } else {
                const tileSize = this.maxTileSize;
                for (let ty = 0; ty < h; ty += tileSize) {
                    const th = Math.min(tileSize, h - ty);
                    const v0 = ty / h;
                    const vSpan = th / h;
                    for (let tx = 0; tx < w; tx += tileSize) {
                        const tw = Math.min(tileSize, w - tx);
                        const u0 = tx / w;
                        const uSpan = tw / w;
                        this._renderSingleRect(
                            targetCtx,
                            mapX + tx,
                            mapY + ty,
                            tw,
                            th,
                            [u0, v0, uSpan, vSpan],
                            params,
                            shadowSteps
                        );
                    }
                }
            }

            targetCtx.restore();
            return true;
        }

        /**
         * Rendu asynchrone tuilé pour exports haute résolution (4K / 50 Mpx)
         * Contourne MAX_TEXTURE_SIZE / 4096px et évite les timeouts GPU (TDR)
         */
        async renderTiledToCanvas2D(targetCtx, mapX, mapY, mapW, mapH, params = {}, onProgress = null) {
            if (!this.heightTexture || !this.elevationMeta || this.contextLost) return false;

            const totalW = Math.max(1, Math.round(mapW));
            const totalH = Math.max(1, Math.round(mapH));
            const tileSize = Math.max(256, Math.min(this.maxTileSize, 1024));
            const shadowSteps = params.exportShadowSteps || 96;

            const cols = Math.ceil(totalW / tileSize);
            const rows = Math.ceil(totalH / tileSize);
            const totalTiles = cols * rows;

            targetCtx.save();
            targetCtx.beginPath();
            targetCtx.rect(mapX, mapY, mapW, mapH);
            targetCtx.clip();

            if (params.compositeOperation && params.compositeOperation !== 'source-over') {
                targetCtx.globalCompositeOperation = params.compositeOperation;
            }
            if (params.opacity !== undefined && params.opacity < 1.0) {
                targetCtx.globalAlpha = params.opacity;
            }

            let doneTiles = 0;
            for (let row = 0; row < rows; row++) {
                const ty = row * tileSize;
                const th = Math.min(tileSize, totalH - ty);
                const v0 = ty / totalH;
                const vSpan = th / totalH;

                for (let col = 0; col < cols; col++) {
                    const tx = col * tileSize;
                    const tw = Math.min(tileSize, totalW - tx);
                    const u0 = tx / totalW;
                    const uSpan = tw / totalW;

                    this._renderSingleRect(
                        targetCtx,
                        mapX + tx,
                        mapY + ty,
                        tw,
                        th,
                        [u0, v0, uSpan, vSpan],
                        params,
                        shadowSteps
                    );

                    doneTiles++;
                    if (typeof onProgress === 'function') {
                        onProgress(doneTiles, totalTiles);
                    }

                    // Céder la boucle événementielle toutes les 2 tuiles pour la fluidité UI & la sécurité TDR GPU
                    if (doneTiles % 2 === 0 && doneTiles < totalTiles) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                }
            }

            targetCtx.restore();
            return true;
        }

        dispose() {
            const gl = this.gl;
            if (!gl) return;
            if (this.heightTexture) gl.deleteTexture(this.heightTexture);
            if (this.vbo) gl.deleteBuffer(this.vbo);
            if (this.vao) gl.deleteVertexArray(this.vao);
            if (this.program) gl.deleteProgram(this.program);
            this.heightTexture = null;
            this.vbo = null;
            this.vao = null;
            this.program = null;
        }
    }

    global.RELIEF_VERTEX_SHADER = RELIEF_VERTEX_SHADER;
    global.RELIEF_FRAGMENT_SHADER = RELIEF_FRAGMENT_SHADER;
    global.ReliefRenderer = ReliefRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
