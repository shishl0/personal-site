#!/usr/bin/env bash
# Upload dist/ to InfinityFree by FTP.
# usage:  scripts/deploy_ftp.sh <ftp-host> <ftp-user>
# The password is asked silently, is never written to a file, never put on the command line
# (so it does not show in `ps`), and is passed to curl through an anonymous pipe (netrc).
set -euo pipefail
HOST="${1:?ftp host (from the InfinityFree control panel)}"
USER_NAME="${2:?ftp username}"
[ -d dist ] || { echo "dist/ not found: run 'npm run build' first" >&2; exit 1; }
read -r -s -p "FTP password for ${USER_NAME} (not stored): " PASS; echo
NETRC="$(printf 'machine %s login %s password %s\n' "$HOST" "$USER_NAME" "$PASS")"
unset PASS
cd dist
count=0
while IFS= read -r f; do
  rel="${f#./}"
  curl --silent --show-error --fail --ftp-create-dirs --ssl \
       --netrc-file <(printf '%s\n' "$NETRC") -T "$f" "ftp://${HOST}/htdocs/${rel}"
  count=$((count+1)); echo "uploaded ${rel}"
done < <(find . -type f ! -name '.DS_Store' | sort)
echo "done: ${count} files uploaded to /htdocs"
