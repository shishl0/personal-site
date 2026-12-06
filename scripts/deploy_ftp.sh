#!/usr/bin/env bash
# Upload dist/ to InfinityFree by FTP.
# usage:  scripts/deploy_ftp.sh <ftp-host> <ftp-user>
# Needs SITE_URL (the public https address): the site is rebuilt strictly with absolute URLs right before the upload,
# so a stale or half-finished dist/ can never be uploaded. TLS is REQUIRED (--ssl-reqd): if the host cannot do FTP over
# TLS the upload stops instead of sending the password in clear; use the File Manager over HTTPS then.
# The password is asked silently, is never written to a file, never put on the command line
# (so it does not show in `ps`), and is passed to curl through an anonymous pipe (netrc).
set -euo pipefail
HOST="${1:?ftp host (from the InfinityFree control panel)}"
USER_NAME="${2:?ftp username}"
[ -n "${SITE_URL:-}" ] || { echo "set SITE_URL first, e.g.  SITE_URL=https://name.example scripts/deploy_ftp.sh <host> <user>" >&2; exit 1; }
node scripts/build.mjs --strict || { echo 'strict build failed: nothing uploaded' >&2; exit 1; }
[ -d dist ] || { echo 'dist/ not found' >&2; exit 1; }
read -r -s -p "FTP password for ${USER_NAME} (not stored): " PASS; echo
NETRC="$(printf 'machine %s login %s password %s\n' "$HOST" "$USER_NAME" "$PASS")"
unset PASS
cd dist
count=0
while IFS= read -r f; do
  rel="${f#./}"
  curl --silent --show-error --fail --ftp-create-dirs --ssl-reqd \
       --netrc-file <(printf '%s\n' "$NETRC") -T "$f" "ftp://${HOST}/htdocs/${rel}"
  count=$((count+1)); echo "uploaded ${rel}"
done < <(find . -type f ! -name '.DS_Store' | sort)
echo "done: ${count} files uploaded to /htdocs"
