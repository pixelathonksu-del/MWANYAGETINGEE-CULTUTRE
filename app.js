(function () {
  "use strict";

  const data = window.OMOGUSII_DATA;
  if (!data) {
    throw new Error("Omogusii page data did not load. Check that stories.js is included before app.js.");
  }
  const imageData = window.OMOGUSII_IMAGE_DATA;
  if (!imageData) {
    throw new Error("Omogusii image data did not load. Check that image-data.js is included before app.js.");
  }

  const views = Array.from(document.querySelectorAll(".view"));
  const topicLookup = new Map();
  const groupByTopic = new Map();
  const groupNav = ["history", "life", "entry", "library", "language"];
  const mainRoutes = {
    home: "v-home",
    history: "v-history",
    language: "v-language",
    entry: "v-entry",
    community: "v-community",
    library: "v-library",
    life: "v-life",
    contribute: "v-contribute",
    style: "v-style",
    search: "v-library"
  };
  let toastTimer;
  let contributionDraft;

  const contributionTypes = [
    { value: "story", label: "Story", description: "A tale, memory or family account" },
    { value: "song", label: "Song or recording", description: "Audio of a song, speech or greeting" },
    { value: "recipe", label: "Recipe or craft", description: "Food, weaving, carving or beadwork" },
    { value: "photograph", label: "Photograph", description: "Pictures with what you know about them" },
    { value: "word", label: "A word", description: "An Ekegusii word, its meaning and an example" }
  ];

  const contributionSteps = [
    "What you share",
    "The details",
    "Who can see it",
    "Review and send"
  ];

  data.groups.forEach((group, groupIndex) => {
    group.topics.forEach((topic) => {
      topicLookup.set(topic.slug, topic);
      groupByTopic.set(topic.slug, groupIndex);
    });
  });
  data.home.lifeCycle.topics.forEach((topic) => {
    if (!topicLookup.has(topic.slug)) {
      topicLookup.set(topic.slug, topic);
      groupByTopic.set(topic.slug, 1);
    }
  });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function link(slug, label, className) {
    return `<a${className ? ` class="${escapeHtml(className)}"` : ""} href="#/${escapeHtml(slug)}">${escapeHtml(label)}</a>`;
  }

  function buttonLink(slug, label, className) {
    return link(slug, label, `btn ${className || ""}`.trim());
  }

  function renderImageCard(image) {
    return `
      <figure class="theme-image-card">
        <img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.title)}" loading="lazy" decoding="async">
        <figcaption>
          <strong>${escapeHtml(image.title)}</strong>
          <span class="image-credit">
            ${escapeHtml(image.creator)} ·
            <a href="${escapeHtml(image.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(image.license)}</a> ·
            <a href="${escapeHtml(image.source)}" target="_blank" rel="noopener noreferrer">Source</a>
          </span>
        </figcaption>
      </figure>`;
  }

  function renderThemeImages(theme, title) {
    const imageId = imageData.libraryEntryBackgrounds?.[theme] || imageData.backgrounds[theme];
    if (!imageId) return "";
    const image = imageData.assets[imageId];
    if (!image) throw new Error(`Image asset "${imageId}" is missing from image-data.js.`);

    return `
      <aside class="page-background-credit" aria-label="Background image credit for ${escapeHtml(title)}">
        <span class="eyebrow">Page background</span>
        <strong>${escapeHtml(image.title)}</strong>
        <span class="image-credit">
            ${escapeHtml(image.creator)} ·
            <a href="${escapeHtml(image.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(image.license)}</a> ·
            <a href="${escapeHtml(image.source)}" target="_blank" rel="noopener noreferrer">Source</a>
        </span>
        ${image.context ? `<span class="page-visual-context">${escapeHtml(image.context)}</span>` : ""}
      </aside>`;
  }

  function renderPlantGallery() {
    const backgroundId = imageData.backgrounds.healing;
    const imageIds = (imageData.themes.healing || []).filter((id) => id !== backgroundId);
    if (!imageIds.length) return "";
    const images = imageIds.map((id) => {
      const image = imageData.assets[id];
      if (!image) throw new Error(`Image asset "${id}" is missing from image-data.js.`);
      return image;
    });

    return `
      <section class="section-block theme-images plant-image-archive" aria-label="Medicinal plant photographs">
        <div class="section-heading">
          <div><p class="eyebrow">Visual archive</p><h2>Medicinal plant photographs</h2></div>
          <p>Botanical reference images are shown separately from the historical and cultural record.</p>
        </div>
        <div class="theme-image-grid">${images.map(renderImageCard).join("")}</div>
      </section>`;
  }

  function renderPublicationShelf() {
    return `
      <section class="section-block publication-shelf" aria-labelledby="publication-shelf-title">
        <div class="section-heading">
          <div><p class="eyebrow">Books and regional sources</p><h2 id="publication-shelf-title">Reading about Ekegusii and Kisii</h2></div>
          <p>Some entries are regional background rather than Ekegusii-specific works. These original catalog illustrations are not publisher cover scans; cover reuse rights were not established.</p>
        </div>
        <div class="publication-grid">
          ${imageData.publications.map((publication, index) => `
            <article class="publication-card">
              <div class="publication-cover publication-cover-${index % 4}" role="img" aria-label="Original catalog artwork for ${escapeHtml(publication.title)}; not the publisher cover">
                <span class="publication-cover-kicker">Omogusii · reading list</span>
                <span class="publication-cover-title">${escapeHtml(publication.title)}</span>
                <span class="publication-cover-author">${escapeHtml(publication.author)}</span>
                <span class="publication-cover-note">Catalog artwork · not original cover</span>
              </div>
              <div class="publication-copy">
                <p class="eyebrow">${escapeHtml(publication.kind)} · ${escapeHtml(publication.year)}</p>
                <h3>${escapeHtml(publication.title)}</h3>
                <p>${escapeHtml(publication.description)}</p>
                <a href="${escapeHtml(publication.url)}" target="_blank" rel="noopener noreferrer">Open source record</a>
              </div>
            </article>`).join("")}
        </div>
      </section>`;
  }

  function topicIcon(slug) {
    const icons = {
      history: '<path d="M5 4h13v16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M4 17h14M8 8h6"/>',
      origins: '<path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3Z"/><path d="M9 4v13m6-10v13"/>',
      people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6m1-14a3 3 0 0 1 0 6m2 2c2 .7 3 2.2 3 4"/>',
      housing: '<path d="m3 11 9-7 9 7v9h-6v-6H9v6H3Z"/>',
      learning: '<path d="M3 5h7a3 3 0 0 1 3 3v12a3 3 0 0 0-3-3H3Zm18 0h-5a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h5Z"/>',
      work: '<path d="M12 21V11m0 4c-4 0-7-2.5-7-6 4 0 7 2.5 7 6Zm0-3c0-3.5 3-6 7-6 0 3.5-3 6-7 6Z"/>',
      craft: '<path d="M8 12V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v9c0 5-3 7-7 7h-1c-3 0-5-2-6-5l-2-5a2 2 0 0 1 4-1Z"/>',
      belief: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
      healing: '<path d="M20 4C10 4 5 8 4 17c5 2 13-1 16-13Z"/><path d="M4 20c3-5 7-8 12-11"/>',
      speech: '<path d="M4 5h16v12H9l-5 4Z"/>',
      drink: '<path d="M4 7h16l-2 13H6Zm0 0c0-2 3.6-4 8-4s8 2 8 4-3.6 4-8 4-8-2-8-4Zm8 4v9"/>',
      default: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10m-5-5h10"/>'
    };
    const type = {
      history: "history", origins: "origins", leadership: "people", clans: "people", places: "origins", famous: "people",
      housing: "housing", education: "learning", festivals: "drink", food: "housing", life: "belief",
      farming: "work", business: "belief", entry: "craft", religion: "belief", healing: "healing", rituals: "healing",
      language: "learning", norms: "speech", kinship: "people", conduct: "craft", justice: "history", drink: "drink"
    }[slug] || "default";
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[type]}</svg>`;
  }

  function renderTopicCard(topic) {
    return `
      <a class="topic-card" href="#/${escapeHtml(topic.slug)}">
        <span class="topic-card-icon">${topicIcon(topic.slug)}</span>
        <span class="topic-card-title">${escapeHtml(topic.title)}</span>
        <span class="topic-card-description">${escapeHtml(topic.description)}</span>
        <span class="topic-card-link" aria-hidden="true">Explore topic <span>→</span></span>
      </a>`;
  }

  function renderGroup(group, includeIntroduction) {
    return `
      <section class="topic-group" aria-labelledby="group-${escapeHtml(group.number)}">
        <div class="section-heading">
          <div>
            <p class="eyebrow">${escapeHtml(group.number)}</p>
            <h3 id="group-${escapeHtml(group.number)}">${escapeHtml(group.title)}</h3>
            ${includeIntroduction ? `<p>${escapeHtml(group.introduction)}</p>` : ""}
          </div>
        </div>
        <div class="cards topic-grid">${group.topics.map(renderTopicCard).join("")}</div>
      </section>`;
  }

  function renderHome() {
    const home = data.home;
    const heroImage = imageData.assets.mangaHills;
    const familyPhoto = imageData.assets.naftaliTemuFamily1968;
    if (!heroImage) throw new Error("The home hero image is missing from image-data.js.");
    if (!familyPhoto) throw new Error("The featured family photograph is missing from image-data.js.");
    return `
      <div class="page-home">
        <section class="hero hero-home" style="--home-hero-image: url('${escapeHtml(heroImage.src)}')">
          <div class="hero-copy">
            <p class="eyebrow">${escapeHtml(home.eyebrow)}</p>
            <h1>${escapeHtml(home.title)}</h1>
            <p>${escapeHtml(home.introduction)}</p>
            <div class="hero-actions">
              ${buttonLink("library", "Explore the archive")}
              ${buttonLink("contribute", "Share a memory", "ghost")}
            </div>
            <p class="hero-image-credit">Landscape photo:
              <a href="${escapeHtml(heroImage.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(heroImage.title)}</a>
              by ${escapeHtml(heroImage.creator)} ·
              <a href="${escapeHtml(heroImage.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(heroImage.license)}</a>
            </p>
          </div>
        </section>

        <figure class="home-photo-feature" aria-labelledby="home-photo-title">
          <img src="${escapeHtml(familyPhoto.src)}" alt="Naftali Temu with his whole family in the Kisii Hills, November 1968." loading="lazy" decoding="async">
          <figcaption class="home-photo-caption">
            <p class="eyebrow">From the photographic archive · November 1968</p>
            <h2 id="home-photo-title">Naftali Temu with his family</h2>
            <p>A family portrait from the Kisii Hills, preserved in the LIFE Photo Collection.</p>
            <p class="home-photo-credit">${escapeHtml(familyPhoto.creator)} · ${escapeHtml(familyPhoto.rights)}</p>
            <a href="${escapeHtml(familyPhoto.source)}" target="_blank" rel="noopener noreferrer">View the image source</a>
          </figcaption>
        </figure>
        ${renderThemeImages("home", "Home")}

        <section class="home-highlights" aria-label="Featured archive items">
          <article class="proverb-panel">
            <p class="eyebrow">${escapeHtml(home.proverb.label)}</p>
            <blockquote>
              <p class="proverb-original">“${escapeHtml(home.proverb.original)}”</p>
              <p class="proverb-translation">“${escapeHtml(home.proverb.translation)}”</p>
              <cite>${escapeHtml(home.proverb.explanation)}</cite>
            </blockquote>
          </article>
          <div class="fact-grid">
            ${home.facts.map((fact) => `
              <article class="fact-card">
                <span>${escapeHtml(fact.label)}</span>
                <strong>${escapeHtml(fact.value)}</strong>
              </article>`).join("")}
          </div>
        </section>

        <section class="trust-panel section-block">
          <div class="trust-copy">
            <p class="eyebrow">Community care</p>
            <h2>${escapeHtml(home.trust.title)}</h2>
          </div>
          <p class="trust-text">${escapeHtml(home.trust.text)}</p>
        </section>

        <section class="section-block archive-section" aria-labelledby="themes-title">
          <div class="section-heading split-heading">
            <div>
              <p class="eyebrow">Themes</p>
              <h2 id="themes-title">Begin where you are drawn.</h2>
            </div>
            <p>25 doorways into the archive, from the homestead and the farm to medicine, sport, trade and the rules of respect. Each one opens its own pages.</p>
          </div>
          ${data.groups.map((group) => renderGroup(group, false)).join("")}
        </section>

        <section class="feature-row section-block">
          <article class="photo-card">
            <div class="photo-placeholder" role="img" aria-label="${escapeHtml(home.dailyPhoto.title)}">
              <span class="photo-placeholder-label">${escapeHtml(home.dailyPhoto.title)}</span>
            </div>
            <div class="photo-card-copy">
              <p><strong>Photograph to come.</strong> ${escapeHtml(home.dailyPhoto.text.replace(/^Photograph to come\.\s*/i, ""))}</p>
            </div>
          </article>
          <article class="featured-story">
            <p class="eyebrow">${escapeHtml(home.featuredStory.eyebrow)}</p>
            <h2>${escapeHtml(home.featuredStory.title)}</h2>
            <p>${escapeHtml(home.featuredStory.text)}</p>
            <p class="story-credit">${escapeHtml(home.featuredStory.note)}</p>
            ${buttonLink(home.featuredStory.topic, "Read about basketry", "ghost")}
          </article>
        </section>

        <section class="section-block timeline-preview">
          <div class="section-heading split-heading">
            <div>
              <p class="eyebrow">Timeline teaser</p>
              <h2>${escapeHtml(home.timeline.title)}</h2>
            </div>
            <p>${escapeHtml(home.timeline.introduction)}</p>
          </div>
          <div class="timeline-list">
            ${home.timeline.items.map((item) => `
              <article class="timeline-item">
                <p class="eyebrow">${escapeHtml(item.period)}</p>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.text)}</p>
              </article>`).join("")}
          </div>
          ${buttonLink("history", "Open the full timeline", "ghost")}
        </section>

        <section class="life-preview section-block">
          <div class="section-heading split-heading">
            <div>
              <p class="eyebrow">Life cycle</p>
              <h2>${escapeHtml(home.lifeCycle.title)}</h2>
            </div>
            <p>${escapeHtml(home.lifeCycle.introduction)}</p>
          </div>
          <div class="life-preview-links">
            ${home.lifeCycle.topics.map(renderTopicCard).join("")}
          </div>
          ${buttonLink("life", "See the whole life cycle", "ghost")}
        </section>

        <section class="contribute-banner section-block">
          <div>
            <p class="eyebrow">Contribute</p>
            <h2>${escapeHtml(home.contribution.title)}</h2>
            <p>${escapeHtml(home.contribution.text)}</p>
          </div>
          <div class="contribute-actions">
            ${buttonLink("contribute", "Begin a contribution")}
            ${buttonLink("community", "Read the discussions", "ghost")}
          </div>
        </section>
      </div>`;
  }

  function renderHistory() {
    const group = data.groups[0];
    const history = data.historyPage;
    return `
      <div class="page-content">
        <header class="page-intro">
          <p class="eyebrow">Heritage · Timeline</p>
          <h1>${escapeHtml(history.title)}</h1>
          <p>${escapeHtml(history.introduction)}</p>
        </header>
        ${renderThemeImages("history", history.title)}
        <section class="section-block" aria-labelledby="timeline-title">
          <div class="section-heading">
            <div><p class="eyebrow">Timeline</p><h2 id="timeline-title">Select a milestone to read its source.</h2></div>
          </div>
          <p class="timeline-note">${escapeHtml(history.note)}</p>
        <div class="timeline-list timeline-full">
          ${history.milestones.map((item) => `
            <article class="timeline-item">
              <p class="eyebrow">${escapeHtml(item.period)} · ${escapeHtml(item.status)}</p>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.text)}</p>
              ${buttonLink(item.topic, "Read more", "ghost")}
            </article>`).join("")}
        </div>
        </section>
        <section class="section-block places-section" aria-labelledby="places-title">
          <div class="section-heading">
            <div><p class="eyebrow">Places</p><h2 id="places-title">Kisii and Nyamira counties</h2></div>
          </div>
          <div id="heritageMap" class="heritage-map" role="region" aria-label="Map of Kisii and Nyamira counties"></div>
          <p id="heritageMapFallback" class="incomplete-note" hidden>The interactive map is unavailable. Approximate place markers are listed below.</p>
          <p class="map-credit">Map data © OpenStreetMap contributors. ${escapeHtml(history.mapNote)}</p>
          <div class="cards places-grid">
            ${history.places.map((place) => `
              <article class="card">
                <h3>${escapeHtml(place.name)}</h3>
                <p>${escapeHtml(place.detail)}</p>
                ${buttonLink("history", "Open timeline", "ghost")}
              </article>`).join("")}
          </div>
        </section>
        ${renderGroup(group, true)}
      </div>`;
  }

  function renderLanguage() {
    const page = data.languagePage;
    return `
      <div class="page-content dictionary-page">
        <header class="page-intro">
          <p class="eyebrow">Language · Ekegusii</p>
          <h1>${escapeHtml(page.title)}</h1>
          <p>${escapeHtml(page.introduction)}</p>
        </header>
        ${renderThemeImages("language", page.title)}

        <form class="dictionary-search" id="dictionarySearch" role="search">
          <label for="dictionaryQuery">Search Ekegusii or English</label>
          <div class="dictionary-search-control">
            <input class="input" id="dictionaryQuery" type="search" placeholder="Search Ekegusii or English" autocomplete="off">
            <button class="btn" type="submit">Look up</button>
          </div>
          <p class="dictionary-result-count" id="dictionaryResultCount" aria-live="polite"></p>
        </form>

        <section class="dictionary-featured" aria-labelledby="featured-word-title">
          <div>
            <p class="eyebrow">${escapeHtml(page.featuredWord.translation)}</p>
            <h2 id="featured-word-title" lang="guz">${escapeHtml(page.featuredWord.term)}</h2>
            <p class="dictionary-pronunciation">${escapeHtml(page.featuredWord.pronunciation)}</p>
            <button class="btn ghost" type="button" disabled aria-label="Hear the word: recording pending">Hear the word</button>
            <p class="dictionary-recording-note">Recording pending</p>
          </div>
          <div class="dictionary-featured-meaning">
            <p class="dictionary-translation" lang="en">${escapeHtml(page.featuredWord.definition)}</p>
            <p>${escapeHtml(page.featuredWord.context)}</p>
            <p class="dictionary-source">${escapeHtml(page.featuredWord.source)}</p>
          </div>
        </section>

        <aside class="dictionary-related-phrase">
          <p class="eyebrow">Everyday phrase</p>
          <p><strong lang="guz">${escapeHtml(page.featuredWord.relatedPhrase.term)}</strong> <span lang="en">${escapeHtml(page.featuredWord.relatedPhrase.translation)}</span></p>
        </aside>

        <p class="dictionary-no-results" id="dictionaryNoResults" hidden>No matching words, phrases or proverbs.</p>

        <section class="section-block dictionary-section" aria-labelledby="phrases-title">
          <div class="section-heading"><div><p class="eyebrow">Everyday phrases</p><h2 id="phrases-title">Say it in Ekegusii</h2></div></div>
          <div class="dictionary-grid">${page.phrases.map((entry) => renderDictionaryCard(entry, "phrase")).join("")}</div>
        </section>

        <section class="section-block dictionary-section" aria-labelledby="proverbs-title">
          <div class="section-heading"><div><p class="eyebrow">Related proverbs</p><h2 id="proverbs-title">Wisdom in words</h2></div></div>
          <div class="dictionary-grid dictionary-proverbs">${page.proverbs.map((entry) => renderDictionaryCard(entry, "proverb")).join("")}</div>
        </section>

        <section class="section-block dictionary-section" aria-labelledby="words-title">
          <div class="section-heading"><div><p class="eyebrow">Related words</p><h2 id="words-title">Words for everyday life</h2></div></div>
          <div class="dictionary-grid">${page.words.map((entry) => renderDictionaryCard(entry, "word")).join("")}</div>
        </section>
        <p class="source-note">${escapeHtml(page.note)}</p>
      </div>`;
  }

  function renderDictionaryCard(entry, type) {
    return `
      <article class="dictionary-entry-card${type === "proverb" ? " dictionary-proverb-card" : ""}">
        <h3 lang="guz">${escapeHtml(entry.term)}</h3>
        <p class="dictionary-translation" lang="en">${escapeHtml(entry.translation)}</p>
        ${entry.explanation ? `<p>${escapeHtml(entry.explanation)}</p>` : ""}
      </article>`;
  }

  function renderMedicineCollection(page) {
    const renderEntry = (entry) => {
      return `
        <article class="card medicine-plant-card">
          <p class="eyebrow">${escapeHtml(entry.family)}</p>
          <h3 lang="guz">${escapeHtml(entry.gusiiName || "Gusii name not recorded")}</h3>
          <p><i>${escapeHtml(entry.scientific)}</i> · ${escapeHtml(entry.englishName)}</p>
          <p>${escapeHtml(entry.description)}</p>
          <p><strong>Reported plant part:</strong> ${escapeHtml(entry.partUsed)}</p>
          <p><strong>Habitat record:</strong> ${escapeHtml(entry.habitat)}</p>
          <p><strong>Reported traditional use:</strong> ${escapeHtml(entry.reportedUse)}</p>
          <p class="form-hint">${escapeHtml(entry.evidenceNote)}</p>
          <a href="https://powo.science.kew.org/results?q=${encodeURIComponent(entry.scientific)}" target="_blank" rel="noopener noreferrer">Check Kew botanical records</a>
          <a href="${escapeHtml(entry.source)}" target="_blank" rel="noopener noreferrer">Read the research source</a>
        </article>`;
    };

    return `
      <section class="section-block medicine-collection" aria-labelledby="medicine-collection-title">
        <div class="section-heading">
          <div><p class="eyebrow">Community knowledge and published records</p><h2 id="medicine-collection-title">Plants named in Abagusii research</h2></div>
          <p>Scientific families are shown as listed in the review. Local collection habitats are not specified for most plants; Kew links provide botanical distribution records.</p>
        </div>
        <div class="cards medicine-plant-grid">${page.plants.map(renderEntry).join("")}</div>
      </section>
      <section class="section-block" aria-labelledby="medicine-history-title">
        <div class="section-heading"><div><p class="eyebrow">History and lived memory</p><h2 id="medicine-history-title">Knowledge carried through families</h2></div></div>
        <div class="cards medicine-history-grid">
          ${page.history.map((item) => `
            <article class="card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p>${item.source ? `<a href="${escapeHtml(item.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.sourceLabel || "Read the source")}</a>` : ""}</article>`).join("")}
        </div>
      </section>
      <section class="section-block" aria-labelledby="medicine-healers-title">
        <div class="section-heading"><div><p class="eyebrow">Practitioners and community care</p><h2 id="medicine-healers-title">Healers, specialists and family care</h2></div></div>
        <div class="cards medicine-history-grid">
          ${page.healers.map((item) => `
            <article class="card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p><p class="form-hint">${escapeHtml(item.evidence)}</p></article>`).join("")}
        </div>
      </section>
      <section class="section-block" aria-labelledby="medicine-tools-title">
        <div class="section-heading"><div><p class="eyebrow">Objects and practice</p><h2 id="medicine-tools-title">Tools and materials in a personal account</h2></div></div>
        <p>${escapeHtml(page.toolsIntroduction)}</p>
        <div class="cards">
          ${page.tools.map((item) => `<article class="card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p></article>`).join("")}
        </div>
      </section>
      <section class="section-block" aria-labelledby="medicine-regions-title">
        <div class="section-heading"><div><p class="eyebrow">Kisii and Nyamira</p><h2 id="medicine-regions-title">Regional knowledge still to document</h2></div></div>
        <p>${escapeHtml(page.regionsIntroduction)}</p>
        <ul class="medicine-region-list">${page.regions.map((region) => `<li>${escapeHtml(region)}</li>`).join("")}</ul>
      </section>
      <section class="section-block" aria-labelledby="medicine-research-title">
        <div class="section-heading"><div><p class="eyebrow">Reading and research</p><h2 id="medicine-research-title">Sources for this collection</h2></div></div>
        <div class="cards">
          ${page.research.map((item) => `
            <article class="card">
              <p class="eyebrow">${escapeHtml(item.year)} · ${escapeHtml(item.kind)}</p>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.summary)}</p>
              <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Open publication record</a>
            </article>`).join("")}
        </div>
        <p class="incomplete-note">${escapeHtml(page.sourceVerificationNote)}</p>
      </section>
      <aside class="topic-detail medicine-ethics" aria-labelledby="medicine-ethics-title">
        <span class="topic-detail-mark" aria-hidden="true">!</span>
        <div><h2 id="medicine-ethics-title">Health, consent and cultural care</h2>
          ${page.ethics.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
          <p>${buttonLink("contribute", "Share an oral history", "ghost")}</p>
        </div>
      </aside>`;
  }

  function updateDictionaryResults() {
    const input = document.getElementById("dictionaryQuery");
    const count = document.getElementById("dictionaryResultCount");
    const empty = document.getElementById("dictionaryNoResults");
    if (!input || !count || !empty) return;

    const query = input.value.trim().toLocaleLowerCase();
    const entries = Array.from(document.querySelectorAll(".dictionary-entry-card"));
    let visibleCount = 0;
    entries.forEach((entry) => {
      const matches = !query || entry.textContent.toLocaleLowerCase().includes(query);
      entry.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    count.textContent = query
      ? `${visibleCount} matching ${visibleCount === 1 ? "entry" : "entries"}`
      : `${visibleCount} entries`;
    empty.hidden = visibleCount > 0;
  }

  function renderArts() {
    const group = data.groups[2];
    const featured = data.home.featuredStory;
    return `
      <div class="page-content">
        <header class="page-intro">
          <p class="eyebrow">Work, land and craft</p>
          <h1>Arts and craft</h1>
          <p>${escapeHtml(group.topics[2].description)}</p>
        </header>
        ${renderThemeImages("entry", "Arts and craft")}
        <section class="section-block" aria-labelledby="google-arts-kisii-title">
          <div class="section-heading">
            <div><p class="eyebrow">External visual collection</p><h2 id="google-arts-kisii-title">The Kisii Community of Kenya</h2></div>
            <p>These photographs and object records are hosted by Google Arts &amp; Culture and the National Museums of Kenya. They remain on their source pages; reuse rights are not specified here.</p>
          </div>
          <p><a class="btn ghost" href="https://artsandculture.google.com/story/the-kisii-community-of-kenya-national-museums-of-kenya/SwXBbo_fCDvzLQ?hl=en" target="_blank" rel="noopener noreferrer">Open the full Google Arts &amp; Culture exhibit</a></p>
          <div class="cards">
            <article class="card"><h3>Kisii sorcerer</h3><p>Photograph by Joy Adamson · National Museums of Kenya</p><a href="https://artsandculture.google.com/asset/kisii-sorcerer-joy-adamson/qQEZjAXpjoJOCg" target="_blank" rel="noopener noreferrer">View source picture</a></article>
            <article class="card"><h3>Kisii warrior</h3><p>Photograph by Joy Adamson · National Museums of Kenya</p><a href="https://artsandculture.google.com/asset/kisii-warrior-joy-adamson/awGn4e3krpKsCw" target="_blank" rel="noopener noreferrer">View source picture</a></article>
            <article class="card"><h3>Millet strainer (1942)</h3><p>Object record · National Museums of Kenya</p><a href="https://artsandculture.google.com/asset/millet-strainer/uQFE77DzJuxDmQ" target="_blank" rel="noopener noreferrer">View source picture</a></article>
            <article class="card"><h3>Drum</h3><p>Object record · National Museums of Kenya</p><a href="https://artsandculture.google.com/asset/drum/GgGq0Qy7CFIWFA" target="_blank" rel="noopener noreferrer">View source picture</a></article>
          </div>
        </section>
        <article class="featured-story feature-detail">
          <p class="eyebrow">${escapeHtml(featured.eyebrow)}</p>
          <h2>${escapeHtml(featured.title)}</h2>
          <p>${escapeHtml(featured.text)}</p>
          <p class="story-credit">${escapeHtml(featured.note)}</p>
        </article>
        <section class="section-block" aria-labelledby="basketry-google-arts-title">
          <div class="section-heading">
            <div><p class="eyebrow">Museum collection · Google Arts &amp; Culture</p><h2 id="basketry-google-arts-title">Basketry in the Kisii collection</h2></div>
            <p>These National Museums of Kenya records describe individual collection objects; they are references, not claims that every family made or used baskets in the same way. Pictures remain on the source pages.</p>
          </div>
          <div class="cards">
            <article class="card">
              <h3>Basket</h3>
              <p>The museum record identifies millet stalks as the material. It describes the basket as made by men and women and used by women for shopping.</p>
              <a href="https://artsandculture.google.com/asset/basket/hwFkpOC8htcyBg" target="_blank" rel="noopener noreferrer">View the National Museums of Kenya object record</a>
            </article>
            <article class="card">
              <h3>Winnowing basket</h3>
              <p>The record lists palm leaves and cow dung, and describes use as a food tray and for winnowing grain.</p>
              <a href="https://artsandculture.google.com/asset/winnowing-basket/uwEhxg57LDJVFA" target="_blank" rel="noopener noreferrer">View the National Museums of Kenya object record</a>
            </article>
          </div>
        </section>
        <p class="incomplete-note">This is draft material marked for elder review in the supplied page text.</p>
        <article class="card soapstone-feature">
          <p class="eyebrow">Featured entry · Tabaka</p>
          <h2>Soapstone at Tabaka</h2>
          <p>How carvers work the grey-green stone of the highlands, and what a finished piece says about the family that made it.</p>
          <a class="btn ghost" href="#/library?entry=soapstone-tabaka">Explore the soapstone entry</a>
        </article>
        ${renderGroup(group, true)}
      </div>`;
  }

  function renderCommunity() {
    return `
      <div class="page-content">
        <header class="page-intro">
          <p class="eyebrow">Community</p>
          <h1>Stories belong with the people who share them.</h1>
          <p>Discussions and an elders’ circle are part of the archive’s community space.</p>
        </header>
        ${renderThemeImages("community", "Community")}
        <div class="cards community-cards">
          <article class="card">
            <p class="eyebrow">Discussions</p>
            <h2>Read and share with care.</h2>
            <p>No discussion posts were included in the supplied page text.</p>
            ${buttonLink("contribute", "Share something", "ghost")}
          </article>
          <article class="card">
            <p class="eyebrow">Elders’ circle</p>
            <h2>Knowledge checked by community.</h2>
            <p>The page describes elders as reviewers for entries, but does not include circle members or discussion content.</p>
            ${buttonLink("library", "Explore the archive", "ghost")}
          </article>
        </div>
      </div>`;
  }

  function renderLibraryEntry(entry) {
    if (entry.detail) return renderDetailedLibraryEntry(entry);

    return `
      <div class="page-content library-page">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          ${link("library", "The library")}
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(entry.title)}</span>
        </nav>
        <header class="library-intro">
          <p class="eyebrow">${escapeHtml(entry.category)} · ${escapeHtml(entry.year)}</p>
          <h1>${escapeHtml(entry.title)}</h1>
          <p>${escapeHtml(entry.summary)}</p>
        </header>
        ${renderThemeImages(entry.slug, entry.title)}
        <dl class="library-entry-meta">
          <div><dt>Language</dt><dd>${escapeHtml(entry.language)}</dd></div>
          <div><dt>Type</dt><dd>${escapeHtml(entry.type)}</dd></div>
          <div><dt>Review status</dt><dd>${escapeHtml(entry.status)}</dd></div>
        </dl>
        <p class="incomplete-note">This preview includes the catalogue record only. The full contribution is not available in this local prototype.</p>
        ${buttonLink("library", "Back to the library", "ghost")}
      </div>`;
  }

  function renderDetailedLibraryEntry(entry) {
    const detail = entry.detail;
    return `
      <div class="page-content library-page soapstone-entry">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          ${link("home", "Inka")}
          <span aria-hidden="true">/</span>
          ${link("entry", "Arts")}
          <span aria-hidden="true">/</span>
          <span aria-current="page">Soapstone</span>
        </nav>
        <header class="library-intro">
          <p class="eyebrow">${escapeHtml(entry.status)} · ${escapeHtml(entry.category)}</p>
          <h1>${escapeHtml(entry.title)}</h1>
          <p>${escapeHtml(entry.summary)}</p>
          <p class="soapstone-region">Region: ${escapeHtml(detail.region)} · Sub-group: ${escapeHtml(detail.subGroup)} · Last reviewed by an elder, ${escapeHtml(detail.reviewedBy)}</p>
        </header>
        ${renderThemeImages("soapstoneEntry", entry.title)}

        <section class="soapstone-gallery" aria-label="Gallery">
          ${detail.gallery.map((image) => `
            <figure class="soapstone-gallery-item">
              <div class="photo-placeholder soapstone-gallery-image" role="img" aria-label="${escapeHtml(image.title)} · ${escapeHtml(image.type)}">
                <span class="photo-placeholder-label">Gallery · ${escapeHtml(image.title)}</span>
                <span class="photo-placeholder-caption">${escapeHtml(image.type)}</span>
              </div>
              <figcaption>${escapeHtml(image.caption)}</figcaption>
            </figure>`).join("")}
        </section>

        <section class="heritage-section soapstone-story">
          <div class="heritage-section-copy">
            <h2>${escapeHtml(detail.section.title)}</h2>
            ${detail.section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
            <p class="incomplete-note">${escapeHtml(detail.section.note)}</p>
            <blockquote class="soapstone-quote">
              <p>“${escapeHtml(detail.section.quote.text)}”</p>
              <cite>${escapeHtml(detail.section.quote.attribution)}</cite>
            </blockquote>
          </div>
        </section>

        <section class="section-block soapstone-media" aria-labelledby="soapstone-audio-title">
          <div class="section-heading"><div><p class="eyebrow">Audio</p><h2 id="soapstone-audio-title">${escapeHtml(detail.audio.title)}</h2></div></div>
          <div class="soapstone-audio-placeholder">
            <span aria-hidden="true">▶</span>
            <span>${escapeHtml(detail.audio.duration)}</span>
            <p>${escapeHtml(detail.audio.note)}</p>
          </div>
          <details class="soapstone-transcript">
            <summary>Show transcript</summary>
            <p>${escapeHtml(detail.audio.transcript)}</p>
          </details>
        </section>

        <section class="section-block soapstone-media" aria-labelledby="soapstone-video-title">
          <div class="section-heading"><div><p class="eyebrow">Video</p><h2 id="soapstone-video-title">${escapeHtml(detail.video.title)}</h2></div></div>
          <div class="soapstone-video-placeholder" role="img" aria-label="Video placeholder, 16 by 9">
            <span class="photo-placeholder-label">Video placeholder · 16:9</span>
          </div>
          <p>${escapeHtml(detail.video.note)}</p>
        </section>

        <section class="section-block" aria-labelledby="soapstone-facts-title">
          <div class="section-heading"><div><p class="eyebrow">Key facts</p><h2 id="soapstone-facts-title">At a glance</h2></div></div>
          <dl class="soapstone-facts">
            ${detail.facts.map((fact) => `<div><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd></div>`).join("")}
          </dl>
        </section>

        <aside class="soapstone-contributor">
          <span class="soapstone-contributor-mark" aria-hidden="true">K</span>
          <div><h2>${escapeHtml(detail.contributor.title)}</h2><p>${escapeHtml(detail.contributor.note)}</p></div>
        </aside>

        <section class="section-block soapstone-sources" aria-labelledby="soapstone-sources-title">
          <div class="section-heading"><div><p class="eyebrow">Sources</p><h2 id="soapstone-sources-title">Records behind this entry</h2></div></div>
          <ol>${detail.sources.map((source) => `<li>${escapeHtml(source)}</li>`).join("")}</ol>
        </section>

        <section class="section-block soapstone-discussion" aria-labelledby="soapstone-discussion-title">
          <div class="section-heading"><div><p class="eyebrow">Community</p><h2 id="soapstone-discussion-title">Notes from the community</h2></div></div>
          <p>Discussion is open to members. Elders’ notes are marked, and corrections are welcome.</p>
          <div class="soapstone-discussion-list">
            ${detail.discussion.map((note) => `
              <article class="soapstone-discussion-note">
                <h3>${escapeHtml(note.name)}</h3>
                <p class="eyebrow">${escapeHtml(note.role)}</p>
                <p>${escapeHtml(note.text)}</p>
              </article>`).join("")}
          </div>
          ${buttonLink("community", "Join the discussion", "ghost")}
        </section>
        ${buttonLink("entry", "Back to Arts and craft", "ghost")}
      </div>`;
  }

  function renderLibrary(entrySlug) {
    const selectedEntry = data.libraryEntries.find((entry) => entry.slug === entrySlug);
    if (selectedEntry) return renderLibraryEntry(selectedEntry);

    return `
      <div class="page-content library-page">
        <header class="library-intro">
          <p class="eyebrow">Library</p>
          <h1>The library</h1>
          <p>Everything the archive holds, in one calm list. Narrow it by topic, language, type or how far it has been checked.</p>
        </header>
        ${renderThemeImages("library", "The library")}
        <form class="library-filters" id="libraryFilters" role="search">
          <div class="library-search-field">
            <label for="libraryQuery">Search the library</label>
            <div class="library-search-control">
              <input class="input" id="libraryQuery" type="search" placeholder="Search titles, topics or descriptions" autocomplete="off">
              <button class="btn" type="submit">Search</button>
            </div>
          </div>
          <label for="libraryTopic">Topic
            <select class="input" id="libraryTopic">
              <option value="">All topics</option>
              ${["Arts", "Music", "Ekegusii", "Life journey", "Food", "Stories", "Clans"].map((item) => `<option>${escapeHtml(item)}</option>`).join("")}
            </select>
          </label>
          <label for="libraryLanguage">Language
            <select class="input" id="libraryLanguage">
              <option value="">All languages</option>
              ${["Ekegusii", "English", "Kiswahili"].map((item) => `<option>${escapeHtml(item)}</option>`).join("")}
            </select>
          </label>
          <label for="libraryType">Type
            <select class="input" id="libraryType">
              <option value="">All types</option>
              ${["Article", "Audio", "Video", "Photo set", "Recipe"].map((item) => `<option>${escapeHtml(item)}</option>`).join("")}
            </select>
          </label>
          <label for="libraryStatus">Checked
            <select class="input" id="libraryStatus">
              <option value="">Any status</option>
              ${["Elder-verified", "Community-reviewed", "Unverified"].map((item) => `<option>${escapeHtml(item)}</option>`).join("")}
            </select>
          </label>
        </form>
        <p class="library-result-count" id="libraryResultCount" aria-live="polite"></p>
        <section class="library-results-section" aria-labelledby="library-results-title">
          <h2 id="library-results-title">Archive entries</h2>
          <div class="library-results" id="libraryResults" aria-live="polite"></div>
        </section>
        ${renderPublicationShelf()}
      </div>`;
  }

  function renderLibraryResults(entries) {
    return entries.map((entry) => `
      <article class="library-entry-card">
        <p class="eyebrow">${escapeHtml(entry.category)} · ${escapeHtml(entry.type)}</p>
        <h3>${link(`library?entry=${encodeURIComponent(entry.slug)}`, entry.title)}</h3>
        <p>${escapeHtml(entry.summary)}</p>
        <p class="library-entry-details">${escapeHtml(entry.language)} · ${escapeHtml(entry.year)} <span class="review-status">${escapeHtml(entry.status)}</span></p>
      </article>`).join("");
  }

  function updateLibraryResults() {
    const results = document.getElementById("libraryResults");
    const count = document.getElementById("libraryResultCount");
    if (!results || !count) return;

    const query = document.getElementById("libraryQuery").value.trim().toLocaleLowerCase();
    const filters = {
      category: document.getElementById("libraryTopic").value,
      language: document.getElementById("libraryLanguage").value,
      type: document.getElementById("libraryType").value,
      status: document.getElementById("libraryStatus").value
    };
    const matchingEntries = data.libraryEntries.filter((entry) => {
      const searchableText = `${entry.title} ${entry.summary} ${entry.category} ${entry.language} ${entry.type} ${entry.status} ${entry.year}`.toLocaleLowerCase();
      return (!query || searchableText.includes(query))
        && (!filters.category || entry.category === filters.category)
        && (!filters.language || entry.language === filters.language)
        && (!filters.type || entry.type === filters.type)
        && (!filters.status || entry.status === filters.status);
    });

    count.textContent = `${matchingEntries.length} ${matchingEntries.length === 1 ? "entry" : "entries"} shown`;
    results.innerHTML = matchingEntries.length
      ? renderLibraryResults(matchingEntries)
      : '<p class="incomplete-note">No entries match those filters. Try changing or clearing a filter.</p>';
  }

  function getContributionDraft() {
    if (contributionDraft) return contributionDraft;

    const emptyDraft = {
      step: 1,
      type: "",
      title: "",
      description: "",
      language: "Ekegusii",
      place: "",
      visibility: "",
      consent: false,
      oralHistorySpeaker: "",
      oralHistoryRecorder: "",
      oralHistoryAttribution: "",
      oralHistoryConsent: false
    };
    try {
      const savedDraft = window.localStorage.getItem("omo-contribution-draft");
      if (!savedDraft) {
        contributionDraft = emptyDraft;
        return contributionDraft;
      }

      const parsed = JSON.parse(savedDraft);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Saved draft has an invalid format.");
      }
      const validTypes = new Set(contributionTypes.map((type) => type.value));
      contributionDraft = {
        ...emptyDraft,
        step: Number.isInteger(parsed.step) ? Math.min(Math.max(parsed.step, 1), 4) : 1,
        type: validTypes.has(parsed.type) ? parsed.type : "",
        title: typeof parsed.title === "string" ? parsed.title : "",
        description: typeof parsed.description === "string" ? parsed.description : "",
        language: ["Ekegusii", "English", "Kiswahili"].includes(parsed.language) ? parsed.language : "Ekegusii",
        place: typeof parsed.place === "string" ? parsed.place : "",
        visibility: ["family", "elders", "public"].includes(parsed.visibility) ? parsed.visibility : "",
        consent: parsed.consent === true,
        oralHistorySpeaker: typeof parsed.oralHistorySpeaker === "string" ? parsed.oralHistorySpeaker : "",
        oralHistoryRecorder: typeof parsed.oralHistoryRecorder === "string" ? parsed.oralHistoryRecorder : "",
        oralHistoryAttribution: ["named", "pseudonym", "anonymous"].includes(parsed.oralHistoryAttribution) ? parsed.oralHistoryAttribution : "",
        oralHistoryConsent: parsed.oralHistoryConsent === true
      };
    } catch {
      showToast("The saved contribution draft could not be read. A new draft was started.");
      contributionDraft = emptyDraft;
    }
    return contributionDraft;
  }

  function saveContributionDraft() {
    try {
      window.localStorage.setItem("omo-contribution-draft", JSON.stringify(getContributionDraft()));
      return true;
    } catch {
      showToast("Your draft could not be saved in this browser.");
      return false;
    }
  }

  function captureContributionForm(form) {
    const formData = new FormData(form);
    ["type", "title", "description", "language", "place", "visibility", "oralHistorySpeaker", "oralHistoryRecorder", "oralHistoryAttribution"].forEach((field) => {
      if (formData.has(field)) contributionDraft[field] = formData.get(field);
    });
    if (form.querySelector('[name="consent"]')) {
      contributionDraft.consent = formData.has("consent");
    }
    if (form.querySelector('[name="oralHistoryConsent"]')) {
      contributionDraft.oralHistoryConsent = formData.has("oralHistoryConsent");
    }
  }

  function focusContributionHeading() {
    document.querySelector("#v-contribute h1")?.focus();
  }

  function renderLifeCycle() {
    const topics = data.home.lifeCycle.topics;
    return `
      <div class="page-content">
        <header class="page-intro">
          <p class="eyebrow">Life cycle</p>
          <h1>${escapeHtml(data.home.lifeCycle.title)}</h1>
          <p>${escapeHtml(data.home.lifeCycle.introduction)}</p>
        </header>
        ${renderThemeImages("life", "Life cycle")}
        <ol class="life-stage-list">
          ${topics.map((topic, index) => `
            <li>
              <a class="life-stage-link" href="#/${escapeHtml(topic.slug)}">
                <span class="life-stage-number">${String(index + 1).padStart(2, "0")}</span>
                <span class="life-stage-copy">
                  <strong>${escapeHtml(topic.title)}</strong>
                  <span>${escapeHtml(topic.description)}</span>
                </span>
                <span class="life-stage-arrow" aria-hidden="true">→</span>
              </a>
            </li>`).join("")}
        </ol>
        <p class="incomplete-note">${escapeHtml(data.home.lifeCycle.note)}</p>
      </div>`;
  }

  function renderContribute() {
    const draft = getContributionDraft();
    const activeStep = Math.min(Math.max(draft.step, 1), contributionSteps.length);
    const selectedType = contributionTypes.find((type) => type.value === draft.type);
    let stepMarkup;

    if (activeStep === 1) {
      stepMarkup = `
        <fieldset class="contribution-fieldset">
          <legend>What would you like to add?</legend>
          <div class="contribution-kind-grid">
            ${contributionTypes.map((type) => `
              <label class="contribution-kind">
                <input type="radio" name="type" value="${type.value}" required${draft.type === type.value ? " checked" : ""}>
                <span class="contribution-kind-copy">
                  <strong>${escapeHtml(type.label)}</strong>
                  <span>${escapeHtml(type.description)}</span>
                </span>
              </label>`).join("")}
          </div>
        </fieldset>`;
    } else if (activeStep === 2) {
      stepMarkup = `
        <fieldset class="contribution-fieldset">
          <legend>The details</legend>
          <p class="form-hint">Add what you know. You can leave anything you are unsure about blank.</p>
          <label for="contributionTitle">Title
            <input class="input" id="contributionTitle" name="title" maxlength="120" value="${escapeHtml(draft.title)}" required>
          </label>
          <label for="contributionDescription">Tell us about it
            <textarea class="input" id="contributionDescription" name="description" rows="5" required>${escapeHtml(draft.description)}</textarea>
          </label>
          ${draft.type === "story" ? `
          <fieldset class="contribution-fieldset oral-history-fields">
            <legend>Oral-history consent and attribution</legend>
            <p class="form-hint">Only include details the speaker has agreed to share. For someone else's story, ask permission before recording, keeping or sharing it.</p>
            <div class="contribution-field-grid">
              <label for="oralHistorySpeaker">Speaker's preferred name or pseudonym
                <input class="input" id="oralHistorySpeaker" name="oralHistorySpeaker" maxlength="100" value="${escapeHtml(draft.oralHistorySpeaker)}">
              </label>
              <label for="oralHistoryRecorder">Interviewer or recorder
                <input class="input" id="oralHistoryRecorder" name="oralHistoryRecorder" maxlength="100" value="${escapeHtml(draft.oralHistoryRecorder)}">
              </label>
              <label for="oralHistoryAttribution">How should the speaker be credited?
                <select class="input" id="oralHistoryAttribution" name="oralHistoryAttribution">
                  <option value=""${draft.oralHistoryAttribution === "" ? " selected" : ""}>Choose an attribution preference</option>
                  <option value="named"${draft.oralHistoryAttribution === "named" ? " selected" : ""}>Use the speaker's preferred name</option>
                  <option value="pseudonym"${draft.oralHistoryAttribution === "pseudonym" ? " selected" : ""}>Use a pseudonym</option>
                  <option value="anonymous"${draft.oralHistoryAttribution === "anonymous" ? " selected" : ""}>Do not publish the speaker's name</option>
                </select>
              </label>
            </div>
            <label class="consent-check">
              <input type="checkbox" name="oralHistoryConsent"${draft.oralHistoryConsent ? " checked" : ""} required>
              <span>I have the speaker's informed permission to preserve and share this account with the audience selected. If it is my own account, I give that permission for my own words.</span>
            </label>
          </fieldset>` : ""}
          <div class="contribution-field-grid">
            <label for="contributionLanguage">Language
              <select class="input" id="contributionLanguage" name="language">
                ${["Ekegusii", "English", "Kiswahili"].map((language) => `<option${draft.language === language ? " selected" : ""}>${language}</option>`).join("")}
              </select>
            </label>
            <label for="contributionPlace">Place or community
              <input class="input" id="contributionPlace" name="place" maxlength="100" value="${escapeHtml(draft.place)}">
            </label>
          </div>
          <p class="form-hint">Contribution type: ${escapeHtml(selectedType ? selectedType.label : "not selected")}</p>
        </fieldset>`;
    } else if (activeStep === 3) {
      stepMarkup = `
        <fieldset class="contribution-fieldset">
          <legend>Who can see it?</legend>
          <p class="form-hint">Your family keeps its rights. Choose the audience that feels right; you can change this before anything is shared.</p>
          <div class="visibility-options">
            <label><input type="radio" name="visibility" value="family" required${draft.visibility === "family" ? " checked" : ""}><span><strong>Keep it with my family</strong><small>Only the contributing family can access it.</small></span></label>
            <label><input type="radio" name="visibility" value="elders" required${draft.visibility === "elders" ? " checked" : ""}><span><strong>Share it with elders</strong><small>Invite community review before wider sharing.</small></span></label>
            <label><input type="radio" name="visibility" value="public" required${draft.visibility === "public" ? " checked" : ""}><span><strong>Open it to everyone</strong><small>Make it available to the wider community.</small></span></label>
          </div>
          <label class="consent-check">
            <input type="checkbox" name="consent"${draft.consent ? " checked" : ""} required>
            <span>I have the right to share this contribution with the audience I selected.</span>
          </label>
        </fieldset>`;
    } else {
      const visibilityLabels = { family: "Keep it with my family", elders: "Share it with elders", public: "Open it to everyone" };
      stepMarkup = `
        <section class="contribution-review" aria-labelledby="contribution-review-title">
          <h2 id="contribution-review-title">Review your contribution</h2>
          <dl>
            <div><dt>What you share</dt><dd>${escapeHtml(selectedType ? selectedType.label : "Not selected")}</dd></div>
            <div><dt>Title</dt><dd>${escapeHtml(draft.title || "Not added")}</dd></div>
            <div><dt>Details</dt><dd>${escapeHtml(draft.description || "Not added")}</dd></div>
            <div><dt>Language</dt><dd>${escapeHtml(draft.language)}</dd></div>
            <div><dt>Place or community</dt><dd>${escapeHtml(draft.place || "Not added")}</dd></div>
            <div><dt>Audience</dt><dd>${escapeHtml(visibilityLabels[draft.visibility] || "Not selected")}</dd></div>
            ${draft.type === "story" ? `
              <div><dt>Speaker attribution</dt><dd>${escapeHtml(draft.oralHistorySpeaker || "Not added")} · ${escapeHtml(draft.oralHistoryAttribution || "Preference not selected")}</dd></div>
              <div><dt>Interviewer or recorder</dt><dd>${escapeHtml(draft.oralHistoryRecorder || "Not added")}</dd></div>
              <div><dt>Oral-history permission</dt><dd>${draft.oralHistoryConsent ? "Confirmed by contributor" : "Not confirmed"}</dd></div>` : ""}
          </dl>
          <p class="local-only-note">This local preview has no submission service. Nothing will be sent; your draft remains stored only in this browser.</p>
        </section>`;
    }

    return `
      <div class="page-content contribution-page">
        <header class="contribution-intro">
          <p class="eyebrow">Contribute</p>
          <h1 tabindex="-1">Share what you know</h1>
          <p>Take your time. You can save a draft, stop at any point, and choose who sees your contribution before it is shared. Your family keeps its rights.</p>
        </header>
        ${renderThemeImages("contribute", "Contribute")}
        <ol class="contribution-steps" aria-label="Contribution steps">
          ${contributionSteps.map((label, index) => `
            <li${activeStep === index + 1 ? ' aria-current="step"' : ""} class="${activeStep === index + 1 ? "is-current" : activeStep > index + 1 ? "is-complete" : ""}">
              <span>Step ${index + 1}</span><strong>${escapeHtml(label)}</strong>
            </li>`).join("")}
        </ol>
        <form class="contribution-form" id="contributionStepForm">
          ${stepMarkup}
          <div class="contribution-form-actions">
            ${activeStep > 1 ? '<button class="btn ghost" type="button" data-contribution-back>Back</button>' : ""}
            <button class="btn ghost" type="button" data-save-draft>Save draft and exit</button>
            ${activeStep < contributionSteps.length
              ? `<button class="btn" type="submit">${activeStep === 3 ? "Review contribution" : "Continue"} <span aria-hidden="true">→</span></button>`
              : '<button class="btn" type="button" data-send-contribution>Send contribution</button>'}
          </div>
        </form>
      </div>`;
  }

  function renderStyle() {
    return `
      <div class="page-content">
        <header class="page-intro">
          <p class="eyebrow">About this archive</p>
          <h1>Design system</h1>
          <p>A warm, readable palette drawn from the supplied page mark, with clear contrast and quiet surfaces for archive content.</p>
        </header>
        ${renderThemeImages("style", "Design system")}
        <div class="cards palette-grid">
          <article class="card"><span class="swatch swatch-paper"></span><h2>Highland paper</h2><code>#F7F3E9</code></article>
          <article class="card"><span class="swatch swatch-green"></span><h2>Forest green</h2><code>#284638</code></article>
          <article class="card"><span class="swatch swatch-rust"></span><h2>Earth red</h2><code>#8C3B22</code></article>
          <article class="card"><span class="swatch swatch-gold"></span><h2>Woven gold</h2><code>#C98A2B</code></article>
        </div>
        <p class="incomplete-note">The supplied page identifies Fraunces and Source Sans 3 as its typefaces. Color names here describe the local stylesheet, not an official cultural standard.</p>
      </div>`;
  }

  function renderTopic(topic, groupIndex) {
    const group = data.groups[groupIndex];
    const page = data.topicPages[topic.slug];
    const related = group.topics.filter((item) => item.slug !== topic.slug);
    if (page) {
      return renderTopicPage(topic, group, page, related, groupIndex);
    }
    return `
      <div class="page-content">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          ${link(groupNav[groupIndex], group.title, "")}
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(topic.title)}</span>
        </nav>
        <header class="page-intro">
          <p class="eyebrow">${escapeHtml(group.title)}</p>
          <h1>${escapeHtml(topic.title)}</h1>
          <p>${escapeHtml(topic.description)}</p>
        </header>
        ${renderThemeImages(topic.slug, topic.title)}
        <div class="topic-detail">
          <span class="topic-detail-mark" aria-hidden="true">✳</span>
          <div>
            <h2>A doorway into the archive</h2>
            <p>The supplied page includes this topic description, but no further story or source material. New entries can be added when shared and reviewed by the community.</p>
          </div>
        </div>
        <section class="topic-group">
          <div class="section-heading"><div><p class="eyebrow">Continue exploring</p><h2>More in ${escapeHtml(group.title)}</h2></div></div>
          <div class="cards topic-grid">${related.map(renderTopicCard).join("")}</div>
        </section>
      </div>`;
  }

  function renderTopicPage(topic, group, page, related, groupIndex) {
    const parentRoute = groupNav[groupIndex] || "home";
    const parentNavigation = data.navigation.find((item) => item.slug === parentRoute);
    const deferMedicineMedia = topic.slug === "healing";
    const themeImagesMarkup = imageData.backgrounds[topic.slug]
      ? renderThemeImages(topic.slug, page.title)
      : `<figure class="photo-placeholder heritage-photo" role="img" aria-label="${escapeHtml(page.image)}">
          <span class="photo-placeholder-label">Photograph to come</span>
          <figcaption class="photo-placeholder-caption">${escapeHtml(page.imageCaption)}</figcaption>
        </figure>`;
    const resourceGroupsMarkup = page.resourceGroups?.length ? `
      <section class="section-block medicine-resources" aria-labelledby="medicine-resources-title">
        <div class="section-heading">
          <div><p class="eyebrow">Explore further</p><h2 id="medicine-resources-title">Images, videos and research links</h2></div>
          <p>${deferMedicineMedia
            ? "The plant photographs in the gallery below are bundled locally and individually credited. The additional image searches open external results; check identity, permission and context before reusing those results."
            : "The additional image searches open external results; check identity, permission and context before reusing those results."}</p>
        </div>
        ${page.resourceGroups.map((resourceGroup, index) => `
          <section class="medicine-resource-group" aria-labelledby="medicine-resource-group-${index + 1}">
            <h3 id="medicine-resource-group-${index + 1}">${escapeHtml(resourceGroup.title)}</h3>
            <div class="cards">
              ${resourceGroup.items.map((item) => `
                <article class="card">
                  <h4>${escapeHtml(item.title)}</h4>
                  <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.linkLabel)}</a>
                </article>`).join("")}
            </div>
          </section>`).join("")}
      </section>` : "";
    return `
      <div class="page-content">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          ${link("home", "Inka")}
          <span aria-hidden="true">/</span>
          ${link(parentRoute, parentNavigation?.label || group.title)}
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(topic.title)}</span>
        </nav>
        <header class="page-intro">
          <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
          <h1>${escapeHtml(page.title)}</h1>
          <p>${escapeHtml(page.introduction)}</p>
        </header>
        ${deferMedicineMedia ? "" : themeImagesMarkup}
        ${deferMedicineMedia ? "" : resourceGroupsMarkup}
        ${page.sections.map((section, index) => `
          <section class="heritage-section" id="${escapeHtml(topic.slug)}-section-${index + 1}">
            <div class="heritage-section-copy">
              <h2>${escapeHtml(section.title)}</h2>
              ${section.route || !section.paragraphs ? "" : section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
              ${section.route ? `<ol class="route-list">${section.route.map((stop) => `<li>${escapeHtml(stop)}</li>`).join("")}</ol>` : ""}
              ${section.route ? `<p>${escapeHtml(section.paragraphs[section.paragraphs.length - 1])}</p>` : ""}
              ${section.entries ? `
                <dl class="heritage-entry-list">
                  ${section.entries.map((entry) => `
                    <div>
                      <dt>${escapeHtml(entry.name)}</dt>
                      <dd>${escapeHtml(entry.text)}</dd>
                    </div>`).join("")}
                </dl>` : ""}
              ${section.subsections ? section.subsections.map((subsection) => `
                <div class="heritage-subsection">
                  <h3>${escapeHtml(subsection.title)}</h3>
                  <dl class="heritage-entry-list">
                    ${subsection.entries.map((entry) => `
                      <div>
                        <dt>${escapeHtml(entry.name)}</dt>
                        <dd>${escapeHtml(entry.text)}</dd>
                      </div>`).join("")}
                  </dl>
                </div>`).join("") : ""}
              ${section.comparisons ? `
                <ul class="conduct-comparisons">
                  ${section.comparisons.map((comparison) => `
                      <li>
                        <div>
                          <h3>Do</h3>
                          <p>${escapeHtml(comparison.do)}</p>
                        </div>
                        <div>
                          <h3>Don’t</h3>
                          <p>${escapeHtml(comparison.avoid)}</p>
                        </div>
                      </li>`).join("")}
                </ul>` : ""}
              ${buttonLink("contribute", "Add to this section", "ghost")}
            </div>
          </section>`).join("")}
        ${page.plants ? renderMedicineCollection(page) : ""}
        ${page.diagram ? `
          <figure class="homestead-plan">
            <div class="homestead-plan-grid" role="img" aria-label="${escapeHtml(page.diagram.description)}">
              ${page.diagram.nodes.map((node) => `
                <div class="homestead-plan-node${node.role ? ` homestead-plan-node--${escapeHtml(node.role)}` : ""}">
                  ${escapeHtml(node.label)}
                </div>`).join("")}
            </div>
            <p class="homestead-plan-separate">${escapeHtml(page.diagram.separate)}</p>
            <figcaption>${escapeHtml(page.diagram.caption)}</figcaption>
          </figure>` : ""}
        ${page.leaders ? `
          <section class="section-block" aria-labelledby="leaders-title">
            <div class="section-heading"><div><p class="eyebrow">Remembered figures</p><h2 id="leaders-title">Leaders and heroes</h2></div></div>
            <div class="cards leader-grid">
              ${page.leaders.map((leader) => `
                <article class="card">
                  <h3>${escapeHtml(leader.name)}</h3>
                  <p class="eyebrow">${escapeHtml(leader.role)}</p>
                  <p>${escapeHtml(leader.text)}</p>
                </article>`).join("")}
            </div>
          </section>` : ""}
        ${page.chronology ? `
          <section class="section-block" aria-labelledby="politics-timeline-title">
            <div class="section-heading"><div><p class="eyebrow">From independence to today</p><h2 id="politics-timeline-title">Political milestones</h2></div></div>
            <div class="timeline-list politics-timeline">
              ${page.chronology.map((item) => `
                <article class="timeline-item">
                  <p class="eyebrow">${escapeHtml(item.period)}</p>
                  <h3>${escapeHtml(item.title)}</h3>
                  <p>${escapeHtml(item.text)}</p>
                </article>`).join("")}
            </div>
          </section>` : ""}
        ${page.note ? `<p class="incomplete-note">${escapeHtml(page.note)}</p>` : ""}
        <section class="section-block media-section" aria-labelledby="media-title">
          <div class="section-heading"><div><p class="eyebrow">Media for this page</p><h2 id="media-title">Voices and records</h2></div></div>
          <div class="cards media-grid">
            ${page.media.map((item) => `
              <article class="card">
                <p class="eyebrow">${escapeHtml(item.type)}</p>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.text)}</p>
              </article>`).join("")}
          </div>
        </section>
        <p class="source-note"><strong>Sources:</strong> ${escapeHtml(page.sources)}</p>
        <section class="topic-group">
          <div class="section-heading"><div><p class="eyebrow">Continue exploring</p><h2>More in ${escapeHtml(group.title)}</h2></div></div>
          <div class="cards topic-grid">${related.map(renderTopicCard).join("")}</div>
        </section>
        ${deferMedicineMedia ? `${resourceGroupsMarkup}${renderPlantGallery()}${themeImagesMarkup}` : ""}
      </div>`;
  }

  function initializeHeritageMap(places) {
    const mapElement = document.getElementById("heritageMap");
    const fallback = document.getElementById("heritageMapFallback");
    if (!mapElement || !fallback) return;
    if (!window.L) {
      fallback.hidden = false;
      return;
    }

    const map = window.L.map(mapElement, { scrollWheelZoom: false });
    const markers = places.map((place) => {
      const marker = window.L.marker(place.coordinates).addTo(map);
      marker.bindPopup(`
        <strong>${escapeHtml(place.name)}</strong>
        <p>${escapeHtml(place.detail)}</p>
        <a href="#/history">Open timeline</a>`);
      return marker;
    });
    map.fitBounds(window.L.featureGroup(markers).getBounds().pad(0.2));

    const tiles = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    tiles.on("tileerror", () => {
      fallback.textContent = "Map tiles could not be loaded. Approximate place markers are listed below.";
      fallback.hidden = false;
    });
  }

  function renderSearch(query) {
    const normalized = query.trim().toLocaleLowerCase();
    const results = [];
    data.groups.forEach((group) => group.topics.forEach((topic) => {
      const haystack = `${group.title} ${topic.title} ${topic.description}`.toLocaleLowerCase();
      if (normalized && haystack.includes(normalized)) {
        results.push({ ...topic, groupTitle: group.title });
      }
    }));

    return `
      <div class="page-content">
        <header class="page-intro">
          <p class="eyebrow">Archive search</p>
          <h1>Search the archive</h1>
          <p>${normalized ? `Results for “${escapeHtml(query)}”` : "Enter a word or topic to search."}</p>
        </header>
        ${renderThemeImages("search", "Archive search")}
        ${results.length ? `
          <div class="cards topic-grid search-results">
            ${results.map((topic) => `
              <a class="topic-card" href="#/${escapeHtml(topic.slug)}">
                <span class="eyebrow">${escapeHtml(topic.groupTitle)}</span>
                <span class="topic-card-title">${escapeHtml(topic.title)}</span>
                <span class="topic-card-description">${escapeHtml(topic.description)}</span>
                <span class="topic-card-link" aria-hidden="true">Open topic <span>→</span></span>
              </a>`).join("")}
          </div>` : `<p class="incomplete-note">${normalized ? "No topics matched that search." : "Try searching for a topic such as language, farming or basketry."}</p>`}
      </div>`;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3200);
  }

  function setMenuOpen(open) {
    const menu = document.getElementById("menu");
    const menuButton = document.getElementById("menuBtn");
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuButton.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
    if (open) {
      document.getElementById("menuClose").focus();
    } else {
      menuButton.focus();
    }
  }

  function buildMenu() {
    document.getElementById("menuBody").innerHTML = data.navigation
      .map((item) => `<a href="#/${escapeHtml(item.slug)}" data-close="1">${escapeHtml(item.label)}</a>`)
      .concat(['<a href="#/contribute" data-close="1">Contribute</a>'])
      .join("");
  }

  function getCurrentRoute() {
    const hash = window.location.hash.replace(/^#\/?/, "");
    const [slug = "home", query = ""] = hash.split("?", 2);
    return { slug: slug || "home", params: new URLSearchParams(query) };
  }

  function getActiveNav(slug, groupIndex) {
    if (data.navigation.some((item) => item.slug === slug)) return slug;
    if (groupIndex !== undefined) return groupNav[groupIndex];
    if (slug === "search" || slug === "style") return slug === "style" ? "style" : "library";
    return "";
  }

  function getPageBackgroundId(route, topic) {
    if (topic) return imageData.backgrounds[topic.slug] || imageData.backgrounds.home;
    if (route.slug === "library") {
      const entrySlug = route.params.get("entry");
      const entry = data.libraryEntries.find((item) => item.slug === entrySlug);
      if (entry?.detail) return imageData.backgrounds.soapstoneEntry;
      return imageData.libraryEntryBackgrounds?.[entrySlug] || imageData.backgrounds[entrySlug] || imageData.backgrounds.library;
    }
    return imageData.backgrounds[route.slug] || imageData.backgrounds.home;
  }

  function setPageBackground(imageId) {
    const image = imageData.assets[imageId];
    if (!image) throw new Error(`Page background image asset "${imageId}" is missing from image-data.js.`);
    document.body.style.setProperty("--page-background-image", `url("${image.src}")`);
  }

  function render() {
    const route = getCurrentRoute();
    const topic = mainRoutes[route.slug] ? undefined : topicLookup.get(route.slug);
    setPageBackground(getPageBackgroundId(route, topic));
    const groupIndex = groupByTopic.get(route.slug);
    const targetId = topic
      ? "v-topic"
      : mainRoutes[route.slug] || "v-topic";
    const target = document.getElementById(targetId);
    let markup;
    let pageTitle;

    if (topic) {
      markup = renderTopic(topic, groupIndex);
      pageTitle = data.topicPages[topic.slug]?.title || topic.title;
    } else {
      const renderers = {
        home: () => renderHome(),
        history: () => renderHistory(),
        language: () => renderLanguage(),
        entry: () => renderArts(),
        community: () => renderCommunity(),
        library: () => renderLibrary(route.params.get("entry") || ""),
        life: () => renderLifeCycle(),
        contribute: () => renderContribute(),
        style: () => renderStyle(),
        search: () => renderSearch(route.params.get("q") || "")
      };
      const renderer = renderers[route.slug];
      if (renderer) {
        markup = renderer();
        const libraryEntry = route.slug === "library"
          ? data.libraryEntries.find((entry) => entry.slug === route.params.get("entry"))
          : undefined;
        pageTitle = libraryEntry
          ? libraryEntry.title
          : route.slug === "home"
            ? "Digital heritage of the Abagusii"
            : route.slug === "history"
              ? data.historyPage.title
              : route.slug === "life"
                ? data.home.lifeCycle.title
                : route.slug.charAt(0).toUpperCase() + route.slug.slice(1);
      } else {
        markup = `
          <div class="page-content">
            <header class="page-intro">
              <p class="eyebrow">Page not found</p>
              <h1>This doorway is not in the archive.</h1>
              <p>Choose a topic from the archive or return to the home page.</p>
              ${buttonLink("home", "Return home")}
            </header>
            ${renderThemeImages("home", "Page not found")}
          </div>`;
        pageTitle = "Page not found";
      }
    }

    views.forEach((view) => {
      const isActive = view === target;
      view.classList.toggle("is-active", isActive);
      view.hidden = !isActive;
      view.setAttribute("aria-hidden", String(!isActive));
      if (isActive) {
        view.innerHTML = markup;
        view.setAttribute("aria-label", pageTitle);
      }
    });
    if (route.slug === "library" && !route.params.has("entry")) updateLibraryResults();
    if (route.slug === "language") updateDictionaryResults();
    if (route.slug === "history") initializeHeritageMap(data.historyPage.places);

    const activeNav = getActiveNav(route.slug, groupIndex);
    document.querySelectorAll(".nav [data-route]").forEach((anchor) => {
      if (anchor.dataset.route === activeNav) {
        anchor.setAttribute("aria-current", "page");
      } else {
        anchor.removeAttribute("aria-current");
      }
    });
    document.title = `${pageTitle} — Omogusii`;
  }

  function submitSearch(event, inputId) {
    event.preventDefault();
    const query = document.getElementById(inputId).value.trim();
    if (!query) {
      showToast("Enter a word or topic to search.");
      return;
    }
    const nextHash = `#/search?q=${encodeURIComponent(query)}`;
    if (window.location.hash === nextHash) {
      render();
    } else {
      window.location.hash = nextHash;
    }
  }

  function initialize() {
    buildMenu();
    render();
    document.getElementById("themeBtn").setAttribute(
      "aria-label",
      document.documentElement.dataset.theme === "dark"
        ? "Switch to light reading mode"
        : "Switch to dark reading mode"
    );

    window.addEventListener("hashchange", () => {
      if (document.getElementById("menu").classList.contains("open")) {
        setMenuOpen(false);
      }
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("menuBtn").addEventListener("click", () => setMenuOpen(true));
    document.getElementById("menuClose").addEventListener("click", () => setMenuOpen(false));
    document.getElementById("menu").addEventListener("click", (event) => {
      if (event.target === event.currentTarget) setMenuOpen(false);
    });

    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-close='1']")) setMenuOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && document.getElementById("menu").classList.contains("open")) {
        setMenuOpen(false);
      }
    });

    document.getElementById("searchform").addEventListener("submit", (event) => submitSearch(event, "q"));
    document.getElementById("mq").addEventListener("submit", (event) => submitSearch(event, "mqi"));
    document.addEventListener("submit", (event) => {
      if (event.target.id === "librarySearch") {
        submitSearch(event, "libraryQuery");
      }
      if (event.target.id === "libraryFilters") {
        event.preventDefault();
        updateLibraryResults();
      }
      if (event.target.id === "dictionarySearch") {
        event.preventDefault();
        updateDictionaryResults();
      }
      if (event.target.id === "contributionStepForm") {
        event.preventDefault();
        contributionDraft = getContributionDraft();
        captureContributionForm(event.target);
        if (contributionDraft.step < contributionSteps.length) {
          contributionDraft.step += 1;
          if (saveContributionDraft()) {
            render();
            focusContributionHeading();
          }
        }
      }
    });
    document.addEventListener("input", (event) => {
      if (event.target.id === "libraryQuery") updateLibraryResults();
      if (event.target.id === "dictionaryQuery") updateDictionaryResults();
    });
    document.addEventListener("change", (event) => {
      if (event.target.closest("#libraryFilters")) updateLibraryResults();
    });
    document.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      if (target.closest("[data-save-draft]")) {
        contributionDraft = getContributionDraft();
        const form = document.getElementById("contributionStepForm");
        if (form) captureContributionForm(form);
        if (saveContributionDraft()) {
          showToast("Draft saved in this browser. You can return to it later.");
          window.location.hash = "#/home";
        }
      } else if (target.closest("[data-contribution-back]")) {
        contributionDraft = getContributionDraft();
        const form = document.getElementById("contributionStepForm");
        if (form) captureContributionForm(form);
        contributionDraft.step = Math.max(1, contributionDraft.step - 1);
        if (saveContributionDraft()) {
          render();
          focusContributionHeading();
        }
      } else if (target.closest("[data-send-contribution]")) {
        contributionDraft = getContributionDraft();
        if (saveContributionDraft()) {
          showToast("This preview cannot send contributions. Your draft remains saved locally.");
        }
      }
    });

    document.getElementById("themeBtn").addEventListener("click", () => {
      const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = nextTheme;
      document.getElementById("themeBtn").setAttribute(
        "aria-label",
        nextTheme === "dark" ? "Switch to light reading mode" : "Switch to dark reading mode"
      );
      try {
        window.localStorage.setItem("omo-theme", nextTheme);
      } catch {
        showToast("Theme changed, but this browser could not save your preference.");
      }
    });

    document.getElementById("langSel").addEventListener("change", (event) => {
      if (event.target.value !== "en") {
        event.target.value = "en";
        showToast("Translations are not included yet; the archive remains in English.");
      }
    });
    document.getElementById("egBtn").addEventListener("click", () => {
      showToast("Ekegusii interface translations are not included yet.");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
