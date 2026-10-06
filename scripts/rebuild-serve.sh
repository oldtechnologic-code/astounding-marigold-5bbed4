#!/usr/bin/env bash
# Reconstruit le site sans base de données (échappatoire documentée au
# README : ALLOW_BUILD_WITHOUT_DB) puis ARRÊTE le serveur de preuves
# (`next start` sert le build du disque : il faut le relancer après).
set -e
cd "$(dirname "$0")/.."
ALLOW_BUILD_WITHOUT_DB=true npx next build > /tmp/build.log 2>&1
pkill -f "next-server" 2>/dev/null || true
pkill -f "next start" 2>/dev/null || true
sleep 1
echo "build exit=0 — relancer le serveur (start_process) pour servir le nouveau build."
