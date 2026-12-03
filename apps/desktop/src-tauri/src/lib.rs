mod crypto;
mod graph;
mod secret;
mod storage;
mod sync;

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Once, OnceLock};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

static IS_ZH: AtomicBool = AtomicBool::new(false);
static STARTUP_LOG_DIR: OnceLock<PathBuf> = OnceLock::new();
static PANIC_HOOK_INIT: Once = Once::new();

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
fn glyph_5x7(ch: char) -> [u8; 7] {
    match ch {
        '0' => [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
        '1' => [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
        '2' => [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
        '3' => [0b01110, 0b10001, 0b00001, 0b00110, 0b00001, 0b10001, 0b01110],
        '4' => [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
        '5' => [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
        '6' => [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
        '7' => [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
        '8' => [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
        '9' => [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
        '+' => [0b00000, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0b00000],
        _ => [0; 7],
    }
}

/// 任务栏叠加图标在 Windows 上以 16 逻辑像素绘制；按 DPI 缩放渲染成物理像素，
/// 避免系统把 32x32 强行缩放导致边缘发虚。
#[cfg(windows)]
fn badge_overlay_size(scale_factor: f64) -> u32 {
    (16.0 * scale_factor).round().clamp(16.0, 64.0) as u32
}

/// 读取系统自带的 Segoe UI 字体用于角标数字，避免点阵字形在高 DPI 下发糊。
#[cfg(windows)]
fn badge_font() -> Option<&'static fontdue::Font> {
    use std::sync::OnceLock;
    static FONT: OnceLock<Option<fontdue::Font>> = OnceLock::new();
    FONT.get_or_init(|| {
        let windir = std::env::var("WINDIR").unwrap_or_else(|_| "C:\\Windows".to_string());
        for file in ["seguisb.ttf", "segoeuib.ttf", "segoeui.ttf"] {
            let path = format!("{windir}\\Fonts\\{file}");
            if let Ok(bytes) = std::fs::read(&path) {
                if let Ok(font) = fontdue::Font::from_bytes(bytes, fontdue::FontSettings::default())
                {
                    return Some(font);
                }
            }
        }
        None
    })
    .as_ref()
}

/// 使用系统字体将角标数字抗锯齿地合成到红色圆上。
#[cfg(windows)]
fn draw_badge_text(rgba: &mut [u8], size: u32, label: &str, font: &fontdue::Font) {
    let chars: Vec<char> = label.chars().collect();
    if chars.is_empty() {
        return;
    }
    let max_w = size as f32 * 0.72;
    let max_h = size as f32 * 0.52;

    let measure = |px: f32| -> (f32, f32, i32, i32) {
        let mut width = 0f32;
        let mut top = 0i32;
        let mut bottom = 0i32;
        for ch in &chars {
            let metrics = font.metrics(*ch, px);
            width += metrics.advance_width;
            top = top.max(metrics.ymin + metrics.height as i32);
            bottom = bottom.min(metrics.ymin);
        }
        (width, (top - bottom) as f32, top, bottom)
    };

    let mut px = (size as f32 * 0.62).max(7.0);
    let (mut width, mut height, _, _) = measure(px);
    if width > max_w && width > 0.0 {
        px *= max_w / width;
        let (w2, h2, _, _) = measure(px);
        width = w2;
        height = h2;
    }
    if height > max_h && height > 0.0 {
        px *= max_h / height;
        let (w3, h3, _, _) = measure(px);
        width = w3;
        height = h3;
    }
    if width <= 0.0 || height <= 0.0 {
        return;
    }

    let (_, _, top, bottom) = measure(px);
    let baseline = size as f32 / 2.0 + (top + bottom) as f32 / 2.0;
    let mut pen_x = (size as f32 - width) / 2.0;

    for ch in &chars {
        let (metrics, bitmap) = font.rasterize(*ch, px);
        let gx = pen_x + metrics.xmin as f32;
        let gy = baseline - metrics.ymin as f32 - metrics.height as f32;
        for row in 0..metrics.height {
            for col in 0..metrics.width {
                let coverage = bitmap[row * metrics.width + col];
                if coverage == 0 {
                    continue;
                }
                let x = gx.round() as i32 + col as i32;
                let y = gy.round() as i32 + row as i32;
                if x < 0 || y < 0 || x >= size as i32 || y >= size as i32 {
                    continue;
                }
                let idx = ((y as u32 * size + x as u32) * 4) as usize;
                if rgba[idx + 3] == 0 {
                    continue;
                }
                let alpha = coverage as f32 / 255.0;
                for channel in 0..3 {
                    rgba[idx + channel] =
                        (rgba[idx + channel] as f32 * (1.0 - alpha) + 255.0 * alpha).round() as u8;
                }
            }
        }
        pen_x += metrics.advance_width;
    }
}

/// 绘制 Windows 任务栏红色圆形数字叠加角标（1-99 / 99+）。
///
/// 圆形以 4x 超采样降采样得到平滑边缘；数字优先用系统 Segoe UI 抗锯齿渲染，
/// 系统字体不可用时退回 5x7 点阵（同样超采样）。
#[cfg(windows)]
fn render_badge_overlay(count: u32, size: u32) -> tauri::image::Image<'static> {
    const SS: u32 = 4;
    let hi = size * SS;
    let hi_usize = hi as usize;

    let center = hi as f32 / 2.0;
    let radius = hi as f32 * 0.47;
    let radius_sq = radius * radius;

    // 圆形的超采样覆盖掩码
    let mut circle = vec![0f32; hi_usize * hi_usize];
    for y in 0..hi {
        for x in 0..hi {
            let dx = x as f32 + 0.5 - center;
            let dy = y as f32 + 0.5 - center;
            if dx * dx + dy * dy <= radius_sq {
                circle[(y * hi + x) as usize] = 1.0;
            }
        }
    }

    let label = if count > 99 {
        "99+".to_string()
    } else {
        count.to_string()
    };

    // 字体不可用时才需要准备点阵文字掩码
    let font = badge_font();
    let mut text = if font.is_some() {
        Vec::new()
    } else {
        vec![0f32; hi_usize * hi_usize]
    };
    if font.is_none() {
        let chars: Vec<char> = label.chars().collect();
        let n = chars.len() as f32;
        const GLYPH_UNITS_W: f32 = 5.0;
        const GAP_UNITS: f32 = 1.2;
        let total_units = n * GLYPH_UNITS_W + (n - 1.0).max(0.0) * GAP_UNITS;
        let max_w = hi as f32 * 0.72;
        let max_h = hi as f32 * 0.48;
        let glyph_scale = (max_w / total_units).min(max_h / 7.0);

        let glyph_w = GLYPH_UNITS_W * glyph_scale;
        let glyph_h = 7.0 * glyph_scale;
        let gap = GAP_UNITS * glyph_scale;
        let total_w = n * glyph_w + (n - 1.0).max(0.0) * gap;
        let start_x = (hi as f32 - total_w) / 2.0;
        let start_y = (hi as f32 - glyph_h) / 2.0;

        for (ci, ch) in chars.iter().enumerate() {
            let rows = glyph_5x7(*ch);
            let ox = start_x + ci as f32 * (glyph_w + gap);
            for (ry, bits) in rows.iter().enumerate() {
                for rx in 0..5usize {
                    if (bits >> (4 - rx)) & 1 == 0 {
                        continue;
                    }
                    let rx0 = ox + rx as f32 * glyph_scale;
                    let ry0 = start_y + ry as f32 * glyph_scale;
                    let rx1 = rx0 + glyph_scale;
                    let ry1 = ry0 + glyph_scale;
                    let px_start = rx0.floor().max(0.0) as u32;
                    let px_end = rx1.ceil().min(hi as f32) as u32;
                    let py_start = ry0.floor().max(0.0) as u32;
                    let py_end = ry1.ceil().min(hi as f32) as u32;
                    for py in py_start..py_end {
                        for px in px_start..px_end {
                            let cx = px as f32 + 0.5;
                            let cy = py as f32 + 0.5;
                            if cx >= rx0 && cx <= rx1 && cy >= ry0 && cy <= ry1 {
                                text[(py * hi + px) as usize] = 1.0;
                            }
                        }
                    }
                }
            }
        }
    }

    let mut rgba = vec![0u8; size as usize * size as usize * 4];
    let samples = (SS * SS) as f32;
    for oy in 0..size {
        for ox in 0..size {
            let mut circle_cov = 0f32;
            let mut text_cov = 0f32;
            for sy in 0..SS {
                for sx in 0..SS {
                    let idx = ((oy * SS + sy) * hi + (ox * SS + sx)) as usize;
                    circle_cov += circle[idx];
                    if !text.is_empty() {
                        text_cov += text[idx];
                    }
                }
            }
            circle_cov /= samples;
            text_cov /= samples;
            if circle_cov <= 0.0 {
                continue;
            }
            // 文字只在圆内合成
            let white = (text_cov * circle_cov).clamp(0.0, 1.0);
            let idx = ((oy * size + ox) * 4) as usize;
            // Fluent red #D13438 与白色按文字覆盖混合
            rgba[idx] = (0xD1 as f32 * (1.0 - white) + 255.0 * white).round() as u8;
            rgba[idx + 1] = (0x34 as f32 * (1.0 - white) + 255.0 * white).round() as u8;
            rgba[idx + 2] = (0x38 as f32 * (1.0 - white) + 255.0 * white).round() as u8;
            rgba[idx + 3] = (circle_cov * 255.0).round() as u8;
        }
    }

    if let Some(font) = font {
        draw_badge_text(&mut rgba, size, &label, font);
    }

    tauri::image::Image::new_owned(rgba, size, size)
}

#[tauri::command]
fn set_app_badge(app: tauri::AppHandle, count: u32) {
    if let Some(window) = app.get_webview_window("main") {
        #[cfg(windows)]
        {
            let scale = window.scale_factor().unwrap_or(1.0);
            let size = badge_overlay_size(scale);
            let icon = if count > 0 {
                Some(render_badge_overlay(count, size))
            } else {
                None
            };
            let _ = window.set_overlay_icon(icon);
        }
        #[cfg(not(windows))]
        {
            let _ = window.set_badge_count(if count > 0 { Some(count as i64) } else { None });
        }
    }
    if let Some(tray) = app.tray_by_id("main-tray") {
        let tip = if count > 0 {
            format!("MacroHard Todo ({count})")
        } else {
            "MacroHard Todo".to_string()
        };
        let _ = tray.set_tooltip(Some(tip));
    }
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

fn fallback_log_dir() -> PathBuf {
    #[cfg(target_os = "windows")]
    if let Some(dir) = std::env::var_os("APPDATA") {
        return PathBuf::from(dir).join("com.macrohardtodo.app");
    }
    #[cfg(target_os = "macos")]
    if let Some(home) = std::env::var_os("HOME") {
        return PathBuf::from(home)
            .join("Library")
            .join("Application Support")
            .join("com.macrohardtodo.app");
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        if let Some(xdg) = std::env::var_os("XDG_DATA_HOME") {
            return PathBuf::from(xdg).join("com.macrohardtodo.app");
        }
        if let Some(home) = std::env::var_os("HOME") {
            return PathBuf::from(home)
                .join(".local")
                .join("share")
                .join("com.macrohardtodo.app");
        }
    }
    std::env::temp_dir().join("com.macrohardtodo.app")
}

fn startup_log_path(app: Option<&tauri::AppHandle>) -> PathBuf {
    if let Some(handle) = app {
        if let Ok(dir) = handle.path().app_data_dir() {
            let _ = STARTUP_LOG_DIR.set(dir.clone());
            return dir.join("startup.log");
        }
    }
    if let Some(dir) = STARTUP_LOG_DIR.get() {
        return dir.join("startup.log");
    }
    fallback_log_dir().join("startup.log")
}

/// 将启动期非致命告警或崩溃信息追加写入应用数据目录下的 `startup.log`。
/// Release 版在 Windows 上关闭了控制台子系统，保留落盘日志便于排查现场问题。
fn log_startup_issue(app: Option<&tauri::AppHandle>, message: &str) {
    eprintln!("[MacroHard Todo] {message}");
    let path = startup_log_path(app);
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    const MAX_LOG_BYTES: u64 = 256 * 1024;
    let truncate = fs::metadata(&path)
        .map(|m| m.len() > MAX_LOG_BYTES)
        .unwrap_or(false);
    let mut opts = OpenOptions::new();
    opts.create(true).write(true);
    if truncate {
        opts.truncate(true);
    } else {
        opts.append(true);
    }
    if let Ok(mut file) = opts.open(&path) {
        let ts = chrono::Local::now().format("%Y-%m-%d %H:%M:%S");
        let _ = writeln!(file, "[{ts}] {message}");
    }
}

fn install_panic_hook() {
    PANIC_HOOK_INIT.call_once(|| {
        let prev = std::panic::take_hook();
        std::panic::set_hook(Box::new(move |info| {
            log_startup_issue(None, &format!("PANIC: {info}"));
            prev(info);
        }));
    });
}

fn setup_tray(app: &tauri::App, init_zh: bool) -> Result<(), Box<dyn std::error::Error>> {
    let (open_lbl, quick_lbl, quit_lbl) = tray_labels(init_zh);
    let open = MenuItem::with_id(app, "open", open_lbl, true, None::<&str>)?;
    let quick = MenuItem::with_id(app, "quick", quick_lbl, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", quit_lbl, true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quick, &quit])?;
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
    app.manage(TrayMenuItems { open, quick, quit });
    app.manage(tray);
    Ok(())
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
    install_panic_hook();

    if let Err(err) = tauri::Builder::default()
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
            if let Ok(dir) = app.path().app_data_dir() {
                let _ = STARTUP_LOG_DIR.set(dir);
            }

            let init_zh = detect_os_locale()
                .map(|l| l.to_ascii_lowercase().starts_with("zh"))
                .unwrap_or(false);
            IS_ZH.store(init_zh, Ordering::Relaxed);

            // 托盘与全局快捷键均属于增强能力，注册失败（如快捷键被 QQ 等软件占用）
            // 仅记录日志并降级，不能阻断主窗口启动。
            if let Err(err) = setup_tray(app, init_zh) {
                log_startup_issue(
                    Some(app.handle()),
                    &format!("Failed to initialize system tray: {err}"),
                );
            }

            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyT);
            if let Err(err) = app
                .global_shortcut()
                .on_shortcut(shortcut, |app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        show_main(app);
                        let _ = app.emit("global-quick-add", ());
                    }
                })
            {
                log_startup_issue(
                    Some(app.handle()),
                    &format!(
                        "Failed to register global shortcut Ctrl+Alt+T (may be occupied by another app): {err}"
                    ),
                );
            }

            #[cfg(windows)]
            if let Some(window) = app.get_webview_window("main") {
                apply_caption_theme(&window, false);
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // 仅在托盘可用时拦截关闭并隐藏到托盘，避免无托盘时窗口关闭后无法唤回。
                if window.app_handle().tray_by_id("main-tray").is_some() {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            set_titlebar_theme,
            get_system_locale,
            set_tray_language,
            set_app_badge,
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
    {
        log_startup_issue(None, &format!("Fatal runtime error: {err}"));
        panic!("error while running MacroHard Todo: {err}");
    }
}
