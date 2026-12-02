# Mapa interativo CCXP26 (não oficial)

Mapa da CCXP26 com busca, rota a pé e roteiro de visitas. É um site estático: HTML, CSS e JavaScript puros, sem instalação e sem servidor.

> Projeto de fã, sem vínculo com a CCXP. A ilustração do mapa e as marcas pertencem aos respectivos donos.

## O que dá para fazer

- **Buscar** qualquer um dos locais do mapa oficial (marcas, estúdios, lojas, palcos, serviços, acessos) por nome ou pelo número da legenda.
- **Dizer onde você está** e **para onde quer ir**: o caminho é traçado pelas ruas do mapa, com distância e tempo estimados e a sequência de ruas.
- **Tocar em qualquer ponto do mapa** para marcar "Estou aqui" ou "Ir para cá".
- **Fixar paradas no roteiro**, reordenar (setas ou arrastando), otimizar a ordem e marcar "Cheguei" para seguir para a próxima.
- **Ver referências**: rua e cruzamento de cada local e o que há por perto (incluindo banheiro, água e alimentação mais próximos).
- **Copiar o link do roteiro** para mandar a um amigo: o link abre com a mesma origem e as mesmas paradas.

- **Compartilhar onde estou**: o botão azul ao lado de "Onde estou" gera um link com a sua posição e a hora. Quem abre o link vê você no mapa (marcador verde com o nome), há quanto tempo você marcou e um botão "Ir até". Não é rastreamento ao vivo: a posição só muda quando a pessoa manda um link novo. Marcadores somem sozinhos depois de 12 horas.

O roteiro, o seu nome e as posições recebidas ficam salvos só no próprio aparelho (localStorage); nada é enviado a servidor.

## Sala ao vivo (opcional)

Na aba **Amigos**, quem entra na mesma sala vê no mapa a posição que cada um marcou por último, e ela muda sozinha quando alguém toca em "Estou aqui" ou "Cheguei". Não é GPS: é a última posição que a pessoa marcou.

O GitHub só hospeda os arquivos, então a sala precisa de um banco em tempo real. O app usa o **Firebase Realtime Database** (plano gratuito "Spark"), sem instalar nada:

1. Entre em <https://console.firebase.google.com> com uma conta Google e crie um projeto (pode desligar o Google Analytics).
2. No menu, **Build → Realtime Database → Criar banco de dados**. Escolha a região e comece no **modo bloqueado**.
3. Na aba **Regras**, apague o que estiver lá, cole o conteúdo de `firebase-rules.json` e clique em **Publicar**.
4. Na aba **Dados**, copie a URL do banco (algo como `https://seu-projeto-default-rtdb.firebaseio.com`).
5. Cole essa URL em `js/config.js`, no campo `databaseURL`, e publique o site de novo.

Como usar: um cria a sala (aba Amigos → nome → **Criar uma sala**), toca em **Convidar** e manda o link; o outro abre o link, digita o nome e entra.

O que saber antes de usar:

- **O código da sala é a única chave.** Quem tiver o código vê as posições e os nomes daquela sala. Não dá para listar as salas existentes, mas não há login.
- A URL do banco fica visível no código do site (é assim que o Firebase funciona). As regras limitam o que pode ser gravado: só nome (até 20 letras), local e hora, dentro de uma sala.
- "Sair da sala" apaga a sua posição do banco. Quem só fecha o navegador continua aparecendo com a última posição, que some da tela dos outros após 12 horas. Os dados antigos ficam no banco até você apagar pelo console do Firebase.
- Precisa de internet nos dois aparelhos. Sem sinal, a posição é enviada quando a conexão voltar.

## No celular

- O painel de baixo sobe e desce arrastando a alça (ou com um toque nela).
- Com uma rota ativa, a barra do topo mostra a próxima parada e o botão **Cheguei ✓**.
- Pinça ou toque duplo dão zoom; um toque em área vazia marca o ponto.
- **Funciona sem internet** depois da primeira visita (só os logos das marcas precisam de rede). Abra o site uma vez em casa, antes do evento.
- Dá para instalar como app: no navegador do celular, "Adicionar à tela inicial".

Ao publicar uma versão nova, troque o número em `CACHE` no `sw.js` para os aparelhos baixarem a atualização.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie o conteúdo desta pasta (o `index.html` precisa ficar na raiz do repositório).
2. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Depois de um minuto o site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`. É esse link que você manda para o seu amigo.

Para testar no computador, abra o `index.html` no navegador (funciona direto do arquivo).

## Limitações

- **Sem GPS.** O mapa é uma ilustração, então a posição é informada por você (busca ou toque no mapa).
- **Distâncias e tempos são estimativas.** O PDF não traz escala; ajuste `M_PER_UNIT` em `js/app.js` se souber a medida real.
- **Logos** vêm do ícone público do site de cada marca e precisam de internet. Quando não há ícone, aparece um selo com as iniciais. A tabela fica em `LOGOS`, em `js/app.js`.
- Os quatro ícones do mezanino (banheiros e retirada de kits Epic Pass) não têm posição no mapa oficial; o mezanino aparece como um ponto único, com acesso pelo Portão 4.

## Estrutura

```
index.html
css/style.css
js/app.js        interface, busca, rota (A*), roteiro
js/data.js       locais, ícones vetoriais, ruas e malha caminhável (gerado a partir do PDF oficial)
assets/mapa.webp ilustração do mapa
```
