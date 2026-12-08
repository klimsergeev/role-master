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
- Version after the rollback: if no edits are left, return the version "before this run" from the assignment; otherwise recompute it by the version rule of [sr-evaluate.md](sr-evaluate.md) over the remaining edits and write it into the `version` field of `SKILL.md`.

Return the rolled-back lessons and the version.
