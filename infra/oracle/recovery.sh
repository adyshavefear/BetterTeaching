#!/usr/bin/env bash
# Executar na raiz do projeto. A senha não passa pela linha de comando.
set -Eeuo pipefail
umask 077
action=${1:?Use backup ou restore}
archive=${2:?Informe o arquivo .gpg}
key=${BT_BACKUP_KEY:?Informe o caminho do arquivo de senha}
[[ -f "$key" && -r "$key" && ! -L "$key" && $(stat -c %a "$key") =~ ^[46]00$ ]] ||
    { echo 'Use uma chave privada com permissão 400 ou 600.' >&2; exit 1; }
[[ $(head -n 1 "$key" | wc -c) -ge 32 ]] || { echo 'Chave curta.' >&2; exit 1; }
[[ "$archive" == *.gpg && -f infra/oracle/.env ]] || exit 1
crypt=(gpg --batch --pinentry-mode loopback --no-symkey-cache --passphrase-file "$key")
dc=(docker compose --env-file infra/oracle/.env)
helper=ubuntu:24.04
docker image inspect "$helper" >/dev/null 2>&1 || docker pull "$helper"
volume_of() {
    docker inspect -f '{{range .Mounts}}{{if eq .Destination "/opt/oracle/oradata"}}{{.Name}}{{end}}{{end}}' "$1"
}
case "$action" in
backup)
    [[ ! -e "$archive" && ! -L "$archive" ]] || { echo 'Destino ocupado.' >&2; exit 1; }
    oracle=$("${dc[@]}" ps -q --status running oracle)
    app=$("${dc[@]}" ps -q --status running app)
    [[ -n "$oracle" && $(docker inspect -f '{{.State.Health.Status}}' "$oracle") == healthy ]]
    volume=$(volume_of "$oracle")
    [[ -n "$volume" ]]
    tmp=$(mktemp -- "$archive.partial.XXXXXXXX")
    resume() {
        rm -f -- "$tmp"
        docker start "$oracle" >/dev/null
        if [[ -n "$app" ]]; then
            for i in {1..90}; do
                [[ $(docker inspect -f '{{.State.Health.Status}}' "$oracle") == healthy ]] && break
                sleep 3
            done
            [[ $(docker inspect -f '{{.State.Health.Status}}' "$oracle") == healthy ]] || return 1
            docker start "$app" >/dev/null
        fi
    }
    trap resume EXIT
    if [[ -n "$app" ]]; then docker stop -t 60 "$app" >/dev/null; fi
    # O status do processo de entrada do contêiner não comprova o fechamento da instância.
    docker exec -i "$oracle" sqlplus -s -L / as sysdba <<'SQL'
WHENEVER OSERROR EXIT FAILURE
WHENEVER SQLERROR EXIT FAILURE
SHUTDOWN IMMEDIATE
EXIT SUCCESS
SQL
    docker stop -t 180 "$oracle" >/dev/null
    [[ $(docker inspect -f '{{.State.Status}}' "$oracle") == exited ]]
    [[ -z $(docker ps -q --filter "volume=$volume") ]]
    docker run --rm --network none -v "$volume:/data:ro" "$helper" tar -C /data -Scf - . |
        "${crypt[@]}" --symmetric --cipher-algo AES256 --s2k-count 65011712 --compress-level 1 > "$tmp"
    "${crypt[@]}" --decrypt "$tmp" >/dev/null
    ln -T -- "$tmp" "$archive"
    echo "Cópia verificada. Imagem Oracle de origem: $(docker inspect -f '{{.Image}}' "$oracle")"
    ;;
restore)
    [[ -f "$archive" && ! -L "$archive" ]]
    # Verificar a mensagem completa antes de extrair qualquer conteúdo.
    "${crypt[@]}" --decrypt "$archive" >/dev/null
    project="bt-restore-$(python3 -c 'import secrets; print(secrets.token_hex(8))')"
    clone=("${dc[@]}" -p "$project" -f compose.yaml -f infra/oracle/recovery.yaml)
    echo "Projeto isolado: $project"
    "${clone[@]}" create oracle
    target=$(volume_of "$("${clone[@]}" ps -aq oracle)")
    [[ "$target" == "${project}_oracle_data" ]] || {
        echo 'Volume de destino inesperado. Restauração cancelada.' >&2; exit 1; }
    docker run --rm --network none -v "$target:/data" "$helper" sh -ec 'test -z "$(ls -A /data)"' || {
        echo 'Volume de destino ocupado. Restauração cancelada.' >&2; exit 1; }
    "${crypt[@]}" --decrypt "$archive" |
        docker run --rm -i --network none -v "$target:/data" "$helper" tar -C /data --numeric-owner -xf -
    "${clone[@]}" up -d --wait --wait-timeout 360 oracle
    verify() {
        "${clone[@]}" exec -T oracle sh -c '{ echo "whenever sqlerror exit failure"; echo "connect $APP_USER/$APP_USER_PASSWORD@//localhost:1521/FREEPDB1"; cat; } | sqlplus -s -L /nolog' < "$1"
    }
    verify infra/oracle/verify.sql
    if [[ ${GITHUB_ACTIONS:-} == true ]]; then
        verify infra/oracle/check-persistence.sql
        verify infra/oracle/check-load.sql
    fi
    echo "Restauração conferida no volume $target"
    ;;
*) exit 2 ;;
esac
