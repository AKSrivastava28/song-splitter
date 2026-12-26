# 🌐 API Endpoints Documentation

Complete API reference for Song Splitter backend.

---

## Base URL
```
http://localhost:5000/api
```

---

## 📤 1. Upload Song

**Upload a song file to the server**

```
POST /api/upload
Content-Type: multipart/form-data

Request Body:
{
  "file": <binary audio file>
}

Response (201 Created):
{
  "file_id": "file_12345",
  "filename": "my_song.mp3",
  "file_size_mb": 5.2,
  "duration_seconds": 240,
  "timestamp": "2026-12-25T10:30:00Z",
  "message": "File uploaded successfully"
}

Errors:
- 400: Invalid file format (must be .mp3, .wav, .flac)
- 413: File too large (max 100MB)
- 500: Server error
```

**Example using JavaScript (Frontend):**
```javascript
const uploadSong = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch('http://localhost:5000/api/upload', {
    method: 'POST',
    body: formData
  });
  
  return await response.json();
  // Returns: { file_id, filename, duration_seconds, ... }
};
```

**Example using Python (Backend):**
```python
@app.route('/api/upload', methods=['POST'])
def upload():
    file = request.files['file']
    if not allowed_file(file.filename):
        return {'error': 'Invalid format'}, 400
    
    file_id = generate_id()
    file.save(f'uploads/{file_id}/{file.filename}')
    
    return {
        'file_id': file_id,
        'filename': file.filename,
        'message': 'File uploaded successfully'
    }, 201
```

---

## 🎵 2. Start Source Separation

**Trigger the ML model to separate song into instruments**

```
POST /api/separate
Content-Type: application/json

Request Body:
{
  "file_id": "file_12345",
  "model": "demucs"  // or "demucs_light" for faster processing
}

Response (202 Accepted):
{
  "file_id": "file_12345",
  "job_id": "job_67890",
  "status": "processing",
  "message": "Separation started, check status for updates",
  "estimated_time_seconds": 120
}

Errors:
- 404: File not found
- 400: Missing file_id
- 500: Processing error
```

**Example using JavaScript (Frontend):**
```javascript
const startSeparation = async (file_id) => {
  const response = await fetch('http://localhost:5000/api/separate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id })
  });
  
  return await response.json();
  // Returns: { file_id, job_id, status: "processing", ... }
};
```

**Example using Python (Backend):**
```python
@app.route('/api/separate', methods=['POST'])
def start_separation():
    data = request.json
    file_id = data.get('file_id')
    
    # Queue the separation task
    job_id = queue_separation_job(file_id)
    
    return {
        'file_id': file_id,
        'job_id': job_id,
        'status': 'processing',
        'message': 'Separation started'
    }, 202
```

---

## 📊 3. Check Processing Status

**Check if separation is still processing or completed**

```
GET /api/status/{file_id}

Response (200 OK):
{
  "file_id": "file_12345",
  "status": "processing",  // or "completed" or "failed"
  "progress": 45,  // 0-100 percentage
  "current_step": "Extracting drums...",
  "estimated_remaining_seconds": 60,
  "message": "Processing, please wait..."
}

OR (when completed):
{
  "file_id": "file_12345",
  "status": "completed",
  "progress": 100,
  "message": "Separation complete! Stems ready.",
  "timestamp": "2026-12-25T10:35:00Z"
}

OR (when failed):
{
  "file_id": "file_12345",
  "status": "failed",
  "error": "Model processing timeout",
  "message": "Separation failed, please try again"
}

Errors:
- 404: File not found
```

**Example using JavaScript (Frontend):**
```javascript
const checkStatus = async (file_id) => {
  const response = await fetch(`http://localhost:5000/api/status/${file_id}`);
  return await response.json();
  // Returns: { status: "processing", progress: 45, ... }
};

// Poll every 2-5 seconds while processing
const pollStatus = async (file_id) => {
  while (true) {
    const status = await checkStatus(file_id);
    
    if (status.status === 'completed') {
      console.log('Done!');
      break;
    } else if (status.status === 'failed') {
      console.error('Failed:', status.error);
      break;
    }
    
    console.log(`Progress: ${status.progress}%`);
    await new Promise(r => setTimeout(r, 3000)); // Wait 3 seconds
  }
};
```

---

## 🎼 4. Get Separated Stems (Tracks)

**Get URLs to all separated instrument tracks**

```
GET /api/stems/{file_id}

Response (200 OK):
{
  "file_id": "file_12345",
  "stems": {
    "drums": "http://localhost:5000/audio/file_12345/drums.wav",
    "bass": "http://localhost:5000/audio/file_12345/bass.wav",
    "guitar": "http://localhost:5000/audio/file_12345/guitar.wav",
    "piano": "http://localhost:5000/audio/file_12345/piano.wav",
    "vocals": "http://localhost:5000/audio/file_12345/vocals.wav",
    "other": "http://localhost:5000/audio/file_12345/other.wav"
  },
  "original_song": "http://localhost:5000/audio/file_12345/original.mp3",
  "message": "All stems ready for playback"
}

Errors:
- 404: File not found or not ready
- 202: Still processing (try again later)
```

**Example using JavaScript (Frontend):**
```javascript
const getStems = async (file_id) => {
  const response = await fetch(`http://localhost:5000/api/stems/${file_id}`);
  
  if (response.status === 202) {
    console.log('Still processing...');
    return null;
  }
  
  return await response.json();
  // Returns: { stems: { drums: url, bass: url, ... } }
};

// Load all stems into audio players
const loadStems = async (file_id) => {
  const data = await getStems(file_id);
  
  if (!data) return;
  
  const audioPlayers = {
    drums: new Audio(data.stems.drums),
    bass: new Audio(data.stems.bass),
    guitar: new Audio(data.stems.guitar),
    piano: new Audio(data.stems.piano),
    vocals: new Audio(data.stems.vocals),
    other: new Audio(data.stems.other)
  };
  
  return audioPlayers;
};
```

---

## 📥 5. Download All Stems (ZIP)

**Download all separated tracks as a ZIP file**

```
GET /api/download/{file_id}

Response (200 OK):
<binary ZIP file containing all stems>
Content-Disposition: attachment; filename="file_12345_stems.zip"

Inside ZIP:
  ├── drums.wav
  ├── bass.wav
  ├── guitar.wav
  ├── piano.wav
  ├── vocals.wav
  ├── other.wav
  └── metadata.json

Errors:
- 404: File not found
- 202: Still processing
```

**Example using JavaScript (Frontend):**
```javascript
const downloadAllStems = (file_id) => {
  // This automatically triggers a browser download
  window.location.href = `http://localhost:5000/api/download/${file_id}`;
};
```

---

## 🔧 6. Health Check

**Check if backend is running**

```
GET /api/health

Response (200 OK):
{
  "status": "healthy",
  "version": "1.0.0",
  "uptime_seconds": 3600,
  "models_available": ["demucs", "demucs_light"],
  "storage_path": "./uploads",
  "free_storage_gb": 50
}
```

**Example using JavaScript:**
```javascript
const checkHealth = async () => {
  const response = await fetch('http://localhost:5000/api/health');
  const data = await response.json();
  console.log('Backend status:', data.status);
};
```

---

## 🎵 7. Get Song Info

**Get metadata about an uploaded song**

```
GET /api/info/{file_id}

Response (200 OK):
{
  "file_id": "file_12345",
  "filename": "my_song.mp3",
  "file_size_mb": 5.2,
  "duration_seconds": 240,
  "sample_rate": 44100,
  "channels": 2,
  "format": "mp3",
  "uploaded_at": "2026-12-25T10:30:00Z",
  "separation_status": "completed",
  "stems_available": true
}

Errors:
- 404: File not found
```

---

## 🗑️ 8. Delete Song & Stems

**Delete uploaded song and all separated tracks**

```
DELETE /api/delete/{file_id}

Response (200 OK):
{
  "file_id": "file_12345",
  "message": "File and stems deleted successfully",
  "freed_storage_mb": 25
}

Errors:
- 404: File not found
```

---

## 📝 Complete Workflow Example

Here's how all endpoints work together:

```javascript
// 1. Upload song
const uploadResponse = await fetch('/api/upload', {
  method: 'POST',
  body: formData
});
const { file_id } = await uploadResponse.json();
console.log('File uploaded:', file_id);

// 2. Start separation
const separateResponse = await fetch('/api/separate', {
  method: 'POST',
  body: JSON.stringify({ file_id })
});
console.log('Separation started');

// 3. Poll status until complete
let status = 'processing';
while (status === 'processing') {
  const statusResponse = await fetch(`/api/status/${file_id}`);
  const statusData = await statusResponse.json();
  status = statusData.status;
  console.log(`Progress: ${statusData.progress}%`);
  
  if (status === 'processing') {
    await new Promise(r => setTimeout(r, 2000)); // Wait 2 seconds
  }
}

// 4. Get stems
const stemsResponse = await fetch(`/api/stems/${file_id}`);
const { stems } = await stemsResponse.json();
console.log('Stems ready:', Object.keys(stems));

// 5. Load into audio players
const audioPlayers = {
  drums: new Audio(stems.drums),
  bass: new Audio(stems.bass),
  // ... etc
};

// 6. Play!
audioPlayers.drums.play();
```

---

## 🔐 Error Codes

| Code | Meaning | Action |
|------|---------|--------|
| 200 | OK | Success ✅ |
| 201 | Created | Resource created ✅ |
| 202 | Accepted | Still processing, check later |
| 400 | Bad Request | Check your input |
| 404 | Not Found | File doesn't exist |
| 413 | Payload Too Large | File too big (max 100MB) |
| 500 | Server Error | Backend crashed, restart |
| 503 | Service Unavailable | API not ready |

---

## ⏱️ Timing Reference

| Operation | Time | Notes |
|-----------|------|-------|
| Upload 5MB song | <1s | Depends on connection |
| Separation (Replicate) | 1-2 min | Via API |
| Separation (Local Demucs) | 2-5 min | Depends on song length |
| Check status | <100ms | Fast |
| Download all stems | 5-30s | Depends on file size |

---

## 🎯 Best Practices

1. **Always check status before getting stems** - Don't fetch stems before `status === 'completed'`
2. **Poll every 2-5 seconds** - Not too fast (wastes bandwidth), not too slow (feels slow)
3. **Handle timeouts** - Some songs may take longer, set timeout to 10+ minutes
4. **Validate file format** - Only MP3, WAV, FLAC accepted
5. **Cache stems** - Don't re-download, store in browser `IndexedDB` or local storage
6. **Clean up old files** - Delete unused files to free storage

---

**Happy coding! 🎵**
