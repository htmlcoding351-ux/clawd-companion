import { expect, it } from 'vitest';
import { buildPrompt, parseAiDialogue } from '../src/app/ai';
import { DEFAULT_COMPANIONS } from '../src/core/persistence/config';
it('balasan AI dibaca, dibersihkan, dan dibatasi', () => {
  const l = parseAiDialogue('Tentu!\nA (happy): Halo <b>Byte</b>!\nB (tidakada): *Hai* juga\nbasa-basi\nA: ' + 'x'.repeat(300));
  expect(l.map((x) => x.who)).toEqual([0, 1, 0]); expect(l[0]).toMatchObject({ expr: 'happy', text: 'Halo bByte/b!' }); expect(l[1].expr).toBe('chatting'); expect(l[2].text.length).toBe(90);
  expect(parseAiDialogue('A: sendirian')).toEqual([]); expect(parseAiDialogue(Array(20).fill('A: ya').join('\n'))).toHaveLength(6);
});
it('prompt hanya memuat data karakter', () => { const p = buildPrompt(DEFAULT_COMPANIONS[0], DEFAULT_COMPANIONS[1], 50); expect(p).toContain('Clawd'); expect(p).toContain('Byte'); expect(p).toContain('Teman'); });
