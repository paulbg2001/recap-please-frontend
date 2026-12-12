#!/usr/bin/env bash
# Operare recap.kipalabs.com pe VPS, din /opt/recap-please.
set -euo pipefail
cd "$(dirname "$0")"

PROXY_CONTAINER=journal-web-1
SITES_DIR=/opt/vaultwarden/caddy

init() {
  # .env doar prima data: parolele generate raman la fel la deploy-urile urmatoare
  if [ ! -f .env ]; then
    cp .env.example .env
    chmod 600 .env
    echo ".env creat (parola de organizator: ./manage.sh organizer)"
  fi
  # Si un .env mai vechi primeste variabilele aparute intre timp; cele completate nu se ating
  for name in DB_PASSWORD JWT_SECRET ORGANIZER_PASSWORD; do
    grep -q "^$name=" .env || printf '\n%s=\n' "$name" >> .env
    sed -i "s/^$name=\$/$name=$(openssl rand -hex 24)/" .env
  done
}

proxy_reload() {
  cp caddy/recap.caddy "$SITES_DIR/recap.caddy"
  # Valideaza intai: o greseala in recap.caddy nu trebuie sa opreasca jurnalul si vault-ul
  if ! docker exec "$PROXY_CONTAINER" caddy validate --config /etc/caddy/Caddyfile >/dev/null; then
    rm -f "$SITES_DIR/recap.caddy"
    echo "recap.caddy invalid, l-am scos; Caddy nu a fost reincarcat" >&2
    exit 1
  fi
  docker exec "$PROXY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile
  echo "Caddy reincarcat ($PROXY_CONTAINER)"
}

case "${1:-}" in
  init) init ;;
  # deploy.ps1 inlocuieste app.jar si web/ (alt inode): doar recrearea containerelor vede fisierele noi
  up) init; docker compose up -d db; docker compose up -d --force-recreate api web ;;
  down) docker compose down ;;
  restart) docker compose restart ;;
  logs) docker compose logs -f --tail=200 "${2:-api}" ;;
  status) docker compose ps ;;
  psql) docker exec -it recap-db psql -U recap -d recap ;;
  backup)
    mkdir -p backups
    f="backups/recap-$(date +%Y%m%d-%H%M%S).sql.gz"
    docker exec recap-db pg_dump -U recap -d recap | gzip > "$f"
    echo "$f"
    ;;
  organizer) grep '^ORGANIZER_PASSWORD=' .env | cut -d= -f2 ;;
  proxy-reload) proxy_reload ;;
  *)
    echo "Folosire: $0 {init|up|down|restart|logs [db|api|web]|status|psql|backup|organizer|proxy-reload}"
    exit 1
    ;;
esac
