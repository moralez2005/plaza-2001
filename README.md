# PLAZA 2001

**▶ Jogue agora no navegador: [moralez2005.github.io/plaza-2001](https://moralez2005.github.io/plaza-2001/)**

Jogo de skate 3D low-poly, com cara de PS2, numa cidade do interior. A turma (K.F., Manu, Kauã,
Gabi, Kauane e a Julie) anda pela pista, pela cidade e pela ladeira. Tem missões dos moradores,
desafios de cada skatista e a história do K.F. com a Julie. Dá pra entrar a pé na lan house, na
loja de discos, na Sorveteria Pinguim e no Aloha Club, onde rola a festa do DJ Luskinha. À noite,
a turma se encontra na pista pra ver a chuva de meteoros (a ⭐ roxa no minimapa). O K.F. e a Gabi ainda
ensaiam com a Raízes na garagem do Betão (o ♫ verde no minimapa), num minijogo de ritmo estilo Guitar Hero. Tem também
câmera digital, filmadora e a rádio de cada skatista.

## Jogar

O jeito mais fácil é pelo link do GitHub Pages:
**https://moralez2005.github.io/plaza-2001/**
Funciona no computador, com teclado. A rádio e os discos tocam normalmente, e o site atualiza
sozinho um ou dois minutos depois de cada `git push`.

### Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) instalado. Na pasta do projeto:

```
npm run dev
```

Depois abra **http://localhost:3000** no navegador. Abrir o `index.html` direto (dando dois
cliques) também funciona, mas aí a rádio e os discos não tocam, porque o YouTube só toca por
`http://`.

## Como o projeto é organizado

```
src/            código do jogo (um arquivo pra cada parte)
  page.html     a página: menus, HUD, telas da loja e da lan
  engine2.js    motor 3D (WebGL 1, contorno preto, sombra em faixas)
  art.js        atlas de grafites, placas e letreiros
  chars.js      personagens: corpo, roupas, cabelos, rostos, poses
  city.js       a cidade: ruas, prédios, ladeira, estação, feira
  level.js      a pista e o que junta tudo
  game.js       física do skate, manobras, missões, história, NPCs, lojas por dentro
  inside.js     os lugares por dentro: loja de discos, lan house, sorveteria, Aloha Club, a noite dos meteoros e a garagem da Raízes
  radio.js      rádio dos skatistas e os discos da loja (YouTube)
  music.js      trilha sintetizada (quando não tem rádio)
  discman.js    o discman 3D do canto da tela
build.js        junta tudo de src/ no index.html
server.js       servidor local simples (porta 3000)
index.html      o jogo pronto (gerado pelo build)
```

Pra mudar o jogo: edite os arquivos de `src/` e rode `npm run build` (ou `npm run dev`).

## Discos da loja

Os discos ficam em `src/radio.js`, na lista `ALBUNS`. Cada um tem artista, título, ano, a capa
(foto) e as faixas. Um disco toca de um destes jeitos: por uma playlist oficial do álbum (`pl`),
por um vídeo só com o álbum inteiro (`um`, com o segundo em que cada faixa começa) ou por um
vídeo pra cada faixa (`id` na faixa). Um disco sem nenhum desses aparece na loja, mas avisa
que ainda está sem som. Com `auto: 1`, os nomes das faixas vêm do próprio YouTube quando o disco
ganha uma playlist.

`fmt` diz se é vinil (`["lp"]`), CD (`["cd"]`) ou os dois. Os discos com `parede: 1` ficam na
parede da loja; os outros vinis vão pras gôndolas e os CDs, pra estante.

## Controles

Setas ou WASD movem. Espaço segura e solta o ollie. J faz flip, K faz grind, L faz grab e E solta
o especial. C troca a câmera, F abre a câmera digital, R liga a filmadora e Enter aceita missões.
Dentro das lojas: as setas andam, Enter mexe nas coisas e F põe o fone nas cabines.

Na festa do Aloha Club: Espaço dança, J troca o passo, K faz o passo especial (o K.F. faz break),
L dança a dois depois da música lenta, C troca a câmera e N pula a música.

Na chuva de meteoros: Enter conversa, pega e senta no pano. F liga a câmera, as setas miram no céu
e Enter bate a foto. Com um meteoro na foto, dá pra fazer um pedido. C troca o ângulo e N passa a
música da fita do Vavá.

No ensaio da Raízes: Enter no meio da garagem abre o menu (← → integrante, ↑ ↓ música). Na primeira vez em cada
música, aperte Espaço 8 vezes junto com a batida pra acertar o tempo. Depois é D F J K (ou as setas) quando a nota
chegar no círculo. As teclas - e = adiantam ou atrasam as notas, e Esc para a música.
