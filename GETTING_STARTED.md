# 🚀 Getting Started - Run Song Splitter Locally

**Everything is ready to run! Follow these steps to get your app working.**

---

## ✅ Prerequisites

Before you start, make sure you have:
- **Python 3.9+** installed (`python --version`)
- **Node.js & npm** installed (`node --version` and `npm --version`)
- An API key (Replicate) OR you'll use Local Demucs

---

## 🎯 Choose Your Setup

### **Option A: Use Replicate API** (Easiest - Recommended)

**Cost:** Free $20 credit (~200 songs)

1. Go to https://replicate.com
2. Sign up (free account)
3. Get your API token: https://replicate.com/account/api-tokens
4. Copy the token

---

### **Option B: Use Local Demucs** (Completely Free)

**Cost:** $0 forever  
**Setup:** Just install Python package

```bash
pip install demucs
```

---

## 📁 Directory Structure

Your song-splitter folder should look like:

```
song-splitter/
├── backend/
│   ├── app.py
│   └── requirements.txt
├── frontend/
│   ├── package.json
│   ├── public/
│   └── src/
├── .env
├── ARCHITECTURE.md
├── QUICKSTART.md
└── GETTING_STARTED.md (this file)
```

---

## 🔧 Setup & Run

### **Step 1: Configure .env File**

Open `song-splitter/.env` and choose your API:

**If using Replicate:**
```env
USE_REPLICATE=true
REPLICATE_API_TOKEN=r8_your_actual_token_here
USE_LOCAL_DEMUCS=false
```

**If using Local Demucs:**
```env
USE_REPLICATE=false
USE_LOCAL_DEMUCS=true
```

---

### **Step 2: Install Backend Dependencies**

```bash
cd backend
pip install -r requirements.txt
```

**This may take 2-5 minutes** (librosa is large)

Expected output:
```
Successfully installed Flask==2.3.3 Flask-CORS==4.0.0 librosa==0.10.0 ...
```

---

### **Step 3: Run Backend Server**

Still in `backend/` folder:

```bash
python app.py
```

Expected output:
```
Starting Song Splitter Backend on port 5000
Upload folder: ./uploads
Max file size: 100MB
Allowed formats: mp3, wav, flac
 * Running on http://0.0.0.0:5000
```

✅ **Backend is running!** Don't close this terminal.

---

### **Step 4: Install Frontend Dependencies**

**Open NEW terminal** and navigate to frontend:

```bash
cd frontend
npm install
```

This will download React and all dependencies (takes 2-3 minutes).

Expected output:
```
added 1234 packages in 2m 45s
```

---

### **Step 5: Run Frontend**

Still in `frontend/` folder:

```bash
npm start
```

Expected output:
```
Compiled successfully!

You can now view song-splitter in the browser.

  Local:            http://localhost:3000
  On Your Network:  http://192.168.x.x:3000
```

Browser should open automatically to http://localhost:3000

✅ **App is running!**

---

## 🎵 Test It Out

1. **Upload a song:**
   - Drag & drop an MP3/WAV file (or click browse)
   - File must be under 100MB

2. **Wait for processing:**
   - You'll see a progress bar
   - Takes 1-5 minutes depending on:
     - Song length
     - Your API choice (Replicate = 1-2 min, Local Demucs = 2-5 min)
     - CPU/GPU speed

3. **Practice:**
   - See all 6 instrument tracks
   - Play/pause all together
   - Adjust volume per track
   - **Mute your instrument** (e.g., guitar player mutes guitar track)
   - Solo any track
   - Download stems as ZIP

---

## 📊 Two Terminals

You should have **TWO terminal windows open**:

**Terminal 1 (Backend):**
```
$ python app.py
Running on http://localhost:5000
```

**Terminal 2 (Frontend):**
```
$ npm start
Running on http://localhost:3000
```

---

## 🐛 Troubleshooting

### **Backend won't start**

**Problem:** `Address already in use`
```
Error: Address already in use :::5000
```

**Solution:** Backend is already running. Kill it and restart:
```bash
# On Mac/Linux
lsof -ti:5000 | xargs kill

# On Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Then restart
python app.py
```

---

### **Frontend won't start**

**Problem:** Port 3000 is in use
```
Something is already running on port 3000
```

**Solution:**
```bash
# Kill the process and restart
npm start
```

---

### **Upload fails**

**Problem:** File upload doesn't work

**Solutions:**
- File must be .mp3, .wav, or .flac
- File must be under 100MB
- Backend must be running (check Terminal 1)
- Check browser console for errors (F12)

---

### **No audio plays**

**Problem:** Mixer page loads but no sound when clicking play

**Solutions:**
- Wait for all stems to fully load (processing complete)
- Check browser volume isn't muted
- Try different browser (Chrome recommended)
- Check Network tab in DevTools (F12) for audio file errors

---

### **Separation takes too long**

**Problem:** Still processing after 10+ minutes

**Solutions:**
- If using **Replicate API**: Check your internet connection
- If using **Local Demucs**: Normal for long songs (10+ min) or slow CPU
- Check Backend terminal for errors

---

### **API key error**

**Problem:** "Invalid API key" or "Authentication failed"

**Solutions:**
- Double-check your Replicate API key
- Make sure full token is pasted (look for `r8_...`)
- Check `.env` file has correct key
- Restart backend after changing `.env`

---

## 🔄 Development Workflow

**To make changes:**

1. **Backend changes:** 
   - Edit files in `backend/`
   - Backend auto-reloads (Flask debug mode)
   - No restart needed

2. **Frontend changes:**
   - Edit files in `frontend/src/`
   - Frontend auto-reloads in browser
   - No restart needed

---

## 📁 File Locations

- **Uploaded songs:** `backend/uploads/`
- **Separated stems:** `backend/uploads/{file_id}/`
  - Example: `backend/uploads/abc123def456/`
    - `drums.wav`
    - `bass.wav`
    - `guitar.wav`
    - `piano.wav`
    - `vocals.wav`
    - `other.wav`

---

## 🧹 Cleanup

**To reset everything:**

```bash
# Stop both servers (Ctrl+C in both terminals)

# Delete uploaded files
rm -rf backend/uploads/*

# Start fresh
# Terminal 1: python app.py
# Terminal 2: npm start
```

---

## ✅ You're Ready!

Your Song Splitter app is now **fully functional locally**!

**Next Steps:**
- Test with real songs
- Play around with the mixer
- When ready for AWS/cloud, we'll add:
  - Cloud storage (S3)
  - Database (DynamoDB/RDS)
  - Authentication (Cognito)
  - Deployment (EC2/ECS)

---

## 📚 More Info

- **Architecture:** See `ARCHITECTURE.md`
- **API Docs:** See `API_ENDPOINTS.md`
- **Costs:** See `COST_CLARIFICATION.md`
- **Quick Setup:** See `QUICKSTART.md`

---

**Happy practicing! 🎵🎸**
