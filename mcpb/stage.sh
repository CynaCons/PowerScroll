#!/usr/bin/env bash
# Copies the MCP server into $1, the folder bundle.mjs packs. Run from the repository root.
set -euo pipefail
cp powernote-mcp/server.js powernote-mcp/package.json powernote-mcp/package-lock.json \
   powernote-mcp/README.md powernote-mcp/LICENSE "$1/"
npm ci --prefix "$1" --omit=dev --ignore-scripts
