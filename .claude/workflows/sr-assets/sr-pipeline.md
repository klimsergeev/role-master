---
name: sr-pipeline
description: The conditions of the harvest refinement run and what each step reads. Use at every step of skill-master in this run - the harvest breakdown, evaluating and editing a skill, the rollback pass.
---

# Working inside the harvest refinement run

Do the work by your own practice as the author of skills. The run changes the conditions listed here; where they differ from your usual practice, they take priority for this run.

The assignment of every step names the step in the line `Step: <name>.`. This file and the other files of the run use the same step names.

## Conditions

- Starting the run is the user's instruction: the steps edit the assigned skill without a separate approval. During the run nobody answers questions: decide by the files of the run, ask the user nothing. Where the conditions of the run differ from your usual practice, the conditions apply.
- The harvest is at the path from the assignment and may be outside the project; outside the project open only this file.
- What each step reads:

| Step | What it reads |
|---|---|
| `the harvest breakdown` | The harvest; the directory listings of `Skills/`, `Skills.private/`, `Roles/<category>/` (except `templates`) and `Roles.private/`; the frontmatter of the skills and roles; `SKILL.md` of the candidate skills in full |
| `evaluating and editing a skill` | The harvest; every file of the assigned skill; the research reports named in the assignment |
| `the rollback pass` | Every file of the assigned skill |

- What each step writes: the breakdown writes nothing; evaluation and rollback write only existing files of the assigned skill. Create no new file in the skill. Do not edit roles, CLAUDE.md, rules, configs or other skills. Create nothing in the run folder.
- No git except the two read commands of [sr-evaluate.md](sr-evaluate.md); no `scripts/publish.sh`; no commits; no runs of scenarios, evals or tests of the skill.
- Do not call the skill `skill-skill-refine` and do not use its files as instructions for the steps; open them only as the assigned skill, when a lesson is about that skill itself. Its approval gate, its git check of the working tree and its outcome "check manually" do not apply in this run.
- Your final message is read by a script. Return what the assignment of the step asks for and nothing more.
