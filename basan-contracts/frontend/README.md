# Plateforme de gestion des contrats juridiques — Groupe BASAN

Frontend **React + Vite + TypeScript** implémentant le cahier des charges v1.1
(SHOYA SARLU © 2026) : référentiel contractuel centralisé, cycle de vie des
contrats, workflows de validation, bibliothèque de modèles/clauses, échéances
et alertes, reporting et administration.

## Démarrage

```bash
npm install
npm run dev      # http://localhost:5174
npm run build    # build de production (dist/)
```

## Comptes de démonstration

Mot de passe commun : `demo123`

| Email | Profil |
|---|---|
| `admin@basan.com` | Administrateur |
| `juridique@basan.com` | Équipe juridique |
| `n1@basan.com` | Supérieur hiérarchique (N+1) |
| `client@basan.com` | Simple utilisateur |

L'inscription libre est possible : le compte reste **en attente** jusqu'à
validation par un administrateur (conformément au §7.2 du cahier des charges).

## Fonctionnalités par profil

- **Client** : tableau de bord, demande de création de contrat (wizard 3 étapes),
  dépôt d'un contrat rempli, liste et consultation de ses contrats, recherche.
- **Juridique** : dashboard (demandes entrantes, rédaction, validation),
  création de contrat depuis un modèle avec variables dynamiques `{{variable}}`,
  bibliothèque de modèles et clauses, numérisation (scan → texte éditable),
  calendrier des échéances, gestion des versions avec comparaison (diff).
- **N+1** : pilotage des validations d'équipe, écran de validation
  (approuver / rejeter / demander des modifications), filtres avancés.
- **Administrateur** : dashboards général et analytique, gestion des
  utilisateurs (validation des inscriptions, rôles, rattachement N+1),
  paramétrage des workflows de validation et des alertes (J-90 → J-7),
  import/export massifs CSV/JSON, logs & audit, configuration.

## Architecture

- `src/types.ts` — modèle de données (contrats, versions, workflows, alertes…)
- `src/store/` — store applicatif (Context React) avec persistance
  `localStorage` ; chaque action correspond 1:1 à un futur endpoint REST
  (backend CodeIgniter 4 prévu), ce qui rendra le branchement API trivial.
- `src/pages/` — écrans par domaine (contrats, bibliothèque, admin…)
- `src/components/` — layout (sidebar/topbar/notifications) et UI réutilisable

Les données sont simulées côté navigateur (localStorage). Le bouton
« Réinitialiser les données de démo » (page de connexion ou configuration
admin) restaure le jeu d'essai.
