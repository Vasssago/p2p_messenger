import { invoke } from "@tauri-apps/api/core";

type LogLevel = "info" | "warn" | "error";

function isTauriRuntime(): boolean {
  return "__TAURI_INTERNALS__" in window;
}

export async function writeAppLog(level: LogLevel, message: string): Promise<void> {
  if (!isTauriRuntime()) {
    if (level === "error") {
      console.error(message);
      return;
    }

    if (level === "warn") {
      console.warn(message);
      return;
    }

    console.log(message);
    return;
  }

  await invoke("write_log", { level, message });
}

export async function readDebugMode(): Promise<boolean> {
  if (!isTauriRuntime()) {
    return false;
  }

  return invoke<boolean>("get_debug_mode");
}

export async function readLogPath(): Promise<string | null> {
  if (!isTauriRuntime()) {
    return null;
  }

  return invoke<string>("get_log_file_path");
}
