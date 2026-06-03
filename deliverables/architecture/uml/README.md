# UML Artifacts

Place course-required UML diagrams in this folder. The application architecture is also described in text and Mermaid form in [../ARCHITECTURE.md](../ARCHITECTURE.md).

## Suggested diagrams

| Diagram | Suggested filename | Subject |
|---------|-------------------|---------|
| Class diagram | `class-diagram.png` or `class-diagram.drawio` | `Note`, storage module, `secureVault`, renderer-facing types |
| Sequence diagram — create note | `sequence-create-note.png` | User → renderer → noteStorage → notes.json |
| Sequence diagram — secure unlock | `sequence-unlock-vault.png` | User → settings → secureVault → renderer refresh |
| Sequence diagram — delete with confirm | `sequence-delete-note.png` | User → renderer → uiDialog → noteStorage |

## How to add files

1. Export from your modeling tool (Draw.io, Lucidchart, PlantUML, etc.).
2. Commit PNG or SVG (preferred for grading) or source `.drawio` plus exported PNG.
3. Reference each file in your report or presentation with a caption tied to a user story from [`../../requirements/USER_STORIES.md`](../../requirements/USER_STORIES.md).

## Placeholder status

No image files are committed by default. Add your quarter UML deliverables here before submission.
