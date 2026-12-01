# How to package THIS Cursor Cloud session for make.fun

## Why `transcript.json` was rejected

make.fun only accepts **Cursor Cloud Agents** sessions as fetched by:

```sh
node cli/makefun.mjs bundle --cursor-cloud ...
```

That fetch needs `CURSOR_API_KEY` and writes the official envelope
(`{"cursor_cloud_agent": 1, "agent": {"id": "bc-..." }, ...}`).

The file `transcript.json` in this folder is an **export** from the
Cursor dashboard API helper, **not** that envelope. The kit refuses it
as "not … Cursor Cloud Agents (as bundle --cursor-cloud saves it)".

Do **not** rewrite/export it into another harness format. That fails the
transcript gate (fabricated / rewritten log).

## Prize-eligible path (recommended)

1. Create a Cursor API key: https://cursor.com/settings (API Keys).
2. Unpack the competition kit and from inside it run something like:

```sh
export CURSOR_API_KEY=…   # do not commit this
node cli/makefun.mjs bundle \
  --repo <submission-repo-with-main.py> \
  --cursor-cloud \
  --gap system-prompt="Cursor Cloud Agent shows no system prompt" \
  --out transcripts.tar.gz
```

3. Confirm dry-run lists agent `bc-01a2301a-fb3b-7850-9382-18af70761f23`.
4. Submit with that `transcripts.tar.gz` (and `main.py` + `LICENSE` only
   in the size-capped submission repo — do not ship `nova-handoff/`).

Cursor Cloud Agents keep **no session file on the VM**; `--cursor-cloud`
is the supported way to fetch them.

## Not prize-eligible

A hand-written / handed-over session (`"handed_over": "..."`) can be
ranked but, under this competition's `handed_over_places: none`,
**takes no paid place**.

## Agent id

`bc-01a2301a-fb3b-7850-9382-18af70761f23`  
https://cursor.com/agents/bc-01a2301a-fb3b-7850-9382-18af70761f23
