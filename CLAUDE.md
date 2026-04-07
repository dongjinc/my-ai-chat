@AGENTS.md

## Rule: Always use QMD before reading files
Before attempting to read or understand code, always use the qmd_query tool to search for relevant context.
Prioritize local knowledge from QMD over asking me for context.

## Rule: Use hybrid search for code questions
When answering code questions, always start with:
- Search: `qmd_query "你的问题"`
- Then use `qmd_get` to read top matching files.