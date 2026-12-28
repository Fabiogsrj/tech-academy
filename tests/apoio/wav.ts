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

// Um trecho de silêncio ou de som, com a amplitude das amostras (0 é silêncio).
export type Parte = [segundos: number, amplitude: number];

export function wavCom(...partes: Parte[]): Buffer {
  const arquivo = wav(partes.reduce((total, [segundos]) => total + segundos, 0));
  let posicao = 44;
  for (const [segundos, amplitude] of partes) {
    for (let i = Math.round(segundos * 1000); i > 0; i--, posicao += 2) {
      arquivo.writeInt16LE(amplitude, posicao);
    }
  }
  return arquivo;
}
