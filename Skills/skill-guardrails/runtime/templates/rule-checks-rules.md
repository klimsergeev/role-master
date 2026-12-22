# Rule checks

Hooks run automatic checks of the project rules from `.claude/rule-checks/`. A message from a check starts with `Project rule check`, names the check and quotes the project rule it enforces.

- When a check reports a violation, change the work so that the rule holds. A blocked call did not happen; the next step is a call that follows the rule.
- Files in `.claude/rule-checks/` and the rule-checks hook entries in `.claude/settings.json` and `.claude/settings.local.json` change only with the user's consent.
- Comments that switch a linter off (markdownlint and Vale comments, `eslint-disable`, `# noqa`, `# shellcheck disable=`) are not added to get past a check: the checks report them as violations.
- When a check seems wrong for the situation, or the fix would change the user's materials or break another rule, stop and tell the user which check fired and why it looks wrong.
- Reading or writing `.claude/rule-checks/live-probe.blocked` is always refused: this file is the probe that shows the checks are working.

## Active checks

<!-- rule-checks:list:start -->
<!-- rule-checks:list:end -->
