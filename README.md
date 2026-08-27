# dsh-pstack

A port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) for DeepSeek Harness.

pstack is a set of skills for working with agents. It pushes for depth before speed. Read the principles, pick a playbook, prove the change works.

This repo keeps the playbooks and principles from poteto. It changes only how the agent calls DSH.

## Install

Plugin (requires a profile — `web` is the default DSH profile):

```sh
dsh plugin --profile web add github:arata-ae/dsh-pstack
```

Local checkout:

```sh
dsh plugin --profile web add file:/path/to/dsh-pstack
```

Verify the layer without booting, then boot:

```sh
dsh --profile web --dump-config  # shows a "# == @arata-ae/dsh-pstack" layer
dsh --profile web
```

Without a plugin:

```sh
cp -r skills/* ~/.agents/skills/
```

## Get started

Open any project and run:

```
/poteto-mode
```

The agent reads the principles, asks what you want to do, and picks a playbook. You do not need to learn the playbooks first.

Example:

```
/poteto-mode this PR drifts 1px every 750ms when idle. Reproduce it first, then fix and verify.
```

The agent will make a todo list, reproduce the bug, fix it, and verify on the real app.

## Playbooks

Each playbook is a checklist. The agent copies its steps verbatim.

- Investigation, bug fix, perf issue, hillclimb
- Runtime forensics, trace forensics
- Feature, refactoring, prototype, visual parity
- Babysit, shipping, autonomous run, orchestrate

See `skills/poteto-mode/playbooks/` for the full list.

## Principles

Principles are short rules like prove it works, fix root causes, guard the context window. The agent reads them at the start of every task. They shape the tradeoffs in each playbook.

## Credits

Playbooks and principles by poteto (Lauren Tan) in [cursor/plugins](https://github.com/cursor/plugins). DSH wiring in this repo. MIT.
