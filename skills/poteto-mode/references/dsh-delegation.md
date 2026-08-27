# DSH delegation (deepseek-harness)

Source-verified against `deepseek-ai/deepseek-harness` at `/Users/thenameless/_dev/github/deepseek-harness` packages. Skills stay on playbooks and principles. Only call sites change.

## Native tool catalog

| Need | DSH primitive | Params |
|---|---|---|
| Load a skill | `skill({ name })` | kebab-case name from `<available_skills>`. Body is `<skill_content>`, base dir in `<skill_resources>`. |
| Todo | `todo_write({ todos: [{ content, status }] })` | `status` is `pending` \| `in_progress` \| `completed`. Whole-list replace. `allowParallelInProgress` is deployment-required: `true` defers to parallel, `false` rejects >1 `in_progress`. No `id`/`priority`. |
| Ask human | `ask_user_question({ questions: [{ id, question, header?, options?:[{label,description}], multi_select? }] })` | Pauses call until UI answers. |
| One-off helper | `subagent` (provider `spawn`, `backgroundMode: continuable`, defaults to background, settle notice) | `description`, `prompt`, `run_in_background?` |
| Forked follow-up | `subagent_fork` (provider `fork`, `backgroundMode: one-shot`, defaults to foreground, inherits completed parent turns, not in-flight) | same three fields |
| Fan-out / pipeline | `workflow({ meta: { name, description, phases? }, script, args? })` | Script is plain JS with `agent()`, `parallel(thunks)`, `pipeline(items,...stages)`, `phase()`, `log()`, `args` global. |
| Model override in workflow | `agent(prompt, { provider?, model?, label?, phase?, schema? })` | `schema` is object-rooted JSON Schema. Failure resolves `null`. No other keys. |
| Continuable control | `send_message({ subagent_id, message })`, `interrupt_agent({ agent_id })`, `list_agents({ scope? })` | `send_message` queues next FIFO turn. `interrupt_agent` stops current turn only. `list_agents` shows continuable children `running|idle|ready`. |
| Background bash/PTY | `bash`/`terminal_send` with `run_in_background:true` | Collect via `job_output`/`job_list`, stop via `job_kill`. One-shot `subagent` background also surfaces there. |
| Long run | `create_goal({ objective, max_goal_rounds? })`, `get_goal()`, `update_goal({ goal_id, revision, action, ... })` | `create`/`edit`/`pause`/`resume` need direct human root turn. `complete`/`blocked` also accept goal-round. `blocked` needs 3 consecutive rounds + `blocked_reason`. |
| Schedules (reminders) | `schedule_create({ prompt, after_seconds\|at\|every_seconds })` | Session-local, not a loop driver. Do not use for overnight work. |

`subagent`/`subagent_fork` accept only those three fields. Forbidden: `model`, `provider`, `reasoning_effort`, `thinking`, `isolation`, `subagent_type`, `environment`, `readonly`, `resume_from`, `persona`, `toolFilter`, `maxDepth` are per-instance config, not per-call.

Non-native (only if `aa/pstack-dsh` plugin installed): `pstack_spawn({ description, prompt, role, run_in_background, route_index? })` and `pstack_catalog`. There effort lives on `LlmCallConfig.reasoningEffort` via `agent/request`, never on the call.

## Model routing

DSH has no Cursor slugs (`grok-4.6-fast-xhigh`) or grok ladders (`xhigh`). Valid routes are live adapters only:

- `ctx.llm.listProviders()` plus `listModels(provider)` plus `resolveModelInfo(provider, model).reasoning.efforts`
- Selectable when `credentials.describe(ref).configured` true (`apiKeyEnv` plus `DEEPSEEK_API_KEY` for `deepseek-official`) or oauth store `pi-*` id with registered adapter. Empty `efforts` means omit effort.
- Native `workflow` `agent()` takes optional `provider`/`model` override per child. `inherit` means omit both. Never send `reasoning_effort` on `subagent`.
- Plugin may append `<pstack_model_routes>` or write `$DSH_HOME/pstack-dsh.json`. Same rule: `inherit` omits fields.

## Shapes

- **1-2 delegations.** `subagent` (standalone) or `subagent_fork` (needs prior turns). File pointers, not dumps. Native model choice is per `workflow` `agent()` override, not per `subagent` call.
- **Fan-out (how explorers, swarm, arena, interrogate).** Prefer `workflow`. It is the large-orchestration tool; `poteto-mode` playbooks count as that explicit request. One `agent()` per arm with a schema. Parent turn blocks until the whole run settles. No background poll.
- **Adversarial panel.** Same prompt on distinct `provider/model` via `workflow`. Reconcile on judgment route. Cross-family agreement is high-signal.
- **Long / overnight.** `goal` tools, not `schedule_create` or `/loop`. Pair with a handoff doc for pause/resume. See `packages/goal/tool-goal/README.md:15`.
- **Isolation.** `spawn` children share parent cwd (`subagent-spawn-in-process`). Parent runs `git worktree add` and puts the path in the prompt when writers must not collide. Same for workflow children. `maxDepth` default 3.

## When not to use workflow

`workflow` README says prefer plain `subagent` for one or two delegations. Use `workflow` when you fork into independent pieces (swarm N, arena candidates, how 3 slices, interrogate panel). Do not wrap a single `subagent` in a `workflow`.

## Fallback

If `workflow` absent, serialize fan-out via sequential `subagent` calls, keep slices separate, note serialized in report. If `subagent` absent, run in main thread. If `goal` absent, iterate in current chat. Missing capability degrades, never deletes the step.
