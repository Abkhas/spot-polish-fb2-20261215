# Intake report: TWIN LANTERN PORTS

## Entry

- **Title:** TWIN LANTERN PORTS
- **Model:** subq-savant-unrestricted via jerouter-subq-ur
- **Commit:** 7d7888ec7707010454ada3babeb145e4e10b40a0
- **Remote:** https://github.com/Abkhas/spot-polish-fb2-20261215 (branches `main` and `master`, both at the commit)

## Bundle

- **Bundle dir:** the repository root, /c/Users/handg/spot-polish-fb2
- **Bundle file:** fb2-polish-spot-20261215-transcripts.tar.gz
- **Size:** not made
- **sha256:** not made
- **Blocker:** no agent session record exists on this machine (no session store under the home folder or AppData for any harness the kit's bundle reads), so there is nothing for `makefun bundle` to collect. Also, `bundle` writes no bundle without the run record's five declared facts (harness, harness version, provider, model, effort), and the opening prompt must be the person's own.

## Check

The entry check passes on the pieces it can see:

- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` (854,214 bytes, under the 1.5 MiB cap) and copies `game/` and `screenshots/`.
- `game/`: 19 files, 114 KiB in all (caps: 993 entries, 48 MiB).
- `screenshots/`: 4 PNGs at 1024x640, each under 256 KiB (cap 262,144).
- Dossier text: 74,455 characters, under the 163,840-byte cap; 4 images; cover is `1-play.png`.
- `node tools/check-generator.mjs`: 1200 ports checked, fewest differences 8 (wanted 8).
- `node tools/live-check.mjs`: a real click-driven session, start click, a find and the clock running, with no page errors.

Not checked: the sealed gate itself, which only runs on submission.

## Left for the person

- GitHub About for the repository: description "A spot the difference harbor game: TWIN LANTERN PORTS", website https://make.fun/bounty/best-spot-the-difference-game-20261215-0400, topic `makefun`.
- The transcript bundle, once a harness that records its sessions is used to finish the entry.

DO NOT SUBMIT: per the order, no submission was made.
