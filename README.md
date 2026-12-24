# Carte interactive – Grand Est

Carte fixe de la région Grand Est. Un clic sur un point ouvre une modale avec l'adresse du lieu et les contacts (responsable de formation, assistance de formation, formateurs accompagnateurs, formateurs métiers).

> Les données actuelles sont **fictives**.

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. (Un double-clic sur `index.html` ne fonctionne pas : le navigateur bloque la lecture de `lieux.json`.)

## Modifier les données

1. Éditer `lieux.json` (lieux et contacts), `formations.json` (trigramme, nom complet et type) ou `types.json` (types de métiers et couleurs).
2. Vérifier : `node scripts/verifier-lieux.js`
3. Commit puis push sur `main` : le site est publié automatiquement.

Pour relever les coordonnées d'un point, ouvrir `outil-reperage.html` en local.

## Déploiement

Le workflow `.github/workflows/deploy.yml` vérifie `lieux.json` puis publie sur GitHub Pages à chaque push sur `main`. Détails dans [GUIDE.md](GUIDE.md).
