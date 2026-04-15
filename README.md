# choose-the-teacher

Small Node.js CLI for comparing teacher ratings and picking the best option for your next trimester.

It builds a local cache from `samples/output.js`, then lets you:

- search by discipline to see the top rated teachers
- search by teacher name to inspect the best matching rating profile
- optionally filter results by group, for example `Computer Networks @SE-2509`
- run a batch report from a JSON request file

## Requirements

- Node.js `18+`
- a source file at `samples/output.js`

This project uses only Node built-ins, so there is no dependency install step.

## Quick Start

```bash
npm start
```

On first run, the CLI will build the cache automatically from `samples/output.js`. After that, it opens an interactive prompt.

Example queries:

```text
Linear Algebra
Computer Networks @SE-2509
Nurzhaubayeva Gulsaya
```

Press `Enter` on an empty line or use `Ctrl-C` to exit.

## Available Scripts

```bash
npm start
```

Runs the interactive CLI.

```bash
npm run build
```

Builds or refreshes the cache in `data/`.

```bash
npm run rebuild
```

Deletes `data/` and rebuilds the cache from scratch.

## How Search Works

The CLI supports two kinds of lookups:

1. Teacher name search
2. Discipline search

Results are ranked by the internal `score` field and capped to the top 3 matches in interactive mode.

If you append `@GROUP` to the query, the result set is filtered to teachers who teach that exact group.

## Batch Mode

You can generate a report from a JSON file:

```bash
node main.js --request request.json
```

or:

```bash
node main.js request.json
```

The request file must contain a JSON array. Each item should look like this:

```json
[
  {
    "name": "Nurzhaubayeva Gulsaya",
    "subject": "Computer Networks",
    "type": "practice"
  }
]
```

The batch report:

- keeps entries grouped by `subject`
- tries to match each requested teacher to the best known rating profile
- sorts matched teachers by score inside each subject
- leaves unmatched teachers in the report with `no rating data`

## Generated Files

The cache build creates:

- `data/teachers.json`: normalized teacher records with ratings, groups, tags, and disciplines
- `data/indexes.json`: search indexes plus cache metadata such as `builtAt` and `sourceHash`

The cache is considered fresh when the current hash of `samples/output.js` matches the stored `sourceHash`.

## Project Structure

```text
main.js              CLI entrypoint
src/cli.js           interactive + batch mode routing
src/build-cache.js   cache builder
src/search.js        query parsing and ranking
src/format.js        terminal output formatting
src/batch.js         batch report generation
samples/output.js    source data input
data/                generated cache files
```

## Notes

- Colored output is shown automatically in TTY environments.
- Set `NO_COLOR=1` to disable ANSI colors.
- Set `FORCE_COLOR=1` to force colored output.

## License

See `LICENSE.md`.
