#!/bin/zsh
# Postęp prac w osobnych worktree: commity ponad master, zmienione pliki, niezacommitowane zmiany, ostatni commit.
# Użycie: npm run agents_progress [-- --graf] [--live]   (--graf dopisuje wykres gałęzi, --live odświeża co 10 s, Ctrl+C kończy)
cd "$(dirname "$0")/.." || exit 1
if (( ${@[(Ie)--live]} )); then
  args=(${@:#--live})
  while true; do
    out=$(tools/agents_progress.sh $args 2>&1)
    clear; print -r -- "$out"; echo; echo "Odświeżanie co 10 s, Ctrl+C kończy ($(date +%H:%M:%S))"
    sleep 10
  done
fi
BASE=${BASE:-master}

printf '%-14s %8s %8s %12s  %s\n' GAŁĄŹ COMMITY PLIKI NIEZACOMM. 'OSTATNI COMMIT'
git worktree list --porcelain | awk '/^worktree /{p=$2} /^branch /{sub("refs/heads/","",$2); print $2, p}' | while read -r br dir; do
  [[ "$br" == "$BASE" ]] && continue
  n=$(git rev-list --count "$BASE..$br")
  files=$(git diff --name-only "$BASE...$br" | wc -l | tr -d ' ')
  dirty=$(git -C "$dir" status --short | wc -l | tr -d ' ')
  last=$(git log -1 --format='%ar: %s' "$br" | cut -c1-70)
  [[ "$n" == 0 ]] && last="(nic ponad master: scalona albo jeszcze bez commitu)"
  printf '%-14s %8s %8s %12s  %s\n' "$br" "$n" "$files" "$dirty" "$last"
done

if [[ "$1" == "--graf" ]]; then
  echo
  git log --graph --oneline --all --decorate --color=always -25
fi
