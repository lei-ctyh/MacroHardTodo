mod crypto;
mod graph;
mod secret;
mod storage;
mod sync;

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

static IS_ZH: AtomicBool = AtomicBool::new(false);

pub(crate) fn is_zh() -> bool {
    IS_ZH.load(Ordering::Relaxed)
}

pub(crate) fn msg(zh: &'static str, en: &'static str) -> &'static str {
    if is_zh() {
        zh
    } else {
        en
    }
}

#[cfg(target_os = "windows")]
fn detect_windows_locale() -> Option<String> {
    const MUI_LANGUAGE_NAME: u32 = 0x8;

    #[link(name = "kernel32")]
    extern "system" {
        fn GetUserPreferredUILanguages(
            dw_flags: u32,
            pul_num_languages: *mut u32,
            pwsz_languages_buffer: *mut u16,
            pcch_languages_buffer: *mut u32,
        ) -> i32;
        fn GetUserDefaultLocaleName(lp_locale_name: *mut u16, cch_locale_name: i32) -> i32;
    }

    unsafe {
        let mut num_langs: u32 = 0;
        let mut buf_len: u32 = 0;
        if GetUserPreferredUILanguages(
            MUI_LANGUAGE_NAME,
            &mut num_langs,
            std::ptr::null_mut(),
            &mut buf_len,
        ) != 0
            && buf_len > 1
        {
            let mut buf = vec![0u16; buf_len as usize];
            if GetUserPreferredUILanguages(
                MUI_LANGUAGE_NAME,
                &mut num_langs,
                buf.as_mut_ptr(),
                &mut buf_len,
            ) != 0
            {
                let first_len = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
                let tag = String::from_utf16_lossy(&buf[..first_len]).trim().to_string();
                if !tag.is_empty() {
                    return Some(tag);
                }
            }
        }

        let mut buf = [0u16; 85];
        let written = GetUserDefaultLocaleName(buf.as_mut_ptr(), buf.len() as i32);
        if written > 1 {
            let len = (written as usize - 1).min(buf.len());
            let tag = String::from_utf16_lossy(&buf[..len]).trim().to_string();
            if !tag.is_empty() {
                return Some(tag);
            }
        }
    }
    None
}

fn detect_os_locale() -> Option<String> {
    for key in ["LC_ALL", "LC_MESSAGES", "LANG", "LANGUAGE"] {
        if let Ok(raw) = std::env::var(key) {
            let trimmed = raw.trim();
            if trimmed.is_empty() {
                continue;
            }
            let first = trimmed.split(':').next().unwrap_or(trimmed).trim();
            if first.is_empty() {
                continue;
            }
            let base = first
                .split(['.', '@'])
                .next()
                .unwrap_or(first)
                .trim();
            if base.eq_ignore_ascii_case("c") || base.eq_ignore_ascii_case("posix") {
                return Some("en".to_string());
            }
            return Some(base.replace('_', "-"));
        }
    }
    #[cfg(target_os = "windows")]
    if let Some(win_loc) = detect_windows_locale() {
        return Some(win_loc);
    }
    None
}

struct TrayMenuItems {
    open: MenuItem<tauri::Wry>,
    quick: MenuItem<tauri::Wry>,
    quit: MenuItem<tauri::Wry>,
}

fn tray_labels(zh: bool) -> (&'static str, &'static str, &'static str) {
    if zh {
        ("打开主界面", "快速添加", "退出")
    } else {
        ("Open MacroHard Todo", "Quick Add", "Quit")
    }
}

#[tauri::command]
fn get_system_locale() -> Option<String> {
    detect_os_locale()
}

#[tauri::command]
fn set_tray_language(app: tauri::AppHandle, locale: String) -> Result<(), String> {
    let zh = locale.to_ascii_lowercase().starts_with("zh");
    IS_ZH.store(zh, Ordering::Relaxed);
    if let Some(items) = app.try_state::<TrayMenuItems>() {
        let (open_lbl, quick_lbl, quit_lbl) = tray_labels(zh);
        let _ = items.open.set_text(open_lbl);
        let _ = items.quick.set_text(quick_lbl);
        let _ = items.quit.set_text(quit_lbl);
    }
    Ok(())
}

#[cfg(windows)]
#[link(name = "dwmapi")]
extern "system" {
    fn DwmSetWindowAttribute(
        hwnd: isize,
        attr: u32,
        pv: *const std::ffi::c_void,
        cb: u32,
    ) -> i32;
}

/// 让 Windows 11 原生标题栏使用与侧栏一致的颜色。
/// COLORREF 的字节序是 0x00BBGGRR。
#[cfg(windows)]
fn apply_caption_theme(window: &tauri::WebviewWindow, dark: bool) {
    const DWMWA_CAPTION_COLOR: u32 = 35;
    const DWMWA_TEXT_COLOR: u32 = 36;
    let (caption, text): (u32, u32) = if dark {
        (0x0023_2425, 0x00F3_F2F1) // #252423 / #F3F2F1
    } else {
        (0x00F3_F3F3, 0x0020_2020) // #F3F3F3 / #202020
    };
    if let Ok(hwnd) = window.hwnd() {
        unsafe {
            let _ = DwmSetWindowAttribute(
                hwnd.0 as isize,
                DWMWA_CAPTION_COLOR,
                &caption as *const u32 as *const std::ffi::c_void,
                4,
            );
            let _ = DwmSetWindowAttribute(
                hwnd.0 as isize,
                DWMWA_TEXT_COLOR,
                &text as *const u32 as *const std::ffi::c_void,
                4,
            );
        }
    }
}

#[tauri::command]
fn set_titlebar_theme(window: tauri::WebviewWindow, dark: bool) {
    #[cfg(windows)]
    apply_caption_theme(&window, dark);
    #[cfg(not(windows))]
    {
        let _ = (window, dark);
    }
}

fn show_main(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main(app);
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let init_zh = detect_os_locale()
                .map(|l| l.to_ascii_lowercase().starts_with("zh"))
                .unwrap_or(false);
            IS_ZH.store(init_zh, Ordering::Relaxed);
            let (open_lbl, quick_lbl, quit_lbl) = tray_labels(init_zh);
            let open = MenuItem::with_id(app, "open", open_lbl, true, None::<&str>)?;
            let quick = MenuItem::with_id(app, "quick", quick_lbl, true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", quit_lbl, true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quick, &quit])?;
            app.manage(TrayMenuItems { open, quick, quit });
            let icon = app.default_window_icon().cloned().ok_or_else(|| {
                std::io::Error::new(
                    std::io::ErrorKind::NotFound,
                    msg("缺少窗口图标", "Missing window icon"),
                )
            })?;
            let tray = TrayIconBuilder::with_id("main-tray")
                .icon(icon)
                .tooltip("MacroHard Todo")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "quick" => {
                        show_main(app);
                        let _ = app.emit("global-quick-add", ());
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;
            app.manage(tray);

            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyT);
            app.global_shortcut()
                .on_shortcut(shortcut, |app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        show_main(app);
                        let _ = app.emit("global-quick-add", ());
                    }
                })?;

            #[cfg(windows)]
            if let Some(window) = app.get_webview_window("main") {
                apply_caption_theme(&window, false);
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            set_titlebar_theme,
            get_system_locale,
            set_tray_language,
            storage::load_db,
            storage::save_db,
            storage::data_dir_path,
            storage::export_data,
            storage::import_data,
            storage::attachment_add,
            storage::attachment_save,
            storage::attachment_read,
            storage::attachment_exists,
            storage::attachment_delete,
            storage::attachment_reveal,
            secret::secret_set,
            secret::secret_get,
            secret::secret_delete,
            crypto::crypto_encrypt,
            crypto::crypto_decrypt,
            sync::webdav_test,
            sync::webdav_download,
            sync::webdav_upload,
            sync::webdav_mkcol,
            sync::webdav_upload_binary,
            sync::webdav_download_binary,
            graph::graph_device_start,
            graph::graph_poll_token,
            graph::graph_refresh,
            graph::graph_list_lists,
            graph::graph_list_tasks,
        ])
        .run(tauri::generate_context!())
        .expect("error while running MacroHard Todo");
}
