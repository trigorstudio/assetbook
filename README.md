# SPELLBOOK — assets & effets 2D pour jeux vibe-codés

![Aperçu du catalogue](docs/preview.png)

Bibliothèque d'effets **Canvas 2D** pour RPG, consultable dans une web app locale et utilisable
telle quelle par un humain ou un agent. Un effet = un dossier = un fichier JS autonome.

```
gameasset/
├─ assets/
│  ├─ effects/2d/
│  │  ├─ categories.json          # catégories, couleurs de filtre, ordre
│  │  ├─ CATALOG.md               # catalogue généré (lisible par un agent)
│  │  ├─ combat/  weapons/  fire/  ice/  lightning/  holy/  ...
│  │  │  └─ <slug>/
│  │  │     ├─ meta.json          # carte + paramètres (couleurs, impacts, son)
│  │  │     └─ <slug>.js          # implémentation, stage 320×180
│  └─ fonts/
├─ web/                           # l'app (HTML/CSS/JS, zéro dépendance)
│  ├─ index.html · css/app.css · js/{core,app,sfx}.js
│  ├─ qa.html                     # planche de contrôle (3 frames par effet)
│  └─ data/manifest.js            # généré par le build
├─ tools/build.mjs                # validation + manifest + CATALOG + injection <script>
└─ tools/serve.mjs                # serveur statique local
```

## Lancer

```bash
npm run build     # node tools/build.mjs
npm start         # http://localhost:5173
npm run dev       # build puis serve
```

Le site fonctionne aussi en `file://` (aucun module ES, aucun fetch).

## Un effet, côté moteur

```js
const meta = {
  id: 'dagger-throw',
  duration: 0.72,
  blend: 'lighter',
  colors: { primary: '#cfd8e6', secondary: '#ffe6b0' },
  impact: { times: [0.62] },      // 0→1 dans la passe
};

const fx = EffectLab.player(canvas, meta, {
  colors: ['#cfd8e6', '#ffe6b0'], // 2 codes max, teinte tout l'effet
  hits: 1,                        // répète l'effet N fois (multi-coups)
  spread: 0,                      // dispersion des coups en px (stage)
  damage: false,                  // le moteur gère son propre damage text
  loop: true,
});

fx.onImpact(({ index, time, x, y }) => {
  // time en secondes, x/y dans le stage 320×180
  spawnDamageText(x, y, rollDamage());
  playSfx('hit');
});

fx.play();
fx.impacts();   // [{ index, time, x, y, value }] — planning complet
```

### Paramètres (humains + agents)

| Champ `meta` | Type | Rôle |
| --- | --- | --- |
| `colors.primary` | hex | Couleur principale. Repeint toutes les couleurs chaudes/froides de l'effet en gardant les contrastes. |
| `colors.secondary` | hex | Couleur des hautes lumières / accents. |
| `impact.times` | `number[]` | Moments d'impact normalisés (0→1) dans une passe. Plusieurs valeurs = plusieurs impacts (ex. `[0.12, 0.28, 0.44]`). |
| `impact.count` | 1–16 | Nombre de coups par défaut (le slider de la fiche). |
| `impact.spread` | 0–120 | Dispersion max des positions **et de la rotation de départ** des coups (px du stage, ±37° à 70 px). |
| `sfx` | enum | `slash`, `impact`, `weapon`, `fire`, `ice`, `thunder`, `holy`, `dark`, `nature`, `utility`, `ambient`. Synthétisé en WebAudio, aucun fichier audio. |

Les couleurs ne sont **pas** un filtre CSS : chaque appel de dessin est repeint dans la palette en
conservant la luminance d'origine (`recolor()` dans `web/js/core.js`).

### Format d'un effet

```js
window.EffectLab.register('mon-effet', function (w, h, fx) {
  // build : rng seedé, particules, palette
  return {
    draw: function (ctx, t /* 0→1 */, time) {
      fx.bladeArc(ctx, 160, 210, 130, -2.3, -0.9, 14, 1.2, '#ff9a4a', 0.6);
    }
  };
});
```

Règles :

- stage logique **320×180**, `t` normalisé, dessin **pur en `t`** (pas d'état intégré frame par frame) ;
- la durée vit uniquement dans `meta.json` ;
- helpers : `glow blob ring spark star shine crescent wedge poly bladeArc streak bolt motion` ;
- les couleurs littérales passent par les helpers pour être thémables.

## Ajouter un effet

1. `assets/effects/2d/<catégorie>/<slug>/meta.json` (id = nom du dossier).
2. `<slug>.js` avec `EffectLab.register('<slug>', …)`.
3. `npm run build` : validation, manifest, CATALOG, balises `<script>`.

## Sons

`web/js/sfx.js` synthétise un bruitage par type via WebAudio (oscillateurs + bruit filtré).
Toggle « ♪ Son » dans la fiche, **coupé par défaut** (pas d'autoplay). Désactivable globalement :
`EffectLabSFX.setMuted(true)`.

## QA

`web/qa.html?cat=combat&t=0.15,0.35,0.55` rend une planche de contrôle (3 frames par effet).
Les canvas figés ne sont pas composités par un navigateur headless : la page entretient un
`requestAnimationFrame` de repaint, à garder pour toute capture automatisée.
