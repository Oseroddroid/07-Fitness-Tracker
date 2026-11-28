# Projet 07 — Fitness Tracker (React + Express + JSON)

Suivi de séances de sport construit **de zéro** : ajout, modification, suppression, filtres, objectifs hebdomadaires et tableau de bord avec statistiques.

## Démarrage

⚠️ **Il faut garder DEUX terminaux ouverts en même temps.** Si tu fermes un terminal, le serveur s'arrête et le navigateur affiche `ERR_CONNECTION_REFUSED`.

Les ports utilisés sont **5004** pour l'API et **5176** pour l'interface (5001 et 5173 sont déjà pris par le projet 01).

**Astuce réseau** : le registre npm par défaut est très lent ici. Utilise le miroir (une seule fois) :
```powershell
npm config set registry https://registry.npmmirror.com
```

### Terminal 1 — Backend
```powershell
cd backend
npm install
npm run dev
```
→ API sur `http://localhost:5004` (laisser ce terminal ouvert)

> Aucun MongoDB à installer : les séances et les objectifs sont stockés dans **`backend/data/workouts.json`**. Ce fichier est créé automatiquement au premier lancement avec 5 séances de démo, et **les modifications sont conservées** au redémarrage.
> Pour vider la base : supprime `backend/data/workouts.json`, puis relance le backend (le seed remettra les 5 séances).

### Terminal 2 — Frontend
```powershell
cd frontend
npm install
npm run dev
```
→ Interface sur `http://localhost:5176` (laisser ce terminal ouvert)

Ouvre ensuite **http://localhost:5176** dans le navigateur.

## Scripts pratiques (Windows)

```powershell
.\status.ps1   # état des dépendances, des ports et des processus
.\start.ps1    # lance les deux serveurs dans deux fenêtres séparées
```

> `start.ps1` ne fait que lancer `npm run dev` : lance d'abord `npm install` dans `backend/` et `frontend/` si `node_modules` n'existe pas encore.

## Vérification rapide

```powershell
Invoke-RestMethod http://localhost:5004/api/health
Invoke-RestMethod http://localhost:5004/api/workouts
Invoke-RestMethod "http://localhost:5004/api/workouts?type=Cardio&sort=durationDesc"
Invoke-RestMethod http://localhost:5004/api/goals
Invoke-RestMethod http://localhost:5004/api/stats
```

## Routes de l'API

| Méthode | URL | Action |
|---|---|---|
| GET | `/api/health` | Vérification que l'API répond |
| GET | `/api/workouts` | Liste avec filtres `type`, `date`, `from`, `to` et tri `sort` |
| GET | `/api/workouts/:id` | Une séance |
| POST | `/api/workouts` | Créer une séance |
| PUT | `/api/workouts/:id` | Modifier une séance |
| DELETE | `/api/workouts/:id` | Supprimer une séance |
| GET | `/api/goals` | Objectifs hebdomadaires |
| PUT | `/api/goals` | Mettre à jour les objectifs |
| GET | `/api/stats` | Statistiques globales, semaine courante et répartition par type |

## Structure des docs

| Fichier | Contenu |
|---|---|
| `docs/GUIDE.md` | Explication **ligne par ligne** de tous les fichiers |
| `docs/FICHES.md` | Schémas Mermaid, tables, vocabulaire, méthode de réécriture |
| `docs/RECONSTRUCTION.md` | Exercices à trous à recopier de mémoire |
| `docs/EXAMEN.md` | Examen de fin de projet (à faire **sans** regarder le code) |
| `docs/CORRIGE.md` | Corrigé — à n'ouvrir **qu'après** l'examen |
| `docs/ORAL.md` | Script d'explication orale de 5 à 7 minutes |

## Parcours recommandé

1. Lire `docs/FICHES.md` (10 min).
2. Lire `docs/GUIDE.md` en suivant l'ordre des fichiers.
3. Lancer l'app et jouer avec l'interface.
4. Recopier les fichiers dans `reconstruction/` sans regarder.
5. Passer `docs/EXAMEN.md`, puis comparer avec `docs/CORRIGE.md`.
6. Passer au projet suivant.
