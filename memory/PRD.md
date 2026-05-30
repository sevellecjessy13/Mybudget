# PRD - Suivi Financier Personnel

## Problem Statement Original
Construire un outil de suivi de finance personnelle mensuelle avec règle 50/30/20:
- 50% revenus = charges (loyer, assurance, courses, abonnements + catégories personnalisées)
- 30% revenus = loisirs (saisie au fur et à mesure)
- 20% revenus = épargne (modifiable manuellement ou ajusté si charges > 50%)
- Profils: Standard (50/30/20), Fêtard (50/40/10), Rat (50/15/35), Personnalisé (% libre)

## User Personas
- Utilisateur lambda souhaitant suivre son budget mensuel et atteindre des objectifs d'épargne
- Profil adaptable selon style de vie (épargnant rigoureux ou fêtard)

## Architecture
- **Backend**: FastAPI + MongoDB (Motor async)
- **Frontend**: React + Tailwind + Shadcn UI + Recharts
- **Design**: Organic & Earthy (vert forêt, sable, terracotta)
- **Devise**: EUR (€)
- **Pas d'authentification** (app personnelle locale)

## Core Requirements (Static)
1. Gestion des revenus mensuels multiples avec noms personnalisés
2. Gestion des charges avec nom personnalisé + catégorie
3. Gestion des loisirs nommés (sans catégorie)
4. 4 profils budgétaires + profil personnalisé avec slider circulaire (0-45%)
5. Calcul automatique de la répartition selon le profil
6. Ajustement automatique de l'épargne si charges > 50%
7. Épargne réelle saisie séparément de l'épargne théorique
8. Navigation entre mois (historique)
9. Vue annuelle avec graphique comparatif
10. Objectifs d'épargne (vacances, événements, projets)

## What's Been Implemented (2026-05-30)

### PWA Mobile (NOUVEAU - 2026-05-30)
- **Progressive Web App** installable sur iOS et Android
- **Service Worker** avec cache offline (network-first pour API, cache-first pour assets)
- **Mode hors ligne** avec banner d'indicateur visuel
- **Notifications de rappel** mensuelles (3 derniers jours du mois) pour saisir l'épargne réelle
- **Prompt d'installation** automatique (Android) + guide visuel (iOS)
- **Manifest PWA** complet avec shortcuts (Tableau de bord, Objectifs, Vue annuelle)
- **Optimisation tactile**:
  - Bottom navigation mobile (3 onglets)
  - Top bar mobile avec accès rapide aux notifications
  - Touch targets min 44px (Apple HIG)
  - Safe-area insets iOS (notch + bottom home indicator)
  - Font-size 16px pour éviter le zoom iOS sur input focus
  - Grille 2x2 responsive sur mobile

### Backend Endpoints (29/29 tests passing)
- `GET /api/profiles` - Liste des 4 profils
- `PUT /api/profiles/personnalise` - Modifier profil personnalisé (0-45%)
- `GET /api/categories` - Liste catégories
- `POST/DELETE /api/categories` - Gestion catégories personnalisées
- `GET/POST/DELETE /api/incomes` - Gestion revenus multiples par mois
- `GET /api/budgets/{m}/{y}` - Budget mensuel
- `GET /api/budgets/year/{y}` - Vue annuelle
- `PUT /api/budgets/profile` - Changer le profil actif
- `PUT /api/budgets/{m}/{y}/actual-savings` - Saisir épargne réelle
- `GET /api/budgets/total-actual-savings` - Cumul épargne réelle
- `GET/POST/PUT/DELETE /api/expenses` - Gestion dépenses (charges + loisirs)
- `GET/POST/PUT/DELETE /api/savings-goals` - Objectifs d'épargne

### Frontend (Layout avec Sidebar)
- **Tableau de bord** (`/`):
  - Sélecteur de profils avec affichage objectifs %/%/% en évidence
  - Icône Settings dédié pour ouvrir le slider du profil Personnalisé
  - 4 cartes résumé (Revenus, Dépenses, Épargne théorique, Épargne réelle)
  - Section Revenus du mois (multiples nommés, jusqu'à 5)
  - Visualisation budgétaire (camembert) avec warning si > 50%
  - Listes séparées Charges (besoins + catégories) et Loisirs (sans catégorie)
  - Section Épargne réelle vs théorique avec cumul total
  - Navigation mensuelle
- **Objectifs** (`/objectifs`):
  - CRUD objectifs d'épargne avec progress bars
  - Quick-add buttons (+10, +50, +100, +500)
  - Cumul d'épargne totale disponible
- **Vue annuelle** (`/annuel`):
  - Graphique à barres comparatif des 12 mois
  - 4 totaux annuels (Revenus, Besoins, Loisirs, Épargne réelle)
  - Navigation entre années

### Composants clés
- `CircularSlider.js`: Slider SVG style bouton de volume (0-45%)
- `ProfileSelector.js`: 4 profils + dialog avec slider circulaire
- `IncomeSection.js`, `ChargesSection.js`, `LoisirsSection.js`
- `ActualSavingsSection.js`: Épargne réelle vs théorique + cumul
- `BudgetVisualization.js`: Camembert avec warning d'overage
- `Goals.js`: Page d'objectifs d'épargne

## Backlog / P1
- [ ] Export PDF/Excel du suivi mensuel ou annuel
- [ ] Mode sombre (dark mode)
- [ ] Notifications/rappels pour saisie épargne réelle en fin de mois
- [ ] Graphique d'évolution de l'épargne sur plusieurs mois
- [ ] Catégories de loisirs (cinéma, restaurant, sport, voyages)
- [ ] Multi-devises

## Backlog / P2
- [ ] Authentification multi-utilisateurs
- [ ] Synchronisation cloud
- [ ] App mobile native
- [ ] Import automatique de relevés bancaires
- [ ] Conseils IA personnalisés selon les habitudes
