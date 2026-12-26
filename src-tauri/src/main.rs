// tanpa jendela konsol pada build rilis
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
fn main() { clawd_companion::run() }
