# 🏗️ Song Splitter - Architecture Overview

## System Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                              │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ React App (Port 3000)                                          │  │
│  │  ├── Upload.jsx (page 1)                                       │  │
│  │  ├── Processing.jsx (page 2)                                   │  │
│  │  ├── Mixer.jsx (page 3)                                        │  │
│  │  ├── components/                                               │  │
│  │  │   ├── UploadForm.jsx                                        │  │
│  │  │   ├── StemPlayer.jsx                                        │  │
│  │  │   └── MixerControls.jsx                                     │  │
│  │  └── services/api.js (all API calls)                           │  │
│  └────────────────────────────────────────────────────────────────┘  │
└────────┬───────────────────────────────────────────────────────────┬──┘
         │                                                            │
         │  HTTP/REST Calls                                          │
         │  (axios)                                                   │
         ▼                                                            ▼
┌──────────────────────────────────┐  ┌──────────────────────────────┐
│   BACKEND (Flask/FastAPI)        │  │   WebAudio API               │
│   (Port 5000)                    │  │   (Browser)                  │
│                                  │  │                              │
│  ├── app.py (main server)        │  │  - Load audio stems          │
│  ├── routes/                     │  │  - Play/pause               │
│  │   ├── upload.py               │  │  - Adjust volume            │
│  │   └── separation.py           │  │  - Mute/solo               │
│  │                               │  │  - Control tempo            │
│  ├── utils/                      │  │                              │
│  │   ├── audio_processor.py      │  │  (All in-browser,           │
│  │   └── file_handler.py         │  │   no additional calls)      │
│  │                               │  │                              │
│  └── models/                     │  └──────────────────────────────┘
│      └── separation_model.py     │
│          (Demucs integration)    │
│                                  │
└────────┬───────────────────────┬─┘
         │                       │
         │  Upload song file     │  Return stems URLs
         │                       │
         ▼                       ▼
┌──────────────────────────────────────────────────────────────┐
│          SEPARATION ENGINE (Choose ONE)                      │
│                                                              │
│  ┌──────────────────────┐  ┌──────────────────────────────┐ │
│  │  Replicate API       │  │  Local Demucs                │ │
│  │  (Cloud)             │  │  (Your Computer)             │ │
│  │                      │  │                              │ │
│  │  - API Key auth      │  │  - pip install demucs        │ │
│  │  - Send song to      │  │  - Runs locally              │ │
│  │    Replicate         │  │  - GPU acceleration OK       │ │
│  │  - Wait for result   │  │  - Completely free           │ │
│  │  - Get stems URLs    │  │  - 2-5 min per song          │
│  │  - $0.10 per song    │  │                              │
│  │  - 1-2 min per song  │  │                              │
│  └──────────────────────┘  └──────────────────────────────┘ │
│                                                              │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│          FILE STORAGE (Local)                                │
│                                                              │
│  uploads/                                                    │
│  ├── file_12345/                                             │
│  │   ├── original.mp3        (original song)                │
│  │   ├── drums.wav           (separated stems)              │
│  │   ├── bass.wav                                           │
│  │   ├── guitar.wav                                         │
│  │   ├── piano.wav                                          │
│  │   ├── vocals.wav                                         │
│  │   └── other.wav                                          │
│  │                                                           │
│  └── file_67890/                                             │
│      ├── original.mp3                                        │
│      ├── drums.wav                                           │
│      └── ...                                                 │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow (Step by Step)

### **Step 1: User Uploads Song**
```
User clicks "Upload" on React frontend
  ↓
React: FormData with song file
  ↓
API Call: POST /api/upload (multipart/form-data)
  ↓
Backend receives file
  ↓
Backend saves to: uploads/file_12345/original.mp3
  ↓
Response: { file_id: "file_12345", filename: "song.mp3" }
  ↓
React: Show "file uploaded" message, move to processing page
```

### **Step 2: Trigger Separation**
```
React: Calls POST /api/separate { file_id: "file_12345" }
  ↓
Backend receives request
  ↓
Backend queues job:
  - If using Replicate: Send to replicate.com API
  - If using Local Demucs: Run demucs command
  ↓
Response: { job_id: "job_67890", status: "processing" }
  ↓
React: Start polling /api/status/file_12345 every 2 seconds
```

### **Step 3: Processing (1-5 minutes)**
```
Demucs Model processes song
  ↓
Analyzes frequencies, patterns, timbre
  ↓
Identifies: drums, bass, guitar, piano, vocals, other
  ↓
Generates 6 separate WAV files
  ↓
Stores in: uploads/file_12345/
  - drums.wav
  - bass.wav
  - guitar.wav
  - piano.wav
  - vocals.wav
  - other.wav
```

### **Step 4: React Polls Status**
```
Every 2 seconds: GET /api/status/file_12345
  ↓
Backend response: { status: "processing", progress: 45 }
  ↓
React updates progress bar
  ↓
When status === "completed"
  ↓
React calls: GET /api/stems/file_12345
  ↓
Backend response:
{
  "stems": {
    "drums": "http://localhost:5000/audio/file_12345/drums.wav",
    "bass": "http://localhost:5000/audio/file_12345/bass.wav",
    ...
  }
}
  ↓
React loads all 6 stems into browser's WebAudio API
```

### **Step 5: User Practices**
```
React: All music playback happens IN BROWSER
  ↓
Using WebAudio API (no backend calls needed)
  ↓
User can:
  - Play/pause (all tracks sync)
  - Adjust volume per track
  - Mute any track
  - Solo a track
  - Adjust tempo
  ↓
No backend involved during practice!
(Very responsive, no latency)
  ↓
If user wants: Download all stems as ZIP
  ↓
GET /api/download/file_12345
  ↓
Backend creates ZIP, returns to browser
```

---

## 📁 Project Structure (Local First)

```
song-splitter/
│
├── backend/
│   ├── app.py                      # Main Flask app
│   ├── config.py                   # Config (port, file paths, etc)
│   ├── requirements.txt            # Python dependencies
│   │
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── upload.py               # POST /api/upload
│   │   ├── separation.py           # POST /api/separate
│   │   ├── status.py               # GET /api/status/{file_id}
│   │   ├── stems.py                # GET /api/stems/{file_id}
│   │   ├── download.py             # GET /api/download/{file_id}
│   │   └── health.py               # GET /api/health
│   │
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── audio_processor.py      # Audio processing utils
│   │   ├── file_handler.py         # File management
│   │   └── validators.py           # Input validation
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── separation_model.py     # Demucs / Replicate integration
│   │   └── job_manager.py          # Track separation jobs
│   │
│   └── uploads/                    # Generated at runtime
│       ├── file_12345/
│       │   ├── original.mp3
│       │   ├── drums.wav
│       │   ├── bass.wav
│       │   └── ...
│       └── ...
│
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── favicon.ico
│   │
│   ├── src/
│   │   ├── index.js
│   │   ├── App.jsx                 # Main app component
│   │   │
│   │   ├── pages/
│   │   │   ├── Upload.jsx          # Upload page (page 1)
│   │   │   ├── Processing.jsx      # Processing page (page 2)
│   │   │   └── Mixer.jsx           # Practice/mixer (page 3)
│   │   │
│   │   ├── components/
│   │   │   ├── UploadForm.jsx      # Form component
│   │   │   ├── StemPlayer.jsx      # Individual track player
│   │   │   ├── MixerControls.jsx   # Volume/mute controls
│   │   │   ├── ProgressBar.jsx     # Processing progress
│   │   │   └── TrackCard.jsx       # Single instrument track
│   │   │
│   │   ├── services/
│   │   │   └── api.js              # All axios calls
│   │   │
│   │   ├── hooks/
│   │   │   ├── useAudioPlayer.js   # WebAudio API hook
│   │   │   └── useSeparation.js    # Separation flow hook
│   │   │
│   │   ├── utils/
│   │   │   └── constants.js        # API URLs, config
│   │   │
│   │   └── styles/
│   │       ├── global.css
│   │       └── components.css
│   │
│   ├── package.json
│   └── .env.local
│
├── .env                            # API keys (DO NOT COMMIT)
├── .gitignore
├── README.md
└── QUICKSTART.md
```

---

## 🔌 API Endpoints (Local)

| Endpoint | Method | Purpose | Input | Output |
|----------|--------|---------|-------|--------|
| `/api/upload` | POST | Upload song | File (.mp3/.wav/.flac) | `{file_id, filename}` |
| `/api/separate` | POST | Start separation | `{file_id}` | `{job_id, status}` |
| `/api/status/{id}` | GET | Check progress | File ID | `{status, progress}` |
| `/api/stems/{id}` | GET | Get audio URLs | File ID | `{stems: {...}}` |
| `/api/download/{id}` | GET | Download ZIP | File ID | ZIP file |
| `/api/health` | GET | Server status | - | `{status, version}` |

---

## 🎯 Technology Stack (Local Development)

### **Backend**
- **Framework**: Flask (lightweight, easy)
- **Language**: Python 3.9+
- **Audio**: librosa, soundfile
- **Separation**: Demucs (local) or Replicate API (cloud)
- **Server**: Flask development server (python app.py)
- **Port**: 5000

### **Frontend**
- **Framework**: React 18
- **Language**: JavaScript/JSX
- **HTTP Client**: Axios
- **Audio Playback**: WebAudio API (native browser)
- **Build**: Create React App
- **Port**: 3000

### **Separation Engine** (Choose ONE)
- **Replicate API**: Cloud-based, $0.10/song, 1-2 min
- **Local Demucs**: Free, offline, 2-5 min

---

## 🚀 Development Workflow

```
1. Terminal 1: Backend
   $ cd backend
   $ python app.py
   → Server running on http://localhost:5000

2. Terminal 2: Frontend
   $ cd frontend
   $ npm start
   → App opens at http://localhost:3000

3. Browser (http://localhost:3000)
   User uploads song
   ↓
   React calls backend
   ↓
   Backend processes
   ↓
   React shows mixer
   ↓
   User practices!
```

---

## 📊 Processing Flow Diagram (Detailed)

```
UPLOAD PAGE (React)
  │
  ├─→ User selects song.mp3
  │
  ├─→ FormData created
  │
  ├─→ POST /api/upload
  │
  └─→ Backend receives
      │
      ├─→ Validate file
      │   • Check format (.mp3, .wav, .flac)
      │   • Check size (<100MB)
      │   • Generate file_id
      │
      ├─→ Save file
      │   • uploads/file_12345/original.mp3
      │
      ├─→ Response
      │   • {file_id: "file_12345", filename: "song.mp3"}
      │
      └─→ React: Move to PROCESSING PAGE
          │
          ├─→ User sees spinner
          │
          ├─→ POST /api/separate
          │   {file_id: "file_12345"}
          │
          └─→ Backend: Queue job
              │
              ├─→ If Replicate:
              │   • Send song to Replicate API
              │   • Wait for webhook/check status
              │   • Get stems URLs
              │
              └─→ If Local Demucs:
                  • Run: demucs -n htdemucs uploads/file_12345/original.mp3
                  • Demucs creates files in separated_stems/ folder
                  • Copy to uploads/file_12345/
                  │   • drums.wav
                  │   • bass.wav
                  │   • guitar.wav
                  │   • piano.wav
                  │   • vocals.wav
                  │   • other.wav

PROCESSING PAGE (React)
  │
  ├─→ Show spinner
  │
  ├─→ Poll: GET /api/status/file_12345
  │   Every 2 seconds
  │   │
  │   ├─→ Response: {status: "processing", progress: 30}
  │   │
  │   ├─→ Update progress bar
  │   │
  │   └─→ When status === "completed"
  │       │
  │       └─→ Call: GET /api/stems/file_12345
  │
  └─→ Backend returns
      │
      └─→ {
            stems: {
              drums: "http://localhost:5000/audio/file_12345/drums.wav",
              bass: "http://localhost:5000/audio/file_12345/bass.wav",
              ...
            }
          }

MIXER PAGE (React)
  │
  ├─→ Load all 6 stems into WebAudio API
  │
  ├─→ Create audio context
  │   • Each stem = separate <audio> element
  │   • All synced with same playback time
  │
  ├─→ User controls (all in-browser):
  │   │
  │   ├─→ Play/Pause
  │   │   • All 6 tracks play/pause together
  │   │
  │   ├─→ Volume slider (per track)
  │   │   • GainNode for each track
  │   │   • 0% - 100%
  │   │
  │   ├─→ Mute button
  │   │   • Set gain to 0
  │   │
  │   ├─→ Solo button
  │   │   • Mute all others, play only this one
  │   │
  │   └─→ Tempo control
  │       • playbackRate = 0.5x to 2x
  │
  └─→ No backend calls needed!
      (All audio handled by browser)
```

---

## 🔐 Local vs Cloud (Later)

### **Now (Local)**
- ✅ Files stored locally: `uploads/`
- ✅ Backend on local machine
- ✅ No authentication
- ✅ No deployment
- ✅ Fast development

### **Later (AWS - Deferred)**
- 🔄 Move files to S3
- 🔄 Backend on EC2/ECS
- 🔄 Database (DynamoDB/RDS)
- 🔄 Authentication (Cognito)
- 🔄 Monitoring (CloudWatch)
- 🔄 Scaling (auto-scaling groups)

---

## 📝 Key Points

1. **Frontend & Backend Separation**
   - Frontend: React (3000)
   - Backend: Flask (5000)
   - Communication: HTTP REST API

2. **Audio Playback**
   - Happens entirely in browser (WebAudio API)
   - No backend involved after stems are loaded
   - Very responsive, no latency

3. **Separation Engine**
   - Choose Replicate OR Local Demucs
   - Easy to swap later

4. **File Storage**
   - Local: `uploads/file_id/`
   - Later migrate to S3

5. **Scalability Ready**
   - Architecture is cloud-ready
   - Easy to add database, auth, etc later

---

**Ready to build? Let's start with the backend! 🚀**
