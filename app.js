(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const mobileView = window.matchMedia("(max-width: 600px)");
  const state = { rows: [], filtered: [], page: 1, pageSize: mobileView.matches ? 1 : 25 };
  const fields = ["n", "name", "disability", "dni", "table"];

  const normalize = (value) => String(value ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es").trim();

  function splitLine(line) {
    return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(x => x.trim());
  }

  function parseMarkdown(source) {
    const lines = source.split(/\r?\n/).map(x => x.trim()).filter(x => x.startsWith("|"));
    if (lines.length < 2) throw new Error("No se encontró una tabla Markdown válida.");
    const header = splitLine(lines[0]).map(normalize);
    const indexes = {
      n: header.findIndex(x => x === "n" || x.includes("numero")),
      name: header.findIndex(x => x.includes("apellidos")),
      disability: header.findIndex(x => x.includes("discapacidad")),
      dni: header.findIndex(x => x === "dni"),
      table: header.findIndex(x => x.includes("mesa"))
    };
    if (Object.values(indexes).some(i => i < 0)) {
      throw new Error("La tabla debe tener las columnas N, APELLIDOS Y NOMBRES, DISCAPACIDAD, DNI y Mesa de sufragio.");
    }
    return lines.slice(1).filter(line => !/^\|?[\s|:-]+\|?$/.test(line)).map(line => {
      const cells = splitLine(line);
      return Object.fromEntries(fields.map(key => [key, (cells[indexes[key]] || "").trim()]));
    }).filter(row => fields.some(key => row[key]));
  }

  function parseCsv(source) {
    const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/).filter(x => x.trim());
    if (!lines.length) throw new Error("El CSV está vacío.");
    const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
    const parseLine = (line) => {
      const out = []; let value = ""; let quoted = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"' && quoted) { value += '"'; i++; }
        else if (ch === '"') quoted = !quoted;
        else if (ch === delimiter && !quoted) { out.push(value.trim()); value = ""; }
        else value += ch;
      }
      out.push(value.trim()); return out;
    };
    const headers = parseLine(lines[0]).map(normalize);
    const aliases = {
      n: ["n", "numero", "n°", "no"],
      name: ["apellidos y nombres", "nombres", "nombre"],
      disability: ["discapacidad"],
      dni: ["dni"],
      table: ["mesa de sufragio", "mesa"]
    };
    const idx = {};
    for (const key of fields) idx[key] = headers.findIndex(h => aliases[key].includes(h));
    if (Object.values(idx).some(i => i < 0)) throw new Error("No se reconocieron todas las columnas del CSV.");
    return lines.slice(1).map(line => {
      const cells = parseLine(line);
      return Object.fromEntries(fields.map(key => [key, cells[idx[key]] || ""]));
    }).filter(row => fields.some(key => row[key]));
  }

  function parseJson(source) {
    const parsed = JSON.parse(source);
    const records = Array.isArray(parsed) ? parsed : parsed.data;
    if (!Array.isArray(records)) throw new Error("El JSON debe contener un arreglo de registros.");
    return records.map(item => ({
      n: item.n ?? item.N ?? item.numero ?? "",
      name: item.name ?? item["APELLIDOS Y NOMBRES"] ?? item.nombres ?? "",
      disability: item.disability ?? item["DISCAPACIDAD"] ?? item.discapacidad ?? "",
      dni: item.dni ?? item.DNI ?? "",
      table: item.table ?? item["Mesa de sufragio"] ?? item.mesa ?? ""
    }));
  }

  // Coincidencia flexible: cada término puede aparecer dentro de cualquier
  // palabra. Así, "ag me" encuentra "AGUIRRE BENDEZU DORKAS SALOME"
  // porque "ag" está en AGUIRRE y "me" está al final de SALOME.
  // Los términos pueden estar en cualquier orden.
  function matchesWords(text, query) {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const words = normalize(text).split(/\s+/).filter(Boolean);
    return terms.every(term => words.some(word => word.includes(term)));
  }

  function cell(value, key) {
    const td = document.createElement("td");
    const labels = { n: "N.º", name: "Apellidos y nombres", disability: "Discapacidad", dni: "DNI", table: "Mesa de sufragio" };
    td.dataset.label = labels[key];
    td.textContent = value || "—";
    return td;
  }

  function render() {
    const totalPages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * state.pageSize;
    const visible = state.filtered.slice(start, start + state.pageSize);
    const body = $("resultsBody");
    body.replaceChildren();

    if (!visible.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5; td.className = "empty";
      td.textContent = state.rows.length ? "No hay resultados para los filtros seleccionados." : "Carga un archivo para visualizar los registros.";
      tr.append(td); body.append(tr);
    } else {
      visible.forEach(row => {
        const tr = document.createElement("tr");
        // Resaltar en rojo los registros que tienen algún dato de discapacidad.
        if (String(row.disability ?? "").trim()) tr.classList.add("has-disability");
        fields.forEach(key => tr.append(cell(row[key], key)));
        body.append(tr);
      });
    }

    $("totalCount").textContent = state.rows.length.toLocaleString("es-PE");
    $("resultCount").textContent = state.filtered.length.toLocaleString("es-PE");
    $("tableCount").textContent = new Set(state.rows.map(r => r.table).filter(Boolean)).size.toLocaleString("es-PE");
    $("rangeLabel").textContent = state.filtered.length
      ? `Mostrando ${start + 1}–${Math.min(start + state.pageSize, state.filtered.length)} de ${state.filtered.length} registros`
      : "No hay datos para mostrar.";
    $("pageLabel").textContent = `Página ${state.filtered.length ? state.page : 0} de ${state.filtered.length ? totalPages : 0}`;
    $("prevPage").disabled = state.page <= 1 || !state.filtered.length;
    $("nextPage").disabled = state.page >= totalPages || !state.filtered.length;
  }

  function applyFilters() {
    const q = normalize($("globalSearch").value);
    const n = normalize($("filterN").value);
    const name = normalize($("filterName").value);
    const dni = normalize($("filterDni").value);
    const table = normalize($("filterTable").value);
    const disability = $("filterDisability").value;

    state.filtered = state.rows.filter(row => {
      const all = fields.map(k => row[k]).join(" ");
      return (!q || matchesWords(all, q)) &&
        (!n || normalize(row.n).includes(n)) &&
        (!name || matchesWords(row.name, name)) &&
        (!dni || normalize(row.dni).includes(dni)) &&
        (!table || normalize(row.table).includes(table)) &&
        (!disability || (disability === "with" ? Boolean(row.disability.trim()) : !row.disability.trim()));
    });
    state.page = 1;
    render();
  }

  $("fileInput").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    $("fileName").textContent = file.name;
    $("status").textContent = "Procesando archivo…";
    try {
      const source = await file.text();
      const ext = file.name.toLowerCase().split(".").pop();
      let rows;
      if (ext === "md" || ext === "markdown") rows = parseMarkdown(source);
      else if (ext === "csv") rows = parseCsv(source);
      else if (ext === "json") rows = parseJson(source);
      else throw new Error("Formato no admitido. Usa MD, CSV o JSON.");
      state.rows = rows;
      $("status").textContent = `Archivo cargado correctamente: ${rows.length} registros.`;
      applyFilters();
    } catch (error) {
      state.rows = []; state.filtered = [];
      $("status").textContent = error.message || "No se pudo leer el archivo.";
      render();
    }
  });

  ["globalSearch", "filterN", "filterName", "filterDni", "filterTable"].forEach(id =>
    $(id).addEventListener("input", applyFilters));
  $("filterDisability").addEventListener("change", applyFilters);

  $("toggleFilters").addEventListener("click", () => {
    const panel = $("advancedFilters");
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    $("toggleFilters").setAttribute("aria-expanded", String(willOpen));
    $("toggleFilters").innerHTML = willOpen
      ? 'Ocultar opciones de filtro <span aria-hidden="true">−</span>'
      : 'Mostrar más opciones de filtro <span aria-hidden="true">＋</span>';
  });

  $("clearFilters").addEventListener("click", () => {
    ["globalSearch", "filterN", "filterName", "filterDni", "filterTable"].forEach(id => $(id).value = "");
    $("filterDisability").value = "";
    applyFilters();
  });
  $("pageSize").addEventListener("change", event => {
    state.pageSize = Number(event.target.value); state.page = 1; render();
  });
  $("prevPage").addEventListener("click", () => { state.page--; render(); });
  $("nextPage").addEventListener("click", () => { state.page++; render(); });
  $("pageSize").value = String(state.pageSize);
  mobileView.addEventListener("change", event => {
    state.pageSize = event.matches ? 1 : 25;
    $("pageSize").value = String(state.pageSize);
    state.page = 1;
    render();
  });
  render();
})();
