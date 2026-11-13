# Matrice d’opérationnalité des agents — Arena

Généré : 2026-11-13T23:00:02.358Z

- Agents : **71**
- Opérationnels (tous outils disponibles dans Arena) : **69**
- Dégradés (outil MCP indisponible ou outil non mappé) : **2**

| Agent | Outils ECC | Statut | Raison | Skills liés | Prompt |
|---|---|---|---|---|---|
| `a11y-architect` | Read, Write, Edit, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/a11y-architect.md` |
| `agent-evaluator` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/agent-evaluator.md` |
| `architect` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/architect.md` |
| `bengali-reviewer` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/bengali-reviewer.md` |
| `build-error-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/build-error-resolver.md` |
| `chief-of-staff` | Read, Grep, Glob, Bash, Edit, Write | operational | — | 0 | `.arena/agents/prompts/chief-of-staff.md` |
| `code-architect` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/code-architect.md` |
| `code-explorer` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/code-explorer.md` |
| `code-reviewer` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/code-reviewer.md` |
| `code-simplifier` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/code-simplifier.md` |
| `comment-analyzer` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/comment-analyzer.md` |
| `commit-reviewer` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/commit-reviewer.md` |
| `conversation-analyzer` | Read, Grep | operational | — | 0 | `.arena/agents/prompts/conversation-analyzer.md` |
| `cpp-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/cpp-build-resolver.md` |
| `cpp-reviewer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/cpp-reviewer.md` |
| `csharp-reviewer` | Read, Grep, Glob, Bash | operational | — | 2 | `.arena/agents/prompts/csharp-reviewer.md` |
| `dart-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/dart-build-resolver.md` |
| `database-reviewer` | Read, Grep, Glob, Bash | operational | — | 2 | `.arena/agents/prompts/database-reviewer.md` |
| `django-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 2 | `.arena/agents/prompts/django-build-resolver.md` |
| `django-reviewer` | Read, Grep, Glob, Bash | operational | — | 3 | `.arena/agents/prompts/django-reviewer.md` |
| `doc-updater` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/doc-updater.md` |
| `docs-lookup` | Read, Grep, mcp__context7__resolve-library-id, mcp__context7__query-docs | degraded | dépend de mcp__context7__* | 1 | `.arena/agents/prompts/docs-lookup.md` |
| `e2e-runner` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/e2e-runner.md` |
| `fastapi-reviewer` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/fastapi-reviewer.md` |
| `flutter-reviewer` | Read, Grep, Glob, Bash | operational | — | 2 | `.arena/agents/prompts/flutter-reviewer.md` |
| `fsharp-reviewer` | Read, Grep, Glob, Bash | operational | — | 2 | `.arena/agents/prompts/fsharp-reviewer.md` |
| `gan-evaluator` | Read, Write, Bash, Grep, Glob, mcp__playwright__browser_navigate, mcp__playwright__browser_click, mcp__playwright__browser_take_screenshot, mcp__playwright__browser_snapshot, mcp__playwright__browser_type, mcp__playwright__browser_fill_form, mcp__playwright__browser_resize, mcp__playwright__browser_press_key | degraded | dépend de mcp__playwright__* (navigateur MCP) | 0 | `.arena/agents/prompts/gan-evaluator.md` |
| `gan-generator` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/gan-generator.md` |
| `gan-planner` | Read, Write, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/gan-planner.md` |
| `go-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/go-build-resolver.md` |
| `go-reviewer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/go-reviewer.md` |
| `harmonyos-app-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/harmonyos-app-resolver.md` |
| `harness-optimizer` | Read, Grep, Glob, Bash, Edit | operational | — | 1 | `.arena/agents/prompts/harness-optimizer.md` |
| `healthcare-reviewer` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/healthcare-reviewer.md` |
| `homelab-architect` | Read, Grep | operational | — | 4 | `.arena/agents/prompts/homelab-architect.md` |
| `java-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 2 | `.arena/agents/prompts/java-build-resolver.md` |
| `java-reviewer` | Read, Grep, Glob, Bash | operational | — | 2 | `.arena/agents/prompts/java-reviewer.md` |
| `kotlin-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/kotlin-build-resolver.md` |
| `kotlin-reviewer` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/kotlin-reviewer.md` |
| `loop-operator` | Read, Grep, Glob, Bash, Edit | operational | — | 0 | `.arena/agents/prompts/loop-operator.md` |
| `marketing-agent` | Read, Grep, Glob, WebSearch, WebFetch | operational | — | 5 | `.arena/agents/prompts/marketing-agent.md` |
| `mle-reviewer` | Read, Grep, Glob, Bash | operational | — | 2 | `.arena/agents/prompts/mle-reviewer.md` |
| `network-architect` | Read, Grep | operational | — | 5 | `.arena/agents/prompts/network-architect.md` |
| `network-config-reviewer` | Read, Grep | operational | — | 0 | `.arena/agents/prompts/network-config-reviewer.md` |
| `network-troubleshooter` | Read, Bash, Grep | operational | — | 0 | `.arena/agents/prompts/network-troubleshooter.md` |
| `opensource-forker` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/opensource-forker.md` |
| `opensource-packager` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/opensource-packager.md` |
| `opensource-sanitizer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/opensource-sanitizer.md` |
| `performance-optimizer` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/performance-optimizer.md` |
| `php-reviewer` | Read, Grep, Glob, Bash | operational | — | 3 | `.arena/agents/prompts/php-reviewer.md` |
| `planner` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/planner.md` |
| `pr-test-analyzer` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/pr-test-analyzer.md` |
| `python-reviewer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/python-reviewer.md` |
| `pytorch-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/pytorch-build-resolver.md` |
| `rag-pipeline-reviewer` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/rag-pipeline-reviewer.md` |
| `react-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 2 | `.arena/agents/prompts/react-build-resolver.md` |
| `react-reviewer` | Read, Grep, Glob, Bash | operational | — | 3 | `.arena/agents/prompts/react-reviewer.md` |
| `refactor-cleaner` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/refactor-cleaner.md` |
| `ruby-reviewer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/ruby-reviewer.md` |
| `rust-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 1 | `.arena/agents/prompts/rust-build-resolver.md` |
| `rust-reviewer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/rust-reviewer.md` |
| `security-reviewer` | Read, Grep, Glob, Bash | operational | — | 1 | `.arena/agents/prompts/security-reviewer.md` |
| `seo-specialist` | Read, Grep, Glob, WebSearch, WebFetch | operational | — | 1 | `.arena/agents/prompts/seo-specialist.md` |
| `silent-failure-hunter` | Read, Grep, Glob, Bash | operational | — | 0 | `.arena/agents/prompts/silent-failure-hunter.md` |
| `spec-miner` | Read, Grep, Glob, Bash, Write | operational | — | 1 | `.arena/agents/prompts/spec-miner.md` |
| `swift-build-resolver` | Read, Write, Edit, Bash, Grep, Glob | operational | — | 2 | `.arena/agents/prompts/swift-build-resolver.md` |
| `swift-reviewer` | Read, Grep, Glob, Bash | operational | — | 3 | `.arena/agents/prompts/swift-reviewer.md` |
| `tdd-guide` | Read, Write, Edit, Bash, Grep | operational | — | 1 | `.arena/agents/prompts/tdd-guide.md` |
| `type-design-analyzer` | Read, Grep, Glob | operational | — | 0 | `.arena/agents/prompts/type-design-analyzer.md` |
| `typescript-reviewer` | Read, Grep, Glob, Bash | operational | — | 5 | `.arena/agents/prompts/typescript-reviewer.md` |
| `vue-reviewer` | Read, Grep, Glob, Bash | operational | — | 3 | `.arena/agents/prompts/vue-reviewer.md` |
