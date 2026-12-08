---
name: sr-evaluate
description: The evaluating and editing a skill step of the harvest refinement run - the bar a lesson must pass, the edit itself and the version of the skill. Use when the assignment says Step - evaluating and editing a skill.
---

# Evaluating and editing a skill

The conditions of the run are in [sr-pipeline.md](sr-pipeline.md). Before any verdict read in full every file of the assigned skill, the harvest (at least its coverage line) and the research reports named in the assignment. Every lesson of the assignment gets a verdict.

## The bar

- The default is not to change. An edit must earn its place; "change nothing" is a frequent and full outcome. An extra instruction bloats the context, conflicts with the existing ones and shifts the behavior.
- A lesson becomes an edit only if it passes all four checks by the text of the skill, not by a guess:
  - `relevance`: the lesson is about the behavior or instructions of this very skill, not about the harness, the task, the model or another skill;
  - `transferability`: the lesson is general, not a particular of one task;
  - `novelty`: the skill does not have it yet, checked across all its files; a lesson that is covered but clearly worse worded may become a clarification, the bar for that is high;
  - `harm`: the edit does not conflict with the existing instructions, does not bloat the context, does not break lazy loading, does not clamp freedom where it is needed, and does not fix a single case at the price of a general rule.
- Confidence is set by the label: only `firm` and `pattern` lessons come to this step, and the label passes the confidence check.
- A doubt on any check is `rejected` with that check; there is no outcome "check manually".
- Edit types: add - a new caveat from real friction, the reason for an existing rule, a caveat about the environment, usually into the fitting section or a procedure file, not into `SKILL.md`; clarify an existing instruction without changing its meaning; fix an instruction that produced wrong behavior.
- A claim of the lesson about an external product that the research report refutes, that the report lists as not established, or whose research was not delivered is `rejected` with the check `facts`. Versions, conditions and values in an edit are as in the report; do not add facts that are neither in the report nor in the lesson.
- A lesson that is really about a role is `role`; about another skill, CLAUDE.md, rules, configs or the architecture of skills is `outside`.

## The edit

- The type and place by the bar above, minimal, in the style of the skill, only in existing files. A prohibition or a requirement goes into `SKILL.md` or into the file that the routing table leads to on the task where it must work.
- An edit of `description` or `when_to_use` keeps their combined length at most 1536 characters, measured with `len()`.
- `changes` holds every replacement: `before` is the replaced fragment verbatim, `after` is the inserted fragment verbatim; an addition is written as replacing an anchor fragment with the same fragment plus the new text. The `after` fragments of different lessons do not overlap.
- The level of an edit follows the versioning rule of the project's CLAUDE.md.

## Version

- Released version: for a skill in `Skills/` the `version` field of `git show HEAD:Skills/<name>/SKILL.md`; for a skill in `Skills.private/` the `version` field of `unzip -p Production/Skills.private/<name>.skill <name>/SKILL.md`. No file in `HEAD` or no archive means the skill was never released; return `releasedVersion` as an empty string.
- `versionBefore` is the version in the working copy before the run.
- New version: if the skill was never released or there are no edits, the version does not change. Otherwise the greater of two: the version in the working copy before the run, and the released version raised by the highest level among the edits of this run. Write it into the `version` field of the frontmatter of `SKILL.md`.

## Verdicts

- `applied`: the edit is made; `reason` says what it gives; `level` and `changes` are filled.
- `rejected`: `check` names the failed check; `reason` says why, with a reference to the text of the skill.
- `role`: `role` is the path of the role file; `reason` is a recommendation for role-master.
- `outside`: `reason` is an observation.
- `reason` is in Russian. `check`, `level`, `role` and `changes` are empty where the verdict does not use them.

Return the versions and a verdict for every lesson.
