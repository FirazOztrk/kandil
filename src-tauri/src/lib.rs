// Kandil is a static web app (../web); Tauri only provides the native window / Android activity.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Kandil");
}
