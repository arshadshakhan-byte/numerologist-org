import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readings, lifePathReflectionParts } from '../public/life-path-reflections.js';

const tools = createRequire(resolve(process.env.VOICE_TOOLS_DIR || '.', 'package.json'));
const { KokoroTTS } = await import(pathToFileURL(tools.resolve('kokoro-js')));
const ffmpeg = tools.resolve('@ffmpeg-installer/linux-x64/ffmpeg');
const voice = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
const destination = new URL('../public/life-path-audio/', import.meta.url);
const temporary = mkdtempSync(join(tmpdir(), 'life-path-voice-'));

try {
  mkdirSync(destination, { recursive: true });
  for (const [number] of readings) {
    const parts = lifePathReflectionParts(number);
    const inputs = [];
    for (const [index, text] of parts.entries()) {
      const audio = await voice.generate(text, { voice: 'af_bella', speed: [0.95, 0.96, 0.92][index] });
      const wav = join(temporary, `part-${index}.wav`);
      await audio.save(wav);
      inputs.push('-i', wav);
    }
    const filters = '[0:a]adelay=160,apad=pad_len=11520[intro];[1:a]apad=pad_len=13920[body];[2:a]apad=pad_len=5280[close];[intro][body][close]concat=n=3:v=0:a=1,highpass=f=65,equalizer=f=3900:t=o:w=2:g=-2,loudnorm=I=-21:LRA=7:TP=-3';
    execFileSync(ffmpeg, ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', filters, '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '64k', fileURLToPath(new URL(`${number}.mp3`, destination))]);
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
