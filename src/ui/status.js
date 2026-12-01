const TITLES = {
  loading: "Loading floodplain",
  empty: "No floodplain geometry",
  network: "Could not reach NYC Open Data",
  parse: "Could not read the floodplain",
  basemap: "Basemap unavailable",
  unsupported: "Map unavailable",
};

export function showStatus(container, kind, message) {
  container.hidden = false;
  container.dataset.kind = kind;
  container.replaceChildren(card(kind, message));
}

export function setStatusDetail(container, message) {
  const detail = container.querySelector("[data-status-detail]");
  if (detail) detail.textContent = message;
}

export function hideStatus(container) {
  container.hidden = true;
  container.removeAttribute("data-kind");
  container.replaceChildren();
}

function card(kind, message) {
  const cardElement = document.createElement("div");
  cardElement.className = "status-card";

  const title = document.createElement("p");
  title.className = "status-title";
  title.textContent = TITLES[kind] || "Map status";

  const detail = document.createElement("p");
  detail.dataset.statusDetail = "true";
  detail.textContent = message;

  cardElement.append(title, detail);

  if (kind === "network" || kind === "parse" || kind === "basemap" || kind === "empty") {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.dataset.retry = "true";
    retry.textContent = "Try again";
    cardElement.append(retry);
  }

  return cardElement;
}
