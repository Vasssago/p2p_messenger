use std::{
    fs::{self, OpenOptions},
    io::Write,
    path::PathBuf,
};

use chrono::Utc;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager,
};

fn app_root_dir() -> Result<PathBuf, String> {
    let executable = std::env::current_exe().map_err(|error| error.to_string())?;
    executable
        .parent()
        .map(PathBuf::from)
        .ok_or_else(|| "Cannot resolve executable directory".to_string())
}

fn log_file_path() -> Result<PathBuf, String> {
    let mut path = app_root_dir()?;
    path.push("p2p-messenger.log");
    Ok(path)
}

#[tauri::command]
fn write_log(level: String, message: String) -> Result<(), String> {
    let path = log_file_path()?;

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }

    let mut file = OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)
        .map_err(|error| error.to_string())?;

    writeln!(
        file,
        "[{}] [{}] {}",
        Utc::now().to_rfc3339(),
        level.to_uppercase(),
        message
    )
    .map_err(|error| error.to_string())
}

#[tauri::command]
fn get_debug_mode() -> bool {
    cfg!(debug_assertions)
        || std::env::var("P2P_DEBUG")
            .map(|value| value.eq_ignore_ascii_case("true") || value == "1")
            .unwrap_or(false)
}

#[tauri::command]
fn get_log_file_path() -> Result<String, String> {
    log_file_path().map(|path| path.to_string_lossy().to_string())
}

#[tauri::command]
fn clear_log_file() -> Result<(), String> {
    let path = log_file_path()?;
    fs::write(path, "").map_err(|error| error.to_string())
}

fn setup_tray(app: &mut tauri::App) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Open", true, None::<&str>)?;
    let hide = MenuItem::with_id(app, "hide", "Hide", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &hide, &quit])?;

    TrayIconBuilder::new()
        .menu(&menu)
        .on_menu_event(|app_handle, event| {
            if let Some(window) = app_handle.get_webview_window("main") {
                match event.id().as_ref() {
                    "show" => {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                    "hide" => {
                        let _ = window.hide();
                    }
                    "quit" => {
                        std::process::exit(0);
                    }
                    _ => {}
                }
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                if let Some(window) = tray.app_handle().get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_log::Builder::default().build());

    // Updater is enabled only outside debug mode so local `tauri dev` does not
    // require release signing keys.
    let builder = if cfg!(debug_assertions) {
        builder
    } else {
        builder.plugin(tauri_plugin_updater::Builder::new().build())
    };

    builder
        .setup(|app| {
            setup_tray(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            write_log,
            get_debug_mode,
            get_log_file_path,
            clear_log_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
