# Kuroen, o Incandescente — pedidos de arte para a Caçada (chefe 2)

Objetivo: o Kuroen lutar como o Zorvath: 3 formas (troca aos 70% e 35% de vida), 6 poderes, 3 golpes básicos.
Mesma estrutura de arquivos do Zorvath, para o jogo carregar sem mudar o motor.

## Regras para TODOS os pedidos (colar no começo de cada prompt)

- **Estilo**: pintura digital 2D de jogo mobile, igual aos monstros e cenários da Forja Rubra já entregues e ao Zorvath: contorno escuro firme, cores saturadas, luz quente de fogo/brasa, leve estilização (cabeça cerca de 1/4 do corpo). Nada fotorrealista, nada 3D, nada anime de traço fino.
- **Anexe sempre como referência**: `retrato_kuroen.webp`, `mob_kuroen.webp` e `capa_lobby.webp` da Forja (para o rosto/armadura) e a folha equivalente do Zorvath (`forma1_A.webp` etc.) só para copiar a **grade**.
- **Personagem**: samurai de armadura negra com detalhes vermelho-rubi e dourado, cabelo longo escuro, chifres pequenos no elmo, katana grande. Mesmo rosto e proporção em todas as folhas.
- **Fundo**: verde chroma puro `#00FF00`, liso, sem sombra no chão, sem texto, sem moldura, sem linhas de grade visíveis. Nada pode tocar a borda da célula.
- **Direção**: o personagem sempre olha para a **DIREITA**.
- **Alinhamento**: em todos os quadros os pés ficam na **mesma linha** da célula e o centro do corpo na **mesma coluna** (só a espada e o fogo podem sair para os lados). Não cortar nenhuma parte nas bordas da célula.
- Entregar em PNG na resolução pedida. Se o GPT errar o tamanho, me mande assim mesmo que eu ajusto.

## As 3 formas

| Forma | Quando | Visual |
|---|---|---|
| **1 · Kuroen Contido** | 100%–70% | Armadura negra intacta, olhos vermelhos, katana normal com fio avermelhado, brasas só nos detalhes. |
| **2 · Incandescente** | 70%–35% | Armadura rachando, luz laranja saindo das rachaduras, cabelo e capa com chamas, katana em brasa. |
| **3 · Forma Final** | abaixo de 35% | Corpo de magma sob a armadura quebrada, chamas brancas-douradas, chifres maiores, lâmina de fogo puro. Mais ameaçador, mas ainda reconhecível como o mesmo Kuroen. |

## Folhas de movimento e ataques (3 formas × 3 folhas = 9 imagens)

Cada folha segue a grade do Zorvath. **Forma 1**: células de 256 px. **Formas 2 e 3**: células de 320 px.

### Folha A — movimento
Grade de **6 colunas × 3 linhas**. Tamanho: forma 1 = **1536×768**; formas 2 e 3 = **1920×960**.

| Linha | Colunas | Conteúdo |
|---|---|---|
| 1 | 1–4 | Parado (idle): 4 quadros, respiração e chamas balançando |
| 1 | 5–6 | Guarda: 2 quadros, lâmina cruzada na frente do corpo |
| 2 | 1–4 | Deslizar/avançar (glide): 4 quadros, corpo inclinado para a frente, capa para trás |
| 2 | 5–6 | Levando golpe (hit): 2 quadros |
| 3 | 1 | Esquiva (dodge): 1 quadro, borrão de velocidade |
| 3 | 2–3 | Atordoado (stun): 2 quadros, ajoelhado/curvado |
| 3 | 4 | Derrotado (dead): 1 quadro, caído de joelhos |
| 3 | 5–6 | vazias (deixe só verde) |

### Folha B — golpes de espada
Grade de **6 colunas × 3 linhas**. Mesmos tamanhos da folha A.

| Linha | Colunas | Conteúdo |
|---|---|---|
| 1 | 1–6 | Combo de espada, variação 1: 6 quadros (preparar, cortar de cima para baixo, recuperar) |
| 2 | 1–6 | Combo de espada, variação 2: 6 quadros (corte horizontal para trás-frente) |
| 3 | 1–4 | Giro de lâmina (substitui o chicote de cauda): 4 quadros, rodopio com a katana |
| 3 | 5–6 | vazias |

### Folha C — poderes
Grade de **4 colunas × 6 linhas**. Tamanhos: forma 1 = **1024×1536**; formas 2 e 3 = **1280×1920**.

| Linha | Colunas | Poder | Pose |
|---|---|---|---|
| 1 | 1–4 | Lâmina Voadora | Arremessa a katana/disco de brasa: 4 quadros |
| 2 | 1–3 | Marca de Brasa | Crava a espada no chão e o fogo se espalha: 3 quadros |
| 3 | 1–4 | Lança de Magma | Aponta a katana, carrega e dispara o raio: 4 quadros |
| 4 | 1–3 | Explosão Incandescente | Abre os braços, onda de calor: 3 quadros |
| 5 | 1–4 | Meteoro da Forja | Ergue a espada sobre a cabeça, carregando uma esfera de magma: 4 quadros |
| 6 | 1–4 | Liberar poder (transformação) | Grita cercado de chamas, vira para a próxima forma: 4 quadros |

> A **forma 1** pode ter menos fogo; as formas 2 e 3 aumentam o brilho e o tamanho das chamas a cada folha. As cores devem deixar claro de qual forma é a imagem.

## Efeitos dos poderes (4 imagens, sem personagem)
Anexe como referência de grade `efeitos/disco.webp`, `raio.webp`, `supernova.webp`, `poder.webp` do Zorvath. Fundo verde chroma, mesma grade e tamanho de cada original.

| Arquivo | Tamanho | Conteúdo |
|---|---|---|
| `efeitos/disco.webp` | 1920×960 | Disco/lâmina de brasa girando (projétil + rastro + impacto) |
| `efeitos/raio.webp` | 1920×960 | Lança de magma: carga, feixe, impacto |
| `efeitos/supernova.webp` | 1920×960 | Meteoro da Forja: esfera crescendo, queda, explosão de brasas |
| `efeitos/poder.webp` | 1920×1280 | Onda de calor da Explosão Incandescente e da Marca de Brasa |

## Ícones das habilidades (9 imagens, 192×192, fundo transparente ou verde)
Ícone redondo/quadrado com moldura dourada e fundo escuro, no mesmo padrão dos ícones do Zorvath.

| Arquivo | Habilidade | Descrição |
|---|---|---|
| `s0` | Corte Rubro | Giro de lâmina que atinge ao redor |
| `s1` | Lâmina Voadora | Disco de brasa que vai e volta |
| `s2` | Marca de Brasa | Círculo de fogo marcando o chão |
| `s3` | Lança de Magma | Raio fino que perfura |
| `s4` | Explosão Incandescente | Onda de calor que empurra |
| `s5` | Meteoro da Forja | Esfera gigante de magma |
| `b0` | Golpe do Mestre | Katana em corte duplo |
| `b1` | Guarda da Forja | Escudo de brasa/lâmina cruzada |
| `b2` | Passo Rubro | Teleporte curto, rastro de brasas |

## Cenário e interface (4 imagens)

| Arquivo | Tamanho | Conteúdo |
|---|---|---|
| `arena.webp` | 1536×1024 | Arena do chefe: pátio circular de pedra negra rachada com veios de lava, bigornas gigantes e braseiros nas bordas, paredes da forja ao fundo. Vista de cima inclinada, igual à arena do Zorvath. Sem personagem. |
| `carregando.webp` | 1920×864 | Tela de carregamento: Kuroen (forma 1) em pose de ameaça à direita, a Forja ao fundo à esquerda, bem iluminado, espaço escuro à esquerda para texto. |
| `ficha.png` | 1086×362 | Faixa horizontal com o rosto do Kuroen e moldura rubi-dourada (como a ficha do Zorvath). |
| `pilar.webp` | 282×520 | Pilar/bigorna de obsidiana com veios de lava (bloqueia a Lança de Magma). Fundo verde, sem sombra. |

## Ordem sugerida de entrega
1. Forma 1: folhas A, B, C. Teste jogável logo, mesmo sem as outras formas (o jogo já tinge a forma 1 quando faltam folhas).
2. Efeitos (4) e ícones (9).
3. Arena, carregando, ficha e pilar.
4. Formas 2 e 3.

## O que eu faço quando chegarem
- Recorto o verde, tiro o brilho verde dos contornos, converto para `.webp` e coloco em `assets/chefes_v78/kuroen/`.
- Ligo o Kuroen na Caçada com as 3 formas, os 6 poderes e os 3 golpes básicos, e troco o "em breve" do cartão por "disponível".
- Teste de combate (dano, transformação aos 70% e 35%) e relato do que testei e do que não testei.

> Os nomes dos poderes são sugestões. Se quiser trocar algum, é só me dizer antes de pedir a arte.
