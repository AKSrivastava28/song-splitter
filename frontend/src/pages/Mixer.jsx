import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import '../styles/Mixer.css';

function Mixer({ fileId, fileName, onUploadNew }) {
  const [stems, setStems] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volumes, setVolumes] = useState({
    drums: 100,
    bass: 100,
    guitar: 0, // Muted for practice
    piano: 90,
    vocals: 80,
    other: 70,
  });
  const [soloTrack, setSoloTrack] = useState(null);
  const audioRefs = useRef({});

  // Load stems on mount
  useEffect(() => {
    const loadStems = async () => {
      try {
        const response = await axios.get(`/api/stems/${fileId}`);
        setStems(response.data.stems);

        // Initialize audio elements
        Object.entries(response.data.stems).forEach(([stemName, url], i) => {
          const audio = new Audio(url);
          audio.preload = 'auto';
          audio.volume = (volumes[stemName] ?? 100) / 100;
          audioRefs.current[stemName] = audio;

          if (i === 0) {
            audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
            audio.addEventListener('loadedmetadata', () => setDuration(audio.duration));
            audio.addEventListener('ended', () => setPlaying(false));
          }
        });
      } catch (err) {
        console.error('Error loading stems:', err);
      }
    };

    loadStems();
    const audios = audioRefs.current;
    return () => Object.values(audios).forEach((a) => a.pause());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId]);

  const togglePlayPause = () => {
    setPlaying(!playing);

    Object.values(audioRefs.current).forEach((audio) => {
      if (playing) {
        audio.pause();
      } else {
        audio.play();
      }
    });
  };

  const handleTimeChange = (e) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);

    Object.values(audioRefs.current).forEach((audio) => {
      audio.currentTime = newTime;
    });
  };

  const handleVolumeChange = (trackName, newVolume) => {
    setVolumes({ ...volumes, [trackName]: newVolume });

    if (audioRefs.current[trackName]) {
      audioRefs.current[trackName].volume = newVolume / 100;
    }
  };

  const toggleMute = (trackName) => {
    const isMuted = volumes[trackName] === 0;
    const newVolume = isMuted ? 100 : 0;
    handleVolumeChange(trackName, newVolume);
  };

  const toggleSolo = (trackName) => {
    if (soloTrack === trackName) {
      setSoloTrack(null);
      // Restore all volumes
      Object.entries(volumes).forEach(([track, vol]) => {
        if (audioRefs.current[track]) {
          audioRefs.current[track].volume = vol / 100;
        }
      });
    } else {
      setSoloTrack(trackName);
      // Mute all except selected
      Object.entries(audioRefs.current).forEach(([track, audio]) => {
        audio.volume = track === trackName ? 1 : 0;
      });
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const instrumentEmojis = {
    drums: '🥁',
    bass: '🎸',
    guitar: '🎸',
    piano: '🎹',
    vocals: '🎤',
    other: '❓',
  };

  const instrumentNames = {
    drums: 'Drums',
    bass: 'Bass',
    guitar: 'Guitar',
    piano: 'Piano',
    vocals: 'Vocals',
    other: 'Other',
  };

  if (!stems) {
    return <div className="mixer-loading">Loading stems...</div>;
  }

  return (
    <div className="mixer-page">
      {/* Header */}
      <div className="mixer-header">
        <div className="header-left">
          <h1>🎵 {fileName}</h1>
          <span className="duration-badge">{formatTime(duration)}</span>
        </div>
        <button className="settings-btn">⚙ Settings</button>
      </div>

      {/* Player Controls */}
      <div className="player-controls">
        <button
          className={`play-btn ${playing ? 'playing' : ''}`}
          onClick={togglePlayPause}
        >
          {playing ? '⏸' : '▶'}
        </button>
        <div className="time-slider-container">
          <input
            type="range"
            min="0"
            max={duration}
            value={currentTime}
            onChange={handleTimeChange}
            className="time-slider"
          />
        </div>
        <span className="time-display">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      {/* Mixer Tracks */}
      <div className="mixer-tracks">
        {Object.keys(volumes).filter((t) => stems[t]).map((trackName) => (
          <div
            key={trackName}
            className={`track ${volumes[trackName] === 0 ? 'muted' : ''} ${
              soloTrack === trackName ? 'solo' : ''
            }`}
          >
            <div className="track-header">
              <div className="track-info">
                <div className="track-icon">{instrumentEmojis[trackName]}</div>
                <div className="track-details">
                  <p className="track-name">{instrumentNames[trackName]}</p>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volumes[trackName]}
                    onChange={(e) => handleVolumeChange(trackName, parseInt(e.target.value))}
                    className="volume-slider"
                  />
                </div>
              </div>
              <div className="track-controls">
                <button
                  className={`mute-btn ${volumes[trackName] === 0 ? 'active' : ''}`}
                  onClick={() => toggleMute(trackName)}
                  title={volumes[trackName] === 0 ? 'Unmute' : 'Mute'}
                >
                  {volumes[trackName] === 0 ? '🔇' : '🔊'}
                </button>
                <button
                  className={`solo-btn ${soloTrack === trackName ? 'active' : ''}`}
                  onClick={() => toggleSolo(trackName)}
                  title="Solo"
                >
                  S
                </button>
              </div>
            </div>
            <p className="volume-display">Volume: {volumes[trackName]}%</p>
          </div>
        ))}
      </div>

      {/* Footer Actions */}
      <div className="mixer-footer">
        <a className="action-btn" href={`/api/download/${fileId}`}>📥 Download Stems</a>
        <button className="action-btn" onClick={onUploadNew}>
          ➕ Upload New Song
        </button>
      </div>
    </div>
  );
}

export default Mixer;
