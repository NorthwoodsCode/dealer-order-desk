# Visual experience release

The owner approved merging and deploying all five visual additions after branch review. They are combined in merge commit `a571fac03e85f0650c9395f57c5315989b3e42a1`; the application, tests and workflow match the branch build that passed [verification run 49066140594](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/49066140594).

**Current follow-up:** [open Design & quote](https://northwoodscode.github.io/dealer-order-desk/#/quotes). Build `7ef854b7f2c13fca562c56702429a9ed9d4ba4b6` adds the verified saved-quote navigation fix: opening a quote brings its details into view and focuses its heading. The complete suite now has 65 browser cases, and both new desktop/phone regressions passed against the live site. [Current verification record](verification/quote-navigation.json). The [rollback sequence](ROLLBACK.md) includes this follow-up.

**Initial visual publication:** build `0d95df3763b5e358f8f11be6f5edd7380354edc5` was built at 04:39:43 UTC on December 13, 2026. [Workflow 49067574242](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/49067574242) completed successfully at 04:45:21 UTC. The build took six minutes two seconds; deployment and live checks took one minute eleven seconds. The remaining evidence below describes that initial release.

[Feature walkthrough and comparison example](VISUAL_REVIEW.md) · [Interview script](INTERVIEW_SCRIPT.md) · [Revert and redeploy the previous version](ROLLBACK.md).

Hosted verification passed **68 C# tests, six formatting tests, strict TypeScript, the Release build and all 63 browser cases**, with no failed, skipped or flaky browser cases. The public-site workflow passed its portal, runtime, asset, approval and receiving checks with no application errors. All **six additional visual cases** independently passed against the public URL, including 20 light/dark tablet/phone combinations with reduced motion, no horizontal overflow and no page errors. Live house and Insights captures were visually inspected. These browser checks are not physical-device or production-load certification.

The preceding release is preserved as `rollback/pre-visual-experience`. The documented revert was rehearsed against the release commit in an isolated checkout and applied without conflicts. The resulting repository matched the previous tag exactly apart from the two new release/rollback documents; main was untouched by the rehearsal. Later changes can still require conflict resolution.

Both the prior 27-file deployed artifact and this release's 27-file artifact were retained locally and their ZIP contents compared byte for byte. The previous copy is `artifacts/rollback-pre-visual-experience.zip`; the new copy is `artifacts/dealer-order-desk-visual-deployed.zip`. Each has an adjacent checksum file. The original branch captures, earlier backup recordings and historical verification records retain their original build provenance. The fresh public visual captures are retained separately under `artifacts/visual-live-check/`.

[Complete release and rollback evidence](verification/visual-release.json) · [Hosted public-site checks](verification/visual-actions-live-smoke.json). A documentation-only follow-up records these results without changing the deployed build.
