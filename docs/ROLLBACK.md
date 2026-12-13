# Restore the release before the visual enhancements

The previous approved version is preserved on GitHub as [`rollback/pre-visual-experience`](https://github.com/NorthwoodsCode/dealer-order-desk/tree/rollback/pre-visual-experience), pointing to `61621cecbae347df2d1c0ff665921d08bc642ed1`. Its deployed application build was `46ae8ced19446db819bc7b1fe14dee9e6ae8cfe6`.

All five visual enhancements were merged together in `a571fac03e85f0650c9395f57c5315989b3e42a1`. Reverting that merge restores the previous interface, including the existing exception inbox, approvals, receiving reports and tracking improvements.

## Revert and redeploy

From a clean checkout, run:

```bash
git fetch origin --tags
git switch main
git pull --ff-only origin main
git revert -m 1 a571fac03e85f0650c9395f57c5315989b3e42a1
git push origin main
```

Keep the generated revert commit message without a `[skip ci]` marker. The push runs the normal build, tests, Pages deployment and public-site verification. Wait for [the main workflow](https://github.com/NorthwoodsCode/dealer-order-desk/actions/workflows/pages.yml) to finish successfully before checking the restored site. The reverted application receives the new revert commit's build ID; it will not reuse the old `46ae8ce` identifier.

This adds a normal commit and preserves history. No force-push or branch reset is needed. The visual branch and merge commit remain available if the enhancements are wanted again. If later changes overlap these files, resolve those conflicts before pushing.

## Retained evidence and artifact

- The source rollback tag is pushed to GitHub independently of the feature branch.
- A byte-verified copy of the prior 27-file deployed artifact is retained locally as `artifacts/rollback-pre-visual-experience.zip`, with its SHA-256 in the adjacent `.sha256` file. Its checksum is `405e89a558260cd49621c2eb7a4f1228657461c152af44e7d6dacb4a0be6ed9f`. These ignored artifacts are local files, not GitHub-hosted downloads.
- [The release record](VISUAL_RELEASE.md) records the isolated rollback rehearsal and deployment result. Release documentation remains in history when the application merge is reverted.

The visual enhancements add no database migration or external business transaction to reverse. Demo quotes and receiving observations remain browser-session data and reset on reload as before.
