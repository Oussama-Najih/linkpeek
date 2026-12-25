# LinkPeek

Application mobile qui affiche, dans un seul endroit, les publications reçues par lien (TikTok, Instagram, YouTube, X, Facebook, Reddit), sans ouvrir le réseau social.
Développée en JavaScript avec React Native et Expo SDK 58.

## Lancer dans Expo Go

```bash
npm install
npx expo start --go
```

Scannez le QR code avec Expo Go. Dans WhatsApp ou TikTok, copiez un lien, ouvrez LinkPeek et touchez **Coller le lien copié**.

## Créer l'APK Android

Expo Go ne peut pas apparaître dans le menu de partage des autres applications. L'application installée le peut :

```bash
npx eas-cli@latest build --platform android --profile preview
```

Installez l'APK, puis utilisez **Partager > LinkPeek** depuis n'importe quelle application. Un compte Expo gratuit est nécessaire.

## Fonctionnalités

- Code PIN, redemandé après un délai réglable
- Réception d'un lien par le menu Partager ou par collage, même application verrouillée
- Titre, description, auteur, date et image, selon ce que le site rend public
- Lecture de la publication dans l'application
- Historique avec recherche et filtre, consultable hors ligne
- Nombre maximum de liens, export et import d'une sauvegarde

## Limites

- Publications publiques seulement. Les contenus privés demandent une connexion au réseau social.
- Une publication Facebook ordinaire ne donne ni titre ni date, contrairement à une annonce Marketplace.
- Sans Internet, les liens enregistrés restent lisibles, mais les publications ne s'ouvrent pas.
- Le code PIN verrouille l'application ; l'historique lui-même n'est pas chiffré.

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/app/(tabs)/index.js` | Accueil : coller un lien, derniers liens |
| `src/app/(tabs)/history.js` | Historique : recherche et filtre |
| `src/app/settings.js` | Réglages |
| `src/app/change-pin.js` | Modifier le code PIN |
| `src/LockScreen.js`, `src/LockContext.js`, `src/pin.js` | Verrouillage et vérification du code |
| `src/PostsContext.js` | État partagé : liens enregistrés |
| `src/links.js` | Trouve et nettoie les liens, reconnaît le site |
| `src/preview.js`, `src/details.js` | Charge et lit les détails d'une publication |
| `src/complete.js`, `src/pictures.js` | Complète les liens incomplets, garde les images |
| `src/history.js`, `src/backup.js` | Stockage de l'historique et sauvegarde |
| `src/Viewer.js`, `src/PostFrame.js` | Affiche la publication |
| `src/useSharedText.js` | Reçoit les liens du menu Partager |
