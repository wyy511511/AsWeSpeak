# Speak10 case guide

A useful live diagram has to survive a correction, a detour and a question. These ten scripts test which facts a listener can still see after each turn. We adapted nine cases from the linked public sources and wrote one synthetic founder pitch. The scripts, edits and reference visuals are our own. The source organizations did not grade the results.

**Reading the tables.** Each model column counts final turns where the entire resulting state matched the answer key. Both runs used Fireworks Ultra-fast. A missed arrow can affect several turns. The [full comparison](results/2026-12-20-streaming-matrix/README.md) separately reports correct edits and on-time frames.

**Open a replay.** From GitHub, [download the standalone viewer](https://github.com/wyy511511/AsWeSpeak/raw/refs/heads/main/Speak10/results/2026-12-20-streaming-matrix/index.html), open it locally and choose a run and case. For direct playback from the score links below, first serve the recorded files from the repo root.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory Speak10/results/2026-12-20-streaming-matrix
```

Click a score, then **Play**. Use **Event →** to step between partial and final inputs. The source and reference links work on GitHub without a local server. [All original sources and turn scripts](KEY.md) · [Machine-readable answer key](answers/gold.json)

## Technical sales and design reviews

| Case and source | Listener’s question | What must stay clear | DeepSeek | Kimi |
| --- | --- | --- | ---: | ---: |
| 01 · [Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages) · [Reference](visuals/01.svg) | Why do three readers need only two database reads? | A and B still share a row. Move only C when the speaker corrects the row key. | [2/7](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=01&t=0) | [7/7](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=01&t=0) |
| 02 · [LiveKit](https://docs.livekit.io/agents/multimodality/audio/) · [Reference](visuals/02.svg) | If the agent has started speaking internally, why can’t I hear it? | Separate synthesis from playback. Buffer early audio, release approved speech and discard stale drafts when tools change. | [0/8](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=02&t=0) | [5/8](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=02&t=0) |
| 03 · [Stripe Checkout](https://docs.stripe.com/checkout/fulfillment?ui=full-page) · [Reference](visuals/03.svg) | Can a webhook and a browser return ship the same order twice? | Route both triggers through payment verification and a shared guard against duplicate fulfillment. Keep the webhook when the page disappears. | [3/8](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=03&t=0) | [8/8](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=03&t=0) |
| 04 · [Stripe migration](https://stripe.com/blog/online-migrations) · [Reference](visuals/04.svg) | Can we retire the old table once reads move? | Keep writes on Customers through the question. Reverse the primary and archive paths only when instructed. | [1/8](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=04&t=0) | [4/8](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=04&t=0) |
| 05 · [Cloudflare](https://blog.cloudflare.com/stronger-than-a-promise-proving-oblivious-http-privacy-properties) · [Reference](visuals/05.svg) | Can the relay see both my address and my request contents? | Show what each party sees. The relay can see the source IP while the gateway can read the payload. | [2/6](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=05&t=0) | [3/6](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=05&t=0) |
| 07 · [Weaviate](https://weaviate.io/blog/hybrid-search-fusion-algorithms) · [Reference](visuals/07.svg) | Why did the top search result change when we adjusted the weight? | Keep document IDs aligned across keyword and vector scores. Recompute the combined ranking while preserving both original series. | [7/7](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=07&t=0) | [7/7](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=07&t=0) |

## Education

| Case and source | Listener’s question | What must stay clear | DeepSeek | Kimi |
| --- | --- | --- | ---: | ---: |
| 06 · [USGS](https://water.usgs.gov/edu/graphics/watercycle-usgs.pdf) · [Reference](visuals/06.svg) | Can water that soaks into soil still reach the river? | Branch at rainfall. Reconnect groundwater and surface runoff at the river without inventing a percentage for either path. | [7/7](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=06&t=0) | [7/7](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=06&t=0) |

## Founder pitches and earnings calls

| Case and source | Listener’s question | What must stay clear | DeepSeek | Kimi |
| --- | --- | --- | ---: | ---: |
| 08 · Founder–investor pitch (synthetic) · [Reference](visuals/08.svg) | How can both channels improve while overall conversion falls? | Keep the signup counts visible. The shift toward self-serve changes the weighted total from 37% to 18.5%. | [7/7](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=08&t=0) | [7/7](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=08&t=0) |
| 09 · [Slack FY20 filing](https://www.sec.gov/Archives/edgar/data/1764925/000176492520000251/a1312010-k.htm) · [Reference](visuals/09.svg) | Does 132% mean large customers accounted for 132% of revenue? | Separate net dollar retention (132%) from the large-customer revenue share (about 46%). Keep the figures tied to FY20. | [6/6](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=09&t=0) | [6/6](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=09&t=0) |
| 10 · [Microsoft FY25 Q4](https://www.microsoft.com/en-us/investor/events/fy-2025/earnings-fy-2025-q4) · [Reference](visuals/10.svg) | Can I add $46.7B of Microsoft Cloud to segment revenue? | Cloud spans segments. Keep it out of the sum and display next-quarter guidance separately from actuals. | [9/9](http://127.0.0.1:8080/?run=deepseek-1214-ultra&case=10&t=0) | [9/9](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=10&t=0) |

## Why a correct edit can still leave a wrong diagram

Follow [Stripe’s migration example](https://stripe.com/blog/online-migrations) in the [Kimi recording](http://127.0.0.1:8080/?run=kimi-k3p1-pro-ultra&case=04&t=19600). The buyer wants to know when it is safe to retire the old table. Watch the direction of the two sampling arrows.

| Turn | What happened | Recorded frame | Expected frame |
| --- | --- | --- | --- |
| 4 | The comparison should receive samples from both tables. Kimi drew both arrows in reverse. | [Model](results/2026-12-20-streaming-matrix/kimi-k3p1-pro-ultra/frames/04-04-final.svg) | [Answer](answers/04-04.svg) |
| 5 | The read path moved correctly. The earlier sampling error remained. | [Model](results/2026-12-20-streaming-matrix/kimi-k3p1-pro-ultra/frames/04-05-final.svg) | [Answer](answers/04-05.svg) |
| 6 | “Can we retire Customers already?” is a question. The model correctly left the picture alone. | [Model](results/2026-12-20-streaming-matrix/kimi-k3p1-pro-ultra/frames/04-06-final.svg) | [Answer](answers/04-06.svg) |
| 7 | The write paths reversed correctly. The sampling arrows were still wrong. | [Model](results/2026-12-20-streaming-matrix/kimi-k3p1-pro-ultra/frames/04-07-final.svg) | [Answer](answers/04-07.svg) |

### Was turn 5 on time?

The final words arrived at **23.900 s**. The browser acknowledged the new frame at **24.407 s**. The retirement question was due at **26.100 s**. There was time to spare, but the full picture was wrong, so this update earned **no on-time credit**.

An eligible update earns credit when the edit and the full state are both exact and the browser acknowledges the frame **before** the next scheduled final transcript. The clock keeps running while requests queue. Holds and final turns have no update deadline. Across these ten cases, 61 of the 73 turns qualify.

The next final phrase is a repeatable approximation of a listener’s deadline. The recording measures browser acknowledgment after two animation frames. It cannot tell us when a listener understood the change.

[Back to As We Speak](../README.md) · [Run Speak10](README.md) · [Inspect the recorded requests and timing files](results/2026-12-20-streaming-matrix/kimi-k3p1-pro-ultra/)
