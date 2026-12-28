// As mensagens aparecem na tela e ficam em dados/: nunca leve token nelas.
export class ErroDoYouTube extends Error {}

export class AutorizacaoRecusada extends ErroDoYouTube {
  constructor() {
    super("o Google recusou a autorização; conecte o canal de novo");
  }
}
