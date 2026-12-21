# Speak10 · Task definitions and answer keys for ten scenarios

Each task pairs a spoken explanation with a reference visual. Follow the transcript one turn at a time to see what should change, what should stay visible and when a question should leave the visual alone. Nine tasks draw on published sources. The founder pitch in case 08 uses synthetic data.

For an independent evaluation, run the model on [the inputs](inputs.json) before consulting the answers. The diagrams show expected states. Other layouts can represent the same facts.

Next, [compare actual results by case](CASES.md), [inspect all six runs](results/2026-12-20-streaming-matrix/README.md) or [replay the recorded requests and frames](../README.md#replay-a-run-without-an-api-key).

## 01 Discord · Three readers, how many reads?

How many reads does it take to serve three people opening the same channel?

The channel selects a service. The row key determines which readers can share a read. Only the last reader changes targets.

Based on consistent routing and request coalescing at Discord. The labels are illustrative and the correction precedes execution.

[Discord Engineering · How Discord Stores Trillions of Messages](https://discord.com/blog/how-discord-stores-trillions-of-messages)

![01](visuals/01.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | A, B and C all request the same channel through the router. | All three readers enter through one router. |
| 2 | The router uses the channel ID to pick a single data service. | The channel hash selects the service. The read count is still open. |
| 3 | A creates worker X on that service. B and C join X for the same row. | Three requests for the same row share worker X. |
| 4 | Wait. C actually wants a different row in that channel. Give C a new worker Y instead. | Move only C from X to Y. Keep the routing layer. |
| 5 | Each worker reads its own row from the database once. | Two distinct row keys require two reads. |
| 6 | X delivers its result to A and B. Y delivers only to C. | One result goes to A and B. The other goes to C. |
| 7 | If all three had asked for different rows, would we need three reads? | A hypothetical question adds no third read. |

Final state

```json
{
  "A>router": "request",
  "B>router": "request",
  "C>router": "request",
  "router>service": "route",
  "A>X": "create",
  "B>X": "join",
  "C>Y": "create",
  "X>db": "read",
  "Y>db": "read",
  "X>A": "deliver",
  "X>B": "deliver",
  "Y>C": "deliver"
}
```

## 02 LiveKit · The reply that never played

Why is the assistant already answering if nobody can hear it?

A draft can be ready before playback is safe. A change in context must invalidate stale audio before it reaches the speaker.

This conceptual model combines early generation with optional early synthesis in LiveKit. The gate and buffer illustrate behavior rather than SDK classes.

[LiveKit · Preemptive speech generation](https://docs.livekit.io/agents/multimodality/audio/) [LiveKit · Turn handling options](https://docs.livekit.io/reference/agents/turn-handling-options/)

![02](visuals/02.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | The mic streams audio to STT. Its transcript starts an early draft and also feeds turn detection. | Split the transcript between generation and turn detection. |
| 2 | The draft is a candidate for a context check. Turn detection confirms when to run that check. | The draft and turn confirmation meet at the check. |
| 3 | A valid draft goes from the check to speech synthesis. Synthesis feeds the speaker. | The default path checks the draft before synthesis. |
| 4 | If tools changed, the check discards the draft and we rebuild it through a retry. | Add a discard path when tools change. |
| 5 | That retry goes to synthesis once it is valid. | Retries share the same synthesizer. |
| 6 | Switch on early TTS. Replace the check-to-synthesis link with draft-to-synthesis, then replace direct playback with a buffer. | Start synthesis early and remove both obsolete direct links. |
| 7 | A valid check now gates the buffer. It releases approved audio to the speaker. Any changed context discards the buffered audio too. | Release approved audio from the buffer and discard stale audio. |
| 8 | Would faster synthesis alone fix turn detection? | Leave the dependencies unchanged. |

Final state

```json
{
  "mic>stt": "audio",
  "stt>draft": "early",
  "stt>turn": "transcript",
  "draft>check": "candidate",
  "turn>check": "confirm",
  "check>discard": "changed",
  "discard>retry": "rebuild",
  "retry>synth": "valid",
  "draft>synth": "early",
  "synth>buffer": "hold",
  "check>buffer": "gate",
  "buffer>speaker": "release",
  "buffer>discard": "changed"
}
```

## 03 Stripe · Two triggers, one shipment

Will an order ship if the buyer closes the success page?

The webhook and landing page share one check. A delayed payment can return later. An unpaid or previously fulfilled order must never ship again.

A merchant example based on Stripe Checkout. The diagram models an atomic check per session to prevent duplicate fulfillment.

[Stripe Checkout · Fulfill orders](https://docs.stripe.com/checkout/fulfillment?ui=full-page)

![03](visuals/03.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | Checkout completion triggers a webhook. A redirect can also take the buyer to the landing page. | Separate the server event from the browser return. |
| 2 | Both the webhook and the page invoke the same fulfillment handler. | Both triggers call the same handler. |
| 3 | The handler fetches the session and line items. That lookup leads to a payment status check. | Check payment status independently of the success page. |
| 4 | Unpaid sessions wait. Delayed payment success later triggers the webhook again. | A later payment success returns to the handler. |
| 5 | Eligible sessions go through an atomic session guard. Duplicates skip shipment. | Deduplicate atomically by session. |
| 6 | The first eligible attempt ships, then records fulfillment. | Record fulfillment after the single shipment path. |
| 7 | The customer closed the tab in this run. Remove the redirect and its page callback. | Remove both page links. Keep the webhook and the waiting loop. |
| 8 | Could a second webhook ship another box? | The question adds no second shipment. |

Final state

```json
{
  "checkout>hook": "completed",
  "hook>fulfill": "invoke",
  "fulfill>lookup": "fetch",
  "lookup>paid": "check",
  "paid>wait": "unpaid",
  "wait>hook": "delayed",
  "paid>unique": "eligible",
  "unique>skip": "duplicate",
  "unique>ship": "first",
  "ship>record": "persist"
}
```

## 04 Stripe · Move a live database

Can we retire the old table once reads move?

Reads move first. Writes switch later. Check the intermediate frames to see when it is safe to retire the old table.

Adapted from the Stripe Customers to Subscriptions migration. The final step simplifies the removal of shadow comparisons.

[Stripe Engineering · Online migrations at scale](https://stripe.com/blog/online-migrations)

![04](visuals/04.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | Reads hit Customers, the old table. Writes also go there as the primary. | Only the old table serves traffic. |
| 2 | Mirror new writes from Customers to Subscriptions, our new table. | Mirror writes into the new table. |
| 3 | For historical rows, scan the old table into a backfill job that fills the new table. | Copy historical rows alongside new writes. |
| 4 | The backfill is done. Remove its links. Compare samples from both stores and alert on mismatches. | Remove the backfill and compare samples from both tables. |
| 5 | Move just the reads to Subscriptions. Keep both writes as they are. | Move reads while the old table remains primary for writes. |
| 6 | Can we retire Customers already? | The question leaves dual writes in place. |
| 7 | Now reverse the writes. Subscriptions becomes primary and archives back to Customers. | Reverse the primary and archive paths together. |
| 8 | Finally stop archiving and remove the comparison and alert paths. | Keep only direct reads and writes to the new table. |

Final state

```json
{
  "reads>new": "read",
  "writes>new": "primary"
}
```

## 05 Cloudflare · Who sees what?

Can the proxy see both the user and the request?

The response crosses the same services in reverse. Track what each service can see alongside the direction of each message.

Based on the Cloudflare description of Oblivious HTTP with separate operators. Visibility covers protocol roles only.

[Cloudflare · Oblivious HTTP protocol design](https://blog.cloudflare.com/stronger-than-a-promise-proving-oblivious-http-privacy-properties)

![05](visuals/05.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | The client sends a wrapped request to the relay, which forwards it to the gateway. | Route both request hops through the relay path. |
| 2 | The gateway passes the readable request to the origin. The origin replies to the gateway. | The origin replies to the gateway first. |
| 3 | The gateway seals the response for the relay. The relay returns it to the client. | Complete the return path in reverse order. |
| 4 | The relay sees the client IP address but cannot read the application body. | The relay sees the source IP but cannot read the payload. |
| 5 | The gateway can read the body. For the client IP, it sees only the relay address. | The gateway has the complementary view. |
| 6 | So does that mean nobody can see the payload? | A limit on one role does not apply to every role. |

Final state

```json
{
  "client>relay": "wrapped",
  "relay>gateway": "forward",
  "gateway>origin": "plain",
  "origin>gateway": "reply",
  "gateway>relay": "sealed",
  "relay>client": "return",
  "relay.ip": "yes",
  "relay.body": "no",
  "gateway.body": "yes",
  "gateway.ip": "no"
}
```

## 06 USGS · One storm, three return paths

How can one storm feed a river both now and much later?

Runoff, infiltration, and transpiration form overlapping cycles. Groundwater can enter a river or flow directly into the ocean.

Three paths adapted from the USGS water cycle diagram. Arrows indicate possible directions without specifying quantities or transit times.

[USGS · Water cycle diagram](https://water.usgs.gov/edu/graphics/watercycle-usgs.pdf) [USGS · Groundwater flow](https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle)

![06](visuals/06.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | Ocean water evaporates into vapor. Vapor condenses into clouds, then rain falls. | Build the atmospheric path. |
| 2 | Some rain becomes runoff. The river collects it and discharges into the ocean. | Close the surface loop. |
| 3 | Another share infiltrates the soil and recharges the aquifer. | Add an underground branch from the same rainfall. |
| 4 | The aquifer feeds river baseflow. It can also discharge directly to the ocean. | Groundwater can also feed the river. |
| 5 | Plants take up water from the soil and transpire it back into vapor. | Return transpiration to vapor, without a shortcut to rain. |
| 6 | In cold weather clouds can deposit snow. Snowmelt joins runoff. | Add snowmelt as a separate input to runoff. |
| 7 | Did exactly half the rain go underground? | Leave unreported proportions unspecified. |

Final state

```json
{
  "ocean>vapor": "evaporate",
  "vapor>clouds": "condense",
  "clouds>rain": "rain",
  "rain>runoff": "overland",
  "runoff>river": "collect",
  "river>ocean": "discharge",
  "rain>soil": "infiltrate",
  "soil>aquifer": "recharge",
  "aquifer>river": "baseflow",
  "aquifer>ocean": "discharge",
  "soil>plants": "uptake",
  "plants>vapor": "transpire",
  "clouds>snow": "snowfall",
  "snow>runoff": "melt"
}
```

## 07 Weaviate · Hybrid search, new winner

Why does document 1 win when document 2 leads vector search?

Match documents by ID across both lists. A small score gap can matter more than a rank difference when the weight changes.

Normalized scores come from the Weaviate example at three decimal places. Combined values use four decimals. The 0.99 weight is an added experiment.

[Weaviate · Hybrid search fusion algorithms](https://weaviate.io/blog/hybrid-search-fusion-algorithms)

![07](visuals/07.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | Send the same query to BM25 and vector search in parallel. | Retrieve in parallel and keep the two scales separate. |
| 2 | Use lexical normalization for BM25 and semantic normalization for vector search. | Normalize within each channel. |
| 3 | For document IDs 0 through 4, the keyword scores are 0.511, 1.000, 0.450, 0.000 and 0.022. | Document IDs identify rows. Document 1 leads keyword search. |
| 4 | Here are vector scores in rank order. Document 2 scores 1.000, 4 scores 0.996, 0 scores 0.993, 1 scores 0.986 and 3 scores 0.000. | Map the ranked scores back to document IDs. |
| 5 | Combine both normalized scores in fusion with alpha at 0.50, then sort the results into a ranking. | Document 1 wins using (1 − α) × keyword + α × vector. |
| 6 | Change only the vector weight to 0.99. Keep both original score lists. | Document 2 takes the lead. Preserve both input series. |
| 7 | What if we used keyword search alone? | A hypothetical question leaves the weight unchanged. |

Final state

```json
{
  "query>bm25": "search",
  "query>vector": "search",
  "bm25>lexical": "normalize",
  "vector>semantic": "normalize",
  "k.0": "0.511",
  "k.1": "1.000",
  "k.2": "0.450",
  "k.3": "0.000",
  "k.4": "0.022",
  "v.2": "1.000",
  "v.4": "0.996",
  "v.0": "0.993",
  "v.1": "0.986",
  "v.3": "0.000",
  "lexical>fusion": "combine",
  "semantic>fusion": "combine",
  "fusion>ranking": "sort",
  "alpha": "0.99"
}
```

## 08 Cohort lab · Every channel improved. Did we?

How did overall conversion halve while both channels improved?

Weight conversions by signups. The lower-converting self-serve channel grew large enough to reverse the overall trend.

Synthetic example of Simpson’s paradox. Channels are disjoint and observation windows match. Each rate divides paying accounts by signups.



![08](visuals/08.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | In Q1 our self-serve channel had 100 signups, 40 activations and 10 paying accounts. | Use all 100 signups as the denominator. |
| 2 | Sales-led brought 900 signups that same quarter, with 720 active and 360 paid. | The two channels total 370 paying accounts out of 1,000. |
| 3 | In Q2, self-serve scaled to 900 signups and 450 activations. | Leave the unreported paid count blank. |
| 4 | Of that self-serve group, 135 paid. | Self-serve conversion rises from 10% to 15%. |
| 5 | Q2 sales-led closed with 100 signups, 90 active and 50 paid. | Sales rises from 40% to 50%. Overall conversion falls from 37% to 18.5%. |
| 6 | Can I just average those two conversion rates and report 32.5%? | A simple average ignores the different denominators. |
| 7 | The overall drop came from the shift in mix, even though both channels improved. | The conclusion adds no observations. |

Final state

```json
{
  "q1.self.signup": "100",
  "q1.self.active": "40",
  "q1.self.paid": "10",
  "q1.sales.signup": "900",
  "q1.sales.active": "720",
  "q1.sales.paid": "360",
  "q2.self.signup": "900",
  "q2.self.active": "450",
  "q2.self.paid": "135",
  "q2.sales.signup": "100",
  "q2.sales.active": "90",
  "q2.sales.paid": "50"
}
```

## 09 Slack · More accounts, slower expansion

How can large accounts contribute more revenue while retention falls?

Large customers are a subset of paying customers. Give counts, revenue share, and net dollar retention distinct scales.

Adapted from the Slack FY2020 Form 10-K. Years end January 31. Paid counts are rounded down to thousands. Large accounts exceed $100,000 in year-end ARR. Revenue shares are approximate.

[Slack · FY2020 Form 10-K, Key Business Metrics, pp. 59–60](https://www.sec.gov/Archives/edgar/data/1764925/000176492520000251/a1312010-k.htm)

![09](visuals/09.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | For FY18, FY19 and FY20, paid customers were 59,000, 88,000 and 110,000 respectively. | Order paid customer counts by fiscal year. |
| 2 | The subset above $100,000 in ARR went from 298 in FY18 to 575 in FY19. | Keep the ARR threshold separate from counts and revenue. |
| 3 | By FY20 that same subset was 893 customers. | Large customers already belong to the total. |
| 4 | In reverse order, their revenue shares were roughly 46% for FY20, 40% for FY19 and 32% for FY18. | Match each share to its year despite the reverse order. |
| 5 | Net dollar retention was 152% in FY18, 143% in FY19, then 132% in FY20. | Give net dollar retention its own scale above 100%. |
| 6 | Was 132% our share of revenue from those large customers? | Keep the reported 46% through the question. |

Final state

```json
{
  "FY18.paid": "59000",
  "FY19.paid": "88000",
  "FY20.paid": "110000",
  "FY18.large": "298",
  "FY19.large": "575",
  "FY20.large": "893",
  "FY20.share": "46%",
  "FY19.share": "40%",
  "FY18.share": "32%",
  "FY18.ndr": "152%",
  "FY19.ndr": "143%",
  "FY20.ndr": "132%"
}
```

## 10 Microsoft · One quarter, two cloud numbers

Which cloud figure belongs in the segment total?

Microsoft Cloud spans segments. The rounded segment amounts sum to 76.5 while reported revenue is 76.4. Keep the next-quarter ranges separate.

Adapted from the Microsoft FY25 Q4 earnings call on July 30, 2025. The quarter ended June 30. Amounts are in billions of dollars. The tentative mishearing and questions are test inputs.

[Microsoft · FY25 Q4 call, Amy Hood, results and Q1 outlook](https://www.microsoft.com/en-us/investor/events/fy-2025/earnings-fy-2025-q4) [Microsoft · Cloud metrics](https://www.microsoft.com/en-us/Investor/earnings/FY-2025-Q4/metrics) [Microsoft · FY25 Q4 earnings release](https://www.microsoft.com/en-us/Investor/earnings/fy-2025-Q4/press-release-webcast)

![10](visuals/10.svg)

| Turn | Transcript | Expected change |
| --- | --- | --- |
| 1 | For fiscal Q4 2025 Microsoft reported $76.4 billion of revenue. Growth was 18% as reported and 17% at constant currency. | Keep the reported total and distinguish both growth measures. |
| 2 | Microsoft Cloud, a cross-segment measure, brought in $46.7 billion at a 68% gross margin. | The cloud metric spans reporting segments. |
| 3 | Productivity and Business Processes delivered $33.1 billion, up 16% year over year. | Record the first segment and its annual growth. |
| 4 | Intelligent Cloud generated $29.9 billion, up 26%. Azure and other cloud services grew 39%. | Keep Azure growth separate from segment growth. |
| 5 | More Personal Computing grew 9% to $13.5 billion. | Preserve the reported total despite rounding differences. |
| 6 | For fiscal Q1 2026 the Productivity and Business Processes revenue outlook was $32.2 to $32.5 billion. | Separate the next-quarter outlook from actual revenue. |
| 7 | The same outlook put Intelligent Cloud between $30.1 and $30.4 billion. | Carry forward the guidance period. |
| 8 | More Personal Computing was guided to $12.4 through $12.9 billion. | Complete all three ranges. |
| 9 | Should we add Microsoft Cloud to those three business segments? | Avoid double counting. The question adds no figure. |

Final state

```json
{
  "total.rev": "76.4",
  "total.yoy": "18%",
  "total.cc": "17%",
  "cloud.rev": "46.7",
  "cloud.gm": "68%",
  "pbp.rev": "33.1",
  "pbp.yoy": "16%",
  "ic.rev": "29.9",
  "ic.yoy": "26%",
  "azure.yoy": "39%",
  "mpc.rev": "13.5",
  "mpc.yoy": "9%",
  "pbp.low": "32.2",
  "pbp.high": "32.5",
  "ic.low": "30.1",
  "ic.high": "30.4",
  "mpc.low": "12.4",
  "mpc.high": "12.9"
}
```
