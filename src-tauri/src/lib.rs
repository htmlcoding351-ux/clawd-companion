//! Platform Layer Windows: jendela transparan, tray, pembacaan posisi kursor, dan penyimpanan. Logika karakter ada di TypeScript.
mod store;
mod sys;

use std::{sync::atomic::{AtomicBool, Ordering::Relaxed}, thread, time::Duration};
use tauri::{menu::{Menu, MenuItem, PredefinedMenuItem}, tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent}, AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

#[cfg(windows)]
const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --autoplay-policy=no-user-gesture-required";

#[derive(Default)]
struct Flags { hidden: AtomicBool, ready: AtomicBool, detect: AtomicBool }
#[derive(serde::Serialize, Clone, Copy, PartialEq, Debug)]
struct Area { x: f64, y: f64, w: f64, h: f64 }
#[derive(serde::Serialize, Clone, PartialEq, Debug)]
struct Monitors { origin: [i32; 2], size: [u32; 2], areas: Vec<Area> }

/// (posisi, ukuran) monitor + (posisi, ukuran) area kerja → kotak desktop virtual dan area kerja relatif terhadapnya.
type Mon = ((i32, i32), (u32, u32), (i32, i32), (u32, u32));
fn layout(m: &[Mon]) -> Option<Monitors> {
    let x0 = m.iter().map(|q| q.0 .0).min()?; let y0 = m.iter().map(|q| q.0 .1).min()?;
    let x1 = m.iter().map(|q| q.0 .0 + q.1 .0 as i32).max()?; let y1 = m.iter().map(|q| q.0 .1 + q.1 .1 as i32).max()?;
    // tinggi dikurangi 1 px agar Windows tidak menganggap overlay sebagai aplikasi layar penuh
    Some(Monitors { origin: [x0, y0], size: [(x1 - x0) as u32, (y1 - y0 - 1).max(1) as u32], areas: m.iter().map(|q| Area { x: (q.2 .0 - x0) as f64, y: (q.2 .1 - y0) as f64, w: q.3 .0 as f64, h: q.3 .1 as f64 }).collect() })
}
fn monitors(app: &AppHandle) -> Option<Monitors> {
    let primary = app.primary_monitor().ok().flatten().map(|p| *p.position());
    let mut l = app.available_monitors().ok()?; l.sort_by_key(|m| Some(*m.position()) != primary);
    layout(&l.iter().map(|m| { let (p, s, w) = (m.position(), m.size(), m.work_area()); ((p.x, p.y), (s.width, s.height), (w.position.x, w.position.y), (w.size.width, w.size.height)) }).collect::<Vec<_>>())
}
fn fit(w: &WebviewWindow, m: &Monitors) {
    let (p, s) = (PhysicalPosition::new(m.origin[0], m.origin[1]), PhysicalSize::new(m.size[0], m.size[1]));
    if w.outer_position().ok() != Some(p) { let _ = w.set_position(p); }
    if w.inner_size().ok() != Some(s) { let _ = w.set_size(s); }
}

type Res<T> = Result<T, String>;
fn err(e: impl std::fmt::Display) -> String { e.to_string() }
#[tauri::command] fn load_doc(name: &str) -> Res<Option<String>> { store::load(&store::dir(), name).map_err(err) }
#[tauri::command] fn save_doc(name: &str, json: &str) -> Res<()> { store::save(&store::dir(), name, json).map_err(err) }
#[tauri::command] fn hook_status() -> Option<store::HookStatus> { store::read_hook(&store::dir()) }
#[tauri::command] fn exe_path() -> Res<String> { std::env::current_exe().map(|p| p.display().to_string()).map_err(err) }
#[tauri::command] fn get_monitors(app: AppHandle) -> Option<Monitors> { monitors(&app) }
#[tauri::command] fn set_passthrough(app: AppHandle, flags: State<Flags>, on: bool) -> Res<()> { if !flags.ready.load(Relaxed) { return Ok(()); } overlay(&app)?.set_ignore_cursor_events(on).map_err(err) }
#[tauri::command] fn set_on_top(app: AppHandle, on: bool) -> Res<()> { overlay(&app)?.set_always_on_top(on).map_err(err) }
#[tauri::command] fn set_visible(app: AppHandle, flags: State<Flags>, on: bool) -> Res<()> { flags.hidden.store(!on, Relaxed); let w = overlay(&app)?; if on { w.show() } else { w.hide() }.map_err(err) }
#[tauri::command] fn set_paused(app: AppHandle, on: bool) { if let Some(m) = app.try_state::<TrayItems>() { let _ = m.pause.set_text(if on { "Lanjutkan" } else { "Jeda" }); } }
#[tauri::command] fn ready(app: AppHandle, flags: State<Flags>) -> Res<()> { let w = overlay(&app)?; w.show().map_err(err)?; w.set_ignore_cursor_events(true).map_err(err)?; flags.ready.store(true, Relaxed); Ok(()) }
#[tauri::command] fn set_detect(flags: State<Flags>, on: bool) { flags.detect.store(on, Relaxed); }
#[tauri::command] fn quit(app: AppHandle) { app.exit(0); }
// async: membuat jendela dari perintah sinkron bisa macet di Windows
#[tauri::command] async fn open_panel(app: AppHandle) -> Res<()> { panel(&app).map_err(err) }

fn overlay(app: &AppHandle) -> Res<WebviewWindow> { app.get_webview_window("overlay").ok_or_else(|| "overlay belum siap".into()) }
fn panel(app: &AppHandle) -> tauri::Result<()> {
    if let Some(w) = app.get_webview_window("panel") { w.unminimize()?; w.show()?; return w.set_focus(); }
    let b = WebviewWindowBuilder::new(app, "panel", WebviewUrl::App("panel.html".into())).title("Clawd Companion").inner_size(1000.0, 720.0).min_inner_size(420.0, 480.0).center();
    #[cfg(windows)] let b = b.additional_browser_args(BROWSER_ARGS);
    b.build()?.set_focus()
}
struct TrayItems { pause: MenuItem<tauri::Wry> }
fn tray(app: &AppHandle) -> tauri::Result<()> {
    let i = |id: &str, t: &str| MenuItem::with_id(app, id, t, true, None::<&str>);
    let pause = i("pause", "Jeda")?;
    let menu = Menu::with_items(app, &[&i("panel", "Pengaturan")?, &PredefinedMenuItem::separator(app)?, &i("show", "Tampilkan")?, &i("hide", "Sembunyikan")?, &pause, &PredefinedMenuItem::separator(app)?, &i("focus", "Nyalakan/matikan Focus Mode")?, &i("clickthrough", "Nyalakan/matikan klik tembus")?, &PredefinedMenuItem::separator(app)?, &i("quit", "Keluar")?])?;
    app.manage(TrayItems { pause });
    let mut t = TrayIconBuilder::with_id("main").tooltip("Clawd Companion").menu(&menu).show_menu_on_left_click(false);
    if let Some(ic) = app.default_window_icon() { t = t.icon(ic.clone()); }
    t.on_menu_event(|app, e| match e.id().as_ref() {
        "panel" => { let _ = panel(app); }
        "quit" => { let _ = app.emit("clawd:tray", "quit"); let a = app.clone(); thread::spawn(move || { thread::sleep(Duration::from_millis(900)); a.exit(0); }); }
        id => { let _ = app.emit("clawd:tray", id); }
    })
    .on_tray_icon_event(|t, e| if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e { let _ = panel(t.app_handle()); })
    .build(app)?;
    Ok(())
}
/// Membaca posisi kursor (GetCursorPos lewat tao). Tidak pernah menulis posisi, dan berhenti saat overlay disembunyikan.
fn watch(app: AppHandle) {
    let (mut last, mut still, mut n, mut mons, mut full, mut claude) = ((f64::MIN, f64::MIN), 0u32, 0u32, monitors(&app), false, None);
    loop {
        let f = app.state::<Flags>();
        if f.hidden.load(Relaxed) || !f.ready.load(Relaxed) { thread::sleep(Duration::from_millis(300)); continue; }
        if let (Ok(p), Some(m)) = (app.cursor_position(), &mons) {
            let c = (p.x - m.origin[0] as f64, p.y - m.origin[1] as f64);
            if c != last { last = c; still = 0; let _ = app.emit_to("overlay", "clawd:cursor", c); }
            // karakter bisa berjalan ke bawah kursor yang diam, jadi posisi tetap dikabarkan sesekali
            else { still += 1; if still % 5 == 0 { let _ = app.emit_to("overlay", "clawd:cursor", c); } }
        }
        let ms = if still > 40 { 48 } else { 16 }; n += ms;
        if n >= 2000 {
            n = 0; let now = monitors(&app);
            if let (Some(m), Ok(w)) = (&now, overlay(&app)) { fit(&w, m); }
            if now != mons { mons = now; let _ = app.emit_to("overlay", "clawd:areas", ()); }
            let fs = sys::foreground_fullscreen(); if fs != full { full = fs; let _ = app.emit_to("overlay", "clawd:fullscreen", fs); }
            // nama program/judul jendela hanya diperiksa bila pengguna menyalakan "Kenali saat Claude dibuka"
            let c = if f.detect.load(Relaxed) { sys::claude_presence(claude) } else { None }; if c != claude { claude = c; let _ = app.emit_to("overlay", "clawd:claude", c); }
        }
        thread::sleep(Duration::from_millis(ms as u64));
    }
}

/// `--hook <status>`: dipanggil hook Claude Code. Tidak membuka jendela dan tidak membaca stdin.
fn hook_mode() -> Option<i32> {
    let a: Vec<String> = std::env::args().collect();
    (a.get(1).map(String::as_str) == Some("--hook")).then(|| i32::from(store::write_hook(&store::dir(), a.get(2).map_or("", String::as_str)).is_err()))
}
pub fn run() {
    if let Some(c) = hook_mode() { std::process::exit(c); }
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| { let _ = app.emit("clawd:tray", "show"); let _ = panel(app); }))
        .manage(Flags::default())
        .invoke_handler(tauri::generate_handler![load_doc, save_doc, hook_status, exe_path, get_monitors, set_passthrough, set_on_top, set_visible, set_paused, set_detect, ready, quit, open_panel])
        .setup(|app| {
            let h = app.handle().clone();
            let b = WebviewWindowBuilder::new(app, "overlay", WebviewUrl::App("overlay.html".into())).title("Clawd Companion Overlay").transparent(true).decorations(false).shadow(false).resizable(false).skip_taskbar(true).always_on_top(true).focused(false).focusable(false).visible(false);
            #[cfg(windows)] let b = b.additional_browser_args(BROWSER_ARGS);
            let w = b.build()?; 
            // di GTK jendela harus tampil dulu sebelum bisa ditembus klik (lihat `ready`)
            #[cfg(windows)] let _ = w.set_ignore_cursor_events(true);
            if let Some(m) = monitors(&h) { fit(&w, &m); }
            // desktop tanpa area tray tetap boleh jalan; pengaturan masih bisa dibuka lewat klik dua kali
            if let Err(e) = tray(&h) { eprintln!("tray tidak tersedia: {e}"); }
            thread::spawn(move || watch(h)); Ok(())
        })
        .build(tauri::generate_context!()).expect("gagal memulai Clawd Companion")
        .run(|_, e| if let tauri::RunEvent::ExitRequested { api, code, .. } = e { if code.is_none() { api.prevent_exit(); } });
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn satu_monitor_dengan_taskbar() { let l = layout(&[((0, 0), (1920, 1080), (0, 0), (1920, 1040))]).unwrap(); assert_eq!((l.origin, l.size), ([0, 0], [1920, 1079])); assert_eq!(l.areas[0], Area { x: 0.0, y: 0.0, w: 1920.0, h: 1040.0 }); }
    #[test] fn monitor_di_kiri_berkoordinat_negatif() { let l = layout(&[((0, 0), (1920, 1080), (0, 0), (1920, 1040)), ((-1280, 200), (1280, 1024), (-1280, 200), (1280, 984))]).unwrap(); assert_eq!((l.origin, l.size), ([-1280, 0], [3200, 1223])); assert_eq!(l.areas[1], Area { x: 0.0, y: 200.0, w: 1280.0, h: 984.0 }); assert_eq!(l.areas[0].x, 1280.0); }
    #[test] fn tanpa_monitor() { assert_eq!(layout(&[]), None); }
}
