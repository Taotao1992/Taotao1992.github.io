---
layout: default
title: Publications
permalink: /publications/
---

# Publications

<div class="small">(Grouped by year; <strong>Taotao Cai</strong> is highlighted.)</div>

<div class="section-intro">
  <h2>Publication Profile</h2>
  <p>30+ peer-reviewed outputs with strong representation in CORE A* and high-impact journals, spanning graph learning, trustworthy AI, and applied intelligent systems.</p>
  <div class="chip-row">
    <span class="chip">CORE A*</span>
    <span class="chip">TKDE / ICDE</span>
    <span class="chip">Graph Learning</span>
    <span class="chip">Applied AI</span>
  </div>
</div>

{% assign pubs = site.data.publications -%}
{%- assign groups = pubs | group_by: "year" | sort: "name" | reverse -%}
{%- assign older_years = "" -%}
{%- assign older_count = 0 -%}
{%- for g in groups -%}
  {%- assign y = g.name | plus: 0 -%}
  {%- if y < 2022 -%}
    {%- assign older_years = older_years | append: g.name | append: "," -%}
    {%- assign older_count = older_count | plus: g.items.size -%}
  {%- endif -%}
{%- endfor -%}
{%- assign older_len = older_years.size | minus: 1 %}

<div class="pubs">
  <div class="pubs-toolbar">
    <div class="pubs-years" role="tablist" aria-label="Filter publications by year">
      <button class="pubs-year-btn is-active" type="button" role="tab" aria-selected="true" data-year="all">All <span>{{ pubs.size }}</span></button>
      {%- for g in groups -%}{%- assign y = g.name | plus: 0 -%}{%- if y >= 2022 %}
      <button class="pubs-year-btn" type="button" role="tab" aria-selected="false" data-year="{{ g.name }}">{{ g.name }} <span>{{ g.items.size }}</span></button>
      {%- endif -%}{%- endfor -%}
      {%- if older_count > 0 %}
      <button class="pubs-year-btn" type="button" role="tab" aria-selected="false" data-year="{{ older_years | slice: 0, older_len }}">Before 2022 <span>{{ older_count }}</span></button>
      {%- endif %}
    </div>
    <div class="pubs-search" role="search">
      <svg class="pubs-search-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M11.4 10.2a5 5 0 1 0-1.2 1.2l3.2 3.2a.85.85 0 0 0 1.2-1.2l-3.2-3.2zm-4.9.9a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z" fill="currentColor"/></svg>
      <label class="sr-only" for="pubs-search-input">Search publications</label>
      <input id="pubs-search-input" type="search" autocomplete="off" placeholder="Search by title, author, venue, or keyword" />
    </div>
  </div>
  <p class="pubs-status" aria-live="polite"></p>
{% for g in groups %}
<section class="pub-year-section" data-year="{{ g.name }}">
<h2 class="pub-year"><span>{{ g.name }}</span></h2>
<div class="pub-cards">
{%- for p in g.items %}
{% include pub-card.html pub=p %}
{%- endfor %}
</div>
</section>
{% endfor %}
  <dialog class="pub-lightbox" id="pub-lightbox" aria-label="Enlarged figure">
    <button class="pub-lightbox-close" type="button" aria-label="Close">&times;</button>
    <img alt="" />
    <p class="pub-lightbox-caption"></p>
  </dialog>
</div>

<hr/>

# Patents

<ul>
  <li>PCT/CN2015/081145 — REJECT RATE-CONTROLLABLE METROPOLIS-HASTINGS GRAPH SAMPLING ALGORITHM. <a class="inline-link" href="http://zljs.wx.jiangdu.gov.cn/patent/view.html?patid=PCT/CN2015/081145&sc=&q=in%3A%28CAI%2C%20Taotao%20%E8%94%A1%E6%B6%9B%E6%B6%9B%29&fq=&sort=&sortField=&page=1&rows=10">View</a></li>
  <li>PCT/CN2015/081146 — DISTANCE-BASED ALGORITHM FOR SOLVING REPRESENTATIVE NODE SET IN TWO DIMENSIONAL SPACE. <a class="inline-link" href="http://zljs.wx.jiangdu.gov.cn/patent/view.html?patid=PCT/CN2015/081146&sc=&q=in%3A%28CAI%2C%20Taotao%20%E8%94%A1%E6%B6%9B%E6%B6%9B%29&fq=&sort=&sortField=&page=1&rows=10">View</a></li>
  <li>PCT/CN2015/079176 — COMMUNITY SEARCH ALGORITHM BASED ON K-KERNEL. <a class="inline-link" href="http://zljs.wx.jiangdu.gov.cn/patent/view.html?patid=PCT/CN2015/079176&sc=&q=in%3A%28CAI%2C%20Taotao%20%E8%94%A1%E6%B6%9B%E6%B6%9B%29&fq=&sort=&sortField=&page=1&rows=10">View</a></li>
  <li>PCT/CN2016/085242 — METHOD AND DEVICE FOR ESTIMATING USER INFLUENCE IN SOCIAL NETWORK USING GRAPH SIMPLIFICATION TECHNIQUE. <a class="inline-link" href="http://zljs.wx.jiangdu.gov.cn/patent/view.html?patid=PCT/CN2016/085242&sc=&q=in%3A%28CAI%2C%20Taotao%20%E8%94%A1%E6%B6%9B%E6%B6%9B%29&fq=&sort=&sortField=&page=1&rows=10">View</a></li>
  <li>PCT/CN2015/081147 — GENERALIZED MAXIMUM-DEGREE RANDOM WALK GRAPH SAMPLING ALGORITHM. <a class="inline-link" href="http://zljs.wx.jiangdu.gov.cn/patent/view.html?patid=PCT/CN2015/081147&sc=&q=in%3A%28CAI%2C%20Taotao%20%E8%94%A1%E6%B6%9B%E6%B6%9B%29&fq=&sort=&sortField=&page=1&rows=10">View</a></li>
</ul>
