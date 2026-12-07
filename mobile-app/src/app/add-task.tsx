import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const priorities = ['Low', 'Medium', 'High'] as const;
type Priority = (typeof priorities)[number];

const reminders = [
  { label: 'None', hours: 0 },
  { label: '1 hour before', hours: 1 },
  { label: '1 day before', hours: 24 },
  { label: '2 days before', hours: 48 },
  { label: '1 week before', hours: 168 },
] as const;

type Reminder = (typeof reminders)[number]['hours'];

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function scheduleReminder(name: string, date: Date) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('task-reminders', {
      name: 'Task reminders',
      importance: AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Allow notifications on your phone to set a reminder.');

  return Notifications.scheduleNotificationAsync({
    content: { title: 'Study Buddy reminder', body: name },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'task-reminders' },
  });
}

type Task = {
  id: string;
  name: string;
  subject: string;
  dueDate: string;
  priority: Priority;
  completed: boolean;
  reminderHours?: Reminder;
  notificationId?: string;
};

const storageKey = 'study-buddy.tasks';

function isFutureDate(date: Date) {
  return date.getTime() > Date.now();
}

function createTaskId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function AddTaskScreen() {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [reminder, setReminder] = useState<Reminder>(0);
  const [priority, setPriority] = useState<Priority>('Medium');
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const saveInProgress = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        const savedTasks: Task[] = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(savedTasks)) throw new Error('Invalid task list');
        if (active) {
          setTasks(savedTasks);
          setLoaded(true);
        }
      } catch {
        if (active) {
          setHasError(true);
          setMessage('Could not load your tasks. Reopen this screen to try again.');
        }
      }
    }

    void loadTasks();
    return () => { active = false; };
  }, []);

  function resetForm() {
    setEditing(null);
    setName('');
    setSubject('');
    setDueDate('');
    setPriority('Medium');
    setReminder(0);
  }

  function editTask(task: Task) {
    setEditing(task);
    setDeleteId(null);
    setName(task.name);
    setSubject(task.subject);
    setDueDate(task.dueDate);
    setPriority(task.priority);
    setReminder(task.reminderHours ?? 0);
    setMessage('');
    scroll.current?.scrollTo({ y: 0, animated: true });
  }

  async function saveTask() {
    if (!loaded || saveInProgress.current) return;
    if (!name.trim()) {
      setHasError(true);
      setMessage('Please enter a task name.');
      return;
    }

    const date = dueDate.trim();
    if (date) {
      const parsedDate = new Date(`${date}T00:00:00Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
      ) {
        setHasError(true);
        setMessage('Enter a valid date in YYYY-MM-DD format.');
        return;
      }
    }

    const reminderHours = Platform.OS === 'web' ? editing?.reminderHours ?? 0 : reminder;
    const keepReminder = Boolean(
      editing?.notificationId &&
      (Platform.OS === 'web' ||
        (editing.reminderHours === reminderHours && editing.dueDate === date && editing.name === name.trim())),
    );
    let reminderDate: Date | undefined;
    if (Platform.OS !== 'web' && reminderHours && !keepReminder) {
      const due = new Date(`${date}T09:00:00`);
      reminderDate = new Date(due.getTime() - reminderHours * 60 * 60 * 1000);
      if (!date || !Number.isFinite(reminderDate.getTime()) || !isFutureDate(reminderDate)) {
        setHasError(true);
        setMessage('Choose a due date that puts the reminder in the future.');
        return;
      }
    }

    const task: Task = {
      ...editing,
      id: editing?.id ?? createTaskId(),
      name: name.trim(),
      subject: subject.trim(),
      dueDate: date,
      priority,
      completed: editing?.completed ?? false,
      reminderHours,
      notificationId: keepReminder ? editing?.notificationId : undefined,
    };
    const updatedTasks = editing
      ? tasks.map((saved) => saved.id === editing.id ? task : saved)
      : [task, ...tasks];

    const success = await storeTasks(
      updatedTasks,
      editing ? 'Task updated.' : 'Task saved.',
      keepReminder ? undefined : editing?.notificationId,
      reminderDate ? { task, date: reminderDate } : undefined,
    );
    if (success) resetForm();
  }

  async function deleteTask(id: string) {
    const success = await storeTasks(tasks.filter((task) => task.id !== id), 'Task deleted.',
      tasks.find((task) => task.id === id)?.notificationId,);
    if (success) {
      setDeleteId(null);
      if (editing?.id === id) resetForm();
      scroll.current?.scrollTo({ y: 0, animated: true });
    }
  }

  async function storeTasks(
    updatedTasks: Task[],
    notice: string,
    previousNotification?: string,
    reminderToSchedule?: { task: Task; date: Date },
  ) {
    if (saveInProgress.current) return false;
    saveInProgress.current = true;
    setSaving(true);

    let newNotification: string | undefined;
    let errorMessage = 'Could not change your tasks. Please try again.';
    try {
      if (reminderToSchedule) {
        errorMessage = 'Could not schedule the reminder. Check notification permissions and try again.';
        newNotification = await scheduleReminder(reminderToSchedule.task.name, reminderToSchedule.date);
        reminderToSchedule.task.notificationId = newNotification;
        errorMessage = 'Could not save your task. Please try again.';
      }
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedTasks));
      setTasks(updatedTasks);
      setHasError(false);
      setMessage(notice);
      if (previousNotification && Platform.OS !== 'web') {
        try {
          await Notifications.cancelScheduledNotificationAsync(previousNotification);
        } catch {
          setHasError(true);
          setMessage(`${notice} The earlier reminder could not be removed.`);
        }
      }
      return true;
    } catch {
      setHasError(true);
      if (newNotification) {
        await Notifications.cancelScheduledNotificationAsync(newNotification).catch(() => {
          errorMessage += ' The new reminder could not be removed.';
        });
      }
      setMessage(errorMessage);
      scroll.current?.scrollTo({ y: 0, animated: true });
      return false;
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView
      ref={scroll}
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <Text style={styles.heading}>{editing ? 'Edit study task' : 'New study task'}</Text>

        <Text style={styles.label}>Task name *</Text>
        <TextInput
          accessibilityLabel="Task name, required"
          style={styles.input}
          placeholder="e.g. Finish project report"
          placeholderTextColor="#646B7D"
          editable={!saving}
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Course</Text>
        <TextInput
          accessibilityLabel="Course"
          style={styles.input}
          placeholder="e.g. Web Development"
          placeholderTextColor="#646B7D"
          editable={!saving}
          value={subject}
          onChangeText={setSubject}
        />

        <Text style={styles.label}>Due date</Text>
        <TextInput
          accessibilityLabel="Due date, year-month-day"
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#646B7D"
          editable={!saving}
          value={dueDate}
          onChangeText={setDueDate}
        />

        <Text style={styles.label}>Reminder</Text>
        {Platform.OS === 'web' ? (
          <Text style={styles.details}>Reminders are available on your phone.</Text>
        ) : (
          <>
            <Text style={styles.details}>Reminder times are based on 9:00 AM on the due date.</Text>
            <View style={styles.reminderOptions}>
              {reminders.map(({ label, hours }) => (
                <Pressable
                  key={hours}
                  accessibilityRole="button"
                  accessibilityState={{ selected: reminder === hours }}
                  disabled={saving}
                  onPress={() => setReminder(hours)}
                  style={[styles.reminderOption, reminder === hours && styles.selected]}
                >
                  <Text style={styles.optionText}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Text style={styles.label}>Priority</Text>
        <View style={styles.options}>
          {priorities.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: priority === option }}
              disabled={saving}
              onPress={() => setPriority(option)}
              style={[styles.option, priority === option && styles.selected]}
            >
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={saveTask}
          disabled={!loaded || saving}
          style={[styles.button, (!loaded || saving) && styles.disabled]}
        >
          <Text style={styles.buttonText}>{editing ? 'Save Changes' : 'Save Task'}</Text>
        </Pressable>

        {editing && (
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => {
              resetForm();
              setMessage('');
            }}
            style={styles.action}
          >
            <Text style={styles.editText}>Cancel edit</Text>
          </Pressable>
        )}

        {message !== '' && (
          <Text
            accessibilityLiveRegion="polite"
            style={hasError ? styles.error : styles.success}
          >
            {message}
          </Text>
        )}
      </View>
      {loaded && tasks.length > 0 && (
        <View style={[styles.card, styles.list]}>
          <Text style={styles.heading}>Saved tasks</Text>
          {tasks.map((task) => (
            <View key={task.id} style={styles.task}>
              <Text style={styles.taskName}>{task.name}</Text>
              <Text style={styles.details}>
                {[task.subject, task.dueDate && `Due ${task.dueDate}`, task.priority]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              {deleteId === task.id && (
                <Text style={styles.details}>Delete this task?</Text>
              )}
              <View style={styles.options}>
                {deleteId === task.id ? (
                  <>
                    <Pressable accessibilityRole="button" disabled={saving} style={styles.action} onPress={() => setDeleteId(null)}>
                      <Text style={styles.editText}>Cancel</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" disabled={saving} style={styles.action} onPress={() => void deleteTask(task.id)}>
                      <Text style={styles.deleteText}>Confirm delete</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${task.name}`} disabled={saving} style={styles.action} onPress={() => editTask(task)}>
                      <Text style={styles.editText}>Edit</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${task.name}`} disabled={saving} style={styles.action} onPress={() => setDeleteId(task.id)}>
                      <Text style={styles.deleteText}>Delete</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F2F3FC' },
  content: { padding: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  heading: { color: '#202444', fontSize: 25, fontWeight: '700', marginBottom: 8 },
  label: { color: '#303453', fontWeight: '600', marginTop: 16, marginBottom: 6 },
  input: {
    backgroundColor: '#F8F8FE',
    borderColor: '#D8DAEB',
    borderWidth: 1,
    borderRadius: 10,
    color: '#202444',
    minHeight: 48,
    padding: 12,
  },
  options: { flexDirection: 'row', gap: 8 },
  option: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F3FC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D8DAEB',
  },
  reminderOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  reminderOption: {
    padding: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D8DAEB',
    borderRadius: 10,
  },
  selected: { backgroundColor: '#E3DEFF', borderColor: '#6046C6' },
  optionText: { color: '#303453', fontWeight: '600' },
  button: { backgroundColor: '#5239B7', borderRadius: 12, marginTop: 22, padding: 14 },
  buttonText: { color: '#FFFFFF', fontWeight: '700', textAlign: 'center' },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  editText: { color: '#5239B7', fontWeight: '700' },
  deleteText: { color: '#A52539', fontWeight: '700' },
  disabled: { opacity: 0.6 },
  list: { marginTop: 16 },
  task: { borderTopWidth: 1, borderColor: '#D8DAEB', paddingVertical: 10 },
  taskName: { color: '#202444', fontWeight: '700' },
  details: { color: '#646B7D', marginTop: 4 },
  error: { color: '#A52539', marginTop: 12 },
  success: { color: '#206646', marginTop: 12 },
});
