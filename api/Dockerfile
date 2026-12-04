# Build from the repo root: chat.py reads ../docs/prism-kb. Railway: RAILWAY_DOCKERFILE_PATH=api/Dockerfile
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY api/requirements.txt api/
RUN pip install --no-cache-dir -r api/requirements.txt
COPY api api
COPY docs docs
WORKDIR /app/api
CMD uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
