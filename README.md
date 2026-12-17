# Prépa Builder

Générateur de plans d'entraînement course à pied, du 5 km au marathon ou la distance de ton choix : allures, phases, calendrier et auto-régulation selon tes ressentis.

Démo : https://julesjg8.github.io/prepa-builder/

Les plans sont enregistrés uniquement dans le navigateur de chaque utilisateur.

## Mise en ligne sur Netlify

Le site est statique : aucune étape de construction. `netlify.toml` contient la configuration (dossier publié, en-têtes de sécurité, cache).

1. Sur netlify.com : **Add new site › Import an existing project › GitHub**, choisir ce dépôt.
2. Laisser les réglages proposés (ils viennent de `netlify.toml`) et publier.
3. **Domain management** : ajouter le nom de domaine acheté (OVH, Gandi…) et suivre les indications DNS.
4. Chaque envoi sur `main` met le site à jour ; chaque branche ou pull request a son lien d'aperçu.

## Changement d'adresse sans perte de progression

Les plans sont liés à l'adresse du site. Pour que personne ne perde son suivi :

1. **Garder l'ancienne adresse en ligne** (GitHub Pages) pendant la transition.
2. Dans `index.html`, remplir `NEW_SITE` (ex. `'https://prepabuilder.fr/'`) et envoyer la mise à jour : sur l'ancienne adresse, un bandeau **Transférer mes plans** apparaît.
3. Le transfert copie tout (plans, ressentis, records, parcours) vers la nouvelle adresse, sans rien effacer.
4. Solution de secours pour tous : **Paramètres › Sauvegarder mes plans** puis **Restaurer une sauvegarde**.

## Avant la mise en ligne commerciale

- Ajouter dans `mentions-legales.html` le numéro SIRET et une adresse e-mail de contact (obligatoires pour vendre), et l'e-mail aussi dans `confidentialite.html`.
- Mettre à jour la politique de confidentialité avant d'ajouter comptes, paiement ou statistiques.
- Polices hébergées dans `fonts/` (licence OFL, voir `fonts/LICENCES.txt`) : aucun appel à Google Fonts.
