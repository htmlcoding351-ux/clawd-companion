//! Bagian khusus sistem: apakah jendela depan sedang layar penuh (hanya ukuran jendela), dan, bila pengguna menyalakannya, apakah jendela itu Claude.

const BROWSERS: [&str; 9] = ["chrome", "msedge", "firefox", "brave", "opera", "vivaldi", "arc", "zen", "chromium"];
/// Mengenali Claude dari nama program dan judul jendela. `title` hanya dipanggil untuk browser; hasilnya tidak disimpan.
pub fn classify(exe: &str, title: impl FnOnce() -> String) -> Option<&'static str> {
    let exe = exe.rsplit(['\\', '/']).next().unwrap_or("").to_lowercase(); let exe = exe.strip_suffix(".exe").unwrap_or(&exe);
    if exe == "claude" { return Some("desktop"); }
    if !BROWSERS.contains(&exe) { return None; }
    // "Judul obrolan - Claude - Google Chrome"; Edge menambah nama profil sebelum nama browser
    let t = title().replace(['–', '—'], "-"); let mut p: Vec<&str> = t.split(" - ").map(str::trim).collect();
    if let Some(i) = p.iter().rposition(|s| { let s = s.to_lowercase(); ["chrome", "edge", "firefox", "brave", "opera", "vivaldi", "arc", "zen", "chromium"].iter().any(|b| s.split(|c: char| !c.is_alphanumeric()).any(|w| w == *b)) }) { if i > 0 { p.truncate(i); } }
    let hit = |s: Option<&&str>| s.is_some_and(|s| *s == "Claude" || s.strip_prefix("Claude and ").is_some_and(|r| r.starts_with(|c: char| c.is_ascii_digit())));
    (hit(p.last()) || (exe == "msedge" && p.len() > 1 && hit(p.get(p.len() - 2)))).then_some("web")
}
/// Claude di jendela depan; jendela milik aplikasi ini sendiri tidak mengubah hasil sebelumnya.
#[cfg(windows)]
pub fn claude_presence(prev: Option<&'static str>) -> Option<&'static str> {
    use windows_sys::Win32::{Foundation::CloseHandle, System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION}, UI::WindowsAndMessaging::*};
    // SAFETY: panggilan baca Win32 dengan buffer lokal beserta panjangnya; handle ditutup.
    unsafe {
        let h = GetForegroundWindow(); if h.is_null() { return prev; }
        let mut pid = 0; GetWindowThreadProcessId(h, &mut pid); if pid == std::process::id() { return prev; }
        let p = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid); if p.is_null() { return None; }
        let mut b = [0u16; 1024]; let mut n = b.len() as u32; let ok = QueryFullProcessImageNameW(p, 0, b.as_mut_ptr(), &mut n); CloseHandle(p);
        if ok == 0 { return None; }
        classify(&String::from_utf16_lossy(&b[..n as usize]), || { let mut t = [0u16; 512]; let n = GetWindowTextW(h, t.as_mut_ptr(), 512).max(0) as usize; String::from_utf16_lossy(&t[..n]) })
    }
}
#[cfg(not(windows))]
pub fn claude_presence(_: Option<&'static str>) -> Option<&'static str> { None }
#[cfg(windows)]
pub fn foreground_fullscreen() -> bool {
    use windows_sys::Win32::{Foundation::RECT, Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST}, UI::WindowsAndMessaging::*};
    // SAFETY: panggilan baca Win32 dengan penunjuk ke variabel lokal yang valid.
    unsafe {
        let h = GetForegroundWindow();
        if h.is_null() { return false; }
        let mut pid = 0; GetWindowThreadProcessId(h, &mut pid);
        if pid == std::process::id() { return false; }
        let mut cls = [0u16; 64]; let n = GetClassNameW(h, cls.as_mut_ptr(), 64).max(0) as usize; let cls = String::from_utf16_lossy(&cls[..n]);
        if matches!(cls.as_str(), "Progman" | "WorkerW" | "Shell_TrayWnd") { return false; }
        // jendela maksimal biasa (masih punya judul) bukan layar penuh, walau taskbar disembunyikan otomatis
        if IsZoomed(h) != 0 && (GetWindowLongW(h, GWL_STYLE) as u32 & WS_CAPTION) == WS_CAPTION { return false; }
        let mut r: RECT = std::mem::zeroed(); let mut m: MONITORINFO = std::mem::zeroed(); m.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
        if GetWindowRect(h, &mut r) == 0 || GetMonitorInfoW(MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST), &mut m) == 0 { return false; }
        let q = m.rcMonitor; r.left <= q.left && r.top <= q.top && r.right >= q.right && r.bottom >= q.bottom
    }
}
#[cfg(not(windows))]
pub fn foreground_fullscreen() -> bool { false }

#[cfg(test)]
mod tests {
    use super::classify;
    fn t(exe: &str, title: &str) -> Option<&'static str> { classify(exe, || title.into()) }
    #[test] fn claude_desktop_tanpa_membaca_judul() { assert_eq!(classify(r"C:\Users\a\AppData\Local\AnthropicClaude\Claude.exe", || panic!("judul tidak boleh dibaca")), Some("desktop")); assert_eq!(classify(r"C:\Windows\notepad.exe", || panic!("judul tidak boleh dibaca")), None); }
    #[test] fn claude_di_browser() {
        for (e, s) in [("chrome.exe", "Claude - Google Chrome"), ("chrome.exe", "Resep chrome bug - Claude - Google Chrome"), ("msedge.exe", "Halo - Claude - Personal - Microsoft\u{200b} Edge"), ("msedge.exe", "Claude and 3 more pages - Work - Microsoft\u{200b} Edge"), ("firefox.exe", "Halo - Claude \u{2014} Mozilla Firefox"), ("brave.exe", "Claude - Brave"), ("chrome.exe", "Claude")] { assert_eq!(t(e, s), Some("web"), "{s}"); }
    }
    #[test] fn halaman_lain_bukan_claude() {
        for (e, s) in [("chrome.exe", "Claude Monet - Wikipedia - Google Chrome"), ("chrome.exe", "Claude - Wikipedia - Google Chrome"), ("chrome.exe", "apa itu Claude - Penelusuran Google - Google Chrome"), ("msedge.exe", "Berita - Personal - Microsoft Edge"), ("chrome.exe", ""), ("WindowsTerminal.exe", "Claude")] { assert_eq!(t(e, s), None, "{s}"); }
    }
}
