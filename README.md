# 🎵 Song Splitter - Music Source Separation App

A web app that splits songs into individual instrument tracks (drums, bass, guitar, piano, vocals, etc.) so musicians can practice without their own instrument's background noise.

---

## 📁 Project Structure

```
song-splitter/
├── frontend/                 # React app
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadForm.jsx      # Song upload component
│   │   │   ├── StemPlayer.jsx      # Individual track players
│   │   │   ├── MixerControls.jsx   # Volume/mute controls
│   │   │   └── Dashboard.jsx       # Main UI layout
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   └── Practice.jsx
│   │   ├── services/
│   │   │   └── api.js              # API calls to backend
│   │   └── App.jsx
│   └── package.json
│
├── backend/                  # Python/Node backend
│   ├── app.py               # Main server (Flask/FastAPI)
│   ├── routes/
│   │   ├── upload.py        # Handle song upload
│   │   └── separation.py    # Trigger source separation
│   ├── utils/
│   │   └── audio_processor.py  # Audio processing logic
│   ├── models/
│   │   └── separation_model.py # Model integration (Demucs/Replicate)
│   └── requirements.txt
│
├── .env                      # API keys & config (DO NOT COMMIT)
├── .gitignore
└── README.md
```

---

## 🎨 How the App Looks

### **Page 1: Upload Page**
```
┌─────────────────────────────────────────────┐
│          🎵 SONG SPLITTER                   │
├─────────────────────────────────────────────┤
│                                             │
│  📤 Drag & Drop Your Song Here              │
│  or Click to Browse                         │
│                                             │
│  [Browse Files]  [.mp3 .wav .flac]         │
│                                             │
└─────────────────────────────────────────────┘
```

### **Page 2: Processing**
```
┌─────────────────────────────────────────────┐
│  Separating: "Song Name.mp3"                │
│                                             │
│  ⏳ Processing... 45%                       │
│  Extracting drums, bass, guitar...          │
│                                             │
└─────────────────────────────────────────────┘
```

### **Page 3: Practice/Mixer View** (Main Interface)
```
┌──────────────────────────────────────────────────────────┐
│  🎵 Song: "Song Name.mp3"  [⏭ Tempo: 100%]  [🔊 BPM]   │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  🎵 DRUMS                                                │
│  [🔇] ═══════●═════════ 100%                            │
│  [► Play]  [Loop] [Solo]                                │
│                                                          │
│  🎸 GUITAR                                               │
│  [✓] ═══════●═════════ 85%  ← MUTED (Guitarist)        │
│  [► Play]  [Loop] [Solo]                                │
│                                                          │
│  🎹 PIANO                                                │
│  [✓] ═══════●═════════ 90%                              │
│  [► Play]  [Loop] [Solo]                                │
│                                                          │
│  🎸 BASS                                                 │
│  [✓] ═══════●═════════ 100%                             │
│  [► Play]  [Loop] [Solo]                                │
│                                                          │
│  🎤 VOCALS                                               │
│  [✓] ═══════●═════════ 70%                              │
│  [► Play]  [Loop] [Solo]                                │
│                                                          │
│  ══════════════════════════════════════════              │
│  [◄◄] [◄] [►] [►►]  0:00 ─────●───── 3:45              │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## 🔄 API Flow & Data

### **Request Flow (User → Backend → Separation Model → User)**

```
1. USER UPLOADS SONG
   ↓
   POST /api/upload
   - File: "song.mp3"
   - User ID: "user123"
   ↓
   Backend saves file temporarily
   ↓

2. TRIGGER SEPARATION
   ↓
   POST /api/separate
   - File ID: "file_123"
   - Model: "demucs" or "replicate"
   ↓
   Backend sends to separation service (Replicate API / Local Demucs)
   ↓

3. WAIT FOR PROCESSING
   ↓
   GET /api/status/{file_id}
   - Response: { status: "processing", progress: 45 }
   ↓
   Poll every 2-5 seconds until complete
   ↓

4. RECEIVE STEMS
   ↓
   GET /api/stems/{file_id}
   - Response: {
       drums: "url_to_drums.wav",
       bass: "url_to_bass.wav",
       guitar: "url_to_guitar.wav",
       piano: "url_to_piano.wav",
       vocals: "url_to_vocals.wav",
       other: "url_to_other.wav"
     }
   ↓
   Frontend loads all stems into WebAudio API
   ↓

5. PLAY & MIX
   User toggles mute, adjusts volume, plays tracks
```

---

## 🛠️ Key Functions & API Endpoints

### **Backend API Endpoints**

| Endpoint | Method | Purpose | Input | Output |
|----------|--------|---------|-------|--------|
| `/api/upload` | POST | Upload song file | File (.mp3, .wav, .flac) | `{ file_id: "123", filename: "song.mp3" }` |
| `/api/separate` | POST | Start source separation | `{ file_id: "123" }` | `{ job_id: "job_456", status: "processing" }` |
| `/api/status/:file_id` | GET | Check separation progress | File ID | `{ status: "processing/completed", progress: 45 }` |
| `/api/stems/:file_id` | GET | Get separated audio URLs | File ID | `{ drums, bass, guitar, piano, vocals, other }` |
| `/api/download/:file_id` | GET | Download all stems as ZIP | File ID | ZIP file (all stems) |

---

### **Frontend Functions**

```javascript
// API Service (api.js)
export const uploadSong = (file) → { file_id, filename }
export const startSeparation = (file_id) → { job_id, status }
export const checkStatus = (file_id) → { status, progress }
export const getStems = (file_id) → { drums, bass, guitar, ... }
export const downloadAllStems = (file_id) → triggers download

// Player Component (StemPlayer.jsx)
export const playStem = (stemUrl) → plays audio
export const pauseAllStems = () → pauses all tracks
export const setVolume = (stemName, volume) → adjusts volume
export const muteTrack = (stemName, isMuted) → toggles mute
export const soloTrack = (stemName) → plays only one track
export const setTempo = (percentage) → speeds up/down (0.5x - 2x)

// Upload Component (UploadForm.jsx)
export const handleDragDrop = (file) → validates + uploads
export const handleFileSelect = (file) → validates + uploads
export const validateFile = (file) → checks format & size
```

---

## 🌐 Source Separation API Options (FREE)

### **Option 1: Replicate API** ⭐ RECOMMENDED
- **Free Tier**: $20 credit = **~200 songs FREE**
- **Model**: Demucs (best quality)
- **Cost per song**: $0.10 (1 upload = 1 song = $0.10)
- **After free tier**: Pay as you go or switch to Local Demucs
- **Setup**: Just get API key, no complex setup
- **Status**: Industry standard

```python
# Backend example (replicate-api.py)
import replicate

def separate_song(file_path):
    output = replicate.run(
        "cjwbw/demucs:latest",
        input={
            "audio": open(file_path, "rb")
        }
    )
    return output  # Returns URLs to all stems
```

---

### **Option 2: Local Demucs (Completely FREE)** 🎉
- **Free Tier**: 100% free, runs on your computer
- **Model**: Demucs (same as Replicate)
- **Cost**: $0
- **Downside**: Slower on first run, needs GPU for speed
- **Setup**: One pip install

```python
# Backend example (local-demucs.py)
from demucs.separate import separate

def separate_song_local(file_path):
    separate(
        model='htdemucs',
        tracks=['drums', 'bass', 'other', 'vocals'],
        file=file_path,
        jobs=4
    )
    # Returns folder with separated stems
```

---

## 📋 .env Template

Create a `.env` file in the root folder with these keys:

```env
# BACKEND CONFIG
FLASK_ENV=development
BACKEND_PORT=5000
CORS_ORIGIN=http://localhost:3000

# REPLICATE API (Free $20 credit)
REPLICATE_API_TOKEN=your_replicate_api_token_here
USE_REPLICATE=true

# OR USE LOCAL DEMUCS (FREE, NO KEY NEEDED)
USE_LOCAL_DEMUCS=false

# FILE STORAGE
UPLOAD_FOLDER=./uploads
MAX_FILE_SIZE_MB=100
ALLOWED_FORMATS=mp3,wav,flac

# AUDIO PROCESSING
TEMPO_MIN=0.5
TEMPO_MAX=2.0

# FRONTEND CONFIG
REACT_APP_API_URL=http://localhost:5000/api
```

---

## 🚀 Setup Steps

### **1. Backend Setup (Python)**
```bash
cd backend
pip install -r requirements.txt
python app.py
```

### **2. Frontend Setup (React)**
```bash
cd frontend
npm install
npm start
```

### **3. Get Free API Key (Choose ONE)**

**Option A: Replicate (Easiest)**
1. Go to https://replicate.com (free account)
2. Get your API token
3. Paste in `.env` as `REPLICATE_API_TOKEN`
4. Set `USE_REPLICATE=true`

**Option B: Local Demucs (Completely Free)**
1. Just set `USE_LOCAL_DEMUCS=true`
2. No API key needed!

---

## 💰 Cost Breakdown

| Option | Setup Cost | Free Usage | Per Song After | Notes |
|--------|-----------|-----------|-----------------|-------|
| **Replicate** | Free | ~200 songs ($20 credit) | $0.10/song | Easiest, fastest |
| **Local Demucs** | Free | Unlimited | FREE | Slower, runs locally |
| Separation.ai | Free | 10 songs/month | Paid | Limited free tier |

---

## 🎯 Next Steps

1. ✅ Fork/clone this structure
2. ✅ Create `.env` file with your API keys
3. ✅ Install backend dependencies
4. ✅ Install frontend dependencies
5. ✅ Run backend: `python app.py`
6. ✅ Run frontend: `npm start`
7. ✅ Upload a song and practice! 🎸

---

## 📚 Tech Stack

- **Frontend**: React, WebAudio API, Axios
- **Backend**: Flask/FastAPI, Python
- **ML Model**: Demucs (Meta)
- **API**: Replicate or Local
- **Storage**: Local filesystem / Cloud storage

---

## 🎓 Key Concepts

- **Source Separation**: ML technique to split mixed audio into individual instruments
- **Stems**: Individual instrument tracks extracted from a song
- **WebAudio API**: Browser API to play/control multiple audio tracks
- **Tempo Shifting**: Speed up/slow down without changing pitch

---

**Happy practicing! 🎵**
