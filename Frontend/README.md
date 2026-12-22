# React + Vite

## Démarrage local de l’application

L’interface lit et enregistre les données avec l’API du backend. Démarrez les deux serveurs dans deux terminaux distincts depuis la racine du dépôt :

```powershell
cd .\Backend
npm install
npm run dev
```

```powershell
cd .\Frontend
npm install
npm run dev
```

En développement, Vite transmet les appels `/api` à `http://localhost:3000`. Le backend crée ou utilise sa base SQLite dans `Backend\database\caisse.db`; ne lancez pas `db:reset` si vous souhaitez conserver les données existantes.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
