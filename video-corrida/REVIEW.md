# Nascidos para correr: notas de revisão

Vídeo de 5min31s, 1920×1080, 30 fps, narrado em pt-BR com personagens, para a apresentação discente de Bioquímica (UFTM).

## A história

- **Via metabólica:** beta-oxidação dos ácidos graxos (lipólise → transporte pela albumina → ativação com CoA → carnitina → beta-oxidação → Krebs e cadeia respiratória), comparada com a glicólise anaeróbia.
- **Fio evolutivo:** a caça de persistência do *Homo erectus* (hipótese de Bramble e Lieberman, 2004) e as adaptações do corpo humano para correr longe (suor, pouco pelo, tendão de Aquiles, glúteo, fibras lentas).
- **Personagens:**
  - a Narradora;
  - Tamu, o caçador;
  - Mito, a mitocôndria, com capacete de "usina";
  - Tato, o palmitato, uma corrente de 16 carbonos com rosto. O nome original era "Pal", trocado porque a voz lia "pau".
- **Estratégias de curiosidade:**
  - pergunta de abertura ("quem vence?");
  - spoiler parcial que guarda o segredo ("a gordura");
  - relógio das horas;
  - pergunta direta ao espectador sobre os dois tanques, com pausa de 2 s;
  - cliffhanger ("agora a gente te corta em pedacinhos");
  - placar 106 × 30 ATP;
  - virada final no presente: o muro da maratona.

## Números usados e de onde vêm

- **Palmitato:** 16 C, 7 voltas, 8 acetil-CoA, 7 NADH, 7 FADH₂, cerca de 106 ATP líquidos. A ativação custa o equivalente a 2 ATP (Lehninger).
- **Glicose:** cerca de 30 ATP (Lehninger).
- **Reserva de gordura:** "mais de 30 vezes" a energia do glicogênio numa pessoa magra. Estimativa conservadora: cerca de 2.000 kcal de glicogênio contra mais de 60.000 kcal de gordura.
- **Antílope:** "quase o dobro do humano mais rápido". Ordem de grandeza: antílopes de 70 a 90 km/h contra cerca de 44 km/h no pico de um velocista de elite.
- **Caça de persistência:** apresentada como hipótese ("muitos cientistas acreditam"), não como fato.

## O que foi medido e o que não foi

- `hyperframes check`: ok, sem erros.
- Revisão por contact sheets: cada cena, os cortes e a versão de celular. Um problema grave foi corrigido: a cena 13 ficava preta porque a cortina não começava escondida.
- **Áudio medido, não ouvido.**
  - Vozes: locais (Kokoro), com tratamento de EQ, compressão, eco leve na narradora e mudança de tom para Tamu (−2 semitons) e Tato (+3).
  - Ambiências e efeitos: Epidemic Sound (via Higgsfield).
  - Mixagem: a trilha fica cerca de 10 dB abaixo das vozes, com ducking.
- Loudness do arquivo de entrega: -16,0 LUFS (normalizado após a renderização; vídeo reencodado em CRF 21, cerca de 94 MB).
- A sincronia labial de Mito e Tato segue o envelope de volume de cada fala, não os fonemas.

## Arquivos que não vão para o repositório

- `assets/sfx/*.mp3`: os efeitos são licenciados para uso em vídeo, não para redistribuição. A lista está em `sound.json`, com os nomes de arquivo esperados.
- `assets/voice/`, `assets/vozes.wav` e `assets/trilha.wav`: são gerados de novo com `tools/tts.mjs` e `tools/mix.mjs`.
- `renders/`.

## Como regenerar

```bash
HF=<skills>/hyperframes/scripts/plugin-cli.mjs HYPERFRAMES_PYTHON=<python com kokoro-onnx> node tools/tts.mjs
node tools/mix.mjs        # precisa dos efeitos em assets/sfx/
node tools/build.mjs
npx hyperframes check && npx hyperframes render -q delivery -o renders/nascidos-para-correr.mp4
```

## Pontos fracos e o que eu faria com mais tempo

- As vozes ainda são sintéticas. Quando a cota grátis diária da Magnific liberar voz neural (ElevenLabs, com vozes brasileiras), dá para trocar só as falas.
- Não há trilha musical composta: a "música" vem do tambor xamânico e dos drones de ambiência.
- As ilustrações estão em 1280×720, ampliadas para 1080p. O estilo de pintura esconde bem a ampliação.
