---
type: review
date: 2026-09-29
project: satnam-v0.2
status: awaiting-founder-review
tags: [repo-hygiene, work-tree, consolidation, branch-topology, review-only]
---

# Work Tree Layout — what has been done, what needs doing, nothing executed

## Purpose and constraint

The founder directed: do not push anything; lay out what has been done and what needs to be done to clean up these work trees without losing any work; nothing is to be done without founder review. This document is an assessment only. No branch was moved, no file was deleted, no push was made, and no history was rewritten in producing it.

## Disclosure of mutations that already happened

Three things were already changed earlier in this session, before the stop order. They are listed first because you need them to judge the rest.

First, in the satnamd repository I executed a git merge directly. The merge reconciled GitHub's scaffolding commit, which contains only a LICENSE file, into our local history, producing commit 710aa48. The reason it existed is that the remote repository was created with an initial commit while our local repository had its own unrelated first commit, so the histories had no common ancestor. This was the Orchestrator acting in the Repository Steward's domain, which you corrected, and it is reversible.

Second, in the satnam-v0.2 repository I pushed a branch to the remote. That branch is split/clean-42-2026-09-28 at commit 1a8d5a6, containing the clean split work, the four migrations, and the agentic discovery surfaces. The push created a new remote branch; it did not touch master.

Third, nothing else was mutated. All other work in both repositories sits in local commits on local branches.

## satnamd — current state

The repository is at C:\Users\ov1kn\satnamd on branch main. The tracked working tree is clean, meaning there are no uncommitted edits to tracked files.

The history holds the full real build, seventeen commits, ending at the reconciliation merge 710aa48 and, before it, the stub elimination at 8e22c34. Behind that sit the deployment artifacts, the dry guards, the three repair groups, the birth and issuer and convergence wiring, the vault module, the real proof-of-work and cryptography work, and the three original blocker fixes. One commit added the LICENSE that came from the remote scaffolding.

The remote named origin points at the GitHub repository you created for this purpose. Its main branch still holds only the scaffolding commit and none of our work, because nothing has been pushed.

The working tree carries forty-seven untracked backup files with the naming pattern used for pre-edit snapshots. They are untracked, so they are not part of any commit and would not be pushed, but they are the reason the tree does not look pristine in a directory listing.

The ignore file correctly excludes the environment file, so no secret would be pushed. It does not yet exclude the backup-file pattern, which our backup standard requires in every repository tree.

## satnam-v0.2 — current state

The repository is at C:\Users\ov1kn\Documents\satnam-v0.2 and is currently checked out on split/clean-42-2026-09-28 at commit 1a8d5a6.

That branch is twelve commits ahead of the remote master, which sits at 24c50d1. It contains the clean forty-two-file split, migrations 008 and 009, migrations 010 and 011 at commit 50fdf59, and the agentic discovery surfaces at 1a8d5a6. Its tracked working tree is clean.

The local master branch sits at ad39d7a, seven commits ahead of the remote master. This is the original stack, and it is the one carrying roughly three hundred sixty-six files of whitespace reformatting that the split work was created to remove. Its content is the earlier, dirtier version.

A backup branch named preserve/satnam-seven-stack-2026-09-28 points at the same commit ad39d7a. That is the safety net for the original stack, and it must not be deleted.

Comparing the clean branch to master, three hundred seventy-eight paths differ. Three hundred sixty-eight are modifications, which are the whitespace churn reappearing when you go back toward master, and ten are deletions, which are the new files that exist on the clean branch and not on master, namely the four migrations at 008 through 011 plus the discovery files.

Four other branches exist locally and on the remote: repairs/core-flows, and two stash/preserve branches from August. They are preservation artifacts and are already on the remote.

One file is untracked: the Bot-Mother summary that Hermes supplied. You reviewed it and declared it directional, non-canonical guidance. It is the only thing standing between this repository and a clean status output.

The remote master is untouched at 24c50d1. Nothing from this repository is published, consistent with your statement that v0.2 hosting is not set up. No migration has been applied, and our earlier repository review verified that the continuous integration configuration contains no step that would apply migrations on a push.

## What needs to be done — satnamd

First, decide the fate of the reconciliation merge. Keeping it is the low-risk choice: the histories are joined, the LICENSE is retained, and every one of our commit identifiers stays valid, which matters because our commit identifiers are cited as evidence throughout the audit trail. The alternative is to undo the merge and force the remote to accept our history, which would discard the remote's LICENSE commit and require a force push. The recommendation is to keep the merge.

Second, add the backup-file pattern to the ignore file. This is a one-line change required by our backup standard and it is the difference between a tree that looks clean and one that does not.

Third, decide what to do with the forty-seven backup files. They are local recovery artifacts. Our standard permits deleting them once the change they protect is committed and pushed, and this is exactly that situation for most of them. Deleting them frees the tree; keeping them is harmless if they are ignored.

Fourth, push main to the remote, then verify that the remote branch matches the local commit. This is the step that makes the work recoverable off this machine.

Fifth, deployment to the virtual server is a separate sequence and is not part of repository hygiene. It needs the secrets ceremony, the service user, the permissions, and the environment file, and it stays gated until you authorize it.

## What needs to be done — satnam-v0.2

First, decide which branch becomes the single source for the Netlify move. There are three coherent shapes. In the first, master becomes the consolidated source: it is moved to the clean work, so one branch holds everything, the churn disappears from the tip, and the original stack stays safe in the preserve branch. In the second, the clean branch is merged into master, which keeps the churn in master's history and is therefore not clean. In the third, the clean branch is designated as the source and master is replaced later. The recommendation is the first, because it produces exactly one clean branch with no churn and loses nothing, given the preserve branch holds the prior state.

Second, decide how the remote receives it. Replacing master's tip means the remote must be force-updated or the change must arrive through a pull request from the pushed branch. A pull request is the safer and more reviewable route; a force push is faster and rewrites the remote's master pointer. This is a founder decision, not a Steward one, because it is externally visible and consequential.

Third, resolve the untracked Bot-Mother file so the tree is genuinely clean. Three defensible options: commit it as a reviewed, clearly-labelled non-canonical reference so its provenance travels with it; add an ignore rule for it if you prefer it stay out of the repository; or move it outside the repository entirely. The recommendation is to commit it with a provenance header, because it has already been reviewed and its guidance is referenced by several planning records.

Fourth, add the backup-file pattern to this repository's ignore file as preventive hygiene. No backup files are present here today.

Fifth, leave the preserve and stash branches in place. They are the guarantee against loss and they are already on the remote.

Sixth, push the consolidated branch, then verify.

## What is guaranteed not to be lost

The original seven-commit stack with the churn is preserved in a named backup branch. Every clean artifact exists on the clean branch. The migrations exist in both the planning drafts folder and the repository. No file has been deleted anywhere in this session. The only irreversible-looking item is the satnamd remote, and it holds nothing but a LICENSE commit, so even a force push would discard only that.

## Open decisions for the founder

One, keep or undo the satnamd reconciliation merge. Recommendation: keep.

Two, which branch becomes the v0.2 source, and whether the remote receives it by force-update or by pull request. Recommendation: master becomes the source, delivered by pull request.

Three, the disposition of the Bot-Mother summary file. Recommendation: commit with a non-canonical provenance header.

Four, whether the forty-seven satnamd backup files are pruned now or left ignored.

Five, when to authorize the two pushes.

## Citation

Assessment produced by the Orchestrator on 2026-09-29 from direct read-only inspection of both repositories. Repository hygiene actions themselves belong to the Repository Steward per the founder's correction of the same date, and are staged in lesson candidates.