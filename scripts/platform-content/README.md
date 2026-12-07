# Analyst curriculum generator

From the repository root, install the workspace dependencies and run:

```sh
node scripts/platform-content/generate.mjs
```

The topic modules are the sources for the generated exercises, solutions, path definitions, metrics, and new skill guides. Edit the banks rather than the generated files. Stable task IDs are referenced by mocks, career paths and learner progress. Previously published SQL tracks and hand-authored introductory exercises are not regenerated.

The default run uses checked-in reference answers and does not need a database or Python installation. Reference answers correspond to the repository's deterministic **dev** datasets. After changing a Python reference solution or the fixture data, rebuild the dev CSVs and refresh the answers:

```sh
pnpm datasets:generate
python3 -m venv /tmp/analyst-answers
/tmp/analyst-answers/bin/pip install pandas numpy matplotlib
PYTHON=/tmp/analyst-answers/bin/python node scripts/platform-content/generate.mjs --refresh-answers
```

The refresh runs every generated Python variable solution against both CSV variants and checks all function test cases. The regular generator warns on a stale Python fingerprint and falls back to placeholders until you refresh.

Every generate run also verifies Excel kata answers with **HyperFormula** (`licenseKey: 'gpl-v3'`) against the same B2:B5 seed the learner workspace uses, rewriting `answers.json` when a formula disagrees with the authored expected value.
