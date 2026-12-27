const byId = (id) => document.getElementById(id);

// The access token lives only in memory: it is not in localStorage, and it is gone once the page is closed.
let accessToken = null;
let openNoteId = null;

const send = (method, path, body) => {
  const headers = {};
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  if (body) headers["Content-Type"] = "application/json";
  return fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
};

const refreshSession = async () => {
  accessToken = null;
  const response = await send("POST", "/api/account/refresh-token");
  if (!response.ok) return false;
  accessToken = (await response.json()).accessToken;
  return true;
};

const request = async (method, path, body) => {
  let response = await send(method, path, body);

  if (response.status === 401 && accessToken) {
    if (await refreshSession()) {
      response = await send(method, path, body);
    } else {
      showLogin();
    }
  }

  if (!response.ok) {
    const { error = "Something went wrong.", fields = [] } = await response
      .json()
      .catch(() => ({}));
    throw new Error([error, ...fields.map((f) => f.message)].join("\n"));
  }
  return response;
};

const showMessage = (text, isError = false) => {
  byId("message").textContent = text;
  byId("message").classList.toggle("error", isError);
};

const showLogin = () => {
  accessToken = null;
  closeNote();
  byId("note-list").replaceChildren();
  byId("account").hidden = false;
  byId("notes").hidden = true;
  byId("logout").hidden = true;
};

const showNotes = async () => {
  byId("account").hidden = true;
  byId("notes").hidden = false;
  byId("logout").hidden = false;

  const { notes } = await (await request("GET", "/api/notes")).json();
  const items = notes.map((note) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = note.title; // textContent writes plain text; innerHTML would parse the title as HTML (XSS)
    button.addEventListener("click", () => attempt(() => openNote(note.id)));
    const item = document.createElement("li");
    item.append(button);
    return item;
  });
  byId("note-list").replaceChildren(...items);
};

const openNote = async (id) => {
  const note = await (await request("GET", `/api/notes/${id}`)).json();
  openNoteId = id;
  byId("note").elements.title.value = note.title;
  byId("note").elements.text.value = note.text;
  byId("note-heading").textContent = "Edit note";
  byId("note-actions").hidden = false;
};

const closeNote = () => {
  openNoteId = null;
  byId("note").reset();
  byId("note-heading").textContent = "New note";
  byId("note-actions").hidden = true;
};

const attempt = async (action) => {
  showMessage("");
  try {
    await action();
  } catch (error) {
    showMessage(error.message, true);
  }
};

const onSubmit = (id, action) => {
  byId(id).addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { submitter } = event;
    if (submitter) submitter.disabled = true; // a double click must not save the note twice
    await attempt(() => action(Object.fromEntries(new FormData(form)), form));
    if (submitter) submitter.disabled = false;
  });
};

onSubmit("registration", async (data, form) => {
  const response = await request("POST", "/api/account/register", data);
  const { message } = await response.json();
  form.reset();
  showMessage(message);
});

onSubmit("login", async (data, form) => {
  const response = await request("POST", "/api/account/login", data);
  accessToken = (await response.json()).accessToken;
  form.reset();
  await showNotes();
});

onSubmit("note", async (data) => {
  if (openNoteId) {
    await request("PUT", `/api/notes/${openNoteId}`, data);
  } else {
    await request("POST", "/api/notes", data);
  }
  closeNote();
  await showNotes();
  showMessage("Saved.");
});

byId("delete").addEventListener("click", () =>
  attempt(async () => {
    if (!confirm("Delete this note?")) return;
    await request("DELETE", `/api/notes/${openNoteId}`);
    closeNote();
    await showNotes();
    showMessage("Deleted.");
  }),
);

byId("download").addEventListener("click", () =>
  attempt(async () => {
    const id = openNoteId;
    const response = await request("GET", `/api/notes/${id}/html`);
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = `note-${id}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }),
);

byId("close").addEventListener("click", closeNote);

byId("logout").addEventListener("click", () =>
  attempt(async () => {
    await request("POST", "/api/account/logout");
    showLogin();
    showMessage("You are logged out.");
  }),
);

// After a page reload the in-memory token is gone, but the cookie can bring the session back.
attempt(async () => {
  let restored = false;
  try {
    restored = await refreshSession();
  } finally {
    if (!restored) showLogin();
  }
  if (restored) await showNotes();
});
