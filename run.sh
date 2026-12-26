#!/bin/bash
# One machine of the set: makes its own one-time key, waits for the work locked to it, sends the result back locked. Prints nothing about the work.
set -u; ID=$1; I=$2; ME=$(cat to.txt); W=$(mktemp -d); G="git -c user.name=farm -c user.email=farm@users.noreply.github.com"
sudo apt-get install -y age >/dev/null 2>&1; age-keygen -o $W/k 2>/dev/null; URL=$(git remote get-url origin)
send() { # branch dir
  (cd $2 && rm -rf .git && git init -q && git remote add origin $URL && git config http.https://github.com/.extraheader "$AUTH" && git add -A && $G commit -qm "." && for n in 1 2 3 4 5 6; do git push -qf origin HEAD:refs/heads/$1 >/dev/null 2>&1 && exit 0; sleep $((n * 7 + RANDOM % 9)); done; exit 1); }
AUTH="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$TOKEN" | base64 -w0)"; echo "::add-mask::$AUTH"; git config http.https://github.com/.extraheader "$AUTH"
mkdir $W/p $W/in $W/job $W/r; age-keygen -y $W/k > $W/p/k; send farm/k-$ID-$I $W/p || { echo "no key sent"; exit 1; }
for n in $(seq 120); do git fetch -q --depth 1 origin farm/in-$ID >/dev/null 2>&1 && break; sleep 5; done
git archive FETCH_HEAD | tar x -C $W/in || { echo "no work"; exit 1; }
cat $W/in/w.* | age -d -i $W/k | tar xz -C $W/job || { echo "not for me"; exit 1; }
rm -rf $W/in; cd $W/job; mkdir out; timeout 20000 bash job.sh $I > out/log.txt 2>&1; echo "part $I ended $?"
tar cz -C out . | age -r $ME | split -b 90m - $W/r/w.; send farm/out-$ID-$I $W/r && echo sent
