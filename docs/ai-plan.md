# AI plan for Yunhai

24 December 2026, US dollars before tax. **[F]** = fact with a source. **[E]** = our estimate. **[M]** = from general knowledge, not checked this time.

Hugging Face and GitHub pages were opened. arXiv, Runpod, Modal, Alibaba and all other linked pages were read only through search summaries: confirm those figures on the live page. "Cost report" is the earlier costing work of the same date, whose prices are reused.

## A. The owner's questions

### What needs AI

| Part | AI? | Start from | State |
|---|---|---|---|
| Translator | **Yes, on a server** | Hy-MT2 hosted now; Hy-MT3-7B if we refine | 13 worked lines answered on the device; the rest "opens soon" |
| Writing Check | **Yes, on a server** | A small general model (Qwen3.5-Flash hosted; Qwen3.5-9B if we own it) | Not built |
| Pronunciation | Yes, **already on the device** | sherpa-onnx zipformer, 3.2M numbers, Apache 2.0 | Works; 7 MB download |
| Recorded voices | Once, offline | Kokoro-82M, plus a real speaker's words | About 6,670 lines still to record |
| Dictionary, analyzer, explorer, course, review, pinyin | **No** | Data and rules | Working; instant, free, offline |

### What refining takes, and what it costs once [E]

| Part | Data | Time | One-off cost |
|---|---|---|---|
| Translator, first launch | None. A one-page guide per tone, 420 test lines | 2 to 3 weeks, mostly readers | about $1,000 for test references |
| Translator, refined | 40,000 drafts (5,000 per tone), **1,600 to 4,000 corrected by native readers** | One run 3 to 10 GPU hours; 200 hours with experiments; 6 to 10 weeks in all, set by the readers | **$4,000 lean, $18,000 careful**; the GPU is only $280 to $860 of it |
| Thai to Chinese, added | 5,000 pairs, 1,000 corrected | 3 to 4 weeks | $1,000 to $3,000 |
| Writing Check | First: 300 marked learner sentences for testing. Refining: 3,000 | One run 1 to 3 hours; 4 to 6 weeks | $300 first; $1,500 to $3,000 to refine |
| Pronunciation | 20+ real learners from several first languages, with consent, marked by a teacher | 3 to 5 weeks | $500 to $2,000; later, not now |
| Voices | None; choose the voices | Under a day of computing | under $20, plus listening time |

Readers are the cost, not machines. Without them, refining will probably not beat the free models.

### What running costs each month [E]

Assumptions per monthly learner: 30 translations (200 tokens in, 80 out) and 10 writing checks (500 in, 150 out). Nothing is deducted for saved answers. "Small first" sends 10% of requests to a stronger model (DeepSeek V4 Pro at its peak price, $1.32 in, $3.96 out per million).

| Monthly learners | 1,000 | 10,000 | 100,000 |
|---|---|---|---|
| Translator, Hy-MT2 only | $1.15 | $12 | $115 |
| **Translator, small first, plus a note on 1 line in 10** | **$3** | **$31** | **$306** |
| Writing Check, Qwen3.5-Flash only | $1.10 | $11 | $110 |
| **Writing Check, small first** | **$2.35** | **$24** | **$235** |
| Pronunciation, voices, dictionary, course | $0 | $0 | $0 |
| **Recommended AI total** | **about $5** | **about $54** | **about $541** |
| Instead: our own translator GPU | $200 | $650 | $978 |

The last row is the cost report's figure for a 14.8B model; an 8B costs nearly the same when quiet, because most of the bill is waiting. Accounts and storage are extra ($36, $62, $186).

### Keeping it cheap at the same quality

| Step | Effect |
|---|---|
| Hand-written lines on the device | Free, instant, offline. Grow 13 to about 500 of the most asked |
| Server cache of common lines, keyed by text + tone + region + model version | If a quarter repeat [E], the bill falls a quarter. Store a line only after three different learners send it, so private text is not kept |
| Small model first | The main lever: V4 Pro for everything costs $0.58 per 1,000 against $0.04 |
| Quantisation, batching, scale to zero | Matter only on our own GPU |
| Same instructions first in every request (prefix caching) | Little for short translations; useful for Writing Check, where about 400 of 500 tokens repeat |
| Thinking off, 500-character limit, daily limit | Caps the worst case |

### All eight tones at once, or one per tap?

| Per 1,000 translations [E] | Tokens in | Tokens out | Hy-MT2 | DeepSeek V4 Pro |
|---|---|---|---|---|
| **One tone** | 200 | 80 | **$0.04** | **$0.58** |
| Eight tones in one answer | 300 | 8 × 80 + 40 labels = 680 | $0.22 (**5.8×**) | $3.09 (5.3×) |
| Eight separate requests | 1,600 | 640 | $0.31 (8×) | $4.65 (8×) |

Sum for one tone: 200 × $0.074/M + 80 × $0.295/M = $0.000038.

- At 100,000 learners: $115 against $668 a month; on the strong model, $1,742 against $9,266.
- If learners open 1.5 tones on average, one per tap is still four times cheaper. All at once wins only when they open six or more, and it takes about 8.5 times as long to finish.

**Decision: keep one tone per tap, as the app does now.** Remember each tone already opened, so going back is instant and free.

## B. Models

### The names

| Name | Verified? | Finding |
|---|---|---|
| **Hy-MT3** (Tencent) | **Yes** | [Released 24 Nov 2026](https://github.com/Tencent-Hunyuan/Hy-MT3): 1.8B, 7B, 30B-A3B |
| **TranslateGemma** (Google) | **Yes** | [Model card](https://huggingface.co/google/translategemma-12b-it), report dated January 2026 |
| **Qwen-MT-Lumen** | **Yes, with a warning** | [Published by ATH-MaaS](https://huggingface.co/ATH-MaaS/Qwen-MT-Lumen), built on the Qwen3-14B design. It is not the paid Qwen-MT-Flash/Plus service |
| **Jiutian-MT-8B** | **No** | One search found nothing by this name. China Mobile's 8B releases found were [for data, maths and code](https://news.aibase.com/news/20053). Do not plan on it without a link |

### Comparison

| Model | Languages | Evidence | Context and style | Size, memory | Licence |
|---|---|---|---|---|---|
| **Hy-MT3-7B** | [102, Thai included](https://huggingface.co/tencent/Hy-MT3-7B) [F] | Tencent's own: 43% fewer samples with mistranslations than Hy-MT2, 74% fewer with omissions or additions. No separate en-zh or Thai score found | Background text, terms and style in the prompt; 8,192 tokens | 8B; [15 GB of files](https://huggingface.co/tencent/Hy-MT3-7B/tree/main); FP8 and GGUF versions; about 5 to 6 GB at 4 bits [E] | [Apache 2.0, text read](https://huggingface.co/tencent/Hy-MT3-7B/raw/main/LICENSE.txt): no regional limit |
| Hy-MT2 (May 2026) | 33, Thai included | 7B: 63.9 XCOMET on WMT25, self-reported | Same style of prompt | 1.8B, 7B, 30B-A3B | Apache 2.0 |
| Hunyuan-MT-7B (2025), HY-MT1.5 | 33 for the first | Older | Terms and context in 1.5 [M] | 1.8B, 7B | **Not usable for us:** [reported to exclude the EU, UK and South Korea](https://gigazine.net/gsc_news/en/20250902-tencent-hunyuan-mt-7b) |
| Qwen-MT-Lumen | 23 directions. **English to Chinese, Taiwan and Thai. No Chinese to English, no Thai to Chinese** [F] | **Independent, human-judged:** 78.6 at WMT26, near the top (cost report; confirm in the paper) | Guidelines in the prompt; hard limit 4,096 tokens | 14.8B, 29.5 GB; about 9 GB at 4 bits [E] | Apache 2.0 |
| TranslateGemma | 55; Thai not named on the card, unknown | 4B / 12B / 27B: MetricX 5.32 / 3.60 / 3.09 (lower is better), own test on WMT24++ | **Text and language codes only: no style, no context**; 2K tokens | 12B is about 24 GB, 7 GB at 4 bits [E] | Gemma terms: commercial use with conditions |
| Qwen3.5-9B (general) | Many | No translation score found | Good: follows instructions, explains, gives JSON | 9B | Apache 2.0 |
| Qwen-MT-Flash/Plus (paid) | 92 claimed; Thai not confirmed here | Unknown | Terms and domain prompts | Service only | Commercial service |

None of these has a verified idiom score we could find. Our own test must supply it. WMT25, WMT26 and MetricX figures cannot be compared with each other.

### Recommendation

| Need | Choice |
|---|---|
| Best overall to own | **Hy-MT3-7B**: both directions, Thai, context, style, clean licence, small, [fine-tuning guide](https://github.com/Tencent-Hunyuan/Hy-MT3) |
| Budget, today | **Hy-MT2-30B-A3B hosted**, [the same $0.074 / $0.295](https://openrouter.ai/tencent/hy-mt2-30b-a3b) as the 7B. No hosted Hy-MT3 was found yet |
| English to Chinese only | Qwen-MT-Lumen as the challenger in our blind test |
| Thai to Chinese | Hy-MT3-7B, untested; no independent score found |
| Context, idioms, notes | A strong general model for hard lines |
| Combination | Hy-MT for most lines, the general model for hard lines and notes |

This replaces the cost report's advice to refine Lumen, which lacks Chinese to English and Thai to Chinese.

## C. Data we may use

"Yes" still means crediting the source. Share-alike (SA) data must keep its licence when passed on. Whether that covers a trained model is unsettled, so keep SA data out of training unless a lawyer agrees.

| Source | Languages, size | For | Licence | Commercial |
|---|---|---|---|---|
| **Written by us and paid readers** | en, zh, th; 1,600+ | Tones, idioms, alternatives | Ours, by contract | **Yes** |
| [Tatoeba](https://tatoeba.org/en/terms_of_use) | en, zh, th; size not checked | Everyday sentences | CC BY 2.0 FR; name the authors | Yes, uneven quality |
| [PETCI](https://github.com/kt2k01/petci) | zh-en idioms | Idioms | CC BY 4.0 by report; no file seen | Unclear: its own sources are dictionaries |
| [ChID](https://huggingface.co/datasets/thu-coai/chid) | Chinese, large | Idioms in context | Apache 2.0 on its card | Unclear: the passages are others' texts |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | zh-en, 120,000+ [M] | Dictionary, Taiwan readings | CC BY-SA 4.0 | Yes, share alike |
| Wiktionary via kaikki.org | zh, en, th | Idioms, register labels | CC BY-SA 4.0 | Yes, share alike |
| [scb-mt-en-th-2020](https://huggingface.co/datasets/airesearch/scb_mt_enth_2020) | en-th, 1M+ pairs | Thai side, through English | CC BY-SA 4.0 (one copy says 3.0) | Yes, share alike |
| FLORES+ [M] | en, zh, zh-TW, th; about 2,000 lines | **Testing only** | CC BY-SA 4.0 | Yes, share alike |
| jieba word list | Chinese | Frequency | MIT | Yes |
| OpenSubtitles | en-zh, th-zh | Dialogue | None found | **No** for us |
| Learners' corrections | Any | Preferences | Their opt-in | Only with consent and review |

**Not found, so ours to write:** Thai-Chinese pairs, Taiwan/Mainland dialogue, native-rated alternatives.

## D. Method

| Method | Helps when | For us |
|---|---|---|
| Few-shot (examples in the prompt) | Setting a style quickly | **1st, now** |
| Retrieval (look up idioms, terms, lines) | Known expressions and facts | **2nd, now** |
| SFT with LoRA (QLoRA, the 4-bit form, only for 14B and above) | Tones stay wrong despite good prompts, and we have reviewed pairs | **3rd**, after failing the test |
| DPO (learning from preferred versions) | Readers can say which version is better | 4th, from about 1,500 choices [E] |
| Continued pretraining | The model lacks a language or field | **No**: these models know Chinese and Thai. Training from nothing: never |

### Pipeline

1. **Device:** hand-written line? Show it. Nothing is sent.
2. **Server:** clean, check limits, check the cache.
3. **Retrieve:** up to three idiom, term or tone entries.
4. **Translate.** Rules choose the model: idiom match, very short line without context, or creative tone goes to the strong model.
5. **Check by code:** is it Chinese, right script, numbers and names kept, length sensible? One retry on the strong model.
6. **Finish by code:** split words, add pinyin, return the existing `{ t, p, note }`. Pinyin always comes from the dictionary and tone rules, never from the model.
7. **Note and alternatives:** only when tapped, or when the line is ambiguous.

A general model can return one structured answer: `reading` (literal, figurative or unclear), `translation`, a `note` of at most 25 words, up to two `alternatives`, and `needs_context`. Hy-MT is a translator, so ask it for plain text only. Notes come from the general model. If that model wins the blind test at an acceptable cost, use it alone: one call, simpler to run. When the meaning is unclear, show the likeliest reading and name the other.

### Record format (JSONL, one per line)

| Field | Content |
|---|---|
| `id`, `split` | Unique; `train`, `dev` or `test` |
| `source`, `target`, `src_lang`, `tgt_lang` | Text; `en`, `th`, `zh-CN`, `zh-TW` |
| `context` | Previous lines, speaker, situation; may be empty |
| `intended_meaning` | One plain sentence |
| `figurative` | `literal`, `figurative`, `ambiguous` |
| `tone`, `region` | One of the eight; `mainland`, `taiwan`, `neutral` |
| `correct` | true or false, so bad versions can be kept for DPO |
| `alternatives` | `[{ text, tone, rating 1-5 }]` |
| `explanation` | Under 25 words |
| `provenance`, `licence` | Source link or writer, model used, date; licence name |
| `human_review` | `none`, `one`, `two`, with reviewer number and date |

AI-written drafts are marked and never enter `test`. Versions of one sentence stay in one split. No licence, no use. Drafts come only from models whose terms allow it (DeepSeek's do; OpenAI's do not, per the cost report).

### Knowledge base

- **Contents:** 3,000 to 5,000 idioms, terms, tone examples, Taiwan/Mainland pairs.
- **Search:** exact and fuzzy text match first; it settles most idioms. Then an embedding model such as **BGE-M3** or Qwen3-Embedding-0.6B (multilingual, open; licences [M]).
- **Store:** **pgvector inside the planned Supabase**. 5,000 × 1,024 numbers is about 20 MB.
- **Cost:** under $1 to build; under $1 a month per 100,000 queries [E].

## E. Evaluation

**Sealed test: 600 lines, written by us, never used in training, prompts or retrieval.** A separate 200-line set is for daily work.

| Category | en-zh | th-zh | Example of what is tested |
|---|---|---|---|
| Figurative and emotional | 80 | 40 | "I'm dying" as laughing, tired or truly ill |
| Idioms both ways | 60 | 30 | Not word for word, no forced chengyu |
| Eight tones (same source, several tones) | 120 | 40 | Can a reader name the tone? |
| Missing context | 40 | 20 | "It's fine", "He left her there": says what is unclear |
| Dialogue with context | 40 | 20 | Pronouns, politeness, Thai particles |
| Taiwan and Mainland words | 30 | 10 | 地铁 / 捷運 |
| Names, numbers, negation, long lines | 50 | 20 | Nothing added or lost |
| **Total** | **420** | **180** | |

**Measures:** meaning and naturalness (1 to 5), tone named correctly, serious errors, additions or omissions, honest uncertainty, time, cost. COMET or MetricX only as an alarm.

**Blind review:** names hidden, order shuffled, two native readers per line, a third when they disagree by two points. Compare Hy-MT2, Hy-MT3-7B, Lumen (en-zh), one general model and one top paid model.

**Targets, fixed before any refining [E]:**

| | Launch | Refined model must |
|---|---|---|
| Meaning, average | 4.2 | Not fall by more than 0.05 |
| Naturalness, average | 4.0 | Rise by at least 0.2 |
| Tone recognised | 65% | 80% |
| Serious errors | under 5% | under 3% |
| Figurative lines right | 80% | 90% |
| Ready within (95% of lines) | 3 s | 3 s |

If readers cannot tell Natural, Conversational and Casual apart, redefine them before training.

Writing Check needs its own 300 lines, **a third of them already correct**. The worst failure is "correcting" good Chinese: allow under 5%.

## F. Hosting

| Host | Price | Scale to zero | Cold start | Near Singapore | Suitability |
|---|---|---|---|---|---|
| **Plain API** ([Hy-MT2](https://openrouter.ai/tencent/hy-mt2-30b-a3b), 24 Dec) | $0.04 per 1,000 | Yes | None | Supplier's location unknown | **Start here.** One supplier only: keep a second ready |
| [**Runpod**](https://runpod.io/product/serverless) | Serverless from $0.58/h (July 2026 page); RTX 4090 $1.10 to $1.58/h, sources differ; always on $0.69 to $0.89/h | Yes | [Under 200 ms advertised](https://docs.runpod.io/serverless/pricing); loading a model is longer and billed; plan 10 to 30 s [E] | Not confirmed | Best first GPU host |
| [**Modal**](https://modal.com/pricing) (Dec 2026) | L4 $0.74/h, A10 $0.99/h, plus processor and memory | Yes | Container about 1 s, plus loading | Asia-Pacific choice; surcharge 1.15× to 1.5×, sources differ | Easiest to run; good for tests |
| **Vast.ai** | 4090 about $0.20 to $0.48/h (2026 blogs) | Unclear | Varies | Varies by owner | **Training only**; cheap machines can be withdrawn |
| **Alibaba Model Studio** | Qwen-MT-Flash $0.07, Plus $1.08 per 1,000 | Yes | None | International service; confirm Singapore for each model | Second supplier |

### Cost per 1,000 translations, our own 8B model [E]

| Way | Cost | Why |
|---|---|---|
| Serverless, quiet | $4 to $7 | About 20 s of paid time per translation, mostly waiting |
| Always on, 300,000 a month | $1.70 to $2.20 | $504 to $650 a month |
| Always on, 3 million a month | $0.17 to $0.22 | One card, no spare |
| Hosted API | **$0.04** | Shared machines |

One always-on card at $650 matches the API only near **17 million translations a month**. Own a model for quality, never for savings.

**Serving:** vLLM (batching, prefix caching, LoRA; Hy-MT3 documents it). A 7B or 8B model translates on one 24 GB card.

**Recommended start:** app → our own web address on Cloudflare → Supabase function in Singapore → hosted model. The supplier is one setting on the server; keys never reach the app.

**Reaching every country**

- The learner's device talks only to our address, never to a supplier, nor to workers.dev (reported blocked in China).
- Avoid depending on OpenAI, Google or Anthropic: they restrict service in China [M]. Tencent, Qwen, DeepSeek or our own open model avoid this.
- Tell learners in one line that text goes to a translation service, and check where the supplier keeps it.
- A public AI service aimed at mainland China can need registration [M]. Ask a lawyer before promoting it there.

## G. Roadmap

| Phase | Work | Money [E] | Go on when |
|---|---|---|---|
| 0. Now, 2 to 3 weeks | Tone guides, 200 work lines, 420 en-zh test lines, more hand-written lines | $1,000 | Test is sealed |
| 1. Choose, 1 to 2 weeks | Blind comparison; the winner becomes the default | $1,500 | Launch targets met |
| 2. Open the translator | Server, cache, limits, en-zh, both scripts | $5 to $54 a month | 1,000 weekly users, or a clear complaint |
| 3. Writing Check, then zh-en and Thai | 300 marked sentences; 180 Thai test lines | $1,500 to $3,000 | Targets missed on tone or figurative lines **and** 1,600 reviewed pairs exist |
| 4. Refine Hy-MT3-7B | LoRA, then DPO | $4,000 to $18,000 | Beats the hosted model blind |
| 5. Our own GPU | Runpod serverless, then always on | $200 to $650 a month | Above about 485 busy hours a month, move to always on |

If phase 1 already meets the refined targets, skip phases 4 and 5.

### The owner decides

1. A budget for native readers: about $2,500 for phases 0 and 1; $4,000 or more for refining.
2. May learners' text go to a hosted model in another country, with a clear notice? If not, we need our own GPU from the first day ($200 a month or more).
3. A daily limit per learner (we suggest 30 translations and 10 checks), and a monthly spending cap.
4. What comes second: Writing Check (our advice) or Thai.
5. Taiwan wording at launch, or Mainland first (our advice), with traditional characters made by code.
6. Whether learners may opt in to share corrections; off by default.
