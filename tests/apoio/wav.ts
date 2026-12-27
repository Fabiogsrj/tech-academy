// WAV PCM mono de 16 bits a 1000 Hz: dublê barato para a saída do Piper.
export function wav(segundos: number): Buffer {
  const dados = Math.round(segundos * 1000) * 2;
  const arquivo = Buffer.alloc(44 + dados);
  arquivo.write("RIFF", 0);
  arquivo.writeUInt32LE(36 + dados, 4);
  arquivo.write("WAVEfmt ", 8);
  arquivo.writeUInt32LE(16, 16);
  arquivo.writeUInt16LE(1, 20);
  arquivo.writeUInt16LE(1, 22);
  arquivo.writeUInt32LE(1000, 24);
  arquivo.writeUInt32LE(2000, 28);
  arquivo.writeUInt16LE(2, 32);
  arquivo.writeUInt16LE(16, 34);
  arquivo.write("data", 36);
  arquivo.writeUInt32LE(dados, 40);
  return arquivo;
}
