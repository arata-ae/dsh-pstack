---
name: setup-pstack
description: Configure which models pstack uses per role. On DSH this is a no-op that confirms inherit-by-default.
---

# Setup pstack

DSH has no central model file and no Settings → pstack.

Every role inherits this conversation by default. That is correct for most installations.

When you do need per-child routing, use `workflow` `agent({ provider, model })` overrides per the delegation guide. Do not invent `pstack_spawn`, `pstack_catalog`, or `$DSH_HOME/pstack-dsh.json`. Do not write `~/.cursor/rules`.

If a plugin later provides a settings page, defer to it. Until then, confirm inherit and move on.

1. Tell the user every role inherits and no file is needed.
2. If they want routing, show the `workflow` override shape with 1-2 live ids you can actually call.
3. Do not block on a picker.
