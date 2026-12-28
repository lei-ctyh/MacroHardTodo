use std::{ffi::OsStr, fs, io::ErrorKind, path::PathBuf};
use tauri::{AppHandle, Manager};

pub const FLAG: &str = "--autostart";

// Keep this preference local to the machine, independent of synced task data.
fn marker(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_local_data_dir()
        .map(|dir| dir.join("background-start"))
        .map_err(|err| err.to_string())
}

#[tauri::command]
pub fn get_background_start(app: AppHandle) -> Result<bool, String> {
    marker(&app)?.try_exists().map_err(|err| err.to_string())
}

#[tauri::command]
pub fn set_background_start(app: AppHandle, enabled: bool) -> Result<(), String> {
    let path = marker(&app)?;
    if enabled {
        fs::create_dir_all(path.parent().unwrap())
            .and_then(|_| fs::write(path, []))
            .map_err(|err| err.to_string())
    } else {
        match fs::remove_file(path) {
            Ok(()) => Ok(()),
            Err(err) if err.kind() == ErrorKind::NotFound => Ok(()),
            Err(err) => Err(err.to_string()),
        }
    }
}

fn should_hide(
    args: impl IntoIterator<Item = impl AsRef<OsStr>>,
    tray_ready: bool,
    enabled: bool,
) -> bool {
    enabled && tray_ready && args.into_iter().any(|arg| arg.as_ref() == FLAG)
}

pub fn background_launch(
    app: &AppHandle,
    args: impl IntoIterator<Item = impl AsRef<OsStr>>,
) -> bool {
    let enabled = get_background_start(app.clone()).unwrap_or_else(|err| {
        super::log_startup_issue(Some(app), &format!("Cannot read background startup: {err}"));
        false
    });
    should_hide(args, app.tray_by_id("main-tray").is_some(), enabled)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn background_start_requires_login_flag_opt_in_and_tray() {
        assert!(should_hide(["app", FLAG], true, true));
        assert!(!should_hide(["app"], true, true));
        assert!(!should_hide(["app", FLAG], true, false));
        assert!(!should_hide(["app", FLAG], false, true));
    }
}
