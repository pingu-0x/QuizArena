# QuizArena — Frontend

Interface web de la plateforme **QuizArena** (QCM chronométrés), construite avec **React 18**, **Vite 6**, **Tailwind CSS**, **Zustand**, **React Router** et **Recharts**.

## Fonctionnalités

- **Authentification par rôle** (`ENSEIGNANT` / `ETUDIANT`) avec JWT et routes protégées.
- **Espace Enseignant** : création, édition, publication et suppression de quiz, quotas par difficulté (`FACILE` / `MOYEN` / `DIFFICILE`), banque de questions globale avec suppression en masse, import **CSV/JSON** avec rapport de rejet, et import depuis **OpenTDB**.
- **Espace Étudiant** : catalogue filtrable/triable avec favoris locaux, passage de quiz chronométré synchronisé avec l'heure du serveur (`server_now`), correction détaillée (uniquement après statut `CORRIGEE`), impression du récapitulatif, profil avec badges et graphiques de progression.
- **Classements** : classement global (podium Top 3 et filtre par catégorie) et classement par quiz.
- **Multilingue & Thème** : Français (`fr`), Anglais (`en`), Arabe (`ar` avec support `RTL`) et mode sombre (`dark`).
- **Résilience API** : bannière de démarrage à froid (*cold start*) si une requête dépasse 3 secondes et gestion centralisée des erreurs `401`.

## Prérequis

- **Node.js** >= 18 (recommandé : 20 ou 22+)
- **npm** >= 9
- **Backend QuizArena** démarré et accessible (par défaut sur `http://localhost:8000`)

## Installation et démarrage

1. Installer les dépendances :
   ```bash
   npm install
   ```

2. Configurer les variables d'environnement (copier `.env.example` vers `.env` et adapter si besoin) :
   ```bash
   cp .env.example .env
   ```
   Variable attendue :
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   ```

3. Lancer le serveur de développement (port `5173` strict) :
   ```bash
   npm run dev
   ```

## Scripts disponibles

| Commande          | Description                                      |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Démarre le serveur de développement Vite (`5173`) |
| `npm run build`   | Compile le projet pour la production dans `dist/` |
| `npm run preview` | Prévisualise le build de production en local      |
| `npm run lint`    | Vérifie le code avec ESLint                       |

## Structure du projet

```text
src/
├── api/          # Client Axios et appels API (auth, quizzes, attempts, students)
├── components/   # Composants réutilisables (Navbar, modales, tableaux, badges...)
├── constants/    # Configuration des catégories (icônes et couleurs)
├── i18n/         # Dictionnaires de traduction (fr.json, en.json, ar.json)
├── pages/        # Pages Enseignant, Étudiant, Auth et Classement
├── store/        # Stores Zustand (auth, i18n, theme, ui)
├── App.jsx       # Définition des routes et layout principal
├── index.css     # Directives Tailwind et styles d'impression
└── main.jsx      # Point d'entrée React
```

## Notes avant déploiement

- Ne jamais commiter `.env`, `node_modules/` ni `dist/` (déjà exclus via `.gitignore`).
- Pensez à configurer la réécriture vers `index.html` sur votre hébergeur SPA (Vercel, Netlify, etc.) pour que le rafraîchissement de routes comme `/student/profile` ou `/teacher` fonctionne sans erreur 404.
