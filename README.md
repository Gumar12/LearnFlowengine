# LearnFlow Engine

LearnFlow Engine is a Next.js App Router MVP for turning study material into interactive spaced-repetition decks. It supports local authentication, deck creation from uploaded text, persisted cards, SM-2 review scheduling, image-generation job enqueueing, and a card playground for validating interactive card behavior.

## Implemented Flows

- Register, log in, and access authenticated app routes through signed session cookies.
- Upload source text, profile it with the text AI integration, generate a persisted deck, and enqueue eligible generated cards for image creation.
- View a deck and render supported card types: flashcards, quizzes, terminal puzzles, fill-in-the-blanks, and spot-the-flaw cards.
- Review due cards with SM-2 scheduling updates through the review API.
- Queue card image jobs through a local development fallback or BullMQ when Redis is configured.
- Run the image worker entrypoint for production-style BullMQ processing.

## Routes

- `/` - public entry/login-register landing when unauthenticated; authenticated deck dashboard after sign-in.
- `/decks/new` - upload and generate a new deck.
- `/decks/[deckId]` - view a persisted deck and its cards.
- `/review` - review queue UI for due cards.
- `/playground/cards` - local playground for interactive card components.

Authentication routes also exist for `/login` and `/register`.

## Scripts

- `npm run dev` - start the local Next.js development server.
- `npm run build` - create a production Next.js build.
- `npm run start` - serve a production build.
- `npm run lint` - run ESLint.
- `npm run typecheck` - run TypeScript without emitting files.
- `npm test` - run Vitest once.
- `npm run test:watch` - run Vitest in watch mode.
- `npm run worker:images` - start the BullMQ image worker.

## Environment

Configure environment variables through your local environment manager. Do not commit real secrets.

- `DATABASE_URL` - PostgreSQL connection string for Prisma and live database access. Required for `npx prisma migrate dev` and any live DB-backed app flow.
- `NEXTAUTH_SECRET` - secret used for signed session cookies. Required in production.
- `DEEPSEEK_API_KEY` - enables live text profiling and deck generation through the text AI integration.
- `FAL_KEY` - enables live Fal image generation.
- `STORAGE_ENDPOINT` - object storage endpoint for permanent generated image uploads.
- `STORAGE_ACCESS_KEY_ID` - object storage access key id.
- `STORAGE_SECRET_ACCESS_KEY` - object storage secret access key.
- `STORAGE_BUCKET` - object storage bucket for generated images.
- `REDIS_URL` - Redis connection string for production BullMQ image queues and `npm run worker:images`.

The image queue has a local fallback where coded for tests and development when `REDIS_URL` is not set. The production worker requires `REDIS_URL`.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Configure required local environment variables without committing secret values.

3. Validate the Prisma schema:

```bash
npx prisma validate
```

If `DATABASE_URL` is not configured, mark migration work as blocked with `BLOCKED_DATABASE_URL`. A command-scoped placeholder is acceptable only for `npx prisma validate`; do not use a placeholder for `npx prisma migrate dev`.

4. Apply database migrations when a real PostgreSQL `DATABASE_URL` is configured:

```bash
npx prisma migrate dev
```

5. Start the app:

```bash
npm run dev
```

6. Start the image worker when Redis and image-generation dependencies are configured:

```bash
npm run worker:images
```

## Verification

Run the full Task 8 verification set before claiming a change is complete:

```bash
npm run lint
npm run typecheck
npm test
npm run build
rg "new RegExp|eval\(|Function\(|dangerouslySetInnerHTML" src tests
```

The static guard should return no matches.

## Operational Notes

- `DATABASE_URL` is required for Prisma migrations and live DB-backed app behavior.
- `NEXTAUTH_SECRET` is required for signed sessions in production.
- `DEEPSEEK_API_KEY` is required for live text AI calls.
- `FAL_KEY` plus the storage variables are required for live generated image storage.
- `REDIS_URL` is required for the production BullMQ worker; tests and some development paths use the coded local queue fallback.
- `design/remix-source/**` is reference-only and should be treated as read-only.
- Terminal puzzle validation accepts exact command strings only. It does not execute user-supplied regular expressions.
