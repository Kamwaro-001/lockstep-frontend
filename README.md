# LockstepFrontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Deploying to Cloudflare Workers

This app is deployed as a Cloudflare Worker with Static Assets (not Cloudflare Pages). `wrangler.jsonc` points Wrangler at the Angular output in `dist/`, enables SPA route fallback, and routes `/v1/*` and `/p/*` through `worker.js` to the backend.

Set `LOCKSTEP_BACKEND_URL` in the Worker’s production **Settings → Variables and Secrets** to the HTTPS Cloud Run service origin, without a path. `keep_vars` is enabled so Wrangler deployments preserve dashboard-managed variables.

From the project root, build and deploy with Wrangler:

```bash
npm ci
npm run build
npx wrangler login
npx wrangler deploy
```

Attach the production hostname to the Worker under **Settings → Domains & Routes**. If the configured backend URL changes, update the Worker variable and deploy the updated Worker.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
