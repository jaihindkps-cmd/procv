# Audit team (free, no AI credits)
`python3 ops/audit/audit.py --run` (this repo) or `audit.py repoA repoB` (many). Red = fix now, yellow = fix soon. Deliberate items: add `CODE path # reason` to `accepted.txt` only with the owner's yes. Test: `python3 ops/audit/test_audit.py`.
A green result only means these static checks found nothing; it does not prove the app is safe.
