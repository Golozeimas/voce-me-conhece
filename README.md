# Você me conhece?

Jogo privado para duas pessoas em celulares e navegadores independentes. Cada pessoa usa um link próprio. A [página pública](https://voce-me-conhece.vercel.app) não mostra os nomes ou os acessos.

## Como jogar

1. A primeira pessoa abre a página de respostas e responde às 20 perguntas sobre si. Não é necessário criar uma sala ou preencher nomes.
2. A segunda pessoa abre a página de palpites. Se entrar antes, a tela de espera atualiza automaticamente enquanto a aba estiver visível. O servidor libera a próxima etapa somente quando recebe as 20 respostas, incluindo as puladas.
3. Quem respondeu confirma as equivalências de texto após os 20 palpites. Cada acerto vale cinco pontos. Questões puladas, desconhecidas ou não aplicáveis são inconclusivas.
4. Após o primeiro envio, a segunda pessoa já pode escolher **Sobre mim** e responder ao outro quiz. A primeira pessoa tenta acertar pelo próprio celular. Use as abas para alternar entre os quizzes ou acrescente `?quiz=2` antes de `#` no link pessoal. Cada quiz mantém o próprio progresso. O placar final aparece quando os dois terminam. O compartilhamento opcional contém o título, os nomes e os pontos.

## Privacidade

- Os links são reutilizáveis. Quem tiver um deles pode jogar naquele papel e acessar resultados. Não os publique. A chave fica no fragmento do link e segue para a API no corpo do pedido por HTTPS. Os nomes ficam na configuração do servidor.
- A etapa atual é um rascunho local. Para retomá-la use o mesmo navegador. Etapas enviadas são recuperadas em outros dispositivos pelo link pessoal. O servidor não inclui as respostas originais nos dados da fase de palpites.
- O primeiro envio completo inicia o período de 48 horas para os dois quizzes. Ao expirar, a sala anterior fica inacessível e é removida na limpeza diária ou substituída pela próxima partida. Reiniciar a partida com confirmação apaga a sala para ambos. Um dispositivo desconectado pode reter seu rascunho.
- O banco guarda hashes dos acessos e os dados da partida criptografados com AES-256-GCM. O servidor precisa decifrá-los para comparar as respostas. A criptografia não é de ponta a ponta.

## Desenvolvimento

Use Node.js 24 e npm. Execute `npm ci`, `npm test` e `npm run build`. Os testes usam um PostgreSQL local em memória com PGlite. O build Vite gera o arquivo autônomo `dist/index.html` para o modo no mesmo aparelho. Para trabalhar só na interface, use `npm run dev`. O modo online requer a função `api/room.ts`, disponível com `vercel dev` ou na implantação completa.

Para uma nova instalação, execute `db/schema.sql` em um banco Neon separado e conceda à função acesso de leitura e escrita à tabela quiz_rooms. Configure os seguintes segredos no servidor, separadamente para cada ambiente. Nunca use o prefixo VITE_ para essas variáveis.

| Variável | Valor |
| --- | --- |
| QUIZ_DATABASE_URL | URL PostgreSQL da função |
| QUIZ_SECRET | 32 bytes aleatórios codificados em 64 caracteres hexadecimais |
| CRON_SECRET | Segredo aleatório independente para a limpeza diária |
| QUIZ_PAIR | JSON privado com id UUID aleatório, names com os dois nomes e keys com dois hashes SHA-256 em hexadecimal, na mesma ordem |

Para a configuração privada, gere duas chaves independentes de 16 bytes aleatórios em hexadecimal. Calcule os hashes sobre as strings hexadecimais. Use a primeira chave no fragmento da rota `/responder` e a segunda no fragmento da rota `/adivinhar`. Guarde os links completos em particular. Para revogar acessos, substitua o identificador e os dois hashes e publique novamente. Nunca registre as chaves no repositório. O servidor aceita sessões antigas por compatibilidade, mas bloqueia a criação pública quando QUIZ_PAIR está configurada.

A troca da chave de criptografia torna as salas existentes ilegíveis. Não use dados de produção para testes. O caminho da tarefa diária e as políticas do navegador ficam em `vercel.json`.

As perguntas e alternativas estão em `src/questions.ts`, as regras em `src/game.ts`, o acesso à sala em `src/useRoom.ts` e as validações do servidor em `server/room.ts`. Ao alterar a ordem das perguntas, considere a compatibilidade das partidas em andamento.

Interface em React e TypeScript, ilustração em SVG e som opcional em Web Audio. As licenças das fontes e bibliotecas distribuídas estão no HTML gerado.
