# AstraNotes

AstraNotes is a secure and modular note-taking system built with **Electron and Node.js**. It allows users to create, manage, and encrypt their notes while supporting scalability and extensibility through plugins.


## User Stories

### High Priority
1. **Create a New Note**  
   As a user, I want to create a new note so that I can save important information for later use.

2. **View All Notes**  
   As a user, I want to view a list of all my notes so that I can easily browse and access the information I have saved.

3. **Delete a Note**  
   As a user, I want to delete a note so that I can remove information I no longer need.

### Medium Priority
4. **Edit an Existing Note**  
   As a user, I want to edit an existing note so that I can update its content or title with new or corrected information.

5. **Mark a Note as Secure**  
   As a user, I want to mark a note as secure so that its content is encrypted and protected from unauthorized access.

### Low Priority
6. **Search for Notes**  
   As a user, I want to search for notes by title or content so that I can quickly find the information I need.

---

## Acceptance Criteria

### Create Note
- User can input a title and content for a note.
- System saves the note and displays it in the list of notes.
- System confirms the note has been successfully saved.

### Secure Note
- User can toggle a “secure” option when creating or editing a note.
- System encrypts the note content before saving it.
- Encrypted note can only be decrypted and accessed by the authorized user.
- System confirms the note is marked as secure.

### Search for Notes
- User can input a search query in a search bar.
- System returns a list of notes that match the query by content or title.
- Search results are displayed in real-time after the user submits the query.

### Delete Note
- User can select a note and choose to delete it.
- System prompts the user for confirmation before deleting the note.
- Note is permanently removed from the database after confirmation.
- System confirms the note has been successfully deleted.

### Edit Note
- User can select a note and open it in edit mode.
- User can modify the title and content of the note.
- System saves updated notes and displays the changes in the list of notes.
- System confirms the note has been successfully updated.

### View All Notes
- System displays a list of all notes associated with the user.
- Each note in the list shows its title and a preview of the content (except if secure).
- Notes are displayed in reverse chronological order.
- User can scroll through the list if there are many notes.

---

## Prioritized Backlog

### High Priority
- Create a new note.
- View a list of notes.
- Delete a note.

### Medium Priority
- Edit an existing note.
- Mark a note as secure.

### Low Priority
- Search for notes.

**Explanation of Priorities**:  
- Creating a new note is a high priority because it is the core functionality of the application, and users need to save notes to use the system.  
- Editing an existing note is a medium priority because it is important for users to update or correct saved information, but it is not as critical as creating or viewing notes.  
- Viewing notes is a dependency for deleting, editing, and searching notes. Creating notes is a dependency for viewing, editing, marking a note as secure, and searching for notes.

---

## Sprint Zero Plan

Sprint Zero for AstraNotes will focus on setting up the Git repository and organizing the project folder structure to ensure a clean and modular codebase. The initial requirements baseline will be confirmed, and a prioritized backlog will be established to guide development. The first realization target will be implementing basic note creation and viewing functionality. A working agreement will be defined, including branch management. The definition of done will include completed code, passing tests, and updated documentation. A simple quality check process, such as code reviews and automated linting, will be set up to ensure maintainability and consistency.

---

## Project documentation

Full submission package (requirements, architecture, traceability, validation, testing, security, deployment, maintenance, setup):

- [deliverables/README.md](deliverables/README.md)
- [deliverables/SETUP_AND_USAGE.md](deliverables/SETUP_AND_USAGE.md)

Quick start: `npm install`, `npm start`, `npm test`.

