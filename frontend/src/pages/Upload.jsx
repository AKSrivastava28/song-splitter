import React, { useState } from 'react';
import axios from 'axios';
import '../styles/Upload.css';

function Upload({ onUploadSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file) => {
    setError(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const { file_id, filename } = response.data;

      // Trigger separation
      await triggerSeparation(file_id);

      // Success
      onUploadSuccess(file_id, filename);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Try again.');
      console.error('Upload error:', err);
    } finally {
      setLoading(false);
    }
  };

  const triggerSeparation = async (file_id) => {
    try {
      await axios.post('/api/separate', { file_id });
    } catch (err) {
      console.error('Separation trigger error:', err);
      throw err;
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-container">
        {/* Header */}
        <div className="upload-header">
          <h1>🎵 Song Splitter</h1>
          <p>Split songs into instruments. Practice without background noise.</p>
        </div>

        {/* Upload Box */}
        <div
          className={`upload-box ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="upload-icon">📤</div>
          <div className="upload-text">
            <p className="upload-title">Drag & Drop Your Song</p>
            <p className="upload-subtitle">or click to browse</p>
          </div>

          <div className="file-formats">
            <span>.MP3</span>
            <span>.WAV</span>
            <span>.FLAC</span>
          </div>

          <p className="file-size">Max 100MB</p>

          <input
            type="file"
            id="file-input"
            accept=".mp3,.wav,.flac"
            onChange={handleChange}
          />
        </div>

        {/* Button */}
        <label htmlFor="file-input" className="browse-button">
          {loading ? '⏳ Uploading...' : 'Browse Files'}
        </label>

        {/* Error Message */}
        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        {/* Info */}
        <div className="upload-info">
          <p>💡 Tip: Choose a song you want to practice. We'll split it into instruments so you can focus on your part.</p>
        </div>
      </div>
    </div>
  );
}

export default Upload;
