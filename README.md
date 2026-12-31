<p>
  <img src="icon-192.png" width="72" alt="Icône de rev.">
</p>

# rev.

**Réviser. Retenir. Progresser.**

rev. est une application web de flashcards et de QCM avec répétition espacée, pensée pour préparer un concours. Elle s'utilise au quotidien sur iPad, iPhone et Mac.

C'est un projet personnel, en français. Toute l'interface tient dans un seul fichier, `index.html`, sans framework ni étape de compilation.

![Trois écrans de rev. sur iPhone : les dossiers d'un semestre, un QCM corrigé et les statistiques](docs/apercu.png)

*Captures faites avec des données fictives.*

## Ce que l'on peut faire

**Réviser**
- Flashcards à retourner, notées par bouton, par glissement ou au clavier : Oubliée, Difficile, Bien, Facile.
- QCM à plusieurs bonnes réponses, avec une explication après la correction.
- Prochaine révision de chaque carte calculée par l'algorithme FSRS-5.
- Séance quittée en route à reprendre depuis l'accueil.
- Examens blancs chronométrés, qui ne changent pas le planning de révision.

**Préparer un examen**
- Une date d'examen par dossier. Les révisions sont toutes placées au plus tard 8 jours avant, puis tout reste disponible jusqu'au jour J.
- Un dossier dont l'examen est passé n'est plus proposé, mais on peut toujours l'ouvrir et le réviser.
- Des statistiques centrées sur l'examen : cartes acquises, charge des 14 prochains jours, cours à reprendre.

**Organiser ses cours**
- Dossiers et sous-dossiers, affichés en liste, en icônes ou en colonnes.
- Glisser-déposer, y compris de plusieurs éléments avec plusieurs doigts.
- Recherche dans les dossiers, les paquets, les cartes et les questions.

**Créer des cartes à partir d'un cours**
1. Copier la consigne fournie par l'app et l'envoyer à une IA, avec le cours.
2. Coller la réponse dans l'app.
3. Vérifier l'aperçu, puis créer le cours.

Les cartes peuvent aussi être écrites à la main et contenir des images.

**Garder ses données**
- Les données sont enregistrées sur l'appareil : l'app s'ouvre et s'utilise sans connexion après la première visite.
- La synchronisation entre appareils est facultative. Elle passe par un code personnel.
- Sauvegarde et restauration dans un fichier JSON, copies automatiques sur l'appareil, corbeille de 30 jours.
- Export d'un cours ou d'un dossier : fichier pour une autre personne qui utilise l'app, PDF ou papier, Anki, Quizlet, texte.

## Lancer l'app en local

Il n'y a rien à installer pour l'app elle-même. Il faut seulement un petit serveur web, par exemple celui de Python :

```bash
python3 -m http.server 8000
```

Ouvrir ensuite <http://localhost:8000>.

Un code de synchronisation saisi en local se connecte à la vraie base. Pour faire des essais, ne pas en saisir.

## Contenu du dépôt

| Élément | Rôle |
|---|---|
| `index.html` | Toute l'application : structure, styles et code |
| `sw.js` | Ouverture rapide et hors connexion. Garde la page et les icônes, jamais les cartes |
| `_headers` | Règles de cache pour Cloudflare Pages |
| `manifest.webmanifest` | Installation sur l'écran d'accueil |
| `favicon.svg`, `*.png` à la racine | Icônes |
| `tests/` | Tests automatiques, voir [`tests/README.md`](tests/README.md) |
| `serveur/` | Fonction SQL ajoutée à la base pour les envois simultanés |
| `docs/` | Image de cette page |
| `CLAUDE.md` | Journal du projet : décisions, causes des bugs, règles de travail |

## Mettre en ligne

Le site est hébergé sur Cloudflare Pages et déposé à la main. Un envoi sur GitHub ne le met pas à jour.

1. Changer la constante `BUILD` dans `index.html`. C'est elle qui déclenche la mise à jour sur les appareils.
2. Lancer les tests dans les deux modes (voir plus bas).
3. Déposer ensemble ces 9 fichiers, et eux seuls :

   ```text
   index.html
   sw.js
   _headers
   manifest.webmanifest
   favicon.svg
   apple-touch-icon.png
   icon-192.png
   icon-512.png
   icon-maskable-512.png
   ```

## Tests

Les tests pilotent un vrai navigateur (Chromium) avec Playwright. Ils utilisent des données fictives et un serveur simulé : rien ne part sur Internet.

Il faut Node.js, Playwright et une copie complète du dépôt, car certains tests comparent l'app à d'anciennes versions.

```bash
node tests/run.js
```

```bash
REV_JSONB=1 node tests/run.js
```

Le second mode imite la façon dont la base range les données. Il a déjà révélé un bug que le premier ne voyait pas.

Pour lancer un seul groupe de tests, ajouter une partie du nom du fichier :

```bash
node tests/run.js menu
```

## Synchronisation

La base est un projet Supabase (PostgreSQL). L'app n'accède jamais directement aux tables : elle passe uniquement par des fonctions. Le code de synchronisation n'est pas envoyé tel quel, seule son empreinte SHA-256 l'est.

Quand deux appareils modifient le même paquet, les changements sont fusionnés carte par carte.

Le dépôt ne contient pas de quoi recréer la base : les tables et les premières fonctions ont été créées directement dans Supabase.

## Limites connues

- Les tests automatiques tournent dans Chromium. Safari, le navigateur principal sur iPad et iPhone, n'est vérifié qu'à l'usage.
- Le code de synchronisation est la seule protection des données en ligne. Il ne faut pas le partager.
- L'app n'existe qu'en français.

## Licence

Aucune licence n'est définie. Le code est consultable, mais sa réutilisation n'est pas autorisée par défaut.
