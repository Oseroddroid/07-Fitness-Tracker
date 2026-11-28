# Script d'explication orale — Projet 07 (5 à 7 minutes)

À réciter **sans regarder le code**. Les phrases en italique sont les transitions.

---

## 1. Présentation générale (30 s)

> « Ce projet est un suivi de séances de sport full-stack. Le frontend React tourne sur le port 5176, le backend Express sur le port 5004, et les données sont dans un simple fichier JSON, `backend/data/workouts.json`. Ce fichier contient deux choses : un tableau de séances et les objectifs hebdomadaires. Au premier lancement, le seed insère 5 séances de démo. Le backend expose huit routes utiles plus une route de santé, et le frontend consomme ces routes via un client `fetch` centralisé. »

*« Je vais d'abord présenter le backend, de bas en haut, puis le frontend. »*

## 2. Le contrat de données — `models/Workout.js` (50 s)

> « Je commence par la validation, parce que c'est le contrat du projet. `validateWorkout` renvoie un objet `clean` qui ne contient que les champs autorisés : une date au format AAAA-MM-JJ pas dans le futur, un type choisi dans une liste fermée avec `Autre` par défaut, une durée entière entre 1 et 1440 minutes, des calories entières entre 0 et 10 000, et une note facultative de 200 caractères maximum.
> Pour la date, je construis un objet à midi UTC puis je compare sa version ISO à la chaîne reçue : ça refuse par exemple le 31 février, et la comparaison lexicale avec la date du jour refuse le futur. Le paramètre `partial: true` permet de n'envoyer qu'un seul champ lors d'une mise à jour. Si une règle est violée, je jette une erreur `ValidationError` avec un objet `errors`, exactement au format attendu par le middleware d'erreur. J'ai aussi `validateGoals` pour les deux entiers `minutes` et `sessions`.
> Les horodatages ne sont pas calculés ici : c'est le contrôleur qui les ajoute à l'écriture. »

*« Une fois le contrat défini, je peux écrire la logique qui lit et écrit le fichier. »*

## 3. Le stockage — `config/db.js` (40 s)

> « `config/db.js` reconstruit le chemin absolu vers `data/workouts.json` avec `import.meta.url` et `path.resolve`. `connectDB` crée le dossier avec `fs.mkdir({ recursive: true })`, crée le fichier s'il n'existe pas avec un tableau vide et les objectifs par défaut 300 minutes / 5 séances, puis appelle `seedWorkouts` via un import dynamique pour éviter un cycle d'imports.
> `readStore` est importante : elle garantit toujours la forme `{ workouts: [], goals: {...} }` même si le fichier a été écrit à la main. `writeStore` écrit tout l'objet d'un seul coup, avec une indentation de 2. Il y a aussi `writeWorkouts` et `writeGoals` qui lisent le store, ne modifient qu'une propriété, puis réécrivent — c'est comme ça qu'on ne perd jamais les objectifs. »

*« Passons aux contrôleurs. »*

## 4. Les contrôleurs — `controllers/workoutController.js` (1 min 30)

> « J'ai huit contrôleurs. `getWorkouts` lit `req.query`, charge le fichier, puis filtre le tableau avec `filter()` : filtre exact sur le type, sur une date, et bornes `from`/`to`. Comme les dates sont des chaînes `AAAA-MM-JJ`, la comparaison lexicale fonctionne. Je traduis ensuite le paramètre de tri grâce à un dictionnaire de fonctions de comparaison, avec un repli sécurisé sur `newest` ; le départage entre deux séances du même jour se fait sur `createdAt`.
> Pour un id, je vérifie d'abord le format avec une regex de 24 caractères hexadécimaux, sinon je jette une erreur 400. Je cherche ensuite avec `find` sur `_id`. Si la séance n'existe pas, je jette un 404.
> La création appelle `validateWorkout`, ajoute `_id` généré avec `randomBytes(12)`, les deux horodatages, pousse la séance dans le store puis réécrit **tout** le fichier, et renvoie 201. La mise à jour utilise `findIndex`, valide avec `partial: true`, puis reconstruit l'objet avec `{ ...ancien, ...clean, updatedAt }` — l'ordre des spreads est essentiel. La suppression utilise `splice`.
> `getGoals` et `updateGoals` sont courts : validation des deux entiers puis `writeGoals`.
> `getStats` calcule les totaux de minutes et calories sur toutes les séances, le nombre de séances, puis isole la semaine courante entre le lundi et le dimanche en UTC. `minutesReached` et `sessionsReached` comparent ces totaux aux objectifs, et `goalsMet` exige les deux. Enfin, `byType` parcourt la liste fermée des types pour donner le compte et les minutes de chacun, même à zéro. »

*« Mais ces fonctions sont asynchrones : qui attrape leurs erreurs ? »*

## 5. Le wrapper, les erreurs et l'assemblage (1 min)

> « `asyncHandler` enveloppe le contrôleur, appelle sa Promise et transmet le rejet à `next`. C'est nécessaire avec Express 4, qui ne capture pas les erreurs des fonctions async automatiquement.
> Dans `errorMiddleware`, j'ai deux middlewares. `notFound` fabrique une erreur 404 avec la méthode et l'URL, puis appelle `next`. `errorHandler`, lui, a quatre paramètres — c'est comme ça qu'Express le reconnaît. Quand l'erreur porte le nom `ValidationError`, il concatène tous les messages de `err.errors` et renvoie 400. Sinon il garde le statut attaché, ou 500 par défaut. Il renvoie toujours le même format JSON avec un champ `message`, ce qui simplifie le frontend.
> `app.js` configure Express dans un ordre précis : CORS d'abord pour autoriser le port 5176, puis `express.json` pour remplir `req.body`, puis une route de santé, puis le montage du routeur sur `/api`, et enfin les deux middlewares d'erreur **à la toute fin**. Si `notFound` était avant les routes, tout serait 404.
> `routes/workoutRoutes.js` ne contient aucune logique : juste les associations verbe + chemin + contrôleur. `server.js` appelle `dotenv.config` en premier, attend `connectDB` avec `await`, puis `app.listen`. Le seed, lui, insère cinq séances de démo seulement si la base est vide, avec un garde-fou pour ne jamais écraser les données de l'utilisateur. »

*« Passons maintenant au client. »*

## 6. Le client HTTP et l'état — `api/workouts.js`, `WorkoutContext.jsx` (1 min 15)

> « Toutes les requêtes passent par `api/workouts.js`. La fonction `request` centralise fetch, les headers JSON, la lecture de la réponse et la gestion de `response.ok`. La garde sur le statut 204 évite de parser un corps vide. Le spread de `options` est placé **avant** `headers` pour que notre Content-Type ne soit pas écrasé. Les fonctions ne sont que des wrappers autour de cette fonction.
> Le contexte React détient cinq états : workouts, goals, stats, loading et error. `loadWorkouts` est mémoïsé avec `useCallback` — c'est important, sinon sa référence changerait à chaque rendu et le `useEffect` de `WorkoutList` tournerait en boucle. Les actions utilisent des mises à jour immuables avec les formes fonctionnelles de `setState` : `map` pour l'édition, `filter` pour la suppression, jamais `push`. Après chaque modification, je recharge les statistiques pour que le tableau de bord reste cohérent. Le tout est exposé via `useMemo` et consommé par le hook `useWorkouts`. »

*« Comment les pages utilisent-elles tout ça ? »*

## 7. Les composants — liste, formulaire, objectifs, statistiques (1 min 15)

> « `App.jsx` déclare six routes, dont une route joker. Les pages de création et d'édition partagent `WorkoutForm` : une prop `initialValues` pré-remplit les champs en édition, et `onSubmit` reçoit des nombres convertis explicitement parce que les inputs `type="number"` renvoient des chaînes. Le composant `Field` est défini en dehors de `WorkoutForm` pour ne pas perdre le focus à chaque frappe.
> `WorkoutList` garde les cinq filtres dans un objet et utilise un `useEffect` avec debounce de 250 ms ; la fonction de retour annule le timer précédent. J'affiche trois états : chargement, liste vide, grille de `WorkoutCard`. La suppression passe par une confirmation navigateur.
> `GoalsPanel` synchronise ses champs avec les objectifs reçus du contexte et sauvegarde les deux entiers. `StatsPanel`, lui, demande les stats au montage, affiche quatre cartes, deux barres de progression plafonnées à 100 %, et la répartition par type avec des barres dont la largeur est calculée par rapport au maximum. »

*« Pour finir, le démarrage et la vérification. »*

## 8. Démarrage, style, vérification (30 s)

> « `main.jsx` monte l'application dans le div root, avec `BrowserRouter` puis `WorkoutProvider` autour de `App`. Vite est configuré sur le port 5176 dans `vite.config.js`, et `backend/.env.example` indique le port 5004 et l'origine CORS 5176. Le CSS utilise des variables dans `:root`, un thème vert, et des grilles responsive avec `minmax`.
> Deux scripts Windows aident : `start.ps1` ouvre les deux serveurs dans deux fenêtres, `status.ps1` vérifie les paquets et les ports. Enfin, un examen en cinq parties teste la compréhension, la prédiction, l'écriture de mémoire, le débogage et cette explication orale ; le corrigé ne s'ouvre qu'après. »

---

## Questions que l'examinateur peut poser et réponses courtes

| Question | Réponse en une phrase |
|---|---|
| Pourquoi CORS ? | Le navigateur bloque sinon les appels du port 5176 vers le port 5004. |
| Pourquoi un fichier JSON ? | Aucun serveur de base à installer, et les données survivent au redémarrage. |
| Différence 400 / 404 ? | 400 = entrée invalide ; 404 = ressource absente. |
| Pourquoi lire tout le store avant d'écrire ? | Pour ne pas écraser les objectifs en même temps que les séances. |
| Pourquoi useCallback ? | Pour garder une référence stable et éviter les effets en boucle. |
| Pourquoi le debounce ? | Pour ne pas envoyer une requête à chaque modification de filtre. |
| Pourquoi l'ordre des spreads en PUT ? | `...clean` doit écraser l'ancien objet, pas l'inverse. |
| Comment sont calculés les objectifs atteints ? | Sur les séances de la semaine en cours, minutes et séances doivent toutes deux atteindre le seuil. |
| Pourquoi Field hors de WorkoutForm ? | Sinon l'input est remonté à chaque frappe et perd le focus. |
| Où sont les données ? | Dans `backend/data/workouts.json`, créé avec 5 séances et des objectifs au premier lancement. |
