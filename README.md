# Você me conhece?

[Abra o jogo](https://voce-me-conhece.vercel.app) e escolha **Dois celulares** ou **Mesmo aparelho**. Cada pessoa responde a vinte perguntas sobre si e tenta acertar as respostas da outra. Um acerto vale cinco pontos. Questões puladas, desconhecidas e não aplicáveis ficam inconclusivas.

## Jogar à distância

1. Quem adivinha primeiro informa os dois nomes, cria uma sala e envia o convite em particular.
2. Quem recebe o convite abre o link no navegador que vai usar durante a partida, aceita e responde primeiro. O convite só pode ser aceito uma vez.
3. O criador volta ao site pelo navegador em que criou a sala. A tela de espera consulta o servidor a cada sete segundos enquanto estiver visível. Só depois das vinte respostas a fase de palpites é liberada.
4. Após os vinte palpites, quem respondeu sobre si confirma as equivalências de texto que o jogo não reconheceu. Conversem se houver dúvida. O criador inicia a segunda rodada na tela do resultado. Os papéis se invertem.
5. Comparem as respostas e o placar final. O compartilhamento opcional contém o título, os nomes e os pontos.

Cada participante deve voltar ao mesmo navegador e perfil. Não limpe os dados do site durante o jogo. Evite a navegação privada e o navegador interno de mensageiros. Se alguém perder o acesso, criem outra sala. No modo presencial, basta passar o aparelho na hora indicada.

## Dados e privacidade

- O modo presencial salva a partida no localStorage. Os dados não saem do navegador por iniciativa do jogo.
- No modo online os nomes vão para a sala na criação. Os rascunhos ficam no navegador. Ao concluir cada fase, o aplicativo envia o conjunto ao servidor para validação. A API não retorna as respostas da rodada em andamento durante os palpites.
- O convite contém uma credencial de uso único no fragmento do link. O primeiro navegador que o aceitar ganha a vaga. Cada navegador guarda seu próprio acesso no localStorage. Quem tiver acesso ao perfil poderá jogar em seu lugar.
- O servidor guarda hashes dos acessos, dados da partida criptografados com AES-256-GCM, revisão, datas e um identificador derivado do IP por HMAC para limitar a criação de salas. A aplicação precisa decifrar os dados para comparar as respostas. Não há criptografia de ponta a ponta.
- A sala expira 48 horas após a criação e a tarefa diária exclui as salas expiradas. Qualquer participante pode apagar a sala antes ao confirmar o reinício. Um aparelho desconectado pode reter o rascunho local. Abrir o site e voltar ao início ou apagar os dados locais remove o acesso salvo.
- O tamanho do anel é apenas o informado pela pessoa. Confirme a medida em uma joalheria antes de comprar.

## Desenvolvimento

Use Node.js 24 e npm. Execute `npm ci`, `npm test` e `npm run build`. Os testes usam um PostgreSQL local em memória com PGlite. O build Vite gera o arquivo autônomo `dist/index.html` para o modo no mesmo aparelho. Para trabalhar só na interface, use `npm run dev`. O modo online requer a função `api/room.ts`, disponível com `vercel dev` ou na implantação completa.

Para uma nova instalação, execute `db/schema.sql` em um banco Neon separado e conceda à função acesso de leitura e escrita à tabela quiz_rooms. Configure os seguintes segredos no servidor, separadamente para cada ambiente. Nunca use o prefixo VITE_ para essas variáveis.

| Variável | Valor |
| --- | --- |
| QUIZ_DATABASE_URL | URL PostgreSQL da função |
| QUIZ_SECRET | 32 bytes aleatórios codificados em 64 caracteres hexadecimais |
| CRON_SECRET | Segredo aleatório independente para a limpeza diária |

A troca da chave de criptografia torna as salas existentes ilegíveis. Não use dados de produção para testes. O caminho da tarefa diária e as políticas do navegador ficam em `vercel.json`.

As perguntas e alternativas estão em `src/questions.ts`, as regras em `src/game.ts`, o acesso à sala em `src/useRoom.ts` e as validações do servidor em `server/room.ts`. Ao alterar a ordem das perguntas, considere a compatibilidade das partidas em andamento.

Interface em React e TypeScript, ilustração em SVG e som opcional em Web Audio. As licenças das fontes e bibliotecas distribuídas estão no HTML gerado.
