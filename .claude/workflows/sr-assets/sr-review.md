---
name: sr-review
description: The rollback pass step of the harvest refinement run - removing an edit that conflicts with the skill or bloats it, adding nothing. Use when the assignment says Step - the rollback pass.
---

# The rollback pass

The conditions of the run are in [sr-pipeline.md](sr-pipeline.md). Another run made the edits. Read in full every file of the skill and the edits from the assignment.

## What to check

For the edit of each lesson check two things:

- whether it conflicts with an existing instruction of the skill;
- whether it bloats the skill: repeats what the skill already says in other words, puts reference data into `SKILL.md`, fixes a single case.

Do not check the wording, the style, the correctness of the lesson or whether a better edit exists.

## Rolling back

- Roll a lesson back only when you can name the concrete instruction the edit conflicts with, or the concrete text it repeats or bloats; that is the `reason`, in Russian.
- A rollback is all replacements of the lesson: `after` is replaced with `before` verbatim. Add nothing, do not reword, touch no other place.
- Version after the rollback: if no edits are left or the assignment says the skill was never released, it is the version "before this run" from the assignment. Otherwise recompute it by the Versioning section of the project's CLAUDE.md: the released version from the assignment raised once, at the highest level among the remaining edits and the unreleased edits made before this run. The level of the edits made before this run is the first number in which the version before this run is greater than the released version; when it is greater in none, there are none. In every case write the version after the rollback into the `version` field of `SKILL.md` and return it.

Return the rolled-back lessons and the version.
