# ⚡ Quick Start Guide - Song Splitter

Get up and running in 10 minutes!

---

## 🎯 Choose Your Path

### **PATH A: Using Replicate API (Easiest)** ⭐
✅ Recommended for beginners  
✅ Works immediately  
✅ Free $20 credit (~200 songs)  

### **PATH B: Using Local Demucs (Completely Free)** 🎉
✅ Zero cost forever  
✅ No API key needed  
✅ Slower but works offline  

---

## 🚀 Setup (Choose A OR B)

### **PATH A: Replicate API Setup** (5 min)

#### Step 1: Get API Key
1. Go to https://replicate.com
2. Click "Sign up" (free account)
3. Go to https://replicate.com/account/api-tokens
4. Copy the API token (looks like: `r8_xxxxxxxxxxxx...`)

#### Step 2: Configure .env
1. Open `song-splitter/.env`
2. Find this line: `REPLICATE_API_TOKEN=your_replicate_api_token_here`
3. Paste your API token there
4. Keep these settings:
   ```
   USE_REPLICATE=true
   USE_LOCAL_DEMUCS=false
   ```
5. Save the file

#### Step 3: Install & Run
```bash
# Open terminal, navigate to song-splitter folder
cd C:\Users\YourName\Downloads\song-splitter

# Install backend
cd backend
pip install -r requirements.txt

# Run backend
python app.py
# Should show: "Server running on http://localhost:5000"

# In NEW terminal, install & run frontend
cd frontend
npm install
npm start
# Browser opens at http://localhost:3000
```

✅ **Done! Upload a song and start practicing!**

---

### **PATH B: Local Demucs Setup** (10 min)

#### Step 1: Configure .env
1. Open `song-splitter/.env`
2. Change these settings:
   ```
   USE_LOCAL_DEMUCS=true
   USE_REPLICATE=false
   ```
3. No API key needed! Just save the file

#### Step 2: Install Demucs
```bash
# In terminal
pip install demucs

# Test it works
demucs --help
# Should show: "usage: demucs [-h] [--version] ..."
```

#### Step 3: Install & Run
```bash
# Navigate to song-splitter
cd C:\Users\YourName\Downloads\song-splitter

# Install backend
cd backend
pip install -r requirements.txt

# Run backend
python app.py
# Should show: "Server running on http://localhost:5000"

# In NEW terminal, install & run frontend
cd frontend
npm install
npm start
# Browser opens at http://localhost:3000
```

✅ **Done! Upload a song and start practicing!**

---

## 🎵 Using the App

### **Step 1: Upload Song**
1. Go to http://localhost:3000
2. Drag & drop a song (MP3, WAV, or FLAC)
3. Click "Upload"

### **Step 2: Wait for Processing**
- **Replicate**: Usually 1-2 minutes
- **Local Demucs**: 2-5 minutes (depending on song length)
- Progress bar shows status

### **Step 3: Practice!**
Once done, you'll see:
- 🥁 Drums slider
- 🎸 Guitar slider  
- 🎹 Piano slider
- 🎸 Bass slider
- 🎤 Vocals slider
- Other instruments slider

### **Step 4: Customize**
- **Mute** a track (click the mute button)
- **Solo** a track (click solo button)
- **Adjust volume** for each instrument
- **Control playback** (play/pause/speed)

**Example**: Guitarist practicing without hearing guitar
1. Mute the "Guitar" track
2. Play song
3. Practice guitar along with drums, bass, piano, vocals
4. Unmute guitar when ready to hear yourself

---

## ❓ Troubleshooting

### **Backend won't start**
```bash
# Check if port 5000 is free
# If not, change BACKEND_PORT in .env to 5001
# Then restart
```

### **API key not working**
- Double-check you copied the ENTIRE token from Replicate
- Make sure it's pasted in .env correctly
- Restart the backend

### **Song upload fails**
- File must be MP3, WAV, or FLAC
- File size must be under 100MB
- Check UPLOAD_FOLDER in .env exists

### **Frontend won't load**
- Make sure backend is running (should see "Server running on http://localhost:5000")
- Restart frontend: `npm start`

### **Processing takes too long**
- Local Demucs is slower (but free)
- Replicate API is faster
- Large files take longer
- Be patient, model is working!

---

## 📊 Cost Comparison

| | Replicate API | Local Demucs |
|---|---|---|
| **Setup Time** | 5 min | 10 min |
| **Free Songs** | ~200 songs with $20 credit | Unlimited (FREE) |
| **Cost After Free** | $0.10 per song | $0 forever |
| **Speed** | 1-2 min per song | 2-5 min per song |
| **Quality** | Excellent | Excellent |
| **Needs GPU** | No | Optional (faster if yes) |
| **Best For** | Quick start, don't want to wait | Long-term free solution |

---

## 🎓 What Happens Behind the Scenes

```
You upload song.mp3
        ↓
Backend receives file
        ↓
Sends to Demucs (via Replicate API or Local)
        ↓
Demucs AI model analyzes song
        ↓
Splits into 6 stems:
  • Drums
  • Bass
  • Guitar
  • Piano
  • Vocals
  • Other
        ↓
Frontend loads all stems
        ↓
You can play/mute/adjust each track
        ↓
Perfect for practicing! 🎸
```

---

## 🎯 Next Steps

1. ✅ Choose Path A or B
2. ✅ Get API key (or skip for Local)
3. ✅ Configure .env
4. ✅ Run `python app.py` in backend folder
5. ✅ Run `npm start` in frontend folder
6. ✅ Upload a song
7. ✅ Practice! 🎵

---

## 📞 Need Help?

- **Replicate issues?** → https://replicate.com/help
- **Demucs issues?** → https://github.com/adefossez/demucs
- **React issues?** → https://react.dev/

---

**Happy practicing! 🎸🎹🎤**
