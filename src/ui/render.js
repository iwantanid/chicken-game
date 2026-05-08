export function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key === "className") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset" && value && typeof value === "object") {
      for (const [dataKey, dataValue] of Object.entries(value)) {
        if (dataValue != null) node.dataset[dataKey] = dataValue;
      }
    }
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value !== false && value != null) node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child == null) continue;
    node.append(child);
  }
  return node;
}

export function screen(title, subtitle, children = [], options = {}) {
  const { className = "", actions = [] } = options;
  return el("section", { className: `screen ${className}`.trim() }, [
    el("header", { className: "screen-header" }, [
      el("div", {}, [
        el("h1", { className: "screen-title", text: title }),
        subtitle ? el("p", { className: "screen-subtitle", text: subtitle }) : null
      ]),
      actions.length ? el("div", { className: "screen-header-actions" }, actions) : null
    ]),
    ...children
  ]);
}
