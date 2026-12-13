export const meta = {
    name: 'auto-skill-refine',
    description: 'Break down a session harvest, research its claims, evaluate the lessons and edit skills, one rollback pass, run report',
    whenToUse: 'Run on a skill-session-harvest digest. args is the path of the harvest file, as a string or as an object { harvestPath }. The run goes to the end without the user; the result names the path of the run report.',
    phases: [
        { title: 'Breakdown', detail: 'skill-master breaks the harvest into lessons and writes the research assignments', model: 'opus' },
        { title: 'Research', detail: 'at most three researchers in parallel; skipped when nothing needs checking', model: 'sonnet' },
        { title: 'Evaluation', detail: 'one skill-master per skill in parallel: evaluates the lessons and edits the skill', model: 'opus' },
        { title: 'Rollback', detail: 'skill-master in a new run, one pass per edited skill: may only roll an edit back', model: 'opus' },
        { title: 'Report', detail: 'the run report is saved', model: 'sonnet' },
    ],
};

// harvest breakdown -> research (at most three assignments)
// -> per skill, in parallel: evaluation and edit -> rollback pass
// -> run report -> result for the session.
// The script reads and writes no files: agents do. It passes file paths between steps
// and decides the branches by the agents' structured answers.

// ---------------------------------------------------------------- constants

const ASSETS = '.claude/workflows/sr-assets';
const PIPELINE_FILE = `${ASSETS}/sr-pipeline.md`;
const HARVEST_FILE = `${ASSETS}/sr-harvest.md`;
const EVALUATE_FILE = `${ASSETS}/sr-evaluate.md`;
const REVIEW_FILE = `${ASSETS}/sr-review.md`;
const RESEARCH_FILE = '.claude/workflows/sr-assets/sr-research.md';

const SKILL_MASTER = 'skill-master';
const CLAUDE_GUIDE = 'claude-code-guide';
const PLAIN_AGENT = 'general-purpose';

// Step names, verbatim as the sr-assets files name them.
const STEP = {
    harvest: 'the harvest breakdown',
    evaluate: 'evaluating and editing a skill',
    review: 'the rollback pass',
};

// Model and effort of every agent launch. No agent() call runs without them.
const RUN = {
    harvest: { model: 'opus', effort: 'high' },
    research: { model: 'sonnet', effort: 'medium' },
    saveReport: { model: 'sonnet', effort: 'medium' },
    evaluate: { model: 'opus', effort: 'high' },
    review: { model: 'opus', effort: 'medium' },
    saveRun: { model: 'sonnet', effort: 'medium' },
};

const RESEARCH_LIMIT = 3;

const RESEARCHER_LAST_ROUND = 'This is the final research round: no follow-up round will come after this report.';

const LABEL_TEXT = {
    firm: 'твёрдо засвидетельствовано',
    pattern: 'выведено из паттерна',
    weak: 'слабый сигнал',
};

const CHECK_TEXT = {
    relevance: 'не относится к этому скиллу',
    transferability: 'частность задачи',
    novelty: 'уже есть в скилле',
    harm: 'правка вредит скиллу',
    facts: 'факты не подтверждены',
};

// ---------------------------------------------------------------- answer schemas

const HARVEST_SCHEMA = {
    type: 'object',
    required: ['harvestRead', 'runDir', 'coverage', 'lessons', 'subjects'],
    properties: {
        harvestRead: { type: 'boolean', description: 'The harvest file was found and read in full.' },
        runDir: { type: 'string', description: 'The final run folder.' },
        coverage: { type: 'string', description: 'The coverage line of the harvest, verbatim; empty string when there is none.' },
        lessons: {
            type: 'array',
            description: 'One element per lesson, in the order of the harvest.',
            items: {
                type: 'object',
                required: ['number', 'title', 'label', 'text', 'target', 'skills', 'role', 'comment'],
                properties: {
                    number: { type: 'integer', description: 'The number of the lesson in the harvest order, from 1.' },
                    title: { type: 'string', description: 'The lesson name in a few words, in Russian.' },
                    label: { type: 'string', enum: ['firm', 'pattern', 'weak'] },
                    text: { type: 'string', description: 'The lesson text from the harvest, verbatim.' },
                    target: { type: 'string', enum: ['skill', 'role', 'outside', 'none'] },
                    skills: { type: 'array', items: { type: 'string' }, description: 'Skill directory paths; empty unless target is skill.' },
                    role: { type: 'string', description: 'The role file path; empty unless target is role.' },
                    comment: { type: 'string', description: 'In Russian. For role: a recommendation for role-master; for outside: an observation; for none: why the lesson has no addressee; for skill: empty string.' },
                },
            },
        },
        subjects: {
            type: 'array',
            description: 'Research assignments; empty when there is nothing to check.',
            items: {
                type: 'object',
                required: ['name', 'lessons', 'topics', 'sources', 'aboutClaude', 'reportPath'],
                properties: {
                    name: { type: 'string', description: 'The name of the assignment.' },
                    lessons: { type: 'array', items: { type: 'integer' }, description: 'Numbers of the lessons the questions belong to.' },
                    topics: {
                        type: 'array',
                        items: {
                            type: 'object',
                            required: ['name', 'find', 'questions'],
                            properties: {
                                name: { type: 'string' },
                                find: { type: 'string', description: 'In English: what to find, where the search stops, what not to bring.' },
                                questions: { type: 'array', items: { type: 'string' }, description: 'The questions in English, about the subject only.' },
                            },
                        },
                    },
                    sources: { type: 'string', description: 'The allowed sources.' },
                    aboutClaude: { type: 'boolean', description: 'True only when every topic is about Claude or Claude Code.' },
                    reportPath: { type: 'string', description: '<runDir>/research-<subject>.md, where <subject> is the assignment name in Latin lowercase with hyphens.' },
                },
            },
        },
    },
};

const EVALUATE_SCHEMA = {
    type: 'object',
    required: ['releasedVersion', 'versionBefore', 'version', 'lessons'],
    properties: {
        releasedVersion: { type: 'string', description: 'The released version of the skill; empty string when it was never released.' },
        versionBefore: { type: 'string', description: 'The version in the working copy before the run.' },
        version: { type: 'string', description: 'The version after the edits.' },
        lessons: {
            type: 'array',
            description: 'One element per lesson.',
            items: {
                type: 'object',
                required: ['number', 'verdict', 'check', 'reason', 'role', 'level', 'changes'],
                properties: {
                    number: { type: 'integer' },
                    verdict: { type: 'string', enum: ['applied', 'rejected', 'role', 'outside'] },
                    check: { type: 'string', enum: ['relevance', 'transferability', 'novelty', 'harm', 'facts', ''], description: 'The failed check, only for rejected; otherwise empty string.' },
                    reason: { type: 'string', description: 'In Russian. applied: what the edit gives; rejected: why the check fails, with a reference to the skill text; role: a recommendation for role-master; outside: an observation.' },
                    role: { type: 'string', description: 'The role file path for role; otherwise empty string.' },
                    level: { type: 'string', enum: ['major', 'minor', 'patch', ''], description: 'The edit level, only for applied; otherwise empty string.' },
                    changes: {
                        type: 'array',
                        description: 'Only for applied; otherwise empty.',
                        items: {
                            type: 'object',
                            required: ['file', 'place', 'before', 'after'],
                            properties: {
                                file: { type: 'string', description: 'The file path from the project root.' },
                                place: { type: 'string', description: 'The section or place in the file.' },
                                before: { type: 'string', description: 'The replaced fragment, verbatim.' },
                                after: { type: 'string', description: 'The fragment inserted instead, verbatim.' },
                            },
                        },
                    },
                },
            },
        },
    },
};

const REVIEW_SCHEMA = {
    type: 'object',
    required: ['rolledBack', 'version'],
    properties: {
        rolledBack: {
            type: 'array',
            items: {
                type: 'object',
                required: ['number', 'reason'],
                properties: {
                    number: { type: 'integer' },
                    reason: { type: 'string', description: 'In Russian: which instruction of the skill the edit conflicts with, or which text it bloats the skill with.' },
                },
            },
        },
        version: { type: 'string', description: 'The version after the rollback.' },
    },
};

const RESEARCH_SCHEMA = {
    type: 'object',
    required: ['reportPath'],
    properties: {
        reportPath: { type: 'string', description: 'Path of the report file you wrote.' },
    },
};

// claude-code-guide cannot write files: it returns the report text.
const GUIDE_SCHEMA = {
    type: 'object',
    required: ['report'],
    properties: {
        report: { type: 'string', description: 'The complete report, as Markdown, in the format the research file describes.' },
    },
};

const SAVE_SCHEMA = {
    type: 'object',
    required: ['reportPath', 'written'],
    properties: {
        reportPath: { type: 'string' },
        written: { type: 'boolean', description: 'True only when the file exists and its content matches the given text.' },
    },
};

// ---------------------------------------------------------------- helpers

// Joins prompt lines, dropping empty parts, so optional lines can be written inline.
function lines(...parts) {
    return parts.flat(Infinity).filter((part) => typeof part === 'string' && part !== '').join('\n');
}

function unique(items) {
    return [...new Set(items.filter((item) => typeof item === 'string' && item.trim() !== ''))];
}

function readLine(files) {
    return files.length === 1
        ? `Read ${files[0]} in full and follow it.`
        : `Read ${files.slice(0, -1).join(', ')} and ${files[files.length - 1]} in full and follow them.`;
}

function stepLine(name) {
    return `Step: ${name}.`;
}

function questionsOf(topic) {
    return Array.isArray(topic.questions)
        ? topic.questions.filter((question) => typeof question === 'string' && question.trim() !== '')
        : [];
}

function questionCount(subject) {
    return (Array.isArray(subject.topics) ? subject.topics : []).reduce((sum, topic) => sum + questionsOf(topic).length, 0);
}

const notes = [];

function note(message) {
    notes.push(message);
    log(message);
}

function saverPrompt(text, reportPath) {
    return lines(
        `Create the file ${reportPath} (relative to the project root) with exactly the text between the lines <<<REPORT and REPORT>>> below as its content.`,
        'Do not change the text in any way: no edits, no summary, no translation, no reformatting. Overwrite the file if it exists.',
        'Then read the file back and check that its content matches the text.',
        'Return the path and whether the file is written.',
        '<<<REPORT',
        text,
        'REPORT>>>',
    );
}

function researcherPrompt(subject, forGuide) {
    let number = 0;
    const topicLines = [];
    subject.topics.filter((topic) => questionsOf(topic).length).forEach((topic, index) => {
        topicLines.push(
            `Topic ${index + 1} (main): ${topic.name}`,
            `Find: ${topic.find}`,
            'Questions:',
            ...questionsOf(topic).map((question) => {
                number += 1;
                return `${number}. ${question}`;
            }),
        );
    });
    return lines(
        readLine([RESEARCH_FILE]),
        `Subject: ${subject.name}`,
        topicLines,
        `Allowed sources: ${subject.sources}`,
        forGuide
            ? `You cannot write files, so do not create the report file. Return the complete report, in the format that file describes, in the "report" field; it will be saved unchanged to ${subject.reportPath}.`
            : `Report path: ${subject.reportPath}`,
        RESEARCHER_LAST_ROUND,
        forGuide ? 'Return the report.' : 'Return the report path.',
    );
}

function skillName(path) {
    return path.slice(path.lastIndexOf('/') + 1);
}

// Lessons of the answer may carry numbers the assignment did not have.
function titleOf(number, fallback) {
    const lesson = harvest.lessons.find((item) => item.number === number);
    return lesson ? lesson.title : fallback;
}

function numbersLine(numbers) {
    return numbers.join(', ');
}

// Reports with lessons of this skill, and the lessons of this skill whose research was not delivered.
function evaluatePrompt(skill, lessons, research) {
    const numbers = lessons.map((lesson) => lesson.number);
    const reports = research.filter((report) => report.lessons.some((number) => numbers.includes(number)));
    const notDelivered = numbers.filter((number) => undelivered.has(number));
    return lines(
        readLine([PIPELINE_FILE, EVALUATE_FILE]),
        stepLine(STEP.evaluate),
        `Harvest: ${harvestPath}`,
        `Skill: ${skill}`,
        lessons.map((lesson) => [
            `Lesson ${lesson.number} (${lesson.label}): ${lesson.title}`,
            `<<<LESSON ${lesson.number}`,
            lesson.text,
            `LESSON ${lesson.number}>>>`,
        ]),
        reports.length ? ['Research reports:', ...reports.map((report) => `- ${report.path} (lessons ${numbersLine(report.lessons.filter((number) => numbers.includes(number)))})`)] : [],
        notDelivered.length ? `Research not delivered for lessons: ${numbersLine(notDelivered)}` : '',
        'Return the versions and a verdict for every lesson.',
    );
}

function reviewPrompt(skill, evaluation, applied) {
    return lines(
        readLine([PIPELINE_FILE, REVIEW_FILE]),
        stepLine(STEP.review),
        `Skill: ${skill}`,
        evaluation.releasedVersion ? `Released version: ${evaluation.releasedVersion}` : 'Released version: never released',
        `Version before this run: ${evaluation.versionBefore}`,
        applied.map((lesson) => [
            `Lesson ${lesson.number}: ${titleOf(lesson.number, 'not in the assignment')}; level ${lesson.level}`,
            lesson.changes.map((change) => [
                `File: ${change.file}`,
                `Place: ${change.place}`,
                '<<<BEFORE',
                change.before,
                'BEFORE>>>',
                '<<<AFTER',
                change.after,
                'AFTER>>>',
            ]),
        ]),
        'Return the rolled-back lessons and the version.',
    );
}

// Steps 3 and 4 for one skill. Never throws: every refusal is a branch.
async function runSkill(skill) {
    const lessons = toEvaluate.filter((lesson) => lesson.paths.includes(skill));
    const run = { path: skill, name: skillName(skill), lessons, evaluation: null, review: null, applied: [], remaining: [], unrated: {}, version: '' };

    const evaluation = await agent(evaluatePrompt(skill, lessons, researchReports), {
        label: `evaluate: ${run.name}`,
        phase: 'Evaluation',
        agentType: SKILL_MASTER,
        schema: EVALUATE_SCHEMA,
        ...RUN.evaluate,
    });
    if (!evaluation) {
        const line = `Шаг оценки скилла ${skill} не ответил, уроки ${numbersLine(lessons.map((lesson) => lesson.number))} не оценены; в рабочей копии скилла могут остаться правки, их видно в git diff.`;
        note(line);
        lessons.forEach((lesson) => { run.unrated[lesson.number] = line; });
        return run;
    }
    run.evaluation = evaluation;
    run.version = evaluation.version;

    const answered = lessons.filter((lesson) => evaluation.lessons.some((item) => item.number === lesson.number));
    const missing = lessons.filter((lesson) => !answered.includes(lesson));
    if (missing.length) {
        const line = `Шаг оценки скилла ${skill} не вернул вердикт по урокам ${numbersLine(missing.map((lesson) => lesson.number))}: они не оценены.`;
        note(line);
        missing.forEach((lesson) => { run.unrated[lesson.number] = line; });
    }

    // An edit under a lesson number outside the assignment is still an edit on disk: it goes to the report.
    const planned = (item) => lessons.some((lesson) => lesson.number === item.number);
    run.applied = evaluation.lessons.filter((item) => item.verdict === 'applied' && (planned(item) || item.changes.length));
    const foreign = run.applied.filter((item) => !planned(item));
    if (foreign.length) {
        note(`Шаг оценки скилла ${skill} вернул правки под номерами уроков, которых не было в задании: ${numbersLine(foreign.map((item) => item.number))}; правки внесены в отчёт как есть.`);
    }
    run.remaining = run.applied;
    if (!run.applied.length) {
        if (evaluation.version !== evaluation.versionBefore) {
            note(`Шаг оценки скилла ${skill} поднял версию ${evaluation.versionBefore} → ${evaluation.version} без правок в ответе: смотрите git diff.`);
        }
        return run;
    }

    const review = await agent(reviewPrompt(skill, evaluation, run.applied), {
        label: `rollback: ${run.name}`,
        phase: 'Rollback',
        agentType: SKILL_MASTER,
        schema: REVIEW_SCHEMA,
        ...RUN.review,
    });
    if (!review) {
        note(`Второй проход по скиллу ${skill} не состоялся: правки остаются как внесены, версия ${evaluation.version}.`);
        return run;
    }
    run.review = review;
    const rolled = review.rolledBack.map((item) => item.number);
    run.remaining = run.applied.filter((item) => !rolled.includes(item.number));
    run.version = review.version;
    return run;
}

function buildReport() {
    const labelOf = (lesson) => LABEL_TEXT[lesson.label];
    const byNumber = (number) => ({ title: titleOf(number, 'вне задания') });
    const section = (title, items) => ['', `## ${title}`, '', ...(items.length ? items : ['Нет'])];

    const verdictLines = [];
    harvest.lessons.forEach((lesson) => {
        verdictLines.push(`### Урок ${lesson.number}. ${lesson.title}`, '', `- Метка: ${labelOf(lesson)}`);
        if (lesson.target === 'skill' && !lesson.paths.length) {
            verdictLines.push(`- Вердикт: не оценён — ${noSkillLine}`);
        } else if (lesson.target === 'skill') {
            lesson.paths.forEach((path) => {
                const run = skillRuns.find((item) => item.path === path);
                const item = run && run.evaluation && run.evaluation.lessons.find((entry) => entry.number === lesson.number);
                let verdict;
                if (lesson.label === 'weak') {
                    verdict = 'слабый сигнал — без правки';
                } else if (run && run.unrated[lesson.number]) {
                    verdict = `не оценён — ${run.unrated[lesson.number]}`;
                } else if (!item) {
                    verdict = 'не оценён — нет данных оценки';
                } else if (item.verdict === 'applied') {
                    verdict = run.remaining.includes(item) ? `внесён — ${item.reason}` : `снят вторым проходом — ${item.reason}`;
                } else if (item.verdict === 'rejected') {
                    verdict = `не внесён (${CHECK_TEXT[item.check]}) — ${item.reason}`;
                } else if (item.verdict === 'role') {
                    verdict = `рекомендация для role-master — ${item.reason}`;
                } else {
                    verdict = `наблюдение вне скиллов — ${item.reason}`;
                }
                verdictLines.push(`- ${skillName(path)}: ${verdict}`);
            });
        } else if (lesson.target === 'role') {
            verdictLines.push(`- Вердикт: рекомендация для role-master — ${lesson.comment}`);
        } else if (lesson.target === 'outside') {
            verdictLines.push(`- Вердикт: наблюдение вне скиллов — ${lesson.comment}`);
        } else {
            verdictLines.push(`- Вердикт: нет адресата в библиотеке — ${lesson.comment}`);
        }
        verdictLines.push('');
    });

    const appliedLines = [];
    skillRuns.filter((run) => run.remaining.length).forEach((run) => {
        appliedLines.push(`### ${run.name} ${run.evaluation.versionBefore} → ${run.version}`, '');
        run.remaining.forEach((item) => item.changes.forEach((change) => {
            appliedLines.push(`- Урок ${item.number}. ${byNumber(item.number).title} (${item.level}): \`${change.file}\`, ${change.place}`);
        }));
        appliedLines.push('');
    });

    const rolledLines = [];
    skillRuns.filter((run) => run.review).forEach((run) => {
        run.review.rolledBack.filter((item) => run.applied.some((entry) => entry.number === item.number)).forEach((item) => {
            rolledLines.push(`- ${run.name}, урок ${item.number}. ${byNumber(item.number).title} — ${item.reason}`);
        });
    });

    const fromEvaluation = (verdict) => skillRuns.flatMap((run) => (run.evaluation
        ? run.evaluation.lessons.filter((item) => item.verdict === verdict && run.lessons.some((lesson) => lesson.number === item.number))
        : []));
    const roleLines = [
        ...harvest.lessons.filter((lesson) => lesson.target === 'role').map((lesson) => `- \`${lesson.role}\`, урок ${lesson.number}. ${lesson.title} — ${lesson.comment}`),
        ...fromEvaluation('role').map((item) => `- \`${item.role}\`, урок ${item.number}. ${byNumber(item.number).title} — ${item.reason}`),
    ];
    const outsideLines = [
        ...harvest.lessons.filter((lesson) => lesson.target === 'outside').map((lesson) => `- Урок ${lesson.number}. ${lesson.title} — ${lesson.comment}`),
        ...fromEvaluation('outside').map((item) => `- Урок ${item.number}. ${byNumber(item.number).title} — ${item.reason}`),
    ];

    return [
        `# Прогон auto-skill-refine: ${harvestName}`,
        '',
        `- Выжимка: \`${harvestPath}\``,
        `- Покрытие: ${harvest.coverage || 'строки покрытия нет'}`,
        `- Отчёты исследователей: ${researchReports.length ? researchReports.map((report) => `\`${report.path}\``).join(', ') : 'ресёрча не было'}`,
        '',
        '## Вердикты по урокам',
        '',
        ...verdictLines,
        ...section('Внесённые правки', appliedLines),
        ...section('Снятые вторым проходом', rolledLines),
        ...section('Рекомендации для role-master', roleLines),
        ...section('Наблюдения вне скиллов', outsideLines),
        ...(notes.length ? ['', '## Сбои прогона', '', ...notes.map((line) => `- ${line}`)] : []),
    ].join('\n');
}

// ---------------------------------------------------------------- input

const harvestPath = (typeof args === 'string' ? args : (args && typeof args.harvestPath === 'string' ? args.harvestPath : '')).trim();
if (!harvestPath) {
    throw new Error('auto-skill-refine: args.harvestPath is required: the path of the harvest file.');
}
const harvestName = harvestPath.slice(harvestPath.lastIndexOf('/') + 1).replace(/\.md$/, '');
const proposedRunDir = `Updates/Drafts/refine-${harvestName}`;

// ================================================================ 1. Harvest breakdown

phase('Breakdown');
const harvest = await agent(lines(
    readLine([PIPELINE_FILE, HARVEST_FILE]),
    stepLine(STEP.harvest),
    `Harvest: ${harvestPath}`,
    `Proposed run folder: ${proposedRunDir}`,
    'Return the run folder, the coverage line, the lessons and the research subjects.',
), { label: 'skill-master: harvest breakdown', phase: 'Breakdown', agentType: SKILL_MASTER, schema: HARVEST_SCHEMA, ...RUN.harvest });

if (!harvest || !harvest.harvestRead) {
    const reason = harvest ? 'файл выжимки не прочитан' : 'нет ответа';
    note(`Прогон остановлен на шаге «${STEP.harvest}»: ${reason}.`);
    return { status: 'stopped', stoppedAt: STEP.harvest, reason, reportPath: '', report: '', skills: [], notes };
}
const runDir = harvest.runDir;

// Paths are trimmed and cut of the trailing slash once, here.
harvest.lessons.forEach((lesson) => {
    lesson.paths = unique((lesson.skills || []).map((path) => path.trim().replace(/\/+$/, '')));
});

// ================================================================ 2. Research

const researchReports = [];
const undelivered = new Set();

const researchable = harvest.subjects.filter((subject) => questionCount(subject) > 0);
if (researchable.length) {
    phase('Research');
    const subjects = researchable.slice(0, RESEARCH_LIMIT);
    const overLimit = researchable.slice(RESEARCH_LIMIT);
    if (overLimit.length) {
        note(`Ресёрч: сверх лимита ${RESEARCH_LIMIT} не запущены задания ${overLimit.map((subject) => subject.name).join(', ')}.`);
        overLimit.forEach((subject) => subject.lessons.forEach((number) => undelivered.add(number)));
    }

    const paths = await pipeline(
        subjects,
        (subject) => (subject.aboutClaude
            ? agent(researcherPrompt(subject, true), {
                label: `research (claude-code-guide): ${subject.name}`,
                phase: 'Research',
                agentType: CLAUDE_GUIDE,
                schema: GUIDE_SCHEMA,
                ...RUN.research,
            })
            : agent(researcherPrompt(subject, false), {
                label: `research: ${subject.name}`,
                phase: 'Research',
                agentType: PLAIN_AGENT,
                schema: RESEARCH_SCHEMA,
                ...RUN.research,
            })),
        async (answer, subject) => {
            if (!answer) {
                return null;
            }
            if (!subject.aboutClaude) {
                return answer.reportPath || subject.reportPath;
            }
            if (!answer.report || !answer.report.trim()) {
                return null;
            }
            const saved = await agent(saverPrompt(answer.report, subject.reportPath), {
                label: `save report: ${subject.name}`,
                phase: 'Research',
                agentType: PLAIN_AGENT,
                schema: SAVE_SCHEMA,
                ...RUN.saveReport,
            });
            return saved && saved.written ? (saved.reportPath || subject.reportPath) : null;
        },
    );
    subjects.forEach((subject, index) => {
        if (paths[index]) {
            researchReports.push({ path: paths[index], lessons: subject.lessons });
        } else {
            note(`Ресёрч: нет отчёта по заданию ${subject.name}.`);
            subject.lessons.forEach((number) => undelivered.add(number));
        }
    });
}

// ================================================================ 3-4. Evaluation and rollback, per skill in parallel

const skillLessons = harvest.lessons.filter((lesson) => lesson.target === 'skill');
const noSkill = skillLessons.filter((lesson) => !lesson.paths.length);
const noSkillLine = noSkill.length ? `У уроков ${numbersLine(noSkill.map((lesson) => lesson.number))} нет пути скилла: они не оценены.` : '';
if (noSkillLine) {
    note(noSkillLine);
}

const toEvaluate = skillLessons.filter((lesson) => lesson.label !== 'weak');
const allPaths = unique(toEvaluate.flatMap((lesson) => lesson.paths));
const isValid = (path) => (path.startsWith('Skills/') || path.startsWith('Skills.private/')) && path !== 'Skills/skill-template';
const validPaths = allPaths.filter(isValid);

let runs = [];
if (validPaths.length) {
    phase('Evaluation');
    runs = await pipeline(validPaths, runSkill);
}

const skillRuns = allPaths.map((path) => {
    if (isValid(path)) {
        return runs[validPaths.indexOf(path)];
    }
    const lessons = toEvaluate.filter((lesson) => lesson.paths.includes(path));
    const line = `Путь ${path} вне Skills/ и Skills.private/ или это Skills/skill-template: уроки ${numbersLine(lessons.map((lesson) => lesson.number))} не оценены.`;
    note(line);
    const unrated = {};
    lessons.forEach((lesson) => { unrated[lesson.number] = line; });
    return { path, name: skillName(path), lessons, evaluation: null, review: null, applied: [], remaining: [], unrated, version: '' };
}).filter(Boolean);

// ================================================================ 5. Report

phase('Report');
let reportText = buildReport();
const saved = await agent(saverPrompt(reportText, `${runDir}/result.md`), {
    label: 'save run report',
    phase: 'Report',
    agentType: PLAIN_AGENT,
    schema: SAVE_SCHEMA,
    ...RUN.saveRun,
});
let reportPath = '';
let report = '';
if (saved && saved.written) {
    reportPath = saved.reportPath || `${runDir}/result.md`;
} else {
    note('Отчёт прогона не сохранён: текст отчёта возвращён в поле report.');
    reportText = buildReport();
    report = reportText;
}

// ================================================================ Result for the session

return {
    status: 'ready',
    reportPath,
    report,
    skills: skillRuns
        .filter((run) => run.remaining.length || (run.evaluation && run.version !== run.evaluation.versionBefore))
        .map((run) => ({ path: run.path, versionBefore: run.evaluation.versionBefore, version: run.version })),
    notes,
};
