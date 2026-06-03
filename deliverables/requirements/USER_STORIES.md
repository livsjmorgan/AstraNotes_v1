# User Stories and Acceptance Criteria

Source baseline: [`../../README.md`](../../README.md). The shipped application also includes export, version history, and plugin extensibility beyond the original six stories.

## User stories

### High priority

1. **Create a New Note**  
   As a user, I want to create a new note so that I can save important information for later use.

2. **View All Notes**  
   As a user, I want to view a list of all my notes so that I can easily browse and access the information I have saved.

3. **Delete a Note**  
   As a user, I want to delete a note so that I can remove information I no longer need.

### Medium priority

4. **Edit an Existing Note**  
   As a user, I want to edit an existing note so that I can update its content or title with new or corrected information.

5. **Mark a Note as Secure**  
   As a user, I want to mark a note as secure so that its content is encrypted and protected from unauthorized access.

### Low priority

6. **Search for Notes**  
   As a user, I want to search for notes by title or content so that I can quickly find the information I need.

## Acceptance criteria

### Create note

- User can input a title and content for a note.
- System saves the note and displays it in the list of notes.
- System confirms the note has been successfully saved.

### Secure note

- User can toggle a secure option when creating or editing a note.
- System encrypts the note content before saving it.
- Encrypted note can only be decrypted and accessed by the authorized user.
- System confirms the note is marked as secure.

### Search for notes

- User can input a search query in a search bar.
- System returns a list of notes that match the query by content or title.
- Search results are displayed in real time after the user submits the query.

### Delete note

- User can select a note and choose to delete it.
- System prompts the user for confirmation before deleting the note.
- Note is permanently removed from storage after confirmation.
- System confirms the note has been successfully deleted.

### Edit note

- User can select a note and open it in edit mode.
- User can modify the title and content of the note.
- System saves updated notes and displays the changes in the list of notes.
- System confirms the note has been successfully updated.

### View all notes

- System displays a list of all notes associated with the user.
- Each note in the list shows its title and a preview of the content (except if secure).
- Notes are displayed in reverse chronological order.
- User can scroll through the list if there are many notes.

## Extended requirements (implemented)

| Feature | Summary |
|---------|---------|
| Export | Plain text and JSON export for selected or all notes |
| Version history | Snapshots on update; restore with confirmation |
| Performance | Pagination, search index, 10k-note benchmark SLA |
| Extensibility | Plugin registry and event bus via `window.AstraNotes` |
