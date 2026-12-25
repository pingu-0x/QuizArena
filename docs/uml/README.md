# QuizArena UML Diagrams

This directory contains Mermaid (`.mmd`) source diagrams documenting the critical architectural flows and business constraints of **QuizArena**.

## Included Diagrams

1. **[sequence_attempt_chrono.mmd](./sequence_attempt_chrono.mmd)** — Sequence Diagram covering `POST /api/v1/quizzes/{id}/start` (with stratified draw and zero answer-key exposure) and `POST /api/v1/attempts/{id}/submit` (server-side anti-cheat chrono check, `TIME_EXCEEDED` rejection, weighted grading, and leaderboard ranking).
2. **[state_tentative.mmd](./state_tentative.mmd)** — State-Transition Diagram for the `Tentative` lifecycle (`EN_COURS` → `SOUMISE` → `CORRIGEE`, or `EN_COURS` → `REJETEE` on `TIME_EXCEEDED`, plus idempotency guards).
3. **[activity_csv_import.mmd](./activity_csv_import.mmd)** — Activity Diagram for line-by-line dirty CSV/JSON cleaning, validation, partial acceptance, and persistent `ImportReport` generation.

## How to View / Render to PNG or SVG

- **GitHub / VS Code**: GitHub natively renders Mermaid blocks in Markdown, and the VS Code extension *Markdown Preview Mermaid Support* renders `.mmd` files directly.
- **Mermaid Live Editor**: Copy any `.mmd` file into [mermaid.live](https://mermaid.live) to export high-resolution PNG or SVG files for your academic report/slides.
- **Mermaid CLI (`mmdc`)**:
  ```bash
  npx -p @mermaid-js/mermaid-cli mmdc -i docs/uml/sequence_attempt_chrono.mmd -o docs/uml/sequence_attempt_chrono.png
  npx -p @mermaid-js/mermaid-cli mmdc -i docs/uml/state_tentative.mmd -o docs/uml/state_tentative.png
  npx -p @mermaid-js/mermaid-cli mmdc -i docs/uml/activity_csv_import.mmd -o docs/uml/activity_csv_import.png
  ```
