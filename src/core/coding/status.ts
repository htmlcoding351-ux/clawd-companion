/** Coding Integration: peta status → pertunjukan. Status datang dari kontrol manual atau hook resmi Claude Code. */
import type { Role } from '../persistence/config';
import type { State } from '../behavior/fsm';
export const CODING_STATUSES = ['idle', 'thinking', 'reading', 'coding', 'debugging', 'testing', 'success', 'error', 'waiting', 'finished'] as const;
export type CodingStatus = (typeof CODING_STATUSES)[number];
export const isStatus = (s: unknown): s is CodingStatus => CODING_STATUSES.includes(s as CodingStatus);
/** Di mana Claude sedang dibuka: aplikasi desktop, situs web, atau aplikasi Android. */
export type Presence = 'desktop' | 'web' | 'app' | null;
export const PRESENCE_LABEL = { desktop: 'Claude Desktop', web: 'Claude di browser', app: 'aplikasi Claude' } as const;
export const toPresence = (v: unknown): Presence => (v === 'desktop' || v === 'web' || v === 'app' ? v : null);
export const PRESENCE_SAY = ['Wah, buka Claude!', 'Mau ngobrol sama Claude, ya?', 'Claude sudah siap. Aku temani!', 'Oke, aku tenang dulu.'];
interface Show { label: string; state: State; anims: [string, string][]; ttl: number; say: string[] }
/** ttl: detik sebelum kembali ke idle bila tidak ada status baru. */
export const SHOWS: Record<CodingStatus, Show> = {
  idle: { label: 'Idle', state: 'IDLE', anims: [], ttl: 0, say: [] },
  thinking: { label: 'Thinking', state: 'THINKING', anims: [['ai_think', 'aithinking'], ['scratch', 'thinking'], ['ai_think', 'thinking'], ['lookaround', 'daydream']], ttl: 600, say: ['Hmm...', 'Sebentar, mikir.', 'Kalau begini, berarti...'] },
  reading: { label: 'Reading', state: 'READING', anims: [['read_code', 'reviewing'], ['docs', 'analyzing'], ['review', 'reviewing']], ttl: 600, say: ['Baca dulu, ya.', 'Oh, begini alurnya.'] },
  coding: { label: 'Coding', state: 'CODING', anims: [['type_fast', 'hacker'], ['type_slow', 'focused'], ['type_fast', 'focused'], ['press_enter', 'cheerful']], ttl: 600, say: ['Tik tik tik...', 'Lagi ngebut!'] },
  debugging: { label: 'Debugging', state: 'DEBUGGING', anims: [['debug', 'debugging'], ['scratch', 'confused'], ['bug_found', 'bugfound'], ['bug_fix', 'focused']], ttl: 600, say: ['Ke sini kamu, bug!', 'Hmm, mencurigakan.'] },
  testing: { label: 'Testing', state: 'CODING', anims: [['test_run', 'testing'], ['compile_wait', 'loading'], ['terminal', 'focused']], ttl: 600, say: ['Semoga hijau...', 'Tes jalan!'] },
  success: { label: 'Success', state: 'CODING', anims: [['compile_ok', 'compileok'], ['sign_success', 'triumphant'], ['cheer', 'cheering']], ttl: 7, say: ['Berhasil!', 'Hijau semua!'] },
  error: { label: 'Error', state: 'DEBUGGING', anims: [['compile_fail', 'compilefail'], ['sign_error', 'syntaxerror'], ['facepalm', 'disappointed']], ttl: 9, say: ['Aduh, error.', 'Tenang, kita cek.'] },
  waiting: { label: 'Waiting', state: 'RESTING', anims: [['coffee_code', 'content'], ['wait_friend', 'waiting'], ['compile_wait', 'waiting']], ttl: 900, say: ['Menunggu kamu, nih.', 'Giliranmu!'] },
  finished: { label: 'Finished', state: 'CODING', anims: [['laptop_close', 'relieved'], ['trophy', 'triumphant'], ['stretch', 'relieved']], ttl: 8, say: ['Selesai!', 'Beres. Istirahat, yuk.'] },
};
/** Yang dikerjakan teman saat status aktif, sesuai peran masing-masing. */
export const ROLE_ACTS: Record<Role, [string, string][]> = {
  Programmer: [['type_fast', 'focused'], ['type_slow', 'hacker'], ['pseudocode', 'calculating']],
  Debugger: [['debug', 'debugging'], ['read_code', 'suspicious'], ['bug_fix', 'focused']],
  Reviewer: [['review', 'reviewing'], ['read_code', 'skeptical'], ['nod', 'understanding']],
  Designer: [['diagram', 'inspired'], ['draw', 'inspired'], ['paint', 'daydream']],
  Tester: [['test_run', 'testing'], ['compile_wait', 'loading'], ['bug_found', 'bugfound']],
  DevOps: [['server_fix', 'secure'], ['terminal', 'hacker'], ['git_push', 'stubborn']],
  Assistant: [['docs', 'analyzing'], ['coffee_code', 'content'], ['note', 'remembering']],
};
/** Konfigurasi hook resmi untuk disalin pengguna ke settings.json Claude Code. Hanya nama status yang dikirim, bukan isi kode. */
export function hookConfig(exe: string) {
  const h = (status: CodingStatus, matcher?: string) => ({ ...(matcher ? { matcher } : {}), hooks: [{ type: 'command', command: exe, args: ['--hook', status], async: true, timeout: 5 }] });
  return {
    hooks: {
      UserPromptSubmit: [h('thinking')],
      PreToolUse: [h('reading', 'Read|Grep|Glob|WebFetch|WebSearch'), h('coding', 'Edit|Write|NotebookEdit'), h('testing', 'Bash|PowerShell')],
      PostToolUse: [h('thinking')],
      PostToolUseFailure: [h('debugging')],
      Notification: [h('waiting')],
      Stop: [h('finished')],
      StopFailure: [h('error')],
      SessionEnd: [h('idle')],
    },
  };
}
