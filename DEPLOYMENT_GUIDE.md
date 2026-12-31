# Deploy QuizScan Pro

Use Node 24.12 or newer on both services. Deploy the API, database rules and web client together during a quiet period. Earlier web clients submit directly to Firestore and cannot submit after the rules change.

## 1. Firebase

Use a single Firebase project for the frontend and backend. Enable Email/Password authentication and create a Firestore database. Register the deployed frontend domain under Authentication → Authorized domains.

From the repository root, review `firestore.rules` and `firestore.indexes.json` against existing production configuration. Preserve any rules and indexes for other apps sharing the project. With the Firebase CLI signed in, deploy the reviewed configuration to the intended project.

```sh
firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
```

Wait for the notifications index to finish building. Students now load quiz questions through the API. The teacher who owns the quiz can read its submissions and update feedback. New quizzes are active immediately. Existing drafts can be activated in My Quizzes.

## 2. Express backend

Set the service root to `backend`, build with `npm ci` and start with `npm start`. The Render blueprint is in `backend/render.yaml`. Use a single instance for in-memory leaderboard presence and enable WebSocket connections.

For local development copy `backend/.env.example` to `backend/.env`. For deployment use the host's environment variables and secret store.

- Set `CLIENT_URL` to the exact frontend origin, including HTTPS and no trailing slash.
- Provide Firebase Admin access through Application Default Credentials or the server secret `FIREBASE_SERVICE_ACCOUNT_JSON` containing the complete service account JSON on one line. Use the same project as the web client. Keep key files outside the repository.
- Set `GROQ_API_KEY` for image generation of quiz questions, text PDFs and teacher chat. The optional variables `GROQ_TEXT_MODEL` and `GROQ_VISION_MODEL` select available models. The latter must accept [Groq vision input](https://console.groq.com/docs/vision). Without an AI key teachers can still write questions manually.
- The host may supply `PORT`. Locally it defaults to 5000. Check `/health` for process availability, then verify authenticated quiz access separately.

## 3. Vite frontend

Set the Vercel project root to `frontend`, use `npm ci` then `npm run build`, and publish `dist`. Set all Firebase web configuration values listed in `frontend/.env.example` and set `VITE_BACKEND_URL` to the public HTTPS backend origin. Redeploy after changing these values. Never prefix an Admin credential or Groq key with `VITE_`.

For local development copy `frontend/.env.example` to `frontend/.env.local` and use `npm run dev`. When testing from a phone, use the reachable hostname of the backend instead of localhost and set the matching frontend origin on the server.

## 4. Verify before opening a class

Run `npm test` in `backend` and `npm run build` in `frontend`. Use separate teacher and student test accounts. Publish a manual quiz, enter the code, check both leaderboards and let the final answer time out. Compare the student's result with the teacher's submission. Verify that closing a second quiz stops play and that feedback appears in My Results.

Try a text PDF and a JPEG with AI enabled. The scanner accepts text PDFs up to 20 MB and 60,000 extracted characters, and JPEG, PNG or WebP images up to 3 MB. Larger documents must be split. Review generated questions before publishing.
