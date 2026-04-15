# Deployment Guide - QuizScan Pro

This guide will help you deploy the frontend and backend to production so anyone can access the quiz with just a code.

---

## Option 1: Render + Vercel (Recommended - Free & Easy)

### Backend Deployment (Render)

1. **Create Render Account**
   - Go to [render.com](https://render.com) and sign up (free)
   - Connect your GitHub account

2. **Deploy Backend**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Configuration:
     - **Name**: `thinkathon-backend`
     - **Environment**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
     - **Plan**: Free

3. **Add Environment Variables**
   - In Render dashboard, go to your service → Environment
   - Add these variables:
     ```
     NODE_ENV=production
     PORT=5000
     GEMINI_API_KEY=[your API key]
     CLIENT_URL=https://your-frontend-url.vercel.app
     ```

4. **Deploy**
   - Click "Deploy"
   - Wait for deployment (2-3 min)
   - Copy the URL: `https://thinkathon-backend-xxxxx.onrender.com`

---

### Frontend Deployment (Vercel)

1. **Create Vercel Account**
   - Go to [vercel.com](https://vercel.com) and sign up with GitHub

2. **Deploy Frontend**
   - Click "Add New..." → "Project"
   - Import your GitHub repository
   - Configuration:
     - **Framework Preset**: Vite
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`

3. **Add Environment Variables**
   - In Vercel, go to Settings → Environment Variables
   - Add all variables from `frontend/.env.example`:
     ```
     VITE_BACKEND_URL=https://thinkathon-backend-xxxxx.onrender.com
     VITE_FIREBASE_API_KEY=[your value]
     VITE_FIREBASE_AUTH_DOMAIN=[your value]
     VITE_FIREBASE_PROJECT_ID=[your value]
     VITE_FIREBASE_STORAGE_BUCKET=[your value]
     VITE_FIREBASE_MESSAGING_SENDER_ID=[your value]
     VITE_FIREBASE_APP_ID=[your value]
     ```

4. **Deploy**
   - Click "Deploy"
   - Wait for completion
   - Your frontend URL: `https://your-project-name.vercel.app`

---

## Option 2: Railway (All-in-One)

### Deploy Backend

1. Go to [railway.app](https://railway.app) → Sign up
2. Create new project → Deploy from GitHub
3. Select your backend folder
4. Add environment variables (same as above)
5. Deploy

### Deploy Frontend

1. Create new project → Deploy from GitHub
2. Select your frontend folder
3. Add build command: `npm run build`
4. Add environment variables
5. Deploy

Railway handles both and gives you nice URLs!

---

## Option 3: Heroku (Free tier removed, but documented for reference)

If you want to use Heroku's paid plans, follow the same steps with `Procfile` already created.

---

## Update `.server.js` for Production

Make sure your backend is ready for production:

```javascript
// In backend/server.js, update CORS:
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',  // Keep for local dev
  'http://127.0.0.1:5173',
].filter(Boolean);
```

---

## Sharing the Quiz

Once deployed:

1. **Teacher** hosts a quiz on: `https://your-frontend-url.vercel.app`
2. **Students** visit the same URL and click "Join a Quiz"
3. **Students** enter the 6-character code
4. No need to run anything locally! 🎉

---

## Environment Variables Checklist

### Backend (.env)
- [ ] `GEMINI_API_KEY` - From [Google AI Studio](https://makersuite.google.com)
- [ ] `CLIENT_URL` - Your deployed frontend URL
- [ ] `NODE_ENV=production`
- [ ] `PORT=5000`

### Frontend (.env)
- [ ] `VITE_BACKEND_URL` - Your deployed backend URL
- [ ] Firebase credentials (get from Firebase Console)

---

## Troubleshooting

### "Quiz code not found" after deployment?
- Check that `CLIENT_URL` in backend environment matches your frontend URL
- Verify CORS settings in `backend/server.js`

### Socket.io connection errors?
- Make sure backend service is running (check Render/Railway dashboard)
- Verify `VITE_BACKEND_URL` in frontend points to correct backend URL

### Firebase errors?
- Verify all Firebase environment variables are correctly added
- Go to Firebase Console → Project Settings → Copy exact values

---

## Monitoring & Logs

- **Render**: View logs in service dashboard
- **Vercel**: View logs in deployment page
- **Railway**: Real-time logs in project dashboard

Refresh your logs to debug issues!
