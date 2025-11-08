# 🌐 Deployment Quick Reference

## **Fastest Deployment (5 Minutes)**

### **1. Deploy Backend to Railway**
1. Go to https://railway.app → Sign up
2. New Project → Deploy from GitHub
3. Set Root Directory: `backend`
4. Copy your backend URL (e.g., `https://your-app.railway.app`)

### **2. Deploy Frontend to Vercel**
1. Go to https://vercel.com → Sign up
2. New Project → Import GitHub repo
3. Set Root Directory: `frontend`
4. Add Environment Variable:
   - `VITE_API_URL` = `https://your-backend-url.railway.app`
5. Deploy → Copy frontend URL

### **3. Update CORS**
In Railway backend, add environment variable:
- `FRONTEND_URL` = `https://your-frontend-url.vercel.app`

### **4. Done!**
Your app is live! Share the Vercel URL with anyone.

---

## **Detailed Guides**

- **Full Deployment Guide**: See `DEPLOYMENT_GUIDE.md`
- **Quick Start**: See `DEPLOY_QUICK_START.md`

---

## **Environment Variables**

### **Backend** (Railway/Render):
- `PORT` - Auto-set by platform
- `FRONTEND_URL` - Your frontend domain (e.g., `https://your-app.vercel.app`)

### **Frontend** (Vercel/Netlify):
- `VITE_API_URL` - Your backend URL (e.g., `https://your-app.railway.app`)

---

## **Troubleshooting**

**CORS Errors?**
- Check `FRONTEND_URL` is set in backend
- Verify frontend URL matches in CORS config

**API Not Working?**
- Verify `VITE_API_URL` is set correctly
- Check backend is running and accessible
- Test backend URL directly in browser

---

## **Support**

For detailed instructions, see `DEPLOYMENT_GUIDE.md`

