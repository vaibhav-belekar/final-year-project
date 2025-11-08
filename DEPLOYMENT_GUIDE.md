# 🚀 Deployment Guide - Make EquityPandit Accessible to Anyone

This guide will help you deploy the EquityPandit application so it can be accessed by anyone through a web browser.

---

## 📋 **Deployment Options**

### **Option 1: Free Hosting (Recommended for Starters)**
- **Backend**: Railway, Render, or Fly.io (Free tier available)
- **Frontend**: Vercel or Netlify (Free tier available)

### **Option 2: Paid Hosting (For Production)**
- **Backend**: AWS, Google Cloud, Azure, DigitalOcean
- **Frontend**: Vercel, Netlify, AWS S3 + CloudFront

### **Option 3: Self-Hosted (On Your Server)**
- Deploy on your own server/VPS
- Use domain name with reverse proxy (nginx)

---

## 🎯 **Quick Deploy (Free - Recommended)**

### **Step 1: Deploy Backend to Railway** (Free tier available)

1. **Create Railway Account**:
   - Go to https://railway.app
   - Sign up with GitHub

2. **Create New Project**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Connect your repository
   - Select the `backend` folder as root

3. **Configure Railway**:
   - Railway will auto-detect Python
   - Set start command: `uvicorn api:app --host 0.0.0.0 --port $PORT`
   - Add environment variables (if needed):
     - `PORT` (auto-set by Railway)
     - `PYTHON_VERSION=3.11`

4. **Get Backend URL**:
   - Railway will provide a URL like: `https://your-app.railway.app`
   - Copy this URL - you'll need it for the frontend

---

### **Step 2: Deploy Frontend to Vercel** (Free tier available)

1. **Create Vercel Account**:
   - Go to https://vercel.com
   - Sign up with GitHub

2. **Create New Project**:
   - Click "New Project"
   - Import your GitHub repository
   - Set root directory to `frontend`

3. **Configure Environment Variables**:
   - Go to Project Settings → Environment Variables
   - Add: `VITE_API_URL` = `https://your-backend-url.railway.app`
   - (Use the backend URL from Step 1)

4. **Deploy**:
   - Click "Deploy"
   - Vercel will build and deploy your frontend
   - You'll get a URL like: `https://your-app.vercel.app`

5. **Update Backend CORS** (if needed):
   - In Railway, add environment variable:
     - `FRONTEND_URL` = `https://your-app.vercel.app`
   - Update `backend/api.py` CORS to use this URL

---

## 🔧 **Alternative: Deploy Backend to Render**

1. **Create Render Account**:
   - Go to https://render.com
   - Sign up with GitHub

2. **Create New Web Service**:
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Set:
     - **Name**: `equitypandit-backend`
     - **Root Directory**: `backend`
     - **Environment**: `Python 3`
     - **Build Command**: `pip install -r requirements.txt`
     - **Start Command**: `uvicorn api:app --host 0.0.0.0 --port $PORT`

3. **Deploy**:
   - Render will auto-deploy
   - Get your backend URL: `https://your-app.onrender.com`

---

## 🌐 **Alternative: Deploy Frontend to Netlify**

1. **Create Netlify Account**:
   - Go to https://netlify.com
   - Sign up with GitHub

2. **Create New Site**:
   - Click "Add new site" → "Import an existing project"
   - Connect your GitHub repository
   - Set:
     - **Base directory**: `frontend`
     - **Build command**: `npm run build`
     - **Publish directory**: `dist`

3. **Add Environment Variables**:
   - Go to Site settings → Environment variables
   - Add: `VITE_API_URL` = `https://your-backend-url.onrender.com`

4. **Deploy**:
   - Netlify will build and deploy
   - Get your frontend URL: `https://your-app.netlify.app`

---

## 🔒 **Update CORS for Production**

### Update `backend/api.py`:

```python
# Get frontend URL from environment variable
import os
FRONTEND_URL = os.getenv('FRONTEND_URL', 'https://your-frontend-domain.vercel.app')

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:5173", "http://localhost:3000"],  # Add your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## 📝 **Environment Variables Setup**

### **Backend (.env)**:
```env
API_HOST=0.0.0.0
API_PORT=8000
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

### **Frontend (.env)**:
```env
VITE_API_URL=https://your-backend-domain.railway.app
```

---

## 🐳 **Docker Deployment (Advanced)**

### **Backend Dockerfile** (already created):
- Located at: `backend/Dockerfile`
- Build: `docker build -t equitypandit-backend ./backend`
- Run: `docker run -p 8000:8000 equitypandit-backend`

### **Deploy to Docker Hub**:
1. Build image: `docker build -t yourusername/equitypandit-backend ./backend`
2. Push: `docker push yourusername/equitypandit-backend`
3. Deploy to any container platform (Railway, Fly.io, etc.)

---

## 🌍 **Self-Hosted Deployment (On Your Server)**

### **1. Setup Backend on Server**:

```bash
# SSH into your server
ssh user@your-server.com

# Install Python and dependencies
sudo apt update
sudo apt install python3 python3-pip nginx

# Clone your repository
git clone https://github.com/yourusername/equitypandit.git
cd equitypandit/backend

# Install dependencies
pip3 install -r requirements.txt

# Run with systemd (create service file)
sudo nano /etc/systemd/system/equitypandit-backend.service
```

**Service file content**:
```ini
[Unit]
Description=EquityPandit Backend API
After=network.target

[Service]
User=www-data
WorkingDirectory=/path/to/equitypandit/backend
ExecStart=/usr/bin/python3 -m uvicorn api:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
# Start service
sudo systemctl start equitypandit-backend
sudo systemctl enable equitypandit-backend
```

### **2. Setup Nginx Reverse Proxy**:

```bash
sudo nano /etc/nginx/sites-available/equitypandit
```

**Nginx config**:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /ws/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/equitypandit /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### **3. Setup Frontend on Server**:

```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Build frontend
cd /path/to/equitypandit/frontend
npm install
npm run build

# Serve with nginx
sudo nano /etc/nginx/sites-available/equitypandit
```

**Add to nginx config**:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    root /path/to/equitypandit/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:8000;
        # ... (proxy settings from above)
    }
}
```

---

## 🔐 **Add SSL/HTTPS (Let's Encrypt)**

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo certbot renew --dry-run
```

---

## 📱 **Quick Deploy Scripts**

### **Deploy to Railway (Backend)**:
1. Install Railway CLI: `npm i -g @railway/cli`
2. Login: `railway login`
3. Deploy: `cd backend && railway up`

### **Deploy to Vercel (Frontend)**:
1. Install Vercel CLI: `npm i -g vercel`
2. Login: `vercel login`
3. Deploy: `cd frontend && vercel --prod`

---

## ✅ **Post-Deployment Checklist**

- [ ] Backend is accessible at deployed URL
- [ ] Frontend environment variable points to backend URL
- [ ] CORS is configured correctly
- [ ] Frontend is accessible at deployed URL
- [ ] API calls work from frontend
- [ ] WebSocket connections work (if using)
- [ ] SSL/HTTPS is enabled
- [ ] Environment variables are set
- [ ] Error handling works correctly
- [ ] Logos are accessible (if using CDN)

---

## 🎯 **Recommended Free Deployment Stack**

**For Quick Start**:
- **Backend**: Railway (free tier: $5/month credit)
- **Frontend**: Vercel (free tier: unlimited)
- **Total Cost**: $0/month (free tier)

**Steps**:
1. Deploy backend to Railway → Get URL
2. Deploy frontend to Vercel → Set `VITE_API_URL` to Railway URL
3. Update CORS in backend to allow Vercel URL
4. Done! Your app is live!

---

## 🔗 **Example Deployment URLs**

After deployment, you'll have:
- **Backend**: `https://equitypandit-api.railway.app`
- **Frontend**: `https://equitypandit.vercel.app`

Users can access your app at the frontend URL!

---

## 🆘 **Troubleshooting**

### **CORS Errors**:
- Check that `FRONTEND_URL` is set correctly in backend
- Verify CORS middleware allows your frontend domain

### **API Connection Errors**:
- Verify `VITE_API_URL` is set correctly in frontend
- Check that backend is running and accessible
- Test backend URL directly in browser

### **Build Errors**:
- Check that all dependencies are in `requirements.txt` (backend)
- Check that all dependencies are in `package.json` (frontend)
- Verify Node.js and Python versions match

---

## 📚 **Additional Resources**

- **Railway Docs**: https://docs.railway.app
- **Vercel Docs**: https://vercel.com/docs
- **Render Docs**: https://render.com/docs
- **Netlify Docs**: https://docs.netlify.com

---

## 🎉 **You're Ready to Deploy!**

Choose your deployment option and follow the steps above. Your EquityPandit application will be accessible to anyone with an internet connection! 🚀

