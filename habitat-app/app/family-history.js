/* THE HABITAT — Family History heirloom room.
   Canonical person records live in the owner's Health & Wellness private space.
   Photographs and documents live in the private habitat-private bucket under
   each person record ID. No family data is embedded in this public file. */
(function () {
  "use strict";

  var FH_BRANCHES = [
    ["maternal", "Maternal branch"],
    ["paternal", "Paternal branch"],
    ["both", "Maternal & paternal"],
    ["by-marriage", "Family by marriage"],
    ["unknown", "Branch to confirm"]
  ];
  var FH_GENERATIONS = [
    [0, "Origins · Great-grandparents"],
    [1, "Heritage · Grandparents & their siblings"],
    [2, "Generations · Parents, aunts & uncles"],
    [3, "JAYCIE & her generation"]
  ];
  var FH_STATUSES = [
    ["confirmed", "Confirmed"],
    ["family-reported", "Family-reported"],
    ["unconfirmed", "Unconfirmed"],
    ["unknown", "Unknown"]
  ];
  var FH_PRINCIPLES = [
    "Listen before concluding.",
    "Investigate rather than assume.",
    "Respect my intelligence and explain clinical reasoning.",
    "Preserve my autonomy and emotional range.",
    "Support my athletic identity and performance goals.",
    "Coordinate my care across specialties.",
    "Prioritize prevention and longitudinal health."
  ];
  var FH_PROMPTS = [
    ["Hereditary breast cancer risk", "Should I have a hereditary breast cancer risk assessment based on my maternal family history, including breast cancer in my maternal grandmother in her 30s?"],
    ["Genetic counseling", "Would genetic counseling be appropriate, and what records or family details would make that assessment most useful?"],
    ["Cardiovascular history", "How should my family cardiovascular history, including reported heart-valve history, shape my baseline testing and prevention plan?"],
    ["Dementia & Alzheimer’s history", "Two maternal great-grandparents are reported to have died with dementia or Alzheimer’s disease, with exact diagnoses and identities still to confirm. What should we document now, and does it change screening or prevention?"],
    ["Possible autoimmune history", "A maternal relative has possible lupus that is not confirmed. What symptoms, records, or testing would clarify whether autoimmune history is relevant to my care?"],
    ["Individualized preventive screening", "What preventive screening and longitudinal baseline should be individualized for me rather than based only on age-based defaults?"]
  ];
  var fhImageCache = new Map();
  var fhCacheUid = null;

  function fhEl(tag, cls, value) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined && value !== null) node.textContent = value;
    return node;
  }

  function fhButton(label, handler, cls) {
    var button = fhEl("button", cls || "fh-action", label);
    button.type = "button";
    button.onclick = handler;
    return button;
  }

  function fhContent(record) {
    return record && record.content && typeof record.content === "object" ? record.content : {};
  }

  function fhArray(value) {
    return Array.isArray(value) ? value.filter(Boolean) : [];
  }

  function fhText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function fhSlug(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90) || "family-member";
  }

  function fhPersonKey(record) {
    var content = fhContent(record);
    return fhText(content.person_key) || fhSlug(record && record.title);
  }

  function fhBaseName(value) {
    return fhText(value).replace(/\s*\([^)]*\)\s*$/, "").trim();
  }

  function fhNameKeys(values) {
    var keys = {};
    fhArray(values).forEach(function (value) {
      [value, fhBaseName(value)].forEach(function (name) {
        if (fhText(name)) keys[fhSlug(name)] = true;
      });
    });
    return keys;
  }

  function fhFullName(record) {
    var content = fhContent(record);
    return fhText(content.full_name) || fhText(record && record.title) || "Family member";
  }

  function fhNickname(record) {
    var content = fhContent(record);
    if (fhText(content.nickname)) return fhText(content.nickname);
    var aliases = fhArray(content.aliases).map(fhText).filter(Boolean);
    return aliases.length ? aliases.join(" · ") : "";
  }

  function fhBranch(record) {
    var branch = fhText(fhContent(record).branch).toLowerCase();
    return FH_BRANCHES.some(function (item) { return item[0] === branch; }) ? branch : "unknown";
  }

  function fhBranchLabel(record) {
    var content = fhContent(record);
    if (fhText(content.branch_label)) return fhText(content.branch_label);
    var found = FH_BRANCHES.find(function (item) { return item[0] === fhBranch(record); });
    return found ? found[1] : "Branch to confirm";
  }

  function fhGeneration(record) {
    var value = Number(fhContent(record).generation);
    return Number.isInteger(value) && value >= 0 && value <= 3 ? value : 2;
  }

  function fhSort(record) {
    var value = Number(fhContent(record).sort_order);
    return Number.isFinite(value) ? value : 999;
  }

  function fhCompare(a, b) {
    return fhGeneration(a) - fhGeneration(b) ||
      fhSort(a) - fhSort(b) ||
      fhFullName(a).localeCompare(fhFullName(b));
  }

  function fhStatusLabel(status) {
    var found = FH_STATUSES.find(function (item) { return item[0] === status; });
    return found ? found[1] : "Unknown";
  }

  function fhNormalizeStatus(value) {
    var status = fhText(value).toLowerCase();
    if (status.indexOf("confirm") === 0 && status.indexOf("unconfirm") !== 0) return "confirmed";
    if (status.indexOf("family") >= 0 || status.indexOf("reported") >= 0) return "family-reported";
    if (status.indexOf("unconfirm") >= 0 || status.indexOf("possible") >= 0) return "unconfirmed";
    return "unknown";
  }

  function fhConditions(record) {
    var content = fhContent(record);
    var conditions = fhArray(content.conditions).map(function (item) {
      if (!item || typeof item !== "object") return null;
      var name = fhText(item.name || item.condition_or_history || item.condition);
      if (!name) return null;
      return {
        name: name,
        status: fhNormalizeStatus(item.status),
        notes: fhText(item.notes || item.note),
        source: fhText(item.source || (fhArray(item.source_pages).length ? "Heirloom chapter, page " + fhArray(item.source_pages).join(", ") : ""))
      };
    }).filter(Boolean);
    if (!conditions.length && fhText(content.medical_history)) {
      conditions.push({
        name: fhText(content.medical_history),
        status: fhNormalizeStatus(content.medical_status),
        notes: "",
        source: fhText(content.source)
      });
    }
    return conditions;
  }

  function fhMediaItems(record, kind) {
    var content = fhContent(record);
    var items = [];
    if (kind === "photos" && content.portrait && typeof content.portrait === "object") {
      items.push(Object.assign({ primary: true }, content.portrait));
    }
    fhArray(content[kind]).forEach(function (item) {
      if (item && typeof item === "object" && fhText(item.path)) items.push(item);
    });
    var seen = new Set();
    return items.filter(function (item) {
      var path = fhText(item.path);
      if (!path || seen.has(path)) return false;
      seen.add(path);
      return true;
    });
  }

  function fhPortrait(record) {
    var photos = fhMediaItems(record, "photos");
    return photos.find(function (item) { return item.primary; }) || photos[0] || null;
  }

  function fhClearImageCache(uid) {
    if (fhCacheUid === uid) return;
    fhImageCache.forEach(function (promise) {
      promise.then(function (url) { if (url) URL.revokeObjectURL(url); }).catch(function () {});
    });
    fhImageCache.clear();
    fhCacheUid = uid;
  }

  function fhPrivateImageUrl(path, uid) {
    var clean = fhText(path);
    if (!clean || clean.indexOf("..") >= 0 || clean.charAt(0) === "/") return Promise.resolve(null);
    fhClearImageCache(uid);
    var key = uid + ":" + clean;
    if (!fhImageCache.has(key)) {
      fhImageCache.set(key, db.storage.from("habitat-private").download(clean).then(function (result) {
        if (result.error || !result.data) {
          fhImageCache.delete(key);
          if (window.console && console.warn) console.warn("A private family photograph could not be loaded.", result.error && result.error.message ? result.error.message : "No image data returned.");
          return null;
        }
        var blob = result.data;
        if (!blob.type || blob.type === "application/octet-stream") {
          var ext = clean.split(".").pop().toLowerCase();
          var mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "image/jpeg";
          blob = new Blob([blob], { type: mime });
        }
        return URL.createObjectURL(blob);
      }).catch(function (error) {
        fhImageCache.delete(key);
        if (window.console && console.warn) console.warn("A private family photograph could not be loaded.", error && error.message ? error.message : error);
        return null;
      }));
    }
    return fhImageCache.get(key);
  }

  function fhInsertPrivateImage(placeholder, photo, uid, current, alt) {
    if (!placeholder || !photo || !photo.path) return;
    placeholder.dataset.imageState = "loading";
    fhPrivateImageUrl(photo.path, uid).then(function (url) {
      if (!url) {
        placeholder.dataset.imageState = "unavailable";
        return;
      }
      if ((current && !current()) || !placeholder.isConnected) {
        placeholder.dataset.imageState = "stale";
        return;
      }
      var img = fhEl("img");
      img.alt = alt;
      img.loading = "eager";
      img.decoding = "async";
      img.dataset.imageState = "loading";
      if (Array.isArray(photo.focal_point) && photo.focal_point.length === 2) {
        img.style.objectPosition = Number(photo.focal_point[0]) + "% " + Number(photo.focal_point[1]) + "%";
      }
      img.onload = function () { img.dataset.imageState = "loaded"; };
      img.onerror = function () {
        placeholder.dataset.imageState = "decode-error";
        if (img.isConnected) img.replaceWith(placeholder);
      };
      placeholder.replaceWith(img);
      img.src = url;
    });
  }

  function fhSilhouette() {
    var wrap = fhEl("span");
    wrap.innerHTML = '<svg class="fh-silhouette" viewBox="0 0 100 130" aria-hidden="true" focusable="false"><path fill="currentColor" d="M50 12c15 0 26 12 26 28S65 68 50 68 24 56 24 40 35 12 50 12Zm0 66c24 0 42 15 46 40H4c4-25 22-40 46-40Z"/></svg>';
    return wrap.firstChild;
  }

  function fhPortraitFrame(record, uid, current) {
    var frame = fhEl("span", "fh-portrait-frame");
    var inner = fhEl("span", "fh-portrait-inner");
    var portrait = fhPortrait(record);
    var placeholder = fhSilhouette();
    inner.append(placeholder);
    frame.append(inner);
    if (portrait && portrait.path) {
      fhInsertPrivateImage(placeholder, portrait, uid, current, fhText(portrait.alt) || ("Portrait of " + fhFullName(record)));
    }
    return frame;
  }

  async function fhEnsureHealthSpace(uid, current) {
    var existing = await db.from("private_spaces")
      .select("id,owner_id,title,residence_area")
      .eq("owner_id", uid)
      .eq("residence_area", "health-wellness")
      .maybeSingle();
    if (current && !current()) return null;
    if (existing.error) throw existing.error;
    if (existing.data) return existing.data;
    var created = await db.from("private_spaces")
      .upsert({ owner_id: uid, title: "Health & Wellness", residence_area: "health-wellness" }, { onConflict: "owner_id,residence_area", ignoreDuplicates: true })
      .select("id,owner_id,title,residence_area")
      .maybeSingle();
    if (current && !current()) return null;
    if (!created.error && !created.data) {
      created = await db.from("private_spaces")
        .select("id,owner_id,title,residence_area")
        .eq("owner_id", uid)
        .eq("residence_area", "health-wellness")
        .single();
    }
    if (created.error || !created.data) throw created.error || new Error("Could not create Health & Wellness space.");
    return created.data;
  }

  async function fhLoadRegister(uid, current) {
    var space = await fhEnsureHealthSpace(uid, current);
    if (!space || (current && !current())) return null;
    var result = await db.from("private_space_records")
      .select("id,space_id,title,content,created_at,updated_at")
      .eq("space_id", space.id)
      .eq("content->>category", "Family History")
      .order("created_at", { ascending: true });
    if (current && !current()) return null;
    if (result.error) throw result.error;
    return { space: space, records: (result.data || []).slice().sort(fhCompare) };
  }

  async function fhLoadHeirloomArtifacts(uid, current) {
    var spaceResult = await db.from("private_spaces")
      .select("id,owner_id,title,residence_area")
      .eq("owner_id", uid)
      .eq("residence_area", "heirloom")
      .maybeSingle();
    if (current && !current()) return { space: null, records: [] };
    if (spaceResult.error || !spaceResult.data) return { space: null, records: [] };
    var recordsResult = await db.from("private_space_records")
      .select("id,space_id,title,content,created_at,updated_at")
      .eq("space_id", spaceResult.data.id)
      .order("created_at", { ascending: false });
    if (current && !current()) return { space: spaceResult.data, records: [] };
    return { space: spaceResult.data, records: recordsResult.error ? [] : (recordsResult.data || []) };
  }

  function fhRecordByKey(records, key) {
    return records.find(function (record) { return fhPersonKey(record) === key; }) || null;
  }

  function fhRelationshipKeys(record, field) {
    return fhArray(fhContent(record)[field]).map(fhText).filter(Boolean);
  }

  function fhRootsArt() {
    var wrap = fhEl("div", "fh-roots");
    wrap.innerHTML =
      '<svg viewBox="0 0 460 170" role="img" aria-label="An antique heirloom book, magnolia, and framed family photograph beneath the tree roots">' +
      '<defs><linearGradient id="fhBook" x1="0" x2="1"><stop offset="0" stop-color="#40513a"/><stop offset=".55" stop-color="#2f4234"/><stop offset="1" stop-color="#1f3028"/></linearGradient></defs>' +
      '<path d="M230 8c-4 28-18 42-42 52M230 8c2 30 16 46 42 56M230 8v58" fill="none" stroke="#76551f" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M76 88c48-12 104-10 154 8v58c-50-17-106-19-154-8V88Z" fill="url(#fhBook)" stroke="#a98245" stroke-width="2"/>' +
      '<path d="M230 96c50-18 106-20 154-8v58c-48-11-104-9-154 8V96Z" fill="#f4e8cf" stroke="#a98245" stroke-width="2"/>' +
      '<path d="M88 100c42-9 88-7 130 7M88 118c42-9 88-7 130 7M88 136c42-9 88-7 130 7" fill="none" stroke="#c9ad72" stroke-width="1.4"/>' +
      '<text x="145" y="132" text-anchor="middle" font-size="34" fill="#d7bd83">⚜</text>' +
      '<g transform="translate(322 54) rotate(4)"><rect x="0" y="0" width="112" height="82" fill="#e8dcc2" stroke="#8a6834" stroke-width="3"/><rect x="8" y="8" width="96" height="66" fill="#cbb98f"/><path d="M14 66l24-30 18 18 16-24 32 36Z" fill="#7b8468"/><circle cx="82" cy="24" r="9" fill="#f4e4ba"/><path d="M28 66V42h34v24M34 42l11-12 11 12" fill="none" stroke="#5d4a2c" stroke-width="3"/></g>' +
      '<g transform="translate(238 92)"><path d="M0 34c-24-4-38-20-38-42 20 2 34 14 38 34 4-20 18-32 38-34 0 22-14 38-38 42Z" fill="#fffaf0" stroke="#c9ad72"/><path d="M0 36c-18 8-38 4-52-10 16-8 36-4 52 10Zm0 0c18 8 38 4 52-10-16-8-36-4-52 10Z" fill="#f7efdd" stroke="#c9ad72"/><circle cx="0" cy="30" r="8" fill="#d7a94f"/></g>' +
      '</svg><p class="fh-roots-caption">Bloodlines &amp; Inheritance</p>';
    return wrap;
  }

  function fhPersonButton(record, uid, current, onOpen, onEdit) {
    var content = fhContent(record);
    var button = fhButton("", function () { onOpen(record); }, "fh-person" + (fhPersonKey(record) === "jaycie-jones" ? " fh-person-self" : ""));
    button.dataset.personKey = fhPersonKey(record);
    button.setAttribute("aria-label", "Open " + fhFullName(record) + ", " + (fhText(content.relation) || fhBranchLabel(record)));
    button.append(fhPortraitFrame(record, uid, current));
    if (onEdit) { var edit = fhEl("span", "fh-person-edit", "✎"); edit.setAttribute("role", "button"); edit.setAttribute("aria-label", "Edit " + fhFullName(record)); edit.title = "Edit profile and photos"; edit.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); onEdit(record); }); button.append(edit); }
    button.append(fhEl("span", "fh-person-name", fhFullName(record)));
    if (fhNickname(record)) button.append(fhEl("span", "fh-person-nickname", fhNickname(record)));
    if (fhText(content.relation)) button.append(fhEl("span", "fh-person-relation", fhText(content.relation)));
    return button;
  }

  function fhDrawConnectors(tree, records) {
    var old = tree.querySelector(".fh-connectors");
    if (old) old.remove();
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "fh-connectors");
    svg.setAttribute("aria-hidden", "true");
    var treeRect = tree.getBoundingClientRect();
    if (!treeRect.width || !treeRect.height) return;
    svg.setAttribute("viewBox", "0 0 " + treeRect.width + " " + treeRect.height);
    svg.setAttribute("preserveAspectRatio", "none");
    function point(key) {
      var node = tree.querySelector('[data-person-key="' + CSS.escape(key) + '"] .fh-portrait-frame');
      if (!node || !node.getClientRects().length) return null;
      var rect = node.getBoundingClientRect();
      return {
        x: rect.left - treeRect.left + rect.width / 2,
        y: rect.top - treeRect.top + rect.height / 2,
        top: rect.top - treeRect.top,
        bottom: rect.bottom - treeRect.top
      };
    }
    function path(from, to, cls) {
      if (!from || !to) return;
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      var midY = from.bottom + Math.max(18, (to.top - from.bottom) / 2);
      p.setAttribute("d", "M " + from.x + " " + from.bottom + " C " + from.x + " " + midY + ", " + to.x + " " + midY + ", " + to.x + " " + to.top);
      if (cls) p.setAttribute("class", cls);
      svg.append(p);
    }
    var drawn = new Set();
    records.forEach(function (record) {
      var childKey = fhPersonKey(record);
      fhRelationshipKeys(record, "parent_keys").forEach(function (parentKey) {
        var id = parentKey + ">" + childKey;
        if (drawn.has(id)) return;
        drawn.add(id);
        path(point(parentKey), point(childKey));
      });
      fhRelationshipKeys(record, "partner_keys").forEach(function (partnerKey) {
        var id = [childKey, partnerKey].sort().join("~");
        if (drawn.has(id)) return;
        drawn.add(id);
        var a = point(childKey), b = point(partnerKey);
        if (!a || !b) return;
        var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        var y = Math.min(a.y, b.y) - 18;
        p.setAttribute("d", "M " + a.x + " " + a.y + " C " + a.x + " " + y + ", " + b.x + " " + y + ", " + b.x + " " + b.y);
        p.setAttribute("class", "fh-partner-line");
        svg.append(p);
      });
    });
    tree.prepend(svg);
  }

  function fhArchiveSection(register, artifacts, uid, current, onOpenPerson, onAddArtifact, onImport) {
    var section = fhEl("section", "fh-archive");
    section.id = "fh-archive";
    section.hidden = true;
    section.append(fhEl("h3", "fh-section-title", "The Archive"));
    section.append(fhEl("p", "fh-section-note", "Photographs, documents, and artifacts kept with the family register. Originals remain in private storage."));
    var gallery = fhEl("div", "fh-gallery");
    var documents = [];
    var photoEntries = [];
    function archiveSourceKey(photo) {
      var source = fhText(photo.canonical_source) || fhText(photo.visual_key) || fhText(photo.source_file) || fhText(photo.name) || fhText(photo.path);
      source = source.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/^p\d+-/, "");
      return source.split("-").filter(function (token) {
        return ["oval", "portrait", "lineage", "small", "large", "duplicate", "copy", "pink", "different", "chapter"].indexOf(token) < 0;
      }).join("-");
    }
    function archiveCaptionKey(photo) {
      return fhText(photo.caption).toLowerCase()
        .replace(/ai-assisted restoration/g, "")
        .replace(/in the lineage portrait/g, "")
        .replace(/[^a-z0-9]+/g, " ").trim();
    }
    register.records.forEach(function (record) {
      fhMediaItems(record, "photos").forEach(function (photo) {
        photoEntries.push({ record: record, photo: photo, names: [fhFullName(record)] });
      });
      fhMediaItems(record, "documents").forEach(function (doc) {
        documents.push({ record: record, doc: doc });
      });
    });
    var photoParent = photoEntries.map(function (_, i) { return i; });
    function photoRoot(i) { while (photoParent[i] !== i) { photoParent[i] = photoParent[photoParent[i]]; i = photoParent[i]; } return i; }
    function photoUnion(a, b) { a = photoRoot(a); b = photoRoot(b); if (a !== b) photoParent[b] = a; }
    photoEntries.forEach(function (entry, i) {
      photoEntries.forEach(function (other, j) {
        if (j <= i) return;
        var sameSource = archiveSourceKey(entry.photo) && archiveSourceKey(entry.photo) === archiveSourceKey(other.photo);
        var sameCaptionDifferentPage = archiveCaptionKey(entry.photo) &&
          archiveCaptionKey(entry.photo) === archiveCaptionKey(other.photo) &&
          entry.photo.source_page && other.photo.source_page &&
          entry.photo.source_page !== other.photo.source_page;
        if (sameSource || sameCaptionDifferentPage) photoUnion(i, j);
      });
    });
    var photoGroups = new Map();
    photoEntries.forEach(function (entry, i) {
      var key = photoRoot(i);
      if (!photoGroups.has(key)) photoGroups.set(key, { record: entry.record, photo: entry.photo, names: [] });
      var group = photoGroups.get(key);
      entry.names.forEach(function (name) { if (group.names.indexOf(name) < 0) group.names.push(name); });
      var currentIsDuplicate = /duplicate|oval/i.test(fhText(group.photo.source_file));
      var candidateIsDuplicate = /duplicate|oval/i.test(fhText(entry.photo.source_file));
      if ((currentIsDuplicate && !candidateIsDuplicate) || (!group.photo.primary && entry.photo.primary && !candidateIsDuplicate)) {
        group.record = entry.record;
        group.photo = entry.photo;
      }
    });
    photoGroups.forEach(function (group) {
      var record = group.record;
      var photo = group.photo;
      var item = fhButton("", function () { onOpenPerson(record); }, "fh-gallery-item");
      var placeholder = fhEl("span", "fh-gallery-placeholder", "❦");
      item.append(placeholder);
      fhInsertPrivateImage(placeholder, photo, uid, current, fhText(photo.alt) || ("Photograph of " + group.names.join(", ")));
      var caption = fhEl("span", "fh-gallery-caption");
      caption.append(fhEl("strong", null, group.names.join(", ")));
      caption.append(document.createTextNode(fhText(photo.caption) || fhText(fhContent(record).relation) || "Family photograph"));
      item.append(caption);
      gallery.append(item);
    });
    if (gallery.children.length) section.append(gallery);
    else section.append(fhEl("p", "fh-empty", "No family photographs have been added yet."));

    if (documents.length) {
      var docList = fhEl("div", "fh-document-list");
      docList.append(fhEl("h4", "fh-section-title", "Documents"));
      documents.forEach(function (entry) {
        var row = fhEl("div", "fh-document");
        var copy = fhEl("div");
        copy.append(fhEl("strong", null, fhText(entry.doc.caption) || fhText(entry.doc.name) || "Family document"));
        copy.append(fhEl("small", null, fhFullName(entry.record) + (entry.doc.source_page ? " · Heirloom chapter, page " + entry.doc.source_page : "")));
        var download = fhButton("Download", async function () {
          download.disabled = true;
          var result = await db.storage.from("habitat-private").download(entry.doc.path);
          download.disabled = false;
          if (!current()) return;
          if (result.error || !result.data) { showError("Could not download that document."); return; }
          var url = URL.createObjectURL(result.data);
          var a = document.createElement("a");
          a.href = url;
          a.download = fhText(entry.doc.name) || "family-document";
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        }, "fh-small-action");
        row.append(copy, download);
        docList.append(row);
      });
      section.append(docList);
    }

    var artifactList = fhEl("div", "fh-artifact-list");
    artifactList.append(fhEl("h4", "fh-section-title", "Artifacts"));
    if (artifacts.records.length) {
      artifacts.records.forEach(function (record) {
        var row = fhEl("div", "fh-artifact");
        var copy = fhEl("div");
        copy.append(fhEl("strong", null, record.title || "Artifact"));
        copy.append(fhEl("small", null, fhText(fhContent(record).category) || "Family artifact"));
        var open = fhButton("Open", function () {
          if (typeof readResidenceRecord === "function") readResidenceRecord(artifacts.space.id, record, uid, "residence-heirloom");
        }, "fh-small-action");
        row.append(copy, open);
        artifactList.append(row);
      });
    } else {
      artifactList.append(fhEl("p", "fh-empty", "No separate artifacts yet. Add a photograph, letter, record, or keepsake to begin the archive."));
    }
    var add = fhButton("+ Add Artifact", onAddArtifact, "fh-action");
    artifactList.append(add);
    section.append(artifactList);

    var importPanel = fhEl("div", "fh-import-panel");
    importPanel.append(fhEl("p", null, "Import a private heirloom bundle prepared for JAYCIE. People are matched by stable family key, photographs go to private storage, and nothing is placed in the public Habitat files."));
    var file = fhEl("input");
    file.type = "file";
    file.accept = ".json,application/json";
    file.setAttribute("aria-label", "Choose private heirloom bundle");
    var importButton = fhButton("Import heirloom bundle", function () {
      if (!file.files || !file.files[0]) { showError("Choose the heirloom bundle first."); return; }
      onImport(file.files[0], importButton);
    }, "fh-action fh-action-primary");
    importPanel.append(file, importButton);
    section.append(importPanel);
    return section;
  }

  async function renderFamilyHistoryRoom(root, uid, tab, current) {
    if (!root || !user || user.id !== uid || activeTab() !== tab) return;
    root.replaceChildren();
    var room = fhEl("section", "fh-room");
    room.setAttribute("aria-label", "Family History, The Anatomy of JAYCIE");
    var mast = fhEl("header", "fh-masthead");
    mast.append(fhEl("span", "fh-kicker", "The Residence · Private heirloom"));
    mast.append(fhEl("h2", "fh-title", "Family History"));
    mast.append(fhEl("div", "fh-subtitle", "The Anatomy of JAYCIE"));
    mast.append(fhEl("p", "fh-intro", "Maternal and paternal branches, held together in one living tree. Select a portrait to enter that person’s history."));
    room.append(mast);
    var status = fhEl("p", "fh-status", "Opening the family register…");
    status.setAttribute("role", "status");
    room.append(status);
    root.append(room);

    var register, artifacts;
    try {
      register = await fhLoadRegister(uid, current);
      if (!register || !current()) return;
      artifacts = await fhLoadHeirloomArtifacts(uid, current);
      if (!current()) return;
    } catch (error) {
      status.textContent = "The family register could not be opened. Please try again.";
      return;
    }

    status.remove();
    var records = register.records;
    var chronology = fhEl("nav", "fh-chronology");
    chronology.setAttribute("aria-label", "Family History views");
    var viewButtons = {};
    var treeWrap = fhEl("div", "fh-tree-wrap");
    var archive;
    var searchWrap = fhEl("div", "fh-search");
    searchWrap.hidden = true;
    var searchLabel = fhEl("label", null, "Search the family register");
    var searchInput = fhEl("input");
    searchInput.type = "search";
    searchInput.placeholder = "Name, nickname, relationship, or branch";
    searchInput.autocomplete = "off";
    searchLabel.append(searchInput);
    searchWrap.append(searchLabel);

    function refresh() {
      if (current()) renderFamilyHistoryRoom(root, uid, tab, current);
    }
    function openPerson(record) {
      if (current()) openFamilyProfile(register.space.id, record, uid, false, tab, records, refresh);
    }
    async function addArtifact() {
      if (!current()) return;
      var space = artifacts.space;
      if (!space) {
        var created = await db.from("private_spaces")
          .upsert({ owner_id: uid, title: "Family History", residence_area: "heirloom" }, { onConflict: "owner_id,residence_area", ignoreDuplicates: true })
          .select("id,owner_id,title,residence_area")
          .maybeSingle();
        if (!current()) return;
        if (!created.error && !created.data) {
          created = await db.from("private_spaces").select("id,owner_id,title,residence_area").eq("owner_id", uid).eq("residence_area", "heirloom").single();
        }
        if (created.error || !created.data) { showError("Could not open the artifact archive."); return; }
        space = created.data;
        artifacts.space = space;
      }
      if (typeof editResidenceRecord === "function") editResidenceRecord(space.id, null, uid, tab);
    }
    async function importBundle(file, button) {
      button.disabled = true;
      button.textContent = "Importing…";
      try {
        var result = await fhImportHeirloomBundle(file, uid, current);
        if (!current()) return;
        showError("");
        window.alert("Heirloom import complete: " + result.people + " people, " + result.photos + " photographs, " + result.documents + " documents" + (result.duplicates_removed ? ", " + result.duplicates_removed + " legacy duplicates removed" : "") + (result.duplicates_remaining ? ". " + result.duplicates_remaining + " legacy duplicate still needs review." : "."));
        refresh();
      } catch (error) {
        if (current()) showError(error && error.message ? error.message : "The heirloom bundle could not be imported.");
      } finally {
        button.disabled = false;
        button.textContent = "Import heirloom bundle";
      }
    }

    archive = fhArchiveSection(register, artifacts, uid, current, openPerson, addArtifact, importBundle);

    function setView(view) {
      Object.keys(viewButtons).forEach(function (key) {
        viewButtons[key].setAttribute("aria-pressed", String(key === view));
      });
      var archiveView = view === "Archive";
      archive.hidden = !archiveView;
      treeWrap.hidden = archiveView;
      treeWrap.querySelectorAll(".fh-generation").forEach(function(section){
        section.hidden = view !== "Tree" && view !== "Archive" && Number(section.dataset.generation) !== ({Origins:0,Heritage:1,Generations:2,Present:3}[view]);
        section.style.display = section.hidden ? "none" : "";
      });
      if (!archiveView) requestAnimationFrame(function(){ if(current()){fitTree();fhDrawConnectors(tree,records);} });
    }
    ["Origins", "Heritage", "Generations", "Present", "Archive"].forEach(function (view) {
      var button = fhButton(view, function () { setView(view); }, "");
      button.setAttribute("aria-pressed", String(view === "Generations"));
      viewButtons[view] = button;
      chronology.append(button);
    });
    room.append(chronology);

    var actions = fhEl("div", "fh-actions");
    actions.append(fhButton("▤ Browse Archive", function () { setView("Archive"); }));
    actions.append(fhButton("⇪ Add Artifact", addArtifact));
    actions.append(fhButton("⌕ Search", function () {
      searchWrap.hidden = !searchWrap.hidden;
      if (!searchWrap.hidden) searchInput.focus();
      else {
        searchInput.value = "";
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }));
    actions.append(fhButton("+ Add family member", function () {
      if (current()) editFamilyMember(register.space.id, null, uid, tab, records, refresh);
    }, "fh-action fh-action-primary"));
    room.append(actions, searchWrap);

    var branchHeads = fhEl("div", "fh-branch-heads");
    branchHeads.append(fhEl("span", null, "Maternal branch"), fhEl("span", null, "Paternal branch"));
    treeWrap.append(branchHeads);

    var tree = fhEl("div", "fh-tree");
    treeWrap.append(tree);
    var treeArt = fhEl("div", "fh-tree-art");
    treeArt.innerHTML = '<svg viewBox="0 0 800 900" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#8a6834" stroke-linecap="round"><path d="M400 900 C390 760 405 650 398 540 C392 450 360 390 300 330 C235 265 150 240 70 250" stroke-width="17"/><path d="M398 540 C450 450 540 400 640 390 C705 383 755 350 790 300" stroke-width="13"/><path d="M398 470 C330 390 250 350 155 355 C95 358 45 330 12 285" stroke-width="11"/><path d="M400 430 C455 350 545 300 650 295 C720 292 770 260 795 215" stroke-width="10"/><path d="M395 390 C350 300 285 235 195 205 C125 182 65 190 20 225" stroke-width="9"/><path d="M400 380 C450 285 535 220 635 200 C710 185 765 195 795 230" stroke-width="9"/><path d="M398 330 C390 240 350 160 285 105 C235 62 175 45 115 58" stroke-width="8"/><path d="M402 325 C430 235 490 155 575 110 C645 73 715 70 770 100" stroke-width="8"/><path d="M400 900 C330 855 245 845 155 870 M400 900 C475 852 570 845 665 872 M400 900 C365 840 300 805 220 800 M400 900 C445 838 520 805 605 802" stroke-width="10"/></g><g fill="#7d8b4f" opacity=".78">' + Array.from({length:90},function(_,i){var x=(i*83)%800,y=35+((i*137)%430),r=(i*47)%70-35;return '<ellipse cx="'+x+'" cy="'+y+'" rx="15" ry="6" transform="rotate('+r+' '+x+' '+y+')"/>'}).join("") + '</g><g fill="#c9a050" opacity=".65">' + Array.from({length:45},function(_,i){var x=(i*113+40)%800,y=55+((i*97)%390);return '<circle cx="'+x+'" cy="'+y+'" r="4"/>'}).join("") + '</g></svg>';
    tree.append(treeArt);
    if (!records.length) {
      tree.append(fhEl("p", "fh-empty", "The family register is ready. Add the first family member or import the private heirloom bundle from the Archive."));
    }
    FH_GENERATIONS.forEach(function (generationInfo) {
      var generation = generationInfo[0];
      var section = fhEl("section", "fh-generation" + (generation === 3 ? " fh-generation-self" : ""));
      section.dataset.generation = String(generation);
      section.append(fhEl("h3", "fh-generation-label", generationInfo[1]));
      var grid = fhEl("div", "fh-generation-grid");
      var maternal = fhEl("div", "fh-branch fh-branch-maternal");
      var paternal = fhEl("div", "fh-branch fh-branch-paternal");
      var generationRecords = records.filter(function (record) { return fhGeneration(record) === generation; });
      generationRecords.forEach(function (record) {
        if (generation === 3 && fhPersonKey(record) === "jaycie-jones") return;
        var branch = fhBranch(record);
        if (branch === "paternal" || branch === "by-marriage" && /father|paternal/i.test(fhText(fhContent(record).relation))) paternal.append(fhPersonButton(record, uid, current, openPerson, function(r){editFamilyMember(register.space.id,r,uid,tab,records,refresh);}));
        else maternal.append(fhPersonButton(record, uid, current, openPerson, function(r){editFamilyMember(register.space.id,r,uid,tab,records,refresh);}));
      });
      if (!maternal.children.length) maternal.append(fhButton("＋ " + (generation === 0 ? "Names to document" : "Branch to document"), function(){editFamilyMember(register.space.id,null,uid,tab,records,refresh);}, "fh-branch-empty fh-branch-add"));
      if (!paternal.children.length) paternal.append(fhButton("＋ " + (generation === 0 ? "Earlier Brown line to document" : "Branch to document"), function(){editFamilyMember(register.space.id,null,uid,tab,records,refresh);}, "fh-branch-empty fh-branch-add"));
      if (generation === 3) {
        var self = records.find(function (record) { return fhPersonKey(record) === "jaycie-jones"; });
        var selfWrap = fhEl("div", "fh-self-wrap");
        if (self) selfWrap.append(fhPersonButton(self, uid, current, openPerson, function(r){editFamilyMember(register.space.id,r,uid,tab,records,refresh);}));
        else selfWrap.append(fhEl("span", "fh-branch-empty", "JAYCIE"));
        grid.append(maternal, selfWrap, paternal);
      } else {
        grid.append(maternal, paternal);
      }
      section.append(grid);
      tree.append(section);
    });
    tree.append(fhRootsArt());
    var viewport = fhEl("div","fh-fit-viewport");
    treeWrap.insertBefore(viewport,tree);
    viewport.append(tree);
    var zoom=1, fit=1, x=0,y=0, drag=null;
    function paint(){tree.style.transform="translate("+x+"px,"+y+"px) scale("+(fit*zoom)+")";}
    function fitTree(){if(!viewport.clientWidth||!viewport.clientHeight)return;fit=Math.min(viewport.clientWidth/tree.offsetWidth,viewport.clientHeight/tree.offsetHeight,1);x=(viewport.clientWidth-tree.offsetWidth*fit)/2;y=(viewport.clientHeight-tree.offsetHeight*fit)/2;zoom=1;paint();}
    var controls=fhEl("div","fh-canvas-controls");
    controls.append(fhButton("−",function(){zoom=Math.max(1,zoom/1.3);if(zoom===1)fitTree();else paint();}),fhButton("Fit",fitTree),fhButton("+",function(){zoom=Math.min(4,zoom*1.3);paint();}));
    treeWrap.append(controls);
    viewport.addEventListener("pointerdown",function(e){if(zoom<=1||e.target.closest("button"))return;drag={x:e.clientX-x,y:e.clientY-y};viewport.setPointerCapture(e.pointerId);});
    viewport.addEventListener("pointermove",function(e){if(drag){x=e.clientX-drag.x;y=e.clientY-drag.y;paint();}});
    ["pointerup","pointercancel"].forEach(function(event){viewport.addEventListener(event,function(){drag=null;});});
    room.insertBefore(treeWrap, chronology);
    room.append(archive);
    controls.hidden = true;
    setView("Generations");
    requestAnimationFrame(fitTree);
    if(typeof ResizeObserver!=="undefined"){var observer=new ResizeObserver(function(){if(!viewport.isConnected){observer.disconnect();return;}fitTree();});observer.observe(viewport);observer.observe(tree);}


    searchInput.addEventListener("input", function () {
      var query = searchInput.value.trim().toLowerCase();
      tree.querySelectorAll(".fh-person").forEach(function (node) {
        var record = fhRecordByKey(records, node.dataset.personKey);
        if (!record) return;
        var haystack = [fhFullName(record), fhNickname(record), fhText(fhContent(record).relation), fhBranchLabel(record)].join(" ").toLowerCase();
        node.hidden = !!query && haystack.indexOf(query) < 0;
      });
      requestAnimationFrame(function () { if (current() && tree.isConnected) fhDrawConnectors(tree, records); });
    });

    requestAnimationFrame(function () {
      if (current() && tree.isConnected) fhDrawConnectors(tree, records);
    });
    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!tree.isConnected) {
          window.removeEventListener("resize", onResize);
          return;
        }
        if (current()) fhDrawConnectors(tree, records);
      }, 120);
    }
    window.addEventListener("resize", onResize);
  }

  function fhField(label, control, cls) {
    var wrap = fhEl("label", cls || "");
    wrap.append(document.createTextNode(label));
    wrap.append(control);
    return wrap;
  }

  function fhInput(name, value, attrs) {
    var input = fhEl("input");
    input.name = name;
    input.value = value || "";
    input.autocomplete = "off";
    Object.keys(attrs || {}).forEach(function (key) { input.setAttribute(key, attrs[key]); });
    return input;
  }

  function fhTextarea(name, value, rows) {
    var textarea = fhEl("textarea");
    textarea.name = name;
    textarea.value = value || "";
    textarea.rows = rows || 5;
    textarea.autocomplete = "off";
    return textarea;
  }

  function fhSelect(name, options, value) {
    var select = fhEl("select");
    select.name = name;
    options.forEach(function (option) {
      var node = fhEl("option", null, option[1]);
      node.value = option[0];
      node.selected = String(option[0]) === String(value);
      select.append(node);
    });
    return select;
  }

  function fhProfileSection(title) {
    var section = fhEl("section", "fh-profile-section");
    section.append(fhEl("h4", null, title));
    return section;
  }

  function fhOpenRecordProfile(spaceId, record, uid, readonly, tab, contextRecords, onChange) {
    if (!user || user.id !== uid || activeTab() !== tab) return;
    var records = (contextRecords || [record]).slice().sort(fhCompare);
    var content = fhContent(record);
    function current() {
      return user && user.id === uid && activeTab() === tab && form.isConnected && !el("formOverlay").hidden;
    }
    var form = openForm(fhFullName(record), '<article class="fh-profile" data-fh-profile></article>', true);
    var root = form.querySelector("[data-fh-profile]");

    var hero = fhEl("header", "fh-profile-hero");
    hero.append(fhPortraitFrame(record, uid, current));
    var heroCopy = fhEl("div");
    heroCopy.append(fhEl("span", "fh-kicker", fhBranchLabel(record)));
    heroCopy.append(fhEl("h3", "fh-profile-name", fhFullName(record)));
    if (fhNickname(record)) heroCopy.append(fhEl("p", "fh-profile-nickname", fhNickname(record)));
    var meta = fhEl("div", "fh-profile-meta");
    if (fhText(content.relation)) meta.append(fhEl("span", "fh-chip", fhText(content.relation)));
    meta.append(fhEl("span", "fh-chip", FH_GENERATIONS[fhGeneration(record)][1].split("·")[1].trim()));
    if (fhText(content.life_dates)) meta.append(fhEl("span", "fh-chip", fhText(content.life_dates)));
    heroCopy.append(meta);
    hero.append(heroCopy);
    root.append(hero);
    if(!readonly)root.append(fhButton("Edit photographs",function(){if(current())editFamilyMember(spaceId,record,uid,tab,records,onChange,true);},"fh-action"));

    var relationshipGroups = [
      ["Parents", fhRelationshipKeys(record, "parent_keys")],
      ["Partner", fhRelationshipKeys(record, "partner_keys")],
      ["Children", fhRelationshipKeys(record, "child_keys")],
      ["Siblings", fhRelationshipKeys(record, "sibling_keys")]
    ].filter(function (group) { return group[1].length; });
    if (relationshipGroups.length) {
      var relSection = fhProfileSection("Family connections");
      relationshipGroups.forEach(function (group) {
        relSection.append(fhEl("p", null, group[0]));
        var links = fhEl("div", "fh-relation-links");
        group[1].forEach(function (key) {
          var related = fhRecordByKey(records, key);
          if (!related) {
            links.append(fhEl("span", "fh-chip", key.replace(/-/g, " ")));
            return;
          }
          links.append(fhButton(fhFullName(related), function () {
            if (current()) fhOpenRecordProfile(spaceId, related, uid, readonly, tab, records, onChange);
          }, "fh-small-action"));
        });
        relSection.append(links);
      });
      root.append(relSection);
    }

    var personal = fhText(content.personal_history);
    var personalSection = fhProfileSection("Personal history");
    personalSection.append(fhEl("p", null, personal || "Not documented yet."));
    root.append(personalSection);

    var medicalSection = fhProfileSection("Medical & health history");
    if (fhText(content.medical_history)) medicalSection.append(fhEl("p", null, fhText(content.medical_history)));
    var conditions = fhConditions(record);
    if (conditions.length) {
      var list = fhEl("div", "fh-condition-list");
      conditions.forEach(function (condition) {
        var card = fhEl("article", "fh-condition");
        var head = fhEl("div", "fh-condition-head");
        head.append(fhEl("strong", null, condition.name));
        head.append(fhEl("span", "fh-chip fh-chip-" + condition.status, fhStatusLabel(condition.status)));
        card.append(head);
        if (condition.notes) card.append(fhEl("p", null, condition.notes));
        if (condition.source) card.append(fhEl("p", null, condition.source));
        list.append(card);
      });
      medicalSection.append(list);
    } else if (!fhText(content.medical_history)) {
      medicalSection.append(fhEl("p", null, "Unknown. No medical history has been documented for this person yet."));
    }
    root.append(medicalSection);

    var photos = fhMediaItems(record, "photos");
    if (photos.length) {
      var photoSection = fhProfileSection("Photographs");
      var gallery = fhEl("div", "fh-profile-gallery");
      photos.forEach(function (photo) {
        var figure = fhEl("figure");
        var placeholder = fhEl("div", "fh-gallery-placeholder", "❦");
        figure.append(placeholder);
        fhInsertPrivateImage(placeholder, photo, uid, current, fhText(photo.alt) || ("Photograph of " + fhFullName(record)));
        var caption = fhText(photo.caption);
        if (photo.source_page) caption += (caption ? " · " : "") + "Heirloom chapter, page " + photo.source_page;
        if (caption) figure.append(fhEl("figcaption", null, caption));
        gallery.append(figure);
      });
      photoSection.append(gallery);
      root.append(photoSection);
    }

    var notesSection = fhProfileSection("Notes");
    if (readonly) {
      notesSection.append(fhEl("p", null, fhText(content.notes) || "No notes yet."));
    } else {
      var notesForm = fhEl("div", "fh-notes-form");
      var notes = fhTextarea("family_notes", fhText(content.notes), 5);
      notes.setAttribute("aria-label", "Editable family notes");
      var saveNotes = fhButton("Save notes", async function () {
        if (!current() || form._saving) return;
        form._saving = true;
        saveNotes.disabled = true;
        try {
          var latest = await db.from("private_space_records")
            .select("content,updated_at")
            .eq("id", record.id)
            .eq("space_id", spaceId)
            .single();
          if (!current()) return;
          if (latest.error || !latest.data) throw new Error("Could not load the current profile.");
          var payload = Object.assign({}, latest.data.content || {}, { notes: notes.value.trim() });
          var saved = await db.from("private_space_records")
            .update({ content: payload, updated_at: new Date().toISOString() })
            .eq("id", record.id)
            .eq("space_id", spaceId)
            .eq("updated_at", latest.data.updated_at)
            .select("id,updated_at")
            .maybeSingle();
          if (!current()) return;
          if (saved.error || !saved.data) throw new Error("This profile changed elsewhere. Reopen it and try again.");
          record.content = payload;
          record.updated_at = saved.data.updated_at;
          form._draftDirty = false;
          form._draftBaseline = formFingerprint(form);
          showError("");
          if (onChange) onChange();
        } catch (error) {
          if (current()) showError(error.message || "Notes could not be saved.");
        } finally {
          form._saving = false;
          saveNotes.disabled = false;
        }
      }, "fh-action");
      notesForm.append(notes, saveNotes);
      notesSection.append(notesForm);
    }
    if (fhText(content.source)) notesSection.append(fhEl("p", null, "Source: " + fhText(content.source)));
    root.append(notesSection);

    var actions = fhEl("div", "fh-actions");
    if (!readonly) {
      actions.append(fhButton("Edit profile", function () {
        if (current()) editFamilyMember(spaceId, record, uid, tab, records, onChange);
      }, "fh-action fh-action-primary"));
    }
    var close = fhButton("Close", function () {}, "fh-action");
    close.dataset.closeForm = "";
    actions.append(close);
    root.append(actions);

    // Family photographs and documents are displayed by the dedicated profile gallery.
    form._draftBaseline = formFingerprint(form);
    form._draftDirty = false;
  }

  function openFamilyProfile(spaceId, record, uid, readonly, tab, contextRecords, onChange) {
    fhOpenRecordProfile(spaceId, record, uid, readonly, tab, contextRecords, onChange);
  }

  function fhSafeFileName(name) {
    return String(name || "attachment").replace(/[^\p{L}\p{N} ._()-]/gu, "_").slice(0, 140) || "attachment";
  }

  async function fhUploadPrivateFile(recordId, file, preferredName) {
    if (!file) return null;
    if (file.size > 20971520) throw new Error("Maximum file size is 20 MB.");
    var clean = fhSafeFileName(preferredName || file.name);
    var path = recordId + "/" + crypto.randomUUID() + "-" + clean;
    var result = await db.storage.from("habitat-private").upload(path, file, {
      upsert: false,
      contentType: file.type || "application/octet-stream"
    });
    if (result.error) throw result.error;
    return path;
  }

  function fhRelationshipEditor(title, field, records, selectedKeys, currentKey) {
    var fieldset = fhEl("fieldset");
    fieldset.append(fhEl("legend", null, title));
    var grid = fhEl("div", "fh-check-grid");
    records.filter(function (record) { return fhPersonKey(record) !== currentKey; }).forEach(function (record) {
      var label = fhEl("label");
      var checkbox = fhEl("input");
      checkbox.type = "checkbox";
      checkbox.name = field;
      checkbox.value = fhPersonKey(record);
      checkbox.checked = selectedKeys.includes(checkbox.value);
      label.append(checkbox, document.createTextNode(fhFullName(record)));
      grid.append(label);
    });
    if (!grid.children.length) grid.append(fhEl("p", null, "Add other family members first to link them here."));
    fieldset.append(grid);
    return fieldset;
  }

  function fhCheckedValues(form, name) {
    return Array.from(form.querySelectorAll('input[name="' + name + '"]:checked')).map(function (input) { return input.value; });
  }

  function fhConditionEditor(conditions) {
    var fieldset = fhEl("fieldset");
    fieldset.append(fhEl("legend", null, "Conditions & evidence"));
    var list = fhEl("div", "fh-condition-editor");
    function addRow(condition) {
      condition = condition || { name: "", status: "unknown", notes: "", source: "" };
      var row = fhEl("div", "fh-condition-row");
      row.append(fhField("Condition or history", fhInput("condition_name", condition.name, { maxlength: "240" })));
      row.append(fhField("Evidence status", fhSelect("condition_status", FH_STATUSES, condition.status)));
      row.append(fhField("Notes", fhTextarea("condition_notes", condition.notes, 3), "fh-wide"));
      row.append(fhField("Source", fhInput("condition_source", condition.source, { maxlength: "300" }), "fh-wide"));
      var remove = fhButton("Remove condition", function () { row.remove(); }, "fh-small-action");
      row.append(remove);
      list.append(row);
    }
    (conditions.length ? conditions : [{ name: "", status: "unknown", notes: "", source: "" }]).forEach(addRow);
    fieldset.append(list);
    fieldset.append(fhButton("+ Add condition", function () { addRow(); }, "fh-small-action"));
    fieldset._readConditions = function () {
      return Array.from(list.querySelectorAll(".fh-condition-row")).map(function (row) {
        return {
          name: row.querySelector('[name="condition_name"]').value.trim(),
          status: row.querySelector('[name="condition_status"]').value,
          notes: row.querySelector('[name="condition_notes"]').value.trim(),
          source: row.querySelector('[name="condition_source"]').value.trim()
        };
      }).filter(function (condition) { return condition.name; });
    };
    return fieldset;
  }

  function editFamilyMember(spaceId, record, uid, tab, contextRecords, onChange, mediaFirst) {
    if (!user || user.id !== uid || activeTab() !== tab) return;
    var records = (contextRecords || []).slice().sort(fhCompare);
    var content = record ? fhContent(record) : {};
    var currentKey = record ? fhPersonKey(record) : "";
    var form = openForm(record ? "Edit " + fhFullName(record) : "Add family member", '<section class="fh-editor" data-fh-editor></section><button type="submit" class="btn">Save family member</button>', true);
    var root = form.querySelector("[data-fh-editor]");
    function current() {
      return user && user.id === uid && activeTab() === tab && form.isConnected && !el("formOverlay").hidden;
    }

    var grid = fhEl("div", "fh-editor-grid");
    grid.append(fhField("Full name", fhInput("full_name", fhFullName(record || { title: "" }), { required: "", maxlength: "200" })));
    grid.append(fhField("Nickname", fhInput("nickname", fhText(content.nickname), { maxlength: "160" })));
    grid.append(fhField("Relationship to JAYCIE", fhInput("relation", fhText(content.relation), { maxlength: "200" })));
    grid.append(fhField("Branch", fhSelect("branch", FH_BRANCHES, fhBranch(record || { content: { branch: "maternal" } }))));
    grid.append(fhField("Branch label", fhInput("branch_label", fhText(content.branch_label), { maxlength: "200", placeholder: "Maternal branch" })));
    grid.append(fhField("Generation", fhSelect("generation", FH_GENERATIONS.map(function (item) { return [item[0], item[1]]; }), fhGeneration(record || { content: { generation: 2 } }))));
    grid.append(fhField("Tree order", fhInput("sort_order", content.sort_order === undefined ? "" : String(content.sort_order), { type: "number", step: "1" })));
    grid.append(fhField("Life dates", fhInput("life_dates", fhText(content.life_dates), { maxlength: "160", placeholder: "Only when documented" })));
    grid.append(fhField("Personal history", fhTextarea("personal_history", fhText(content.personal_history), 6), "fh-wide"));
    grid.append(fhField("Medical & health history", fhTextarea("medical_history", fhText(content.medical_history), 5), "fh-wide"));
    grid.append(fhField("Editable notes", fhTextarea("notes", fhText(content.notes), 5), "fh-wide"));
    grid.append(fhField("Source", fhInput("source", fhText(content.source), { maxlength: "500" }), "fh-wide"));
    root.append(grid);

    root.append(fhRelationshipEditor("Parents", "parent_keys", records, fhRelationshipKeys(record || { content: {} }, "parent_keys"), currentKey));
    root.append(fhRelationshipEditor("Partner", "partner_keys", records, fhRelationshipKeys(record || { content: {} }, "partner_keys"), currentKey));
    root.append(fhRelationshipEditor("Children", "child_keys", records, fhRelationshipKeys(record || { content: {} }, "child_keys"), currentKey));
    root.append(fhRelationshipEditor("Siblings", "sibling_keys", records, fhRelationshipKeys(record || { content: {} }, "sibling_keys"), currentKey));

    var conditionEditor = fhConditionEditor(record ? fhConditions(record) : []);
    root.append(conditionEditor);

    var media = fhEl("fieldset");
    media.append(fhEl("legend", null, "Photographs & documents"));
    var portraitFile = fhEl("input");
    portraitFile.type = "file";
    portraitFile.name = "portrait_file";
    portraitFile.accept = "image/*";
    media.append(fhField(record && fhPortrait(record) ? "Replace primary portrait" : "Primary portrait", portraitFile));
    var focal = fhPortrait(record) && Array.isArray(fhPortrait(record).focal_point) ? fhPortrait(record).focal_point : [50, 35];
    var focalGrid = fhEl("div", "fh-editor-grid");
    focalGrid.append(fhField("Portrait focus across (%)", fhInput("focal_x", String(focal[0]), { type: "number", min: "0", max: "100" })));
    focalGrid.append(fhField("Portrait focus down (%)", fhInput("focal_y", String(focal[1]), { type: "number", min: "0", max: "100" })));
    media.append(focalGrid);
    var galleryFiles = fhEl("input");
    galleryFiles.type = "file";
    galleryFiles.name = "gallery_files";
    galleryFiles.accept = "image/*";
    galleryFiles.multiple = true;
    var existingPhotos=fhArray(content.photos).filter(function(p){return p&&p.path;});
    if(existingPhotos.length){var choose=fhEl("select");choose.name="existing_portrait";choose.append(new Option("Keep current portrait",""));existingPhotos.forEach(function(p,i){choose.append(new Option(p.caption||p.name||("Photograph "+(i+1)),p.path));});media.append(fhField("Use existing photograph as portrait",choose));}
    if(existingPhotos.length){var galleryEditor=fhEl("div","fh-gallery-editor");existingPhotos.forEach(function(photo,i){var row=fhEl("fieldset");row.append(fhEl("legend",null,photo.name||("Photograph "+(i+1))));var preview=fhEl("div","fh-gallery-placeholder","❦");row.append(preview);fhInsertPrivateImage(preview,photo,uid,current,photo.alt||"Family photograph");var caption=fhInput("gallery_caption_"+i,fhText(photo.caption),{maxlength:"500"});row.append(fhField("Caption",caption));var remove=fhEl("input");remove.type="checkbox";remove.name="gallery_remove_"+i;var label=fhEl("label");label.append(remove,document.createTextNode(" Remove from gallery on save"));row.append(label);galleryEditor.append(row);});media.append(galleryEditor);}
    media.append(fhField("Add photographs", galleryFiles));
    var documentFiles = fhEl("input");
    documentFiles.type = "file";
    documentFiles.name = "document_files";
    documentFiles.multiple = true;
    media.append(fhField("Add documents", documentFiles));
    media.append(fhEl("p", "hint", "Files upload to private storage under this person’s record. Existing photographs and documents are preserved."));
    root.append(media);
    if(mediaFirst){root.prepend(media);media.scrollIntoView({block:"start"});}

    // Dedicated family media fields replace the generic attachments panel.
    form._draftBaseline = formFingerprint(form);
    form._draftDirty = false;

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (form._saving || !current()) return;
      var fullName = formVal(form, "full_name");
      if (!fullName) { showError("Add the person’s name before saving."); return; }
      form._saving = true;
      var saveButton = form.querySelector("[data-editor-save]");
      if (saveButton) saveButton.disabled = true;
      try {
        var personKey = currentKey || fhSlug(fullName);
        var baseContent = Object.assign({}, content, {
          category: "Family History",
          record_type: "family_member",
          schema_version: 2,
          person_key: personKey,
          full_name: fullName,
          nickname: formVal(form, "nickname"),
          aliases: fhArray(content.aliases),
          relation: formVal(form, "relation"),
          branch: formVal(form, "branch"),
          branch_label: formVal(form, "branch_label"),
          generation: Number(formVal(form, "generation")),
          sort_order: formVal(form, "sort_order") === "" ? 999 : Number(formVal(form, "sort_order")),
          life_dates: formVal(form, "life_dates"),
          parent_keys: fhCheckedValues(form, "parent_keys"),
          partner_keys: fhCheckedValues(form, "partner_keys"),
          child_keys: fhCheckedValues(form, "child_keys"),
          sibling_keys: fhCheckedValues(form, "sibling_keys"),
          personal_history: formVal(form, "personal_history"),
          medical_history: formVal(form, "medical_history"),
          conditions: conditionEditor._readConditions(),
          notes: formVal(form, "notes"),
          source: formVal(form, "source"),
          portrait: content.portrait || null,
          photos: fhArray(content.photos),
          documents: fhArray(content.documents)
        });

        var savedRecord = record;
        if (record) {
          var latest = await db.from("private_space_records")
            .select("content,updated_at")
            .eq("id", record.id)
            .eq("space_id", spaceId)
            .single();
          if (!current()) return;
          if (latest.error || !latest.data) throw new Error("Could not load the current profile.");
          baseContent = Object.assign({}, latest.data.content || {}, baseContent, {
            portrait: (latest.data.content || {}).portrait || baseContent.portrait,
            photos: fhArray((latest.data.content || {}).photos),
            documents: fhArray((latest.data.content || {}).documents)
          });
          var updated = await db.from("private_space_records")
            .update({ title: fullName, content: baseContent, updated_at: new Date().toISOString() })
            .eq("id", record.id)
            .eq("space_id", spaceId)
            .eq("updated_at", latest.data.updated_at)
            .select("id,space_id,title,content,created_at,updated_at")
            .maybeSingle();
          if (!current()) return;
          if (updated.error || !updated.data) throw new Error("This profile changed elsewhere. Reopen it and try again.");
          savedRecord = updated.data;
        } else {
          var inserted = await db.from("private_space_records")
            .insert({ space_id: spaceId, title: fullName, content: baseContent })
            .select("id,space_id,title,content,created_at,updated_at")
            .single();
          if (!current()) return;
          if (inserted.error || !inserted.data) throw inserted.error || new Error("Could not add this family member.");
          savedRecord = inserted.data;
        }

        var nextContent = Object.assign({}, fhContent(savedRecord));
        var changedMedia = false;
        var portraitUpload = form.elements.portrait_file && form.elements.portrait_file.files[0];
        var chosenPath=formVal(form,"existing_portrait");
        if(!portraitUpload&&chosenPath){var chosen=fhArray(nextContent.photos).find(function(p){return p.path===chosenPath;});if(chosen){var old=nextContent.portrait;nextContent.photos=fhArray(nextContent.photos).filter(function(p){return p.path!==chosenPath;});if(old&&old.path&&old.path!==chosenPath)nextContent.photos=nextContent.photos.concat([Object.assign({},old,{primary:false})]);nextContent.portrait=Object.assign({},chosen,{primary:true});changedMedia=true;}}
        if (portraitUpload) {
          var portraitPath = await fhUploadPrivateFile(savedRecord.id, portraitUpload);
          if (!current()) return;
          if (nextContent.portrait && nextContent.portrait.path && nextContent.portrait.path !== portraitPath) {
            nextContent.photos = fhArray(nextContent.photos).concat([Object.assign({}, nextContent.portrait, { primary: false })]);
          }
          nextContent.portrait = {
            path: portraitPath,
            name: portraitUpload.name,
            alt: "Portrait of " + fullName,
            caption: "",
            focal_point: [formVal(form, "focal_x")===""?50:Number(formVal(form, "focal_x")), formVal(form, "focal_y")===""?35:Number(formVal(form, "focal_y"))],
            primary: true
          };
          changedMedia = true;
        } else if (nextContent.portrait) {
          nextContent.portrait = Object.assign({}, nextContent.portrait, {
            focal_point: [formVal(form, "focal_x")===""?50:Number(formVal(form, "focal_x")), formVal(form, "focal_y")===""?35:Number(formVal(form, "focal_y"))],
            primary: true
          });
          changedMedia = true;
        }
        existingPhotos.forEach(function(photo,i){var remove=form.elements["gallery_remove_"+i],caption=form.elements["gallery_caption_"+i];if(remove&&remove.checked){nextContent.photos=fhArray(nextContent.photos).filter(function(p){return p.path!==photo.path;});changedMedia=true;}else if(caption){nextContent.photos=fhArray(nextContent.photos).map(function(p){return p.path===photo.path?Object.assign({},p,{caption:caption.value.trim()}):p;});if(nextContent.portrait&&nextContent.portrait.path===photo.path)nextContent.portrait=Object.assign({},nextContent.portrait,{caption:caption.value.trim()});changedMedia=true;}});
        var galleryUploads = form.elements.gallery_files ? Array.from(form.elements.gallery_files.files || []) : [];
        for (var i = 0; i < galleryUploads.length; i++) {
          var galleryPath = await fhUploadPrivateFile(savedRecord.id, galleryUploads[i]);
          if (!current()) return;
          nextContent.photos = fhArray(nextContent.photos).concat([{
            path: galleryPath,
            name: galleryUploads[i].name,
            alt: "Photograph of " + fullName,
            caption: "",
            focal_point: [50, 35]
          }]);
          changedMedia = true;
        }
        var documentUploads = form.elements.document_files ? Array.from(form.elements.document_files.files || []) : [];
        for (var j = 0; j < documentUploads.length; j++) {
          var documentPath = await fhUploadPrivateFile(savedRecord.id, documentUploads[j]);
          if (!current()) return;
          nextContent.documents = fhArray(nextContent.documents).concat([{
            path: documentPath,
            name: documentUploads[j].name,
            caption: documentUploads[j].name
          }]);
          changedMedia = true;
        }
        if (changedMedia) {
          var mediaSaved = await db.from("private_space_records")
            .update({ content: nextContent, updated_at: new Date().toISOString() })
            .eq("id", savedRecord.id)
            .eq("space_id", spaceId)
            .eq("updated_at", savedRecord.updated_at)
            .select("id,space_id,title,content,created_at,updated_at")
            .maybeSingle();
          if (!current()) return;
          if (mediaSaved.error || !mediaSaved.data) throw new Error("Files uploaded, but the profile could not be updated. Reopen the profile to attach them from the archive.");
          savedRecord = mediaSaved.data;
        }
        form._draftDirty = false;
        form._draftBaseline = formFingerprint(form);
        closeOv("formOverlay");
        if (onChange) onChange(savedRecord);
      } catch (error) {
        if (current()) showError(error && error.message ? error.message : "This family profile could not be saved.");
      } finally {
        form._saving = false;
        if (saveButton) saveButton.disabled = false;
      }
    });
  }

  function fhClinicalTheme(conditionName) {
    var name = conditionName.toLowerCase();
    if (/breast|cancer|genetic/.test(name)) return "Cancer & hereditary risk";
    if (/heart|cardio|valve|blood pressure|stroke/.test(name)) return "Cardiovascular";
    if (/dementia|alzheimer|neurolog|memory/.test(name)) return "Neurologic & memory";
    if (/lupus|autoimmune|immune/.test(name)) return "Autoimmune";
    if (/musculoskeletal|joint|bone|arthritis/.test(name)) return "Musculoskeletal";
    if (/gastro|digest|bowel|stomach|liver/.test(name)) return "Gastrointestinal";
    if (/mental|depression|anxiety|mood/.test(name)) return "Mental & emotional health";
    if (/dental|gum|oral|breath|teeth|extraction/.test(name)) return "Dental & oral health";
    return "Other documented history";
  }

  function fhClinicalContent(records, uid, readonly, tab, spaceId, onChange) {
    var wrap = fhEl("section", "fh-clinical");
    var head = fhEl("header", "fh-clinical-head");
    head.append(fhEl("span", "fh-kicker", "Health & Wellness · Clinical view"));
    head.append(fhEl("h3", null, "Family History"));
    head.append(fhEl("p", null, "Hereditary patterns drawn from the same private family register as the Residence tree. Family-reported history is not a substitute for medical records."));
    wrap.append(head);

    var themes = {};
    var unknowns = [];
    records.forEach(function (record) {
      var conditions = fhConditions(record).filter(function (condition) {
        return condition.name.toLowerCase() !== "unknown" && !/not documented in this heirloom/i.test(condition.name);
      });
      if (!conditions.length || conditions.some(function (condition) { return condition.status === "unknown"; })) {
        unknowns.push(record);
      }
      conditions.forEach(function (condition) {
        if (condition.status === "unknown" && /^unknown/i.test(condition.name)) return;
        var theme = fhClinicalTheme(condition.name);
        if (!themes[theme]) themes[theme] = [];
        themes[theme].push({ record: record, condition: condition });
      });
    });

    var grid = fhEl("div", "fh-clinical-grid");
    Object.keys(themes).sort().forEach(function (theme) {
      var card = fhEl("article", "fh-clinical-card");
      card.append(fhEl("h4", null, theme));
      var list = fhEl("ul");
      themes[theme].forEach(function (entry) {
        var item = fhEl("li");
        var open = fhButton(fhFullName(entry.record), function () {
          openFamilyProfile(spaceId, entry.record, uid, readonly, tab, records, onChange);
        }, "fh-small-action");
        item.append(open, document.createTextNode(" — " + entry.condition.name + " (" + fhStatusLabel(entry.condition.status).toLowerCase() + ")"));
        if (entry.condition.notes) item.append(document.createTextNode(". " + entry.condition.notes));
        list.append(item);
      });
      card.append(list);
      grid.append(card);
    });
    var unknownCard = fhEl("article", "fh-clinical-card");
    unknownCard.append(fhEl("h4", null, "Unknowns to document"));
    if (unknowns.length) {
      var unknownList = fhEl("ul");
      unknowns.forEach(function (record) {
        var item = fhEl("li");
        item.append(fhButton(fhFullName(record), function () {
          openFamilyProfile(spaceId, record, uid, readonly, tab, records, onChange);
        }, "fh-small-action"));
        item.append(document.createTextNode(" — " + (fhText(fhContent(record).relation) || fhBranchLabel(record)) + "; medical history incomplete or unknown."));
        unknownList.append(item);
      });
      unknownCard.append(unknownList);
    } else {
      unknownCard.append(fhEl("p", null, "No unknown family medical histories are currently marked."));
    }
    grid.append(unknownCard);
    wrap.append(grid);

    var prompts = fhEl("section", "fh-profile-section");
    prompts.append(fhEl("h4", null, "Physician discussion prompts"));
    var promptList = fhEl("ol", "fh-prompt-list");
    FH_PROMPTS.forEach(function (prompt) {
      var item = fhEl("li");
      item.append(fhEl("strong", null, prompt[0] + ": "));
      item.append(document.createTextNode(prompt[1]));
      promptList.append(item);
    });
    prompts.append(promptList);
    wrap.append(prompts);

    var people = fhEl("section", "fh-profile-section");
    people.append(fhEl("h4", null, "Family register"));
    var index = fhEl("div", "fh-people-index");
    records.slice().sort(fhCompare).forEach(function (record) {
      index.append(fhButton(fhFullName(record), function () {
        openFamilyProfile(spaceId, record, uid, readonly, tab, records, onChange);
      }, "fh-small-action"));
    });
    people.append(index);
    wrap.append(people);
    return wrap;
  }

  function renderClinicalFamilyHistory(container, context) {
    if (!container || !context) return;
    var records = (context.records || []).filter(function (record) {
      return fhContent(record).category === "Family History";
    }).sort(fhCompare);
    container.append(fhClinicalContent(
      records,
      context.uid,
      !!context.readonly,
      "residence-health-wellness",
      context.spaceId,
      context.refresh
    ));
  }

  function fhCanonicalPhilosophy(records) {
    var rows = (records || []).filter(function (record) {
      return fhContent(record).category === "Care Philosophy";
    });
    rows.sort(function (a, b) {
      var ac = fhContent(a), bc = fhContent(b);
      return (bc.canonical === true) - (ac.canonical === true) ||
        (Number(ac.sort_order) || 999) - (Number(bc.sort_order) || 999) ||
        String(a.created_at || "").localeCompare(String(b.created_at || ""));
    });
    return rows[0] || null;
  }

  function fhPhilosophyPrinciples(record) {
    var content = fhContent(record || {});
    var principles = fhArray(content.philosophy_principles || content.principles).map(fhText).filter(Boolean);
    return principles.length ? principles : FH_PRINCIPLES.slice();
  }

  function fhPhilosophyContent(record, readonly, onEdit) {
    var wrap = fhEl("section", "fh-philosophy");
    var head = fhEl("header", "fh-philosophy-head");
    head.append(fhEl("span", "fh-kicker", "Patient care philosophy"));
    head.append(fhEl("h3", null, record ? record.title : "How I want to be cared for"));
    head.append(fhEl("p", null, "A permanent statement of the care relationship JAYCIE expects: attentive, investigative, coordinated, and grounded in autonomy."));
    wrap.append(head);
    var list = fhEl("ol", "fh-principles");
    fhPhilosophyPrinciples(record).forEach(function (principle) {
      list.append(fhEl("li", null, principle));
    });
    wrap.append(list);
    var notes = record ? fhText(fhContent(record).notes) : "";
    if (notes) {
      var notesSection = fhProfileSection("In my words");
      notesSection.append(fhEl("p", null, notes));
      wrap.append(notesSection);
    }
    if (!readonly && onEdit) {
      var actions = fhEl("div", "fh-actions");
      actions.append(fhButton(record ? "Edit care philosophy" : "Create care philosophy", onEdit, "fh-action fh-action-primary"));
      wrap.append(actions);
    }
    return wrap;
  }

  function renderCarePhilosophy(container, context) {
    if (!container || !context) return;
    var record = fhCanonicalPhilosophy(context.records || []);
    container.append(fhPhilosophyContent(record, !!context.readonly, function () {
      editCarePhilosophy(context.spaceId, record, context.uid, "residence-health-wellness", context.refresh);
    }));
  }

  function openCarePhilosophy(spaceId, records, uid, readonly, tab, onChange) {
    if (!user || user.id !== uid || activeTab() !== tab) return;
    var record = fhCanonicalPhilosophy(records || []);
    var form = openForm("Care Philosophy", '<section data-fh-philosophy></section>', true);
    var root = form.querySelector("[data-fh-philosophy]");
    root.append(fhPhilosophyContent(record, readonly, function () {
      editCarePhilosophy(spaceId, record, uid, tab, onChange);
    }));
    var actions = fhEl("div", "fh-actions");
    var close = fhButton("Close", function () {}, "fh-action");
    close.dataset.closeForm = "";
    actions.append(close);
    root.append(actions);
    if (record && typeof mountResidenceAttachments === "function") {
      mountResidenceAttachments(form, record.id, uid, tab, true);
    }
    form._draftBaseline = formFingerprint(form);
    form._draftDirty = false;
  }

  function editCarePhilosophy(spaceId, record, uid, tab, onChange) {
    if (!user || user.id !== uid || activeTab() !== tab || !spaceId) return;
    var content = record ? fhContent(record) : {};
    var form = openForm(record ? "Edit Care Philosophy" : "Create Care Philosophy", '<section class="fh-editor" data-fh-philosophy-editor></section><button type="submit" class="btn">Save care philosophy</button>', true);
    var root = form.querySelector("[data-fh-philosophy-editor]");
    function current() {
      return user && user.id === uid && activeTab() === tab && form.isConnected && !el("formOverlay").hidden;
    }
    root.append(fhField("Title", fhInput("title", record ? record.title : "Patient Care Philosophy", { required: "", maxlength: "200" })));
    root.append(fhField("Principles, one per line", fhTextarea("philosophy_principles", fhPhilosophyPrinciples(record).join("\n"), 9)));
    root.append(fhField("Notes in my words", fhTextarea("notes", fhText(content.notes), 7)));
    if (record && typeof mountResidenceAttachments === "function") {
      mountResidenceAttachments(form, record.id, uid, tab, false);
    }
    form._draftBaseline = formFingerprint(form);
    form._draftDirty = false;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (form._saving || !current()) return;
      var title = formVal(form, "title");
      if (!title) { showError("Add a title before saving."); return; }
      form._saving = true;
      try {
        var principles = formVal(form, "philosophy_principles").split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
        var payloadContent = Object.assign({}, content, {
          category: "Care Philosophy",
          record_type: "care_philosophy",
          canonical: true,
          sort_order: 1,
          philosophy_principles: principles,
          notes: formVal(form, "notes")
        });
        var saved;
        if (record) {
          var latest = await db.from("private_space_records")
            .select("content,updated_at")
            .eq("id", record.id)
            .eq("space_id", spaceId)
            .single();
          if (!current()) return;
          if (latest.error || !latest.data) throw new Error("Could not load the current care philosophy.");
          payloadContent = Object.assign({}, latest.data.content || {}, payloadContent);
          saved = await db.from("private_space_records")
            .update({ title: title, content: payloadContent, updated_at: new Date().toISOString() })
            .eq("id", record.id)
            .eq("space_id", spaceId)
            .eq("updated_at", latest.data.updated_at)
            .select("id,space_id,title,content,created_at,updated_at")
            .maybeSingle();
        } else {
          saved = await db.from("private_space_records")
            .insert({ space_id: spaceId, title: title, content: payloadContent })
            .select("id,space_id,title,content,created_at,updated_at")
            .single();
        }
        if (!current()) return;
        if (saved.error || !saved.data) throw new Error("Care philosophy changed elsewhere or could not be saved. Reopen it and try again.");
        form._draftDirty = false;
        form._draftBaseline = formFingerprint(form);
        closeOv("formOverlay");
        if (onChange) onChange(saved.data);
      } catch (error) {
        if (current()) showError(error && error.message ? error.message : "Care philosophy could not be saved.");
      } finally {
        form._saving = false;
      }
    });
  }

  async function fhLoadHealthRecords(spaceId) {
    var result = await db.from("private_space_records")
      .select("id,space_id,title,content,created_at,updated_at")
      .eq("space_id", spaceId)
      .order("created_at", { ascending: true });
    if (result.error) throw result.error;
    return result.data || [];
  }

  async function openFamilyHistoryFromConsultation(spaceId, uid, readonly, tab, onBack) {
    if (!user || user.id !== uid || activeTab() !== tab) return;
    var form = openForm("Clinical Family History", '<section data-fh-consult-family><p class="fh-status">Opening family history…</p></section>', true);
    var root = form.querySelector("[data-fh-consult-family]");
    function current() {
      return user && user.id === uid && activeTab() === tab && form.isConnected && !el("formOverlay").hidden;
    }
    try {
      var records = await fhLoadHealthRecords(spaceId);
      if (!current()) return;
      var family = records.filter(function (record) { return fhContent(record).category === "Family History"; }).sort(fhCompare);
      root.replaceChildren();
      var back = fhButton("‹ Back to consultation", function () { if (onBack) onBack(); }, "fh-small-action");
      root.append(back);
      root.append(fhClinicalContent(family, uid, readonly, tab, spaceId, function () {
        openFamilyHistoryFromConsultation(spaceId, uid, readonly, tab, onBack);
      }));
    } catch (error) {
      if (current()) root.replaceChildren(fhEl("p", "fh-empty", "Family history could not be opened from this appointment."));
    }
    form._draftBaseline = formFingerprint(form);
    form._draftDirty = false;
  }

  async function openCarePhilosophyFromConsultation(spaceId, uid, readonly, tab, onBack) {
    if (!user || user.id !== uid || activeTab() !== tab) return;
    var form = openForm("Care Philosophy", '<section data-fh-consult-philosophy><p class="fh-status">Opening care philosophy…</p></section>', true);
    var root = form.querySelector("[data-fh-consult-philosophy]");
    function current() {
      return user && user.id === uid && activeTab() === tab && form.isConnected && !el("formOverlay").hidden;
    }
    try {
      var records = await fhLoadHealthRecords(spaceId);
      if (!current()) return;
      var record = fhCanonicalPhilosophy(records);
      root.replaceChildren();
      root.append(fhButton("‹ Back to consultation", function () { if (onBack) onBack(); }, "fh-small-action"));
      root.append(fhPhilosophyContent(record, readonly, function () {
        editCarePhilosophy(spaceId, record, uid, tab, function () {
          openCarePhilosophyFromConsultation(spaceId, uid, readonly, tab, onBack);
        });
      }));
    } catch (error) {
      if (current()) root.replaceChildren(fhEl("p", "fh-empty", "Care philosophy could not be opened from this appointment."));
    }
    form._draftBaseline = formFingerprint(form);
    form._draftDirty = false;
  }

  function fhBase64Blob(base64, type) {
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: type || "application/octet-stream" });
  }

  function fhMergeMedia(existing, incoming) {
    var merged = fhArray(existing).slice();
    fhArray(incoming).forEach(function (item) {
      var exists = merged.some(function (old) {
        return old.path === item.path ||
          (item.import_key && old.import_key === item.import_key) ||
          (item.source_file && old.source_file === item.source_file && old.caption === item.caption);
      });
      if (!exists) merged.push(item);
    });
    return merged;
  }

  async function fhImportHeirloomBundle(file, uid, current) {
    if (!file || file.size > 25 * 1024 * 1024) throw new Error("Choose a private heirloom bundle under 25 MB.");
    var bundle;
    try {
      bundle = JSON.parse(await file.text());
    } catch (error) {
      throw new Error("That file is not a readable heirloom bundle.");
    }
    if (!bundle || bundle.bundle_type !== "habitat-heirloom" || !Array.isArray(bundle.people) || !bundle.files) {
      throw new Error("That file is not a Habitat heirloom bundle.");
    }
    if (bundle.people.length > 100) throw new Error("That heirloom bundle contains too many people to import safely.");

    var register = await fhLoadRegister(uid, current);
    if (!register || !current()) throw new Error("Family register is unavailable.");
    var spaceId = register.space.id;
    var existingRecords = register.records.slice();
    var counts = { people: 0, photos: 0, documents: 0, duplicates_removed: 0, duplicates_remaining: 0 };

    async function uploadBundleFile(recordId, fileKey, importKey) {
      var entry = bundle.files[fileKey];
      if (!entry || !entry.data_base64) throw new Error("The bundle is missing file " + fileKey + ".");
      var blob = fhBase64Blob(entry.data_base64, entry.type);
      if (blob.size > 20971520) throw new Error("A bundled file exceeds the 20 MB private-storage limit.");
      var clean = fhSafeFileName(entry.name || fileKey);
      var path = recordId + "/heirloom-" + fhSlug(importKey).slice(0, 70) + "-" + clean;
      var listed = await db.storage.from("habitat-private").list(recordId, { limit: 1000 });
      if (listed.error) throw listed.error;
      var exists = (listed.data || []).some(function (item) { return item.name === path.split("/")[1]; });
      if (!exists) {
        var uploaded = await db.storage.from("habitat-private").upload(path, blob, {
          upsert: false,
          contentType: entry.type || "application/octet-stream"
        });
        if (uploaded.error) throw uploaded.error;
      }
      return { path: path, name: entry.name || clean };
    }

    for (var p = 0; p < bundle.people.length; p++) {
      if (!current()) throw new Error("Import stopped because the Family History room changed.");
      var person = bundle.people[p] || {};
      var personKey = fhSlug(person.person_key || person.full_name);
      var personNameKeys = fhNameKeys([person.full_name]);
      var existing = existingRecords.find(function (record) { return fhText(fhContent(record).person_key) === personKey; }) ||
        existingRecords.find(function (record) {
          var recordNameKeys = fhNameKeys([record.title, fhContent(record).full_name]);
          return Object.keys(personNameKeys).some(function (key) { return recordNameKeys[key]; });
        }) ||
        (personKey.indexOf("unknown-maternal-great-grandparent-") === 0
          ? existingRecords.find(function (record) {
              return !fhText(fhContent(record).person_key) &&
                fhSlug(fhBaseName(record.title)) === "maternal-great-grandparents";
            })
          : null);
      var oldContent = existing ? fhContent(existing) : {};
      var content = Object.assign({}, oldContent, {
        category: "Family History",
        record_type: "family_member",
        schema_version: 2,
        person_key: personKey,
        full_name: fhText(person.full_name) || fhFullName(existing || { title: personKey }),
        nickname: fhText(person.nickname) || fhText(oldContent.nickname),
        aliases: fhArray(person.aliases).length ? fhArray(person.aliases) : fhArray(oldContent.aliases),
        relation: fhText(person.relation) || fhText(oldContent.relation),
        branch: fhText(person.branch) || fhText(oldContent.branch) || "unknown",
        branch_label: fhText(person.branch_label) || fhText(oldContent.branch_label),
        generation: Number.isInteger(Number(person.generation)) ? Number(person.generation) : fhGeneration(existing || { content: {} }),
        sort_order: Number.isFinite(Number(person.sort_order)) ? Number(person.sort_order) : fhSort(existing || { content: {} }),
        life_dates: fhText(person.life_dates) || fhText(oldContent.life_dates),
        parent_keys: fhArray(person.parent_keys).length ? fhArray(person.parent_keys) : fhArray(oldContent.parent_keys),
        partner_keys: fhArray(person.partner_keys).length ? fhArray(person.partner_keys) : fhArray(oldContent.partner_keys),
        child_keys: fhArray(person.child_keys).length ? fhArray(person.child_keys) : fhArray(oldContent.child_keys),
        sibling_keys: fhArray(person.sibling_keys).length ? fhArray(person.sibling_keys) : fhArray(oldContent.sibling_keys),
        personal_history: fhText(person.personal_history) || fhText(oldContent.personal_history),
        medical_history: fhText(person.medical_history) || fhText(oldContent.medical_history),
        conditions: fhArray(person.conditions).length ? fhArray(person.conditions) : fhArray(oldContent.conditions),
        notes: fhText(oldContent.notes) || fhText(person.notes),
        source: fhText(person.source) || fhText(oldContent.source),
        portrait: oldContent.portrait || null,
        photos: fhArray(oldContent.photos),
        documents: fhArray(oldContent.documents)
      });
      var saved;
      if (existing) {
        saved = await db.from("private_space_records")
          .update({ title: content.full_name, content: content, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
          .eq("space_id", spaceId)
          .eq("updated_at", existing.updated_at)
          .select("id,space_id,title,content,created_at,updated_at")
          .maybeSingle();
        if (saved.error || !saved.data) throw new Error("Could not update " + content.full_name + ". Reopen Family History and try the import again.");
      } else {
        saved = await db.from("private_space_records")
          .insert({ space_id: spaceId, title: content.full_name, content: content })
          .select("id,space_id,title,content,created_at,updated_at")
          .single();
        if (saved.error || !saved.data) throw saved.error || new Error("Could not add " + content.full_name + ".");
      }
      var record = saved.data;
      var nextContent = Object.assign({}, fhContent(record));
      var mediaChanged = false;

      if (person.portrait && person.portrait.file) {
        var portraitImportKey = personKey + "-portrait-" + person.portrait.file;
        var alreadyPortrait = nextContent.portrait && nextContent.portrait.import_key === portraitImportKey;
        if (!alreadyPortrait) {
          var portraitUpload = await uploadBundleFile(record.id, person.portrait.file, portraitImportKey);
          if (nextContent.portrait && nextContent.portrait.path && nextContent.portrait.path !== portraitUpload.path) {
            nextContent.photos = fhMergeMedia(nextContent.photos, [Object.assign({}, nextContent.portrait, { primary: false })]);
          }
          nextContent.portrait = {
            path: portraitUpload.path,
            name: portraitUpload.name,
            alt: fhText(person.portrait.alt) || ("Portrait of " + content.full_name),
            caption: fhText(person.portrait.caption),
            source_file: person.portrait.file,
            source_page: person.portrait.source_page || null,
            focal_point: Array.isArray(person.portrait.focal_point) ? person.portrait.focal_point : [50, 35],
            import_key: portraitImportKey,
            primary: true
          };
          counts.photos++;
          mediaChanged = true;
        }
      }
      var photos = fhArray(person.photos);
      for (var i = 0; i < photos.length; i++) {
        var photo = photos[i];
        if (!photo || !photo.file) continue;
        var photoImportKey = personKey + "-photo-" + photo.file;
        if (fhMediaItems({ content: nextContent }, "photos").some(function (item) { return item.import_key === photoImportKey; })) continue;
        var photoUpload = await uploadBundleFile(record.id, photo.file, photoImportKey);
        nextContent.photos = fhMergeMedia(nextContent.photos, [{
          path: photoUpload.path,
          name: photoUpload.name,
          alt: fhText(photo.alt) || ("Photograph of " + content.full_name),
          caption: fhText(photo.caption),
          source_file: photo.file,
          source_page: photo.source_page || null,
          focal_point: Array.isArray(photo.focal_point) ? photo.focal_point : [50, 35],
          import_key: photoImportKey
        }]);
        counts.photos++;
        mediaChanged = true;
      }
      var documents = fhArray(person.documents);
      for (var d = 0; d < documents.length; d++) {
        var doc = documents[d];
        if (!doc || !doc.file) continue;
        var docImportKey = personKey + "-document-" + doc.file;
        if (fhMediaItems({ content: nextContent }, "documents").some(function (item) { return item.import_key === docImportKey; })) continue;
        var docUpload = await uploadBundleFile(record.id, doc.file, docImportKey);
        nextContent.documents = fhMergeMedia(nextContent.documents, [{
          path: docUpload.path,
          name: docUpload.name,
          caption: fhText(doc.caption) || docUpload.name,
          source_file: doc.file,
          source_page: doc.source_page || null,
          import_key: docImportKey
        }]);
        counts.documents++;
        mediaChanged = true;
      }
      if (mediaChanged) {
        var mediaSaved = await db.from("private_space_records")
          .update({ content: nextContent, updated_at: new Date().toISOString() })
          .eq("id", record.id)
          .eq("space_id", spaceId)
          .eq("updated_at", record.updated_at)
          .select("id,space_id,title,content,created_at,updated_at")
          .maybeSingle();
        if (mediaSaved.error || !mediaSaved.data) throw new Error("Photographs uploaded for " + content.full_name + ", but the profile could not be updated.");
        record = mediaSaved.data;
      }
      var existingIndex = existingRecords.findIndex(function (item) { return item.id === record.id; });
      if (existingIndex >= 0) existingRecords[existingIndex] = record;
      else existingRecords.push(record);
      counts.people++;
    }

    var bundlePeopleByBase = {};
    bundle.people.forEach(function (person) {
      bundlePeopleByBase[fhSlug(fhBaseName(person.full_name))] = fhSlug(person.person_key || person.full_name);
    });
    var legacyDuplicates = existingRecords.filter(function (record) {
      var content = fhContent(record);
      if (fhText(content.person_key)) return false;
      var baseKey = fhSlug(fhBaseName(record.title));
      return !!bundlePeopleByBase[baseKey] || baseKey === "maternal-great-grandparents";
    });
    for (var duplicateIndex = 0; duplicateIndex < legacyDuplicates.length; duplicateIndex++) {
      var legacy = legacyDuplicates[duplicateIndex];
      var legacyBaseKey = fhSlug(fhBaseName(legacy.title));
      var canonicalKey = bundlePeopleByBase[legacyBaseKey] ||
        (legacyBaseKey === "maternal-great-grandparents" ? "unknown-maternal-great-grandparent-1" : "");
      var canonical = existingRecords.find(function (record) {
        return fhText(fhContent(record).person_key) === canonicalKey;
      });
      var legacyContent = fhContent(legacy);
      if (!canonical || legacyContent.portrait || fhArray(legacyContent.photos).length || fhArray(legacyContent.documents).length) {
        counts.duplicates_remaining++;
        continue;
      }
      var legacyFiles = await db.storage.from("habitat-private").list(legacy.id, { limit: 1000 });
      if (legacyFiles.error || (legacyFiles.data || []).some(function (item) { return item.id; })) {
        counts.duplicates_remaining++;
        continue;
      }
      var legacyNotes = fhText(legacyContent.notes);
      var canonicalContent = Object.assign({}, fhContent(canonical));
      if (legacyNotes && fhText(canonicalContent.notes).indexOf(legacyNotes) === -1) {
        canonicalContent.notes = [fhText(canonicalContent.notes), legacyNotes].filter(Boolean).join("\n\n");
        var canonicalSaved = await db.from("private_space_records")
          .update({ content: canonicalContent, updated_at: new Date().toISOString() })
          .eq("id", canonical.id)
          .eq("space_id", spaceId)
          .eq("updated_at", canonical.updated_at)
          .select("id,space_id,title,content,created_at,updated_at")
          .maybeSingle();
        if (canonicalSaved.error || !canonicalSaved.data) {
          counts.duplicates_remaining++;
          continue;
        }
        var canonicalIndex = existingRecords.findIndex(function (record) { return record.id === canonical.id; });
        if (canonicalIndex >= 0) existingRecords[canonicalIndex] = canonicalSaved.data;
      }
      var duplicateDeleted = await db.from("private_space_records")
        .delete()
        .eq("id", legacy.id)
        .eq("space_id", spaceId)
        .eq("updated_at", legacy.updated_at)
        .select("id")
        .maybeSingle();
      if (duplicateDeleted.error || !duplicateDeleted.data) counts.duplicates_remaining++;
      else {
        counts.duplicates_removed++;
        existingRecords = existingRecords.filter(function (record) { return record.id !== legacy.id; });
      }
    }

    if (bundle.care_philosophy) {
      var allHealth = await fhLoadHealthRecords(spaceId);
      var philosophy = fhCanonicalPhilosophy(allHealth);
      var philosophyContent = Object.assign({}, philosophy ? fhContent(philosophy) : {}, {
        category: "Care Philosophy",
        record_type: "care_philosophy",
        canonical: true,
        sort_order: 1,
        philosophy_principles: fhArray(bundle.care_philosophy.principles).length ? fhArray(bundle.care_philosophy.principles) : FH_PRINCIPLES.slice(),
        notes: philosophy && fhText(fhContent(philosophy).notes) ? fhText(fhContent(philosophy).notes) : fhText(bundle.care_philosophy.notes)
      });
      var philosophySaved = philosophy
        ? await db.from("private_space_records")
          .update({ title: fhText(bundle.care_philosophy.title) || philosophy.title, content: philosophyContent, updated_at: new Date().toISOString() })
          .eq("id", philosophy.id)
          .eq("space_id", spaceId)
          .eq("updated_at", philosophy.updated_at)
          .select("id")
          .maybeSingle()
        : await db.from("private_space_records")
          .insert({ space_id: spaceId, title: fhText(bundle.care_philosophy.title) || "Patient Care Philosophy", content: philosophyContent })
          .select("id")
          .single();
      if (philosophySaved.error || !philosophySaved.data) throw new Error("Family register imported, but care philosophy could not be updated.");
    }

    if (Array.isArray(bundle.artifacts) && bundle.artifacts.length) {
      var artifacts = await fhLoadHeirloomArtifacts(uid, current);
      var artifactSpace = artifacts.space;
      if (!artifactSpace) {
        var createdSpace = await db.from("private_spaces")
          .upsert({ owner_id: uid, title: "Family History", residence_area: "heirloom" }, { onConflict: "owner_id,residence_area", ignoreDuplicates: true })
          .select("id,owner_id,title,residence_area")
          .maybeSingle();
        if (!createdSpace.error && !createdSpace.data) {
          createdSpace = await db.from("private_spaces").select("id,owner_id,title,residence_area").eq("owner_id", uid).eq("residence_area", "heirloom").single();
        }
        if (createdSpace.error || !createdSpace.data) throw new Error("Family register imported, but the artifact archive could not be opened.");
        artifactSpace = createdSpace.data;
      }
      for (var a = 0; a < bundle.artifacts.length; a++) {
        var artifact = bundle.artifacts[a] || {};
        var artifactKey = fhSlug(artifact.import_key || artifact.title);
        var existingArtifact = artifacts.records.find(function (record) { return fhContent(record).import_key === artifactKey; });
        var artifactContent = Object.assign({}, existingArtifact ? fhContent(existingArtifact) : {}, {
          category: fhText(artifact.category) || "Heirloom artifact",
          notes: fhText(artifact.notes),
          import_key: artifactKey,
          documents: existingArtifact ? fhArray(fhContent(existingArtifact).documents) : []
        });
        var artifactSaved = existingArtifact
          ? await db.from("private_space_records")
            .update({ title: fhText(artifact.title) || existingArtifact.title, content: artifactContent, updated_at: new Date().toISOString() })
            .eq("id", existingArtifact.id)
            .eq("space_id", artifactSpace.id)
            .eq("updated_at", existingArtifact.updated_at)
            .select("id,space_id,title,content,created_at,updated_at")
            .maybeSingle()
          : await db.from("private_space_records")
            .insert({ space_id: artifactSpace.id, title: fhText(artifact.title) || "Heirloom artifact", content: artifactContent })
            .select("id,space_id,title,content,created_at,updated_at")
            .single();
        if (artifactSaved.error || !artifactSaved.data) throw new Error("Family register imported, but an artifact could not be saved.");
        var artifactRecord = artifactSaved.data;
        if (artifact.document_file && !fhArray(fhContent(artifactRecord).documents).some(function (item) { return item.import_key === artifactKey; })) {
          var artifactUpload = await uploadBundleFile(artifactRecord.id, artifact.document_file, artifactKey);
          var artifactNext = Object.assign({}, fhContent(artifactRecord), {
            documents: fhMergeMedia(fhContent(artifactRecord).documents, [{
              path: artifactUpload.path,
              name: artifactUpload.name,
              caption: fhText(artifact.title) || artifactUpload.name,
              source_file: artifact.document_file,
              import_key: artifactKey
            }])
          });
          var artifactMediaSaved = await db.from("private_space_records")
            .update({ content: artifactNext, updated_at: new Date().toISOString() })
            .eq("id", artifactRecord.id)
            .eq("space_id", artifactSpace.id)
            .eq("updated_at", artifactRecord.updated_at)
            .select("id")
            .maybeSingle();
          if (artifactMediaSaved.error || !artifactMediaSaved.data) throw new Error("Artifact uploaded, but its archive record could not be updated.");
          counts.documents++;
        }
      }
    }
    return counts;
  }

  window.renderFamilyHistoryRoom = renderFamilyHistoryRoom;
  window.renderClinicalFamilyHistory = renderClinicalFamilyHistory;
  window.openFamilyProfile = openFamilyProfile;
  window.editFamilyMember = editFamilyMember;
  window.renderCarePhilosophy = renderCarePhilosophy;
  window.openCarePhilosophy = openCarePhilosophy;
  window.editCarePhilosophy = editCarePhilosophy;
  window.openFamilyHistoryFromConsultation = openFamilyHistoryFromConsultation;
  window.openCarePhilosophyFromConsultation = openCarePhilosophyFromConsultation;
})();
