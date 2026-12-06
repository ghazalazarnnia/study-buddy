import AsyncStorage from "@react-native-async-storage/async-storage";
import { SymbolView } from "expo-symbols";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Task = {
  id: string;
  name: string;
  subject: string;
  dueDate: string;
  priority: "Low" | "Medium" | "High";
  completed: boolean;
  reminderHours?: number;
  notificationId?: string;
};

const TASKS_KEY = "study-buddy.tasks";

function sortUpcomingTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((first, second) => {
    if (!first.dueDate && !second.dueDate) return 0;
    if (!first.dueDate) return 1;
    if (!second.dueDate) return -1;
    return first.dueDate.localeCompare(second.dueDate);
  });
}

function formatDueDate(dueDate: string): string {
  if (!dueDate) return "No due date";

  const [year, month, day] = dueDate.split("-");
  if (!year || !month || !day) return dueDate;

  return `${month}/${day}/${year}`;
}

function priorityColor(priority: Task["priority"]): string {
  if (priority === "High") return "#e76f51";
  if (priority === "Medium") return "#d89b2b";
  return "#3a9d72";
}

function TaskCard({
  task,
  onToggle,
}: {
  task: Task;
  onToggle: (task: Task) => void;
}) {
  const color = priorityColor(task.priority);

  return (
    <View style={styles.taskCard}>
      <Pressable
        accessibilityLabel={
          task.completed
            ? `Mark ${task.name} as incomplete`
            : `Mark ${task.name} as complete`
        }
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed }}
        onPress={() => onToggle(task)}
        style={[styles.checkbox, task.completed && styles.checkboxCompleted]}
      >
        {task.completed && (
          <SymbolView
            name={{ ios: "checkmark", android: "check", web: "check" }}
            size={17}
            tintColor="#ffffff"
          />
        )}
      </Pressable>

      <View style={styles.taskDetails}>
        <Text style={[styles.taskName, task.completed && styles.completedText]}>
          {task.name}
        </Text>
        <Text style={styles.taskSubject}>{task.subject || "General"}</Text>
        <View style={styles.taskMeta}>
          <View style={styles.metaItem}>
            <SymbolView
              name={{ ios: "calendar", android: "calendar_today", web: "calendar_today" }}
              size={14}
              tintColor="#7d8798"
            />
            <Text style={styles.metaText}>{formatDueDate(task.dueDate)}</Text>
          </View>
          <View style={[styles.priorityBadge, { backgroundColor: `${color}20` }]}>
            <Text style={[styles.priorityText, { color }]}>{task.priority}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const storedTasks = await AsyncStorage.getItem(TASKS_KEY);
      if (!storedTasks) {
        setTasks([]);
        return;
      }

      const parsedTasks: unknown = JSON.parse(storedTasks);
      if (!Array.isArray(parsedTasks)) {
        throw new Error("Stored tasks are not an array.");
      }

      setTasks(parsedTasks as Task[]);
    } catch {
      setErrorMessage("We couldn’t load your tasks. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTasks();
    }, [loadTasks]),
  );

  const updateTaskCompletion = async (task: Task) => {
    const updatedTasks = tasks.map((currentTask) =>
      currentTask.id === task.id
        ? { ...currentTask, completed: !currentTask.completed }
        : currentTask,
    );

    setTasks(updatedTasks);
    setErrorMessage(null);

    try {
      await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(updatedTasks));
    } catch {
      setTasks(tasks);
      setErrorMessage("We couldn’t save that change. Please try again.");
    }
  };

  const upcomingTasks = sortUpcomingTasks(
    tasks.filter((task) => !task.completed),
  );
  const completedTasks = tasks.filter((task) => task.completed);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Study Buddy</Text>
            <Text style={styles.title}>Hi there! 👋</Text>
            <Text style={styles.subtitle}>Here’s your study overview.</Text>
          </View>
          <View style={styles.headerIcon}>
            <SymbolView
              name={{ ios: "graduationcap", android: "school", web: "school" }}
              size={25}
              tintColor="#3474d8"
            />
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{upcomingTasks.length}</Text>
            <Text style={styles.summaryLabel}>Upcoming</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{completedTasks.length}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>
        </View>

        {errorMessage && (
          <View style={styles.errorBox}>
            <SymbolView
              name={{ ios: "exclamationmark.circle", android: "error", web: "error" }}
              size={20}
              tintColor="#b84d42"
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#3474d8" />
            <Text style={styles.loadingText}>Loading your tasks...</Text>
          </View>
        ) : (
          <>
            <SectionHeader title="Upcoming" count={upcomingTasks.length} />
            {upcomingTasks.length > 0 ? (
              upcomingTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={updateTaskCompletion}
                />
              ))
            ) : (
              <EmptyState
                message="No upcoming tasks – add one!"
                onPress={() => router.push("/add-task")}
              />
            )}

            <SectionHeader title="Completed" count={completedTasks.length} />
            {completedTasks.length > 0 ? (
              completedTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={updateTaskCompletion}
                />
              ))
            ) : (
              <Text style={styles.noCompletedText}>
                Completed tasks will appear here.
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionCount}>{count}</Text>
    </View>
  );
}

function EmptyState({
  message,
  onPress,
}: {
  message: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyText}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={styles.addButton}
      >
        <SymbolView
          name={{ ios: "plus", android: "add", web: "add" }}
          size={18}
          tintColor="#ffffff"
        />
        <Text style={styles.addButtonText}>Add Task</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f8fd",
  },
  content: {
    padding: 22,
    paddingBottom: 36,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  eyebrow: {
    color: "#3474d8",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 8,
  },
  title: {
    color: "#202b42",
    fontSize: 30,
    fontWeight: "800",
  },
  subtitle: {
    color: "#7d8798",
    fontSize: 16,
    marginTop: 6,
  },
  headerIcon: {
    alignItems: "center",
    backgroundColor: "#e8f1ff",
    borderRadius: 18,
    height: 50,
    justifyContent: "center",
    width: 50,
  },
  summaryCard: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f1",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 28,
    padding: 18,
  },
  summaryItem: {
    alignItems: "center",
    flex: 1,
  },
  summaryNumber: {
    color: "#202b42",
    fontSize: 27,
    fontWeight: "800",
  },
  summaryLabel: {
    color: "#7d8798",
    fontSize: 13,
    marginTop: 3,
  },
  summaryDivider: {
    backgroundColor: "#e2e8f1",
    height: 38,
    width: 1,
  },
  errorBox: {
    alignItems: "center",
    backgroundColor: "#fff0ed",
    borderRadius: 12,
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
    padding: 12,
  },
  errorText: {
    color: "#b84d42",
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  loadingState: {
    alignItems: "center",
    paddingVertical: 60,
  },
  loadingText: {
    color: "#7d8798",
    fontSize: 14,
    marginTop: 12,
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
    marginBottom: 12,
    marginTop: 6,
  },
  sectionTitle: {
    color: "#202b42",
    fontSize: 23,
    fontWeight: "800",
  },
  sectionCount: {
    backgroundColor: "#e1ecff",
    borderRadius: 10,
    color: "#3474d8",
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  taskCard: {
    alignItems: "flex-start",
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f1",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
    padding: 15,
  },
  checkbox: {
    alignItems: "center",
    borderColor: "#b9c5d6",
    borderRadius: 7,
    borderWidth: 2,
    height: 25,
    justifyContent: "center",
    marginTop: 1,
    width: 25,
  },
  checkboxCompleted: {
    backgroundColor: "#3474d8",
    borderColor: "#3474d8",
  },
  taskDetails: {
    flex: 1,
  },
  taskName: {
    color: "#202b42",
    fontSize: 16,
    fontWeight: "700",
  },
  completedText: {
    color: "#8993a3",
    textDecorationLine: "line-through",
  },
  taskSubject: {
    color: "#7d8798",
    fontSize: 13,
    marginTop: 4,
  },
  taskMeta: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 11,
  },
  metaItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  metaText: {
    color: "#7d8798",
    fontSize: 12,
  },
  priorityBadge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: "700",
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f1",
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
    padding: 22,
  },
  emptyText: {
    color: "#7d8798",
    fontSize: 14,
    marginBottom: 14,
    textAlign: "center",
  },
  addButton: {
    alignItems: "center",
    backgroundColor: "#3474d8",
    borderRadius: 10,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  noCompletedText: {
    color: "#7d8798",
    fontSize: 14,
    marginBottom: 18,
  },
});
