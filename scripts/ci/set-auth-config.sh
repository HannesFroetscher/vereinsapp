#!/usr/bin/env bash
# Setzt die Auth-Einstellungen eines gehosteten Supabase-Projekts über die Management-API.
# Aufruf: set-auth-config.sh <project-ref> <site-url> <redirect-urls (kommagetrennt)>
# Benötigt SUPABASE_ACCESS_TOKEN in der Umgebung.
set -euo pipefail
ref="$1"; site_url="$2"; redirects="$3"
body=$(jq -n --arg s "$site_url" --arg r "$redirects" \
  '{site_url: $s, uri_allow_list: $r, disable_signup: true}')
status=$(curl -sS -o /tmp/auth-config.json -w '%{http_code}' -X PATCH \
  "https://api.supabase.com/v1/projects/${ref}/config/auth" \
  -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
  -H 'Content-Type: application/json' -d "$body")
if [ "$status" -ge 300 ]; then
  echo "::error::Auth-Konfiguration fehlgeschlagen (HTTP $status)"; cat /tmp/auth-config.json; exit 1
fi
jq '{site_url, uri_allow_list, disable_signup}' /tmp/auth-config.json
