const SAMPLE_RATE = 8000

/** Um tom baixo, em WAV de 8 bits. */
export function createWav(seconds: number): Buffer {
  const size = seconds * SAMPLE_RATE
  const file = Buffer.alloc(44 + size)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + size, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(SAMPLE_RATE, 24)
  file.writeUInt32LE(SAMPLE_RATE, 28)
  file.writeUInt16LE(1, 32)
  file.writeUInt16LE(8, 34)
  file.write('data', 36)
  file.writeUInt32LE(size, 40)
  for (let i = 0; i < size; i++) file[44 + i] = 128 + Math.round(4 * Math.sin((i * 2 * Math.PI * 440) / SAMPLE_RATE))
  return file
}
