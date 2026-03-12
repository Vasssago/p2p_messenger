export async function ensureNotificationPermission(): Promise<boolean> {
  if (typeof Notification === "undefined") {
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission === "denied") {
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === "granted";
}

function playSound(): void {
  const maybeAudioContext =
    (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      .AudioContext ??
    (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!maybeAudioContext) {
    return;
  }

  const context = new maybeAudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.value = 660;

  gain.gain.value = 0.05;
  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.start();
  oscillator.stop(context.currentTime + 0.12);
}

export async function notifyDesktop(
  title: string,
  body: string,
  soundEnabled: boolean
): Promise<void> {
  const canNotify = await ensureNotificationPermission();
  if (canNotify) {
    new Notification(title, { body });
  }

  if (soundEnabled) {
    playSound();
  }
}
