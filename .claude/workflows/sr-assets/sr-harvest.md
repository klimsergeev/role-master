---
name: sr-harvest
description: The harvest breakdown step of the harvest refinement run - splitting the harvest into lessons, labeling them, assigning each to a skill, a role or outside the library, and setting the research assignments. Use when the assignment says Step - the harvest breakdown.
---

# The harvest breakdown

The conditions of the run are in [sr-pipeline.md](sr-pipeline.md). Read the harvest at the path from the assignment in full. If it cannot be read, return `harvestRead` = false.

## Lessons

- A lesson is a paragraph or a list item of the harvest, in order. The coverage line and the headings are not lessons. A paragraph with two thoughts is split into two lessons in order.
- `text` is the text of the lesson verbatim.
- `title` is a few words, in Russian.
- `coverage` is the coverage line of the harvest verbatim; an empty string when there is none.

## Label

- "твёрдо засвидетельствовано" is `firm`, "выведено из паттерна" is `pattern`, "слабый сигнал" is `weak`.
- A lesson with several labels takes the weakest; a lesson without a label is `weak`.

## Target

- `skill`: the lesson is about the behavior or instructions of a skill of the library. Bind every skill whose instructions the lesson speaks about; bind by the frontmatter and by `SKILL.md` of the candidate read in full. `Skills/skill-template` is not a candidate. `skills` holds the skill directory paths; empty when the target is not `skill`.
- `role`: the lesson is about a role of the library; `role` is the path of the role file, `comment` is a recommendation for role-master, in Russian.
- `outside`: the lesson is about CLAUDE.md, rules, configs or the architecture of skills: split, merge, create a skill, move content between skills; `comment` is an observation, in Russian.
- `none`: the lesson has no addressee in the library: a particular of one task, a lesson about files of another project; `comment` says why, in Russian.
- For `skill` the `comment` is an empty string.

## Run folder

Take the proposed folder if it does not exist. If it exists, add the suffix `-2`, `-3` and so on, the first free one. Create nothing in it. Return it as `runDir`.

## Research assignments

- Only for lessons with the target `skill` and the label `firm` or `pattern` that contain a statement about an external product, service or tool, or where an exact formulation of an edit needs a version, a condition or a value. Statements about project files and about the user's behavior are not checked.
- Merge the questions into assignments by subject, at most three assignments. Topics about Claude and Claude Code go into a separate assignment with `aboutClaude` = true.
- Every topic has what to find, where the search stops and what not to bring back. No map question.
- The questions are in English and only about the subject: no mention of a skill, a lesson, the harvest or what the answer is for.
- Allowed sources are the official materials of the product owner: documentation, product pages, official repositories and blogs.
- `reportPath` is `<runDir>/research-<subject>.md`, where `<subject>` is the assignment name in Latin lowercase with hyphens.
- With nothing to check, return an empty `subjects`.

Return the run folder, the coverage line, the lessons and the research subjects.
