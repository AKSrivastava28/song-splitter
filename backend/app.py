import io
import logging
import os
import shutil
import threading
import uuid
import zipfile
from datetime import datetime

import time

import replicate
import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, '..', '.env'))

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
MAX_FILE_SIZE_MB = int(os.getenv('MAX_FILE_SIZE_MB', 100))
ALLOWED_FORMATS = {'mp3', 'wav', 'flac'}
BACKEND_PORT = int(os.getenv('BACKEND_PORT', 5000))
DEMUCS_MODEL = 'cjwbw/demucs'
DEMUCS_VARIANT = 'htdemucs_6s'
STEM_NAMES = ['drums', 'bass', 'guitar', 'piano', 'vocals', 'other']
USE_LOCAL_DEMUCS = os.getenv('USE_LOCAL_DEMUCS', 'false').lower() == 'true'
# Rough seconds of CPU work per second of audio, measured on this laptop (~1.75x).
LOCAL_SPEED_FACTOR = float(os.getenv('LOCAL_SPEED_FACTOR', 1.8))

app.config['MAX_CONTENT_LENGTH'] = MAX_FILE_SIZE_MB * 1024 * 1024
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# In-memory job state, keyed by file_id. Lost on restart.
jobs = {}


def file_dir_for(file_id):
    safe = secure_filename(file_id)
    if not safe or safe != file_id:
        return None
    return os.path.join(UPLOAD_FOLDER, safe)


def find_original(file_dir):
    for name in os.listdir(file_dir):
        if name.startswith('original.'):
            return os.path.join(file_dir, name)
    return None


def stem_path(file_dir, stem):
    return os.path.join(file_dir, f'{stem}.mp3')


_local_model = None
_local_lock = threading.Lock()  # one CPU separation at a time


def get_local_model():
    global _local_model
    if _local_model is None:
        from demucs.pretrained import get_model
        _local_model = get_model(DEMUCS_VARIANT)
        _local_model.eval()
    return _local_model


def run_local_separation(file_id):
    import julius
    import soundfile as sf
    import torch
    from demucs.apply import apply_model

    job = jobs[file_id]
    file_dir = file_dir_for(file_id)
    try:
        job.update(status='processing', progress=5, step='Waiting for the CPU...')
        with _local_lock:
            job.update(progress=8, step='Loading the AI model...')
            model = get_local_model()

            job.update(progress=12, step='Reading your song...')
            data, sr = sf.read(find_original(file_dir), dtype='float32', always_2d=True)
            wav = torch.from_numpy(data.T.copy())
            if wav.shape[0] == 1:
                wav = wav.repeat(2, 1)
            elif wav.shape[0] > 2:
                wav = wav[:2]
            if sr != model.samplerate:
                wav = julius.resample_frac(wav, sr, model.samplerate)
            duration = wav.shape[1] / model.samplerate
            ref = wav.mean(0)
            mean, std = ref.mean(), ref.std() + 1e-8
            wav = (wav - mean) / std

            # The model gives no progress callback, so estimate it from elapsed time.
            expected = max(duration * LOCAL_SPEED_FACTOR, 10)
            minutes = max(1, round(expected / 60))
            job.update(progress=15, step=f'Separating instruments on your CPU (about {minutes} min)...')
            done = threading.Event()

            def tick():
                start = time.time()
                while not done.wait(2):
                    frac = min((time.time() - start) / expected, 1.0)
                    job['progress'] = max(job['progress'], int(15 + frac * 75))

            threading.Thread(target=tick, daemon=True).start()
            try:
                torch.set_num_threads(os.cpu_count() or 4)
                with torch.no_grad():
                    out = apply_model(model, wav[None], split=True, overlap=0.25, progress=False)[0]
            finally:
                done.set()

            job.update(progress=92, step='Saving tracks...')
            out = (out * std + mean).clamp(-1, 1)
            for i, name in enumerate(model.sources):
                if name in STEM_NAMES:
                    sf.write(stem_path(file_dir, name), out[i].T.numpy(), model.samplerate, format='MP3')

        job.update(status='completed', progress=100, step='Done')
        logger.info('Local separation complete: %s (%.0fs of audio)', file_id, duration)
    except Exception as e:
        logger.exception('Local separation failed for %s', file_id)
        job.update(status='failed', step='Failed', error=str(e))


def run_separation(file_id):
    job = jobs[file_id]
    file_dir = file_dir_for(file_id)
    try:
        job.update(status='processing', progress=10, step='Uploading to Replicate...')
        version = replicate.models.get(DEMUCS_MODEL).latest_version.id

        with open(find_original(file_dir), 'rb') as audio:
            prediction = replicate.predictions.create(
                version=version,
                input={'audio': audio, 'model_name': DEMUCS_VARIANT, 'output_format': 'mp3'},
            )

        job.update(progress=25, step='Separating instruments...')
        while prediction.status not in ('succeeded', 'failed', 'canceled'):
            threading.Event().wait(3)
            prediction.reload()
            if prediction.status == 'processing' and job['progress'] < 80:
                job['progress'] += 3

        if prediction.status != 'succeeded':
            raise RuntimeError(prediction.error or f'Prediction {prediction.status}')

        job.update(progress=85, step='Downloading stems...')
        output = prediction.output or {}
        for stem in STEM_NAMES:
            url = output.get(stem)
            if not url:
                continue
            resp = requests.get(str(url), timeout=120)
            resp.raise_for_status()
            with open(stem_path(file_dir, stem), 'wb') as f:
                f.write(resp.content)

        job.update(status='completed', progress=100, step='Done')
        logger.info('Separation complete: %s', file_id)
    except Exception as e:
        logger.exception('Separation failed for %s', file_id)
        job.update(status='failed', step='Failed', error=str(e))


@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'mode': 'local' if USE_LOCAL_DEMUCS else 'replicate',
        'replicate_token_set': bool(os.getenv('REPLICATE_API_TOKEN')),
        'model': f'demucs {DEMUCS_VARIANT}' if USE_LOCAL_DEMUCS else f'{DEMUCS_MODEL} ({DEMUCS_VARIANT})',
    })


@app.route('/api/upload', methods=['POST'])
def upload_song():
    file = request.files.get('file')
    if not file or not file.filename:
        return jsonify({'error': 'No file provided'}), 400

    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
    if ext not in ALLOWED_FORMATS:
        return jsonify({'error': f'Invalid format. Allowed: {", ".join(sorted(ALLOWED_FORMATS))}'}), 400

    file_id = uuid.uuid4().hex[:12]
    file_dir = os.path.join(UPLOAD_FOLDER, file_id)
    os.makedirs(file_dir)
    path = os.path.join(file_dir, f'original.{ext}')
    file.save(path)

    size_mb = os.path.getsize(path) / (1024 * 1024)
    logger.info('Uploaded %s (%s, %.2f MB)', file_id, file.filename, size_mb)
    return jsonify({
        'file_id': file_id,
        'filename': file.filename,
        'file_size_mb': round(size_mb, 2),
        'timestamp': datetime.now().isoformat(),
    }), 201


@app.route('/api/separate', methods=['POST'])
def start_separation():
    file_id = (request.get_json(silent=True) or {}).get('file_id', '')
    file_dir = file_dir_for(file_id)
    if not file_dir or not os.path.isdir(file_dir):
        return jsonify({'error': 'File not found'}), 404
    if not USE_LOCAL_DEMUCS and not os.getenv('REPLICATE_API_TOKEN'):
        return jsonify({'error': 'REPLICATE_API_TOKEN is not set in .env'}), 500

    existing = jobs.get(file_id)
    if existing and existing['status'] in ('queued', 'processing'):
        return jsonify({'file_id': file_id, 'status': existing['status']}), 202

    jobs[file_id] = {'status': 'queued', 'progress': 0, 'step': 'Queued', 'error': None}
    worker = run_local_separation if USE_LOCAL_DEMUCS else run_separation
    threading.Thread(target=worker, args=(file_id,), daemon=True).start()
    return jsonify({'file_id': file_id, 'status': 'processing'}), 202


@app.route('/api/status/<file_id>', methods=['GET'])
def check_status(file_id):
    file_dir = file_dir_for(file_id)
    if not file_dir or not os.path.isdir(file_dir):
        return jsonify({'error': 'File not found'}), 404

    job = jobs.get(file_id)
    if not job:
        done = any(os.path.exists(stem_path(file_dir, s)) for s in STEM_NAMES)
        job = {'status': 'completed' if done else 'not_started', 'progress': 100 if done else 0,
               'step': '', 'error': None}

    return jsonify({
        'file_id': file_id,
        'status': job['status'],
        'progress': job['progress'],
        'current_step': job['step'],
        'error': job['error'],
    })


@app.route('/api/stems/<file_id>', methods=['GET'])
def get_stems(file_id):
    file_dir = file_dir_for(file_id)
    if not file_dir or not os.path.isdir(file_dir):
        return jsonify({'error': 'File not found'}), 404

    stems = {s: f'/audio/{file_id}/{s}.mp3' for s in STEM_NAMES if os.path.exists(stem_path(file_dir, s))}
    if not stems:
        return jsonify({'message': 'Still processing'}), 202
    return jsonify({'file_id': file_id, 'stems': stems})


@app.route('/audio/<file_id>/<filename>', methods=['GET'])
def serve_audio(file_id, filename):
    file_dir = file_dir_for(file_id)
    safe_name = secure_filename(filename)
    if not file_dir or safe_name != filename:
        return jsonify({'error': 'File not found'}), 404
    path = os.path.join(file_dir, safe_name)
    if not os.path.isfile(path):
        return jsonify({'error': 'File not found'}), 404
    return send_file(path, mimetype='audio/mpeg', conditional=True)


@app.route('/api/download/<file_id>', methods=['GET'])
def download_stems(file_id):
    file_dir = file_dir_for(file_id)
    if not file_dir or not os.path.isdir(file_dir):
        return jsonify({'error': 'File not found'}), 404

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as zf:
        for s in STEM_NAMES:
            p = stem_path(file_dir, s)
            if os.path.exists(p):
                zf.write(p, arcname=f'{s}.mp3')
    buf.seek(0)
    return send_file(buf, mimetype='application/zip', as_attachment=True,
                     download_name=f'{file_id}_stems.zip')


@app.route('/api/delete/<file_id>', methods=['DELETE'])
def delete_file(file_id):
    file_dir = file_dir_for(file_id)
    if not file_dir or not os.path.isdir(file_dir):
        return jsonify({'error': 'File not found'}), 404
    shutil.rmtree(file_dir)
    jobs.pop(file_id, None)
    return jsonify({'file_id': file_id, 'message': 'Deleted'})


@app.errorhandler(413)
def too_large(e):
    return jsonify({'error': f'File too large (max {MAX_FILE_SIZE_MB}MB)'}), 413


if __name__ == '__main__':
    logger.info('Song Splitter backend on port %s, mode=%s, uploads in %s', BACKEND_PORT,
                'local' if USE_LOCAL_DEMUCS else 'replicate', UPLOAD_FOLDER)
    app.run(host='127.0.0.1', port=BACKEND_PORT, debug=True, use_reloader=False)
