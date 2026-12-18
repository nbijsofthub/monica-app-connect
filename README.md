# Monica App Connect

A mobile-first database-free society and parking management PWA for Monica Classic Apartment.

## Run locally

```powershell
npm install
npm start
```

Open `http://localhost:4200`.

## Demo accounts

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Member | `member` | `member123` |

## Build

```powershell
npm run build
```

The deployable files are written to `dist/monica-app/browser`. For Azure Static Web Apps, set the app location to `/`, leave API location blank, and set output location to `dist/monica-app/browser`.

## Data storage

The application initializes demo society data from `src/app/core/services/seed-data.ts` and persists changes in browser `localStorage`. Use the Admin Config data utilities to export or import JSON backups.
