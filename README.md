# Portfolio 3D · Yossi Capelluto

Portfolio interactif : une petite usine en 3D qu'on visite en pilotant un drone. Chaque module correspond à une partie du profil (architecture, IA, DevOps, projets, compétences, parcours, contact) et se met en marche une fois visité.

HTML, CSS et JavaScript, avec Three.js chargé depuis un CDN. Pas de build, pas de dépendance à installer.

## Lancer en local

```bash
python3 -m http.server 8765
```

Puis ouvrir http://localhost:8765. Ouvrir `index.html` directement depuis le disque ne marche pas : les modules ES ont besoin d'un serveur.

## Fichiers

| Fichier | Rôle |
|---|---|
| `content.js` | **Tout le texte** (FR / EN) : profil, zones, interface. Pour modifier le contenu, c'est le seul fichier à toucher. |
| `main.js` | Interface : panneaux, navigation, langue, version CV, chargement de la 3D. |
| `world.js` | Monde 3D : paysage, bâtiments, convoyeurs, drone, figures, caisses dorées. |
| `nature.js` | Arbres (chêne, bouleau, pin), buissons, herbe animée par le vent et le souffle du drone, fleurs, rochers, texture du sol. |
| `style.css` | Styles de l'interface et de la version CV imprimable. |
| `cv-web.pdf` | CV téléchargeable depuis le site (zone Contact et version CV), **sans numéro de téléphone**. |
| `cv-yossi-capelluto.pdf` | CV complet à envoyer, **avec le numéro**. Non lié par le site : ne pas le déployer. |

### Ajouter ou modifier une zone

Chaque entrée de `ZONES` dans `content.js` accepte `kicker`, `intro`, `items` (cartes), `stats`, `tags`, `groups` (groupes de badges) et `links`. Une nouvelle zone a aussi besoin d'une position dans `LAYOUT` et d'un bâtiment dans `BUILDERS` (`world.js`). Sans bâtiment, elle apparaît quand même comme un petit bloc.

## Commandes

- ZQSD / WASD / flèches : piloter. Maj : boost.
- Espace : tonneau, double Espace : looping, R : vrille. Sur mobile : bouton « Figure ».
- F : tirer. Une caisse touchée s'envole et reste là où elle tombe, laissant une place vide sur le tapis jusqu'à ce que le QG envoie une caisse neuve. Les caisses s'empilent, rebondissent sur les bâtiments, se percutent en chaîne, et le souffle du drone les pousse. Au-delà de 160 caisses, les plus anciennes disparaissent. Sur mobile : bouton « Tir ».
  - Dans l'herbe, le tir fauche une petite zone, qui repousse en une trentaine de secondes.
  - Dans un arbre, il le secoue : les feuilles tombent et les oiseaux s'envolent. Traverser une couronne avec le drone fait la même chose, en plus fort en boost.
  - Quatre tirs rapprochés sur une machine la font surchauffer : fumée noire, étincelles, arrêt de quelques secondes (les tapis reliés s'arrêtent aussi), puis redémarrage automatique.
- Benne à mauvaises idées, sur la place du QG : toute caisse qui y tombe (lâchée au grappin ou envoyée d'un tir) est recyclée, avec une « mauvaise idée » de développeur à l'écran (liste `badIdeas` dans `content.js`). Le compteur s'affiche sur la benne et dans le badge.
- G : grappin. Attrape la caisse la plus proche sous le drone (au sol ou sur un tapis), la transporte au bout d'un câble, et la lâche au deuxième appui. Sur mobile : bouton « Grappin ».
- Clic ou tap : aller à un endroit. Clic sur un bâtiment ou sur la barre du bas : y aller automatiquement.
- Molette : zoom. Échap : fermer le panneau.
- Six caisses dorées sont cachées dans l'usine. Les trouver toutes débloque le drone doré.
- Bouton « Version CV » : tout le contenu sur une page classique et imprimable. C'est aussi la page de secours si WebGL n'est pas disponible.

### Paramètres d'URL (aperçus et tests)

`?play` saute l'intro, `?allon` met toute l'usine en marche, `?at=ai` place le drone devant un module, `?zoom=1.8` éloigne la caméra, `?debug` expose quelques objets internes dans la console (`__drone`, `__nature`, `__zones`…) pour les tests.

## Mettre en ligne

C'est un site statique : n'importe quel hébergeur gratuit convient.

- **GitHub Pages** : pousser le dossier dans un dépôt public, puis Settings → Pages → branche `main`, dossier `/`.
- **Netlify / Vercel / Cloudflare Pages** : glisser-déposer le dossier, sans commande de build.
