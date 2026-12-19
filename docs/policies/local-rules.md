# City local policy

## Scaffolds on a procedural map derive every coordinate

The map is generated from the seed and is 128x128, so no cell is known to be land until it has been checked. A browser or headless scaffold must scan for a verified clear block of the size it needs and lay its whole scenario relative to that block — exactly as `tests/sim/helpers.ts` `findLandBlock` already does for the sim tests — read a placed structure's footprint back before routing from it, and check `lastCommandSubmission.message` on every placement rather than assuming it took.

A scaffold that pins coordinates instead reports its own bugs as product failures, and they are convincing: a rescue that does not rescue, a panel that will not open. The sim's rejection messages name the real cause, so read them before believing the scaffold.

## Git artifact admission

Enforced by `config/git-artifact-policy.json`, `.githooks/pre-commit`, and `scripts/check-git-artifacts.mjs` (verified by `tests/config/git-artifact-policy.test.ts`; install locally with `npm run hooks:install`). Changes to the hook, scanner, policy, CI step, or clean epoch require explicit review as one enforcement unit.
