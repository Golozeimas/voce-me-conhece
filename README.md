# Você me conhece?

Quiz de casal para duas pessoas que passam o mesmo aparelho de uma para a outra. Feito com React, TypeScript e Vite. A ilustração é um SVG em React, as fontes e os ícones entram no arquivo final e o som opcional usa Web Audio.

## Como jogar

1. Preencham os nomes na ordem indicada. Ela responde a 20 perguntas sobre si mesma. É possível editar as respostas antes de encerrar a fase.
2. Depois de confirmar a troca de jogador, quem recebeu o aparelho tenta acertar as 20 respostas. As escolhas originais permanecem ocultas até o último palpite.
3. Revisem juntos os textos que diferem, inclusive alternativas personalizadas. O jogo ignora diferenças de caixa, acentuação e espaços extras. Perguntas puladas, desconhecidas e não aplicáveis são inconclusivas.
4. Confiram a pontuação e invertam os papéis. Cada acerto vale cinco pontos. O placar compara os dois totais de até 100 pontos e admite empate.

A numeração de anel é apenas a informada pela pessoa. Para uma compra, confirme a medida em uma joalheria.

## Dados e privacidade

A partida usa localStorage no navegador atual, com a chave `voce-me-conhece:v1`. Não há contas, sincronização, dados reais no repositório ou envio de respostas a um servidor. Para jogar em dois celulares diferentes seria necessário definir outro meio de transferência ou sincronização.

A separação das fases é uma regra da interface. Alguém com acesso ao perfil do navegador pode inspecionar os dados. Reiniciar apaga a partida após confirmação. Sem armazenamento, é preciso terminar na mesma aba sem recarregar. No modo privado, ao abrir o HTML diretamente do disco ou ao limpar os dados do site, o progresso pode não persistir. O compartilhamento opcional inclui somente o título, os nomes e os pontos.

## Desenvolvimento

Use Node.js 24 e npm. Na raiz, execute os comandos abaixo.

```sh
npm ci
npm run dev
```

Edite o array tipado QUESTIONS_MOCK em `src/questions.ts`. O arquivo `src/game.ts` contém as transições e a pontuação. A persistência fica em `src/useGame.ts`. Atualize a versão do armazenamento se alterar a estrutura ou a ordem das perguntas.

## Testes e publicação

```sh
npm test
npm run build
npm run preview
```

O build cria `dist/index.html` com todos os recursos embutidos. A configuração da Vercel usa o preset Vite, com saída em `dist`. Importe o repositório na Vercel ou use `vercel --prod` na raiz com a CLI autenticada. O projeto dispensa variáveis de ambiente e banco de dados.

As licenças das bibliotecas, dos ícones e das fontes distribuídas acompanham o HTML gerado.
