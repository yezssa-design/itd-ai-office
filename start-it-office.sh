#!/usr/bin/env bash
# Start (or first create) the IT department office on local Ollama models.
set -euo pipefail
cd "$(dirname "$0")"
export AI_OFFICE_BACKEND=ollama
# Ollama address: OLLAMA_URL, else your OLLAMA_HOST, else localhost:11434 (resolved in lib/local-llm.js)
OFFICE="${OFFICE_DIR:-./it-office}"
if [ -f "$OFFICE/office.json" ]; then
  exec node bin/ai-office.js --dir "$OFFICE"
else
  exec node bin/ai-office.js --answers presets/it-department.json --dir "$OFFICE"
fi
