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

The repository root is the application directory, with `src/server.js` as the
entry file. Use Node.js 22.x. The root `postinstall` script builds the client
during dependency installation, while npm is available. The Vite build tools
are regular client dependencies so production installs include them.

Configure `MONGODB_URI` and `JWT_SECRET` in Hostinger's environment variables.
Set `CLIENT_ORIGIN` to the deployed site origin if it differs from the default.
The server trusts one reverse-proxy hop so Express can use the forwarded client
IP for rate limiting.
