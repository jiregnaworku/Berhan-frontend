# Berhan Service Desk frontend

This React application provides the Ambassador, Service Desk Manager, and Branch Manager workspaces. Authentication and application data are served by the Laravel API; there are no mock login accounts.

## Local development

Start Laravel from `berhan-ambassadors-backend`:

```powershell
php artisan serve --host 127.0.0.1 --port 8000
```

Then run the frontend from this directory:

```powershell
npm ci
npm run dev
```

The Vite development server proxies `/api` requests to the local Laravel server. Create the initial manager account with `php artisan app:bootstrap-admin` after configuring the database and running migrations.

## Production build

```powershell
npm ci
npm run build
```

The production build is written to `berhan-ambassadors-backend\public\app` and served by the Laravel application on the same internal IIS site. Frontend assets, including the bank logo, are bundled or served locally; the application does not load external fonts or images.
