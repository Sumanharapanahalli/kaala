FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends build-essential && rm -rf /var/lib/apt/lists/*
# pinned to the version the cross-check was run with
RUN pip install --no-cache-dir PyJHora==5.0.6
WORKDIR /work
