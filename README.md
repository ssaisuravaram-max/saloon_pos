# Saloon POS

## Local setup

Install dependencies, then create the root `.env` file:

```powershell
npm install
Copy-Item .env.example .env
```

Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET`
with a long, random value. Do not commit `.env`. For example, generate a
secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The server loads `.env` from the repository root. `MONGODB_URI` and
`JWT_SECRET` are required. `PORT`, `CLIENT_ORIGIN`, and `JWT_EXPIRES_IN` are
optional; they default to `4000`, `http://localhost:5173`, and `8h`.

Start the app with:

```powershell
npm start
```

For deployment, configure `MONGODB_URI` and `JWT_SECRET` as environment
variables in the hosting provider instead of committing a `.env` file.

## Hostinger Node.js app

Configure the app with the repository root as its application directory and
use Node.js 22.12 or newer. Install dependencies with development dependencies
included so Vite is available during the build:

```sh
npm install --include=dev
```

Set the build command to `npm run build` and the start command to
`npm run start:server`. Configure `MONGODB_URI` and `JWT_SECRET` in Hostinger's
environment variables. Set `CLIENT_ORIGIN` to the deployed site origin if it
differs from the default.
