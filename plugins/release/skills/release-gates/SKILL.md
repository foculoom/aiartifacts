---
name: release-gates
description: Run review gates, the single fix round, the pre-approval live check, deadline-bound changes and post-deploy rollback for a pull request that a team of agents prepares and one owner approves. Use when briefing a PR, requesting gate reviews or preparing an owner merge or deploy request; not for the review content itself or for granting deploy authority.
---

# Release gates

A generic process for small studios where several agents prepare a change and one
owner approves releases. It keeps the owner's attention for a few release points
and keeps the gates that make work safer. Adopt only the parts the owning project
has written into its own rules. This skill grants no merge or deploy authority.

## 1. Before the first push

- Confirm the commit author is the identity the project expects for agent work.
  If it is wrong, fix the author before opening the PR; a close-and-reopen cycle
  costs every reviewer a pass.
- Treat the repository as the source of truth. Name the owning agent or person in
  the PR description. If the project allows only one open PR per repository and
  one is already open, only that PR's named owner adds commits to it; everyone
  else waits for it to merge or close, or files an issue; a second open PR needs the owner's approval where the project allows it at all.
- For any story-driven product, get the narrative or experience spec before the
  build starts, so reviewers judge against a frozen intent.

## 2. Gate on one frozen SHA

1. Freeze the head commit. Send every gate reviewer the same full 40-character SHA
   at the same time; do not stagger gates behind one another.
2. Scale gates by risk, unless the project's own rules name the required gates.
   A change with no player- or visitor-facing diff (docs, tests, tooling) can take
   a smaller set, such as one functional tester and one technical review. Anything
   users see or hear keeps the full set.
3. Open the fix round at the first High or Medium finding, or at a fixed time
   after the gate request (for example 45 minutes), whichever comes first, unless
   the project's own rules name the required gates or the fix-round trigger. Do
   not wait for every verdict before fixing what is already known.
4. Allow **one** fix round. After it, every gate re-runs once, in parallel, on the
   final SHA. Only a regression or a true High still blocks; anything else still
   open (Mediums, edge cases, reviewer disagreements, Lows) goes to a follow-up
   issue rather than another fold round.
5. A review of an earlier SHA never covers a later one. See
   [owner SHA approval](../owner-sha-approval/SKILL.md).
6. If the project has CI turned off (for example, GitHub Actions disabled), gates
   run locally: every gate cites the local check commands it ran and their exit
   codes.

## 3. Read-only live check before an owner request

Before asking the owner to approve a merge-and-deploy, have the single release
owner check, read-only:

- what is live now, including any paused or holding page and the live version;
- which other commits between live and the candidate would also ship;
- whether anything live was uploaded out of band (for example from a hosting
  dashboard) and is not in the repository. Fold such changes into the repository
  through a PR before deploying, rather than overwriting them;
- which secrets, bindings or settings the deploy needs, and whether they exist.

State the result in the request. If the deploy cannot change what the public sees,
ask for a merge only, or offer the real options. Do not change prices, settings or
secrets during the check, and do not deploy from it.

## 4. Deadline-bound changes

For an expiring offer, price, promotion or cutoff:

- First confirm the gates plus the owner's decision can land before the expiry. If
  they cannot, skip or close the work instead of building it.
- Enforce the cutoff at runtime (when the page or service responds), not only at
  build time. Use UTC, and keep any related catalog or finder on the same clock.

## 5. Merge without a request (opt-in)

A project may decide that a merge which cannot change anything live goes in once
every gate passes on the gated SHA, with no owner request. If the project adopts
this, write down its exclusions. Typical exclusions: repositories that still
require the owner's personal review, and changes that touch money, secrets,
deploys or infrastructure. Deploys still need the owner's yes on the exact commit.

## 6. Deploy and read back

- Only the designated release owner deploys, only from a merged commit, and only
  after the owner's yes on that exact commit. Use the repository's deploy path,
  not a manual dashboard upload. Follow [release evidence](../release-evidence/SKILL.md)
  for artifact hashes and live readback.
- Immediately before deploying, re-check live read-only. If a newer out-of-band
  upload has appeared since the owner request, stop: fold it into the repository
  through a PR, re-gate, and ask again rather than overwriting it.
- If the project allows it: when the post-deploy readback fails, roll back at once
  to the last owner-approved release (a commit the owner already said yes to by
  exact SHA), then report. Rolling back never ships anything the owner has not
  approved. Fixing forward is a new release and needs a new owner yes on its exact
  SHA.

## Report

Keep four states separate in every update: gated, merged, deployed, and verified
live. A passing gate or a merged PR is not a release.
