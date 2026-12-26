/** Konteks panel: konfigurasi, status terakhir dari engine, dan cara mengirim perintah. */
import type { Cmd, HostState } from '../app/protocol';
import type { CompanionCfg, Config } from '../core/persistence/config';
import type { AudioPlayer } from '../stage/audio';
export interface Ctx {
  cfg: Config; state: HostState | null; audio: AudioPlayer; view: string;
  /** simpan perubahan; rerender=true bila bentuk halaman ikut berubah */ edit(f: (c: Config) => void, rerender?: boolean): void;
  send(c: Cmd): void; go(view: string): void; rerender(): void; toast(t: string): void;
  /** dipanggil tiap status baru datang selama halaman aktif */ onState(f: (s: HostState) => void): void;
  who(): CompanionCfg; pick(id: string): void;
}
export type ViewFn = (x: Ctx) => (Node | string)[];
