# Study Buddy

Study Buddy is a mobile study planner for students. Users can create study tasks with due dates and reminders, track upcoming and completed tasks on a dashboard, and find study partners by course or topic.

Built with Expo (React Native) for Android as part of the SAIT Mobile Application Development team project.

## Features

### Home Dashboard
- Summary of upcoming and completed tasks
- **Upcoming** tasks sorted by due date (tasks without a date listed last)
- **Completed** tasks section
- Mark a task as complete, or undo it, with one tap. Changes are saved immediately
- Task cards show name, subject, due date and priority
- Empty states with a shortcut to Add Task
- Loading and error messages

### Add Task
- Create tasks with a name, subject, due date (YYYY-MM-DD) and priority (Low / Medium / High)
- Form validation with clear error messages
- Edit and delete existing tasks
- Optional reminders before the due date (Android notifications)
- Tasks saved on the device with AsyncStorage

### Study Partners
- Browse a list of study partners
- Search by course or topic
- Filter by category (All, Web Development, Design, UI/UX)
- Send a connection request

## Tech Stack

- Expo SDK 58 / React Native
- Expo Router (tab navigation)
- TypeScript
- AsyncStorage (`@react-native-async-storage/async-storage`) for task storage
- Expo Notifications for task reminders
- ESLint (`eslint-config-expo`)

## Project Structure

```
mobile-app/
  src/
    app/
      _layout.tsx         # Tab navigation: Home, Add Task, Study Partners
      index.tsx           # Home Dashboard
      add-task.tsx        # Add / edit / delete tasks and reminders
      study-partners.tsx  # Study Partners search and requests
    components/           # Shared UI components
    constants/            # Theme colours
    hooks/                # Colour scheme hooks
```

### Shared task data
Tasks are stored in AsyncStorage under the key `study-buddy.tasks` as a JSON array:

```ts
type Task = {
  id: string;
  name: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD (optional)
  priority: 'Low' | 'Medium' | 'High';
  completed: boolean;
  reminderHours?: number;
  notificationId?: string;
};
```

Add Task creates and edits tasks. The Home Dashboard reads them and updates `completed`.

## Setup and Running the App

### Prerequisites
- [Node.js](https://nodejs.org) (LTS)
- Git
- One of:
  - **Android Studio** with an Android emulator (virtual device), or
  - The **Expo Go** app on an Android phone

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/ghazalazarnnia/study-buddy.git
   cd study-buddy/mobile-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the app**
   ```bash
   npx expo start
   ```

4. **Open it on Android**
   - **Emulator:** start your Android virtual device in Android Studio, then press `a` in the terminal
   - **Phone:** open Expo Go and scan the QR code shown in the terminal (phone and computer on the same Wi-Fi)

> Reminders use notifications, so allow notification permissions when prompted. Notifications work best on a physical Android device or emulator, not in the web preview.

### Code quality checks
```bash
npx tsc --noEmit   # TypeScript check
npx expo lint      # ESLint
```

## Team

| Member | Role |
| --- | --- |
| Morolake Oniye | Member 1 – Home Dashboard, README |
| Ghazal Azarniakorabbaslo | Member 2 – Add Task, task storage, reminders |
| Oluwatofunmi Dorcas Olutimehin | Member 3 – App base, Study Partners, Progress Report and Attribution List |

## Notes

- The app is free, with no ads or in-app purchases.
- It is not published to any app store. It's shared within the team for testing only.
