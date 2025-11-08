# 🚀 Quick Start Deployment Guide

## **Fastest Way to Deploy (5 Minutes)**

### **Step 1: Deploy Backend (Railway - Free)**

1. Go to https://railway.app and sign up
2. Click "New Project" → "Deploy from GitHub repo"
3. Connect your repository
4. Set Root Directory to: `backend`
5. Railway will auto-detect and deploy
6. Copy your backend URL (e.g., `https://your-app.railway.app`)

### **Step 2: Deploy Frontend (Vercel - Free)**

1. Go to https://vercel.com and sign up
2. Click "New Project" → Import GitHub repo
3. Set Root Directory to: `frontend`
4. Add Environment Variable:
   - Key: `VITE_API_URL`
   - Value: `https://your-backend-url.railway.app` (from Step 1)
5. Click "Deploy"
6. Copy your frontend URL (e.g., `https://your-app.vercel.app`)

### **Step 3: Update Backend CORS**

1. In Railway, go to your backend project
2. Add Environment Variable:
   - Key: `FRONTEND_URL`
   - Value: `https://your-frontend-url.vercel.app` (from Step 2)
3. Redeploy backend

### **Step 4: Share Your App!**

Your app is now live at: `https://your-app.vercel.app`

Anyone can access it through their browser! 🎉

---

## **Alternative: One-Command Deploy (Railway + Vercel CLI)**

### Backend (Railway):
```bash
npm i -g @railway/cli
railway login
cd backend
railway init
railway up
```

### Frontend (Vercel):
```bash
npm i -g vercel
cd frontend
vercel login
vercel --prod
```

---

## **Need Help?**

See `DEPLOYMENT_GUIDE.md` for detailed instructions.

