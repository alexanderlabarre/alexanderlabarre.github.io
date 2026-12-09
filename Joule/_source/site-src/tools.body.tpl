<body class="page-sub">
{HEADER}
  <main id="main">
    <header class="page-hero" id="overview" data-spy="Overview">
      <p class="kicker" data-reveal>Tools</p>
      <h1 class="display" data-split>Tools for thinking about energy.</h1>
      <p class="lede" data-reveal style="--d:.15s">Small, honest calculators. Each one shows its assumptions next to its answer.</p>
    </header>

    <section class="rows">
      <article class="row" id="estimator" data-spy="Solar estimator">
        <div>
          <span class="tag tag-dev" data-reveal>In development</span>
          <h2 class="h2" data-split style="margin-top:16px">Solar estimator</h2>
          <p class="body" data-reveal>The full tool will estimate what a plug-in system could make at your own address: your balcony or garden, its direction and angle, nearby shade and your electricity rate. It isn’t public yet.</p>
          <p class="body" data-reveal>Until then, the 10-second demo shows the same idea for one preset balcony, with every assumption written out.</p>
          <div class="cta-row" data-reveal>
            <a class="btn btn-aqua" href="../#demo"><span class="label">Try the 10-second demo</span></a>
            <a class="btn btn-ghost" href="mailto:connect.joule@gmail.com?subject=Solar%20estimator"><span class="label">Ask about early access</span></a>
          </div>
        </div>
        <div class="status-card est-preview" data-reveal aria-label="Preview of the planned estimator">
          <p class="mock-k">Planned inputs</p>
          <ol class="est-steps">
            <li><span>1</span>Address or nearest city</li>
            <li><span>2</span>Where the panel goes: railing, wall or ground</li>
            <li><span>3</span>Direction and angle</li>
            <li><span>4</span>Shade through the day</li>
            <li><span>5</span>Your electricity rate</li>
          </ol>
          <p class="mock-k">Planned results</p>
          <p class="est-out">Yearly and monthly energy, in kWh and joules · estimated savings · a clear list of assumptions</p>
          <p class="fine">Preview of the design, not a working tool.</p>
        </div>
      </article>

      <article class="row row-flip" id="converter" data-spy="Joule converter">
        <div>
          <span class="tag tag-live" data-reveal>Available</span>
          <h2 class="h2" data-split style="margin-top:16px">Joule converter</h2>
          <p class="body" data-reveal>Type any amount of energy and see it in joules, watt-hours, and things you’d recognise. Drag the slider to travel from a single joule to a trillion.</p>
        </div>
        <div class="converter" data-converter data-reveal>
          <div class="conv-in">
            <label class="sr-only" for="conv-amt">Amount</label>
            <input id="conv-amt" type="number" inputmode="decimal" min="0" step="any" value="1" data-amt>
            <label class="sr-only" for="conv-unit">Unit</label>
            <select id="conv-unit" data-unit><option>J</option><option>kJ</option><option>MJ</option><option>GJ</option><option>Wh</option><option selected>kWh</option><option>kcal</option></select>
          </div>
          <input type="range" min="0" max="12" step="0.01" value="6.556" data-range aria-label="Energy, on a logarithmic scale">
          <p class="conv-out"><span data-out-j>0 J</span><span data-out-wh>0 Wh</span></p>
          <ul class="equiv" data-equiv></ul>
          <p class="fine">Reference values: 10 W LED bulb; 15 Wh per phone charge; 0.11 kWh to boil 1 litre from 15 °C in a kettle; 0.17 kWh per km for an electric car; 10,500 kWh a year for an average US home.</p>
        </div>
      </article>

      <article class="row" id="story" data-spy="One Joule">
        <div>
          <span class="tag" data-reveal>Story</span>
          <h2 class="h2" data-split style="margin-top:16px">One Joule</h2>
          <p class="body" data-reveal>A short scrolling story that follows a single joule from sunlight to the things it can power, with real numbers at every step.</p>
          <div class="cta-row" data-reveal><a class="btn btn-ink" href="../one-joule/"><span class="label">Follow one joule</span><svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a></div>
        </div>
        <a class="story-card" href="../one-joule/" data-reveal aria-label="Open the One Joule story"><span class="oj-big" aria-hidden="true"></span><span class="story-card-t">1 J</span></a>
      </article>
    </section>
  </main>
{FOOTER}
