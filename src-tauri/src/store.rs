//! Persistence: dokumen JSON kecil di folder data aplikasi, ditulis atomik.
use std::{fs, io, path::{Path, PathBuf}, time::{SystemTime, UNIX_EPOCH}};

pub const DOCS: [&str; 3] = ["config", "runtime", "ai"];
pub const STATUSES: [&str; 10] = ["idle", "thinking", "reading", "coding", "debugging", "testing", "success", "error", "waiting", "finished"];
const MAX: usize = 4 * 1024 * 1024;

pub fn dir() -> PathBuf {
    dirs::data_dir().unwrap_or_else(std::env::temp_dir).join("app.clawdcompanion.desktop")
}
fn path(dir: &Path, name: &str) -> io::Result<PathBuf> {
    if DOCS.contains(&name) { Ok(dir.join(format!("{name}.json"))) } else { Err(io::Error::new(io::ErrorKind::InvalidInput, "dokumen tidak dikenal")) }
}
fn write_atomic(p: &Path, data: &str) -> io::Result<()> {
    if let Some(d) = p.parent() { fs::create_dir_all(d)?; }
    let tmp = p.with_extension(format!("tmp{}", std::process::id()));
    fs::write(&tmp, data)?;
    fs::rename(&tmp, p).inspect_err(|_| { let _ = fs::remove_file(&tmp); })
}
pub fn load(dir: &Path, name: &str) -> io::Result<Option<String>> {
    let p = path(dir, name)?;
    let s = match fs::read_to_string(&p) { Ok(s) => s, Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(None), Err(e) => return Err(e) };
    if serde_json::from_str::<serde_json::Value>(&s).is_ok() { return Ok(Some(s)); }
    // simpan salinan file rusak, lalu mulai dari bawaan
    let _ = fs::rename(&p, p.with_extension("rusak"));
    Ok(None)
}
pub fn save(dir: &Path, name: &str, json: &str) -> io::Result<()> {
    let p = path(dir, name)?;
    if json.len() > MAX || serde_json::from_str::<serde_json::Value>(json).is_err() { return Err(io::Error::new(io::ErrorKind::InvalidData, "JSON tidak valid")); }
    write_atomic(&p, json)
}

#[derive(serde::Serialize, serde::Deserialize, Debug, PartialEq)]
pub struct HookStatus { pub status: String, pub ts: u64 }
/// Dipanggil oleh `clawd-companion --hook <status>`. Hanya nama status dari daftar yang disimpan.
pub fn write_hook(dir: &Path, status: &str) -> io::Result<()> {
    if !STATUSES.contains(&status) { return Err(io::Error::new(io::ErrorKind::InvalidInput, "status tidak dikenal")); }
    let ts = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64);
    write_atomic(&dir.join("claude-status.json"), &serde_json::to_string(&HookStatus { status: status.into(), ts })?)
}
pub fn read_hook(dir: &Path) -> Option<HookStatus> {
    let h: HookStatus = serde_json::from_str(&fs::read_to_string(dir.join("claude-status.json")).ok()?).ok()?;
    STATUSES.contains(&h.status.as_str()).then_some(h)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn tmp(n: &str) -> PathBuf { let d = std::env::temp_dir().join(format!("clawd-test-{}-{n}", std::process::id())); let _ = fs::remove_dir_all(&d); d }
    #[test] fn simpan_dan_baca() { let d = tmp("a"); assert_eq!(load(&d, "config").unwrap(), None); save(&d, "config", r#"{"v":1}"#).unwrap(); save(&d, "config", r#"{"v":2}"#).unwrap(); assert_eq!(load(&d, "config").unwrap().unwrap(), r#"{"v":2}"#); assert_eq!(fs::read_dir(&d).unwrap().count(), 1); fs::remove_dir_all(d).unwrap(); }
    #[test] fn tolak_nama_dan_json_asing() { let d = tmp("b"); assert!(save(&d, "../x", "{}").is_err()); assert!(load(&d, "C:\\x").is_err()); assert!(save(&d, "config", "{oops").is_err()); }
    #[test] fn file_rusak_disisihkan() { let d = tmp("c"); fs::create_dir_all(&d).unwrap(); fs::write(d.join("config.json"), "{oops").unwrap(); assert_eq!(load(&d, "config").unwrap(), None); assert!(d.join("config.rusak").exists()); fs::remove_dir_all(d).unwrap(); }
    #[test] fn hook_hanya_status_dikenal() { let d = tmp("d"); assert!(write_hook(&d, "rm -rf").is_err()); assert!(read_hook(&d).is_none()); write_hook(&d, "testing").unwrap(); assert_eq!(read_hook(&d).unwrap().status, "testing"); fs::remove_dir_all(d).unwrap(); }
}
