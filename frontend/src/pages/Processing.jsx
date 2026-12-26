import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/Processing.css';

function Processing({ fileId, fileName, onComplete }) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('processing');
  const [currentStep, setCurrentStep] = useState('Starting...');
  const [error, setError] = useState(null);

  useEffect(() => {
    let timer;
    let cancelled = false;
    const pollStatus = async () => {
      if (cancelled) return;
      try {
        const response = await axios.get(`/api/status/${fileId}`);
        const { status: newStatus, progress: newProgress, current_step, error: jobError } = response.data;

        setStatus(newStatus);
        setProgress(newProgress);
        setCurrentStep(current_step || 'Processing...');

        if (newStatus === 'completed') {
          timer = setTimeout(onComplete, 800);
        } else if (newStatus === 'failed') {
          setError(jobError || 'Separation failed.');
        } else {
          timer = setTimeout(pollStatus, 2000);
        }
      } catch (err) {
        console.error('Status check error:', err);
        timer = setTimeout(pollStatus, 2000);
      }
    };

    pollStatus();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fileId, onComplete]);

  return (
    <div className="processing-page">
      <div className="processing-container">
        {/* Header */}
        <div className="processing-header">
          <h1>🎵 Processing Your Song</h1>
          <p>Separating instruments...</p>
        </div>

        {/* Song Info */}
        <div className="song-info">
          <p className="song-name">{fileName}</p>
        </div>

        {/* Spinner */}
        <div className="spinner-container">
          <div className="spinner"></div>
        </div>

        {/* Progress */}
        <div className="progress-section">
          <div className="progress-header">
            <p className="progress-label">Progress</p>
            <p className="progress-value">{progress}%</p>
          </div>
          <div className="progress-bar-container">
            <div className="progress-bar" style={{ width: `${progress}%` }}></div>
          </div>
        </div>

        {/* Current Step */}
        <div className="current-step">
          {error ? (
            <p>⚠️ {error}</p>
          ) : (
            <>
              <p>⏱ {currentStep}</p>
              <p className="step-info">Usually takes 1–3 minutes</p>
            </>
          )}
        </div>

        {/* Steps Indicator */}
        <div className="steps-indicator">
          <div className="step-item completed">
            <div className="step-number">✓</div>
            <p>Upload</p>
          </div>
          <div className="step-line"></div>
          <div className="step-item active">
            <div className="step-number">◆</div>
            <p>Processing</p>
          </div>
          <div className="step-line"></div>
          <div className="step-item">
            <div className="step-number">3</div>
            <p>Practice</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Processing;
