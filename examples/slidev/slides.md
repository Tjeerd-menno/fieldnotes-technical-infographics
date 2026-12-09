---
theme: default
title: The request has a second life
info: A Fieldnotes talk about asynchronous request-reply
layout: default
class: cover
colorSchema: light
routerMode: hash
wakeLock: false
favicon: ./fieldnotes.svg
fonts:
  provider: none
monaco: false
drawings:
  enabled: false
---

<div class="cover-layout">
  <div>
    <p class="eyebrow">Fieldnotes / Systems</p>
    <h1>The request has a<br><em>second life.</em></h1>
    <p class="standfirst">Designing the handoff between an HTTP response and a long-running job.</p>
  </div>
  <div class="receipt" aria-hidden="true">
    <p class="eyebrow">POST /exports</p>
    <strong>202</strong>
    <p class="receipt-status">Accepted</p>
    <p class="receipt-location">↳ /operations/42</p>
  </div>
</div>
<footer class="folio"><span>Asynchronous request-reply</span><span>01 / 05</span></footer>

<!--
Use a report export as the running example. The client can leave after receiving a receipt and check the same operation later. RFC 9110 §15.3.3 defines what HTTP 202 tells that client.
-->

---
class: paper
clicks: 2
---

<script setup>
import { DeliveryFigure } from './figures/delivery';
</script>

<p class="eyebrow">01 / The handoff</p>

# One request, two paths

<ReactFigure :component="DeliveryFigure" :stage="$clicks" />

<footer class="folio"><span>Advance to follow the worker, then the client</span><span>02 / 05</span></footer>

<!--
Start with the immediate response. Advance once to trace the job to the worker. Advance again to show polling. Polling can begin while the worker is still running. This diagram separates the two paths so they can be discussed one at a time.
-->

---
class: paper
---

<p class="eyebrow">02 / The HTTP contract</p>

# Give the client an address

<p class="deck-subtitle">A status URL gives the client a way to check the same operation later.</p>

<div class="wire-exchanges">
  <section>
    <span class="exchange-label">Submit the job</span>
    <pre><code><strong>POST /exports</strong>&#10;&#10;202 Accepted&#10;Location: /operations/42&#10;Retry-After: 5</code></pre>
    <p>Return the status URL and suggest when to check it.</p>
  </section>
  <section>
    <span class="exchange-label">Check progress</span>
    <pre><code><strong>GET /operations/42</strong>&#10;&#10;200 OK&#10;Content-Type: application/json&#10;{"state":"running"}</code></pre>
    <p>The body reports the job state. Here, 200 means the status read succeeded.</p>
  </section>
</div>

<footer class="folio"><span>Illustrative API contract</span><span>03 / 05</span></footer>

<!--
The paths, operation ID, field name, and five-second delay are examples for this deck. The contract is inspired by the Azure Architecture Center's asynchronous request-reply pattern.
-->

---
class: paper
---

<script setup>
import { OutcomeFigure } from './figures/delivery';
</script>

<p class="eyebrow">03 / The result</p>

# Design the end of polling

<div class="outcome-layout">
  <dl>
    <dt>While the job is running</dt>
    <dd>Keep reporting a clear status so the client knows when to check again.</dd>
    <dt>When the job finishes</dt>
    <dd>Expose a terminal state and enough detail for the client to show the result or explain the failure.</dd>
  </dl>
  <ReactFigure :component="OutcomeFigure" />
</div>

<footer class="folio"><span>Give both terminal states an explicit next action</span><span>04 / 05</span></footer>

<!--
Talk through both ends of the branch. This example only depicts success and failure. Document other terminal states, such as cancellation, if the system supports them.
-->

---
class: cover closing
---

<p class="eyebrow">Fieldnotes / Design review</p>

# Can the client pick up<br>where it left off?

<dl class="review">
  <div><dt>Accept</dt><dd>Where does the submission response tell the client to look?</dd></div>
  <div><dt>Track</dt><dd>How does the client tell pending work from a terminal outcome?</dd></div>
  <div><dt>Finish</dt><dd>What can the client do with each terminal outcome?</dd></div>
</dl>

<footer class="folio">
  <span><a href="https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.3">HTTP 202</a> · <a href="https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply">Asynchronous request-reply pattern</a></span>
  <span>05 / 05</span>
</footer>

<!--
Use the three questions to review one endpoint from the audience's own system.
-->
