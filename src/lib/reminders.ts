import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Language, Preferences } from '../types/mala';

const MORNING_ID = 8701;
const EVENING_ID = 8702;
const REMINDER_IDS = new Set([MORNING_ID, EVENING_ID]);
const browserTimers = new Map<number, ReturnType<typeof setTimeout>>();

function parseTime(value: string): { hour: number; minute: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error('Reminder time must use HH:MM format.');
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

function clearBrowserTimers() {
  browserTimers.forEach((timer) => clearTimeout(timer));
  browserTimers.clear();
}

function scheduleBrowserReminder(
  id: number,
  title: string,
  body: string,
  time: string
) {
  const { hour, minute } = parseTime(time);
  const next = new Date();
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);

  const timer = setTimeout(() => {
    new Notification(title, { body });
    scheduleBrowserReminder(id, title, body, time);
  }, next.getTime() - Date.now());
  browserTimers.set(id, timer);
}

export async function configureReminders(
  preferences: Preferences,
  language: Language,
  requestPermission = false
): Promise<void> {
  const reminders = [
    {
      id: MORNING_ID,
      enabled: preferences.morningReminderEnabled,
      time: preferences.morningReminderTime,
      title: language === 'hi' ? 'प्रातःकालीन जप' : 'Morning Japa',
      body: language === 'hi' ? 'आज के जप के लिए कुछ शांत समय निकालें।' : 'Take a peaceful moment for your Japa today.',
    },
    {
      id: EVENING_ID,
      enabled: preferences.eveningReminderEnabled,
      time: preferences.eveningReminderTime,
      title: language === 'hi' ? 'सायंकालीन जप' : 'Evening Japa',
      body: language === 'hi' ? 'दिन का समापन जप और कृतज्ञता के साथ करें।' : 'Close the day with Japa and gratitude.',
    },
  ].filter((reminder) => reminder.enabled);

  reminders.forEach((reminder) => parseTime(reminder.time));

  if (Capacitor.isNativePlatform()) {
    const pending = await LocalNotifications.getPending();
    const oldReminders = pending.notifications
      .filter((notification) => REMINDER_IDS.has(notification.id))
      .map(({ id }) => ({ id }));
    if (oldReminders.length) {
      await LocalNotifications.cancel({ notifications: oldReminders });
    }

    if (!reminders.length) return;
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted' && requestPermission) {
      permission = await LocalNotifications.requestPermissions();
    }
    if (permission.display !== 'granted') {
      throw new Error('Allow notifications in Android settings to enable Japa reminders.');
    }

    await LocalNotifications.schedule({
      notifications: reminders.map((reminder) => {
        const { hour, minute } = parseTime(reminder.time);
        return {
          id: reminder.id,
          title: reminder.title,
          body: reminder.body,
          isExactNotification: false,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        };
      }),
    });
    return;
  }

  clearBrowserTimers();
  if (!reminders.length || typeof window === 'undefined' || !('Notification' in window)) return;

  let permission = Notification.permission;
  if (permission === 'default' && requestPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    throw new Error('Allow browser notifications to enable Japa reminders. Web reminders run while this app is open.');
  }
  reminders.forEach((reminder) =>
    scheduleBrowserReminder(reminder.id, reminder.title, reminder.body, reminder.time)
  );
}
