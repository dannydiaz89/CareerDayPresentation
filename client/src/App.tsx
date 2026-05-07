import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Database,
  ExternalLink,
  Music,
  Pencil,
  Plus,
  RefreshCcw,
  Save,
  Search,
  Trash2,
  X
} from "lucide-react";
import {
  getSpotifyCollectionKey,
  staffCreateSchema,
  staffRoleSchema,
  type AiPhotoResponse,
  type AppPage,
  type Health,
  type PageHeaderProps,
  type Staff,
  type StaffCreate,
  type StaffRole,
  type SpotifyAlbumSummary,
  type SpotifyAlbumTracksResponse,
  type SpotifyAlbumTrack,
  type SpotifyItem,
  type SpotifySearch,
  type SpotifySearchResponse
} from "@career-day/shared";
import { api } from "./api";

const roles = staffRoleSchema.options;

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  role: "Teacher" as StaffRole
};

const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-emerald-800 px-4 font-bold text-white transition hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-70";
const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-slate-200 px-4 font-bold text-emerald-950 transition hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-50";
const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-md bg-emerald-800 text-white transition hover:bg-emerald-900";
const panel = "rounded-lg border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10";
const inputBase =
  "min-h-10 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-slate-900 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/15";
const inputError =
  "border-red-600 shadow-[0_0_0_1px_#dc2626] focus:border-red-600 focus:ring-red-600/20";

function formatDuration(durationMs?: number) {
  if (!durationMs) {
    return "";
  }

  const minutes = Math.floor(durationMs / 60_000);
  const seconds = Math.floor((durationMs % 60_000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function App() {
  const [page, setPage] = useState<AppPage>("crud");
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    api<Health>("/api/health")
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  return (
    <main className="grid min-h-screen bg-slate-100 text-slate-900 md:grid-cols-[280px_1fr]">
      <aside className="flex flex-col gap-8 bg-slate-900 p-4 text-white md:p-8">
        <div>
          <p className="text-xs font-extrabold uppercase text-orange-500">Career Day</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight">Software Engineering Demo</h1>
        </div>
        <nav className="grid gap-3 md:grid-cols-1" aria-label="Demo pages">
          <NavButton active={page === "crud"} onClick={() => setPage("crud")}>
            <Database size={18} />
            CRUD
          </NavButton>
          <NavButton active={page === "spotify"} onClick={() => setPage("spotify")}>
            <Music size={18} />
            APIs
          </NavButton>
          <NavButton active={page === "ai"} onClick={() => setPage("ai")}>
            <Bot size={18} />
            AI
          </NavButton>
        </nav>
        <div className="mt-auto grid gap-2 border-t border-slate-700 pt-4 text-sm text-slate-300">
          <span>Spotify {health?.spotifyConfigured ? "connected" : "demo mode"}</span>
          <span>OpenAI {health?.openAIConfigured ? "connected" : "demo mode"}</span>
        </div>
      </aside>

      <section className="p-4 md:p-8">
        {page === "crud" && <CrudPage />}
        {page === "spotify" && <SpotifyPage />}
        {page === "ai" && <AiPage />}
      </section>
    </main>
  );
}

function NavButton({
  active,
  children,
  onClick
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 font-bold transition md:justify-start ${
        active
          ? "border-amber-400 bg-amber-400 text-slate-900"
          : "border-slate-600 bg-transparent text-white hover:bg-slate-800"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function CrudPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof StaffCreate, string>>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadStaff() {
    setLoading(true);
    try {
      const payload = await api<{ staff: Staff[] }>("/api/staff");
      setStaff(payload.staff);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function submitStaff(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");

    const parsed = staffCreateSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof StaffCreate, string>> = {};

      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof StaffCreate | undefined;

        if (field) {
          nextErrors[field] = issue.message;
        }
      });

      setFieldErrors(nextErrors);
      setMessage(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }

    setFieldErrors({});

    if (editingId) {
      await api(`/api/staff/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(parsed.data)
      });
      setMessage("Updated a record with PUT.");
    } else {
      await api("/api/staff", {
        method: "POST",
        body: JSON.stringify(parsed.data)
      });
      setMessage("Created a record with POST.");
    }

    setForm(emptyForm);
    setEditingId(null);
    await loadStaff();
  }

  async function removeStaff(id: number) {
    await api(`/api/staff/${id}`, { method: "DELETE" });
    setMessage("Deleted a record with DELETE.");
    await loadStaff();
  }

  function editStaff(member: Staff) {
    setEditingId(member.id);
    setForm({
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      role: member.role
    });
    setFieldErrors({});
    setMessage(`Editing record #${member.id}.`);
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        eyebrow="Page 1"
        title="CRUD with School Staff"
        description="This page maps the everyday create, read, update, and delete actions to real HTTP requests and a SQLite table."
      />

      <section className="grid gap-4">
        <form className={`${panel} grid gap-4`} onSubmit={submitStaff}>
          <h2 className="text-lg font-extrabold">{editingId ? "Update Staff" : "Create Staff"}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1 text-sm font-bold text-slate-600">
              First name
              <input
                className={`${inputBase} ${fieldErrors.firstName ? inputError : ""}`}
                value={form.firstName}
                onChange={(event) => {
                  setForm({ ...form, firstName: event.target.value });
                  setFieldErrors({ ...fieldErrors, firstName: undefined });
                }}
              />
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-600">
              Last name
              <input
                className={`${inputBase} ${fieldErrors.lastName ? inputError : ""}`}
                value={form.lastName}
                onChange={(event) => {
                  setForm({ ...form, lastName: event.target.value });
                  setFieldErrors({ ...fieldErrors, lastName: undefined });
                }}
              />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
            <label className="grid gap-1 text-sm font-bold text-slate-600">
              Email
              <input
                className={`${inputBase} ${fieldErrors.email ? inputError : ""}`}
                type="email"
                value={form.email}
                onChange={(event) => {
                  setForm({ ...form, email: event.target.value });
                  setFieldErrors({ ...fieldErrors, email: undefined });
                }}
              />
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-600">
              Role
              <select
                className={inputBase}
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as StaffRole })}
              >
                {roles.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-3">
            <button className={primaryButton} type="submit">
              {editingId ? <Save size={17} /> : <Plus size={17} />}
              {editingId ? "Save" : "Add"}
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                setForm(emptyForm);
                setEditingId(null);
                setFieldErrors({});
              }}
            >
              Clear
            </button>
          </div>
          {message && <p className="m-0 text-slate-500">{message}</p>}
        </form>

        <div className={`${panel} grid min-w-0 gap-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Read Records</h2>
            <button className={iconButton} title="Refresh records" onClick={loadStaff}>
              <RefreshCcw size={17} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr>
                  <th className="border-b border-slate-200 p-3 text-left text-xs font-extrabold uppercase text-slate-500">
                    ID
                  </th>
                  <th className="border-b border-slate-200 p-3 text-left text-xs font-extrabold uppercase text-slate-500">
                    First
                  </th>
                  <th className="border-b border-slate-200 p-3 text-left text-xs font-extrabold uppercase text-slate-500">
                    Last
                  </th>
                  <th className="border-b border-slate-200 p-3 text-left text-xs font-extrabold uppercase text-slate-500">
                    Email
                  </th>
                  <th className="border-b border-slate-200 p-3 text-left text-xs font-extrabold uppercase text-slate-500">
                    Role
                  </th>
                  <th className="border-b border-slate-200 p-3 text-left text-xs font-extrabold uppercase text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {staff.map((member) => (
                  <tr key={member.id}>
                    <td className="border-b border-slate-200 p-3">{member.id}</td>
                    <td className="border-b border-slate-200 p-3">{member.firstName}</td>
                    <td className="border-b border-slate-200 p-3">{member.lastName}</td>
                    <td className="border-b border-slate-200 p-3">{member.email}</td>
                    <td className="border-b border-slate-200 p-3">{member.role}</td>
                    <td className="border-b border-slate-200 p-3">
                      <div className="flex gap-2">
                        <button
                          className={iconButton}
                          title="Edit"
                          onClick={() => editStaff(member)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className={iconButton}
                          title="Delete"
                          onClick={() => removeStaff(member.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {loading && <p className="m-0 text-slate-500">Loading records...</p>}
        </div>
      </section>
    </div>
  );
}

function SpotifyPage() {
  const [query, setQuery] = useState("Bad Bunny");
  const [type, setType] = useState<SpotifySearch["type"]>("track");
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<SpotifyItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [resultsTitle, setResultsTitle] = useState("Search results");
  const [selectedAlbum, setSelectedAlbum] = useState<SpotifyAlbumSummary | null>(null);
  const [albumTracks, setAlbumTracks] = useState<SpotifyAlbumTrack[]>([]);
  const [albumTracksLoading, setAlbumTracksLoading] = useState(false);
  const [albumTracksMessage, setAlbumTracksMessage] = useState("");

  const collectionKey = useMemo(() => getSpotifyCollectionKey(type), [type]);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setItems([]);

    try {
      const payload = await api<SpotifySearchResponse>("/api/spotify/search", {
        method: "POST",
        body: JSON.stringify({ query, type })
      });

      if (payload.demoMode) {
        setMessage(payload.message ?? "Spotify is running in demo mode.");
      }

      setItems(payload.results?.[collectionKey]?.items ?? []);
      setResultsTitle("Search results");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Spotify search failed.");
    } finally {
      setLoading(false);
    }
  }

  async function openAlbumTracks(album: SpotifyAlbumSummary) {
    setSelectedAlbum(album);
    setAlbumTracks([]);
    setAlbumTracksMessage("");
    setAlbumTracksLoading(true);

    try {
      const payload = await api<SpotifyAlbumTracksResponse>(
        `/api/spotify/albums/${album.id}/tracks`
      );

      if (payload.demoMode) {
        setAlbumTracksMessage(payload.message ?? "Spotify is running in demo mode.");
      }

      setAlbumTracks(payload.tracks);
    } catch (error) {
      setAlbumTracksMessage(
        error instanceof Error ? error.message : "Spotify album tracks failed."
      );
    } finally {
      setAlbumTracksLoading(false);
    }
  }

  function closeAlbumTracks() {
    setSelectedAlbum(null);
    setAlbumTracks([]);
    setAlbumTracksMessage("");
    setAlbumTracksLoading(false);
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        eyebrow="Page 2"
        title="External APIs with Spotify"
        description="The browser talks to our Express server, then the server safely talks to Spotify with private credentials."
      />

      <form
        className={`${panel} grid items-center gap-3 md:grid-cols-[1fr_150px_auto]`}
        onSubmit={search}
      >
        <input
          className={inputBase}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          className={inputBase}
          value={type}
          onChange={(event) => setType(event.target.value as typeof type)}
        >
          <option value="track">Tracks</option>
          <option value="artist">Artists</option>
          <option value="album">Albums</option>
        </select>
        <button className={primaryButton}>
          <Search size={17} />
          Search
        </button>
      </form>

      {message && (
        <p className="rounded-lg border border-amber-200 bg-amber-100 p-4 text-slate-600">
          {message}
        </p>
      )}

      {(loading || items.length > 0) && (
        <h3 className="m-0 text-2xl font-extrabold">{loading ? "Searching" : resultsTitle}</h3>
      )}

      <section className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(230px,1fr))]">
        {loading &&
          Array.from({ length: 8 }).map((_, index) => (
            <article
              className="grid animate-pulse overflow-hidden rounded-lg border border-slate-200 bg-white"
              key={`spotify-skeleton-${index}`}
              aria-label="Loading Spotify result"
            >
              <div className="aspect-square w-full bg-slate-200" />
              <div className="grid gap-3 p-4">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-200" />
                <div className="h-4 w-24 rounded bg-slate-200" />
              </div>
            </article>
          ))}
        {items.map((item) => {
          const image = item.images?.[0]?.url || item.album?.images?.[0]?.url;
          const album =
            item.type === "album"
              ? { id: item.id, name: item.name, image: item.images?.[0]?.url }
              : item.album?.id && item.album.name
                ? { id: item.album.id, name: item.album.name, image: item.album.images?.[0]?.url }
                : null;
          const subtitle =
            item.artists?.map((artist) => artist.name).join(", ") ||
            item.genres?.slice(0, 3).join(", ") ||
            item.release_date ||
            item.type;

          return (
            <article
              className="grid overflow-hidden rounded-lg border border-slate-200 bg-white"
              key={item.id}
            >
              {image ? (
                album ? (
                  <button
                    className="group relative block aspect-square w-full overflow-hidden bg-slate-200 text-left"
                    onClick={() => openAlbumTracks(album)}
                    title={`View tracks from ${album.name}`}
                    type="button"
                  >
                    <img
                      className="h-full w-full object-cover transition group-hover:scale-105"
                      src={image}
                      alt=""
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-slate-950/75 px-3 py-2 text-sm font-bold text-white opacity-0 transition group-hover:opacity-100">
                      View album tracks
                    </span>
                  </button>
                ) : (
                  <img className="aspect-square w-full object-cover" src={image} alt="" />
                )
              ) : (
                <div className="grid aspect-square w-full place-items-center bg-emerald-100">
                  <Music />
                </div>
              )}
              <div className="grid gap-2 p-4">
                <h2 className="m-0 text-base font-extrabold">{item.name}</h2>
                <p className="m-0 text-slate-500">{subtitle}</p>
                {item.external_urls?.spotify && (
                  <a
                    className="inline-flex items-center gap-1 font-extrabold text-emerald-800 no-underline"
                    href={item.external_urls.spotify}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={15} />
                    Spotify
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {selectedAlbum && (
        <div className="fixed inset-0 z-50 bg-slate-950/45">
          <button
            className="absolute inset-0 h-full w-full cursor-default"
            onClick={closeAlbumTracks}
            aria-label="Close album tracks drawer"
            type="button"
          />
          <aside className="absolute right-0 top-0 grid h-full w-full max-w-xl grid-rows-[auto_1fr] overflow-hidden bg-white shadow-2xl shadow-slate-950/30">
            <header className="flex items-center justify-between gap-4 border-b border-slate-200 p-4">
              <div className="flex items-center gap-3">
                {selectedAlbum.image && (
                  <img
                    className="h-14 w-14 rounded-md object-cover"
                    src={selectedAlbum.image}
                    alt=""
                  />
                )}
                <div>
                  <p className="m-0 text-xs font-extrabold uppercase text-orange-500">
                    Album Tracks
                  </p>
                  <h3 className="m-0 text-xl font-extrabold">{selectedAlbum.name}</h3>
                </div>
              </div>
              <button
                className={iconButton}
                onClick={closeAlbumTracks}
                title="Close album tracks"
                type="button"
              >
                <X size={18} />
              </button>
            </header>

            <div className="overflow-y-auto p-4">
              {albumTracksMessage && (
                <p className="rounded-lg border border-amber-200 bg-amber-100 p-4 text-slate-600">
                  {albumTracksMessage}
                </p>
              )}

              {albumTracksLoading ? (
                <div className="grid gap-3">
                  {Array.from({ length: 10 }).map((_, index) => (
                    <div
                      className="grid animate-pulse grid-cols-[2rem_1fr_3rem] items-center gap-3"
                      key={index}
                    >
                      <div className="h-4 rounded bg-slate-200" />
                      <div className="h-5 rounded bg-slate-200" />
                      <div className="h-4 rounded bg-slate-200" />
                    </div>
                  ))}
                </div>
              ) : (
                <ol className="m-0 grid list-none gap-2 p-0">
                  {albumTracks.map((track, index) => (
                    <li key={track.id ?? `${track.name}-${index}`}>
                      {track.external_urls?.spotify ? (
                        <a
                          className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-md border border-slate-200 p-3 text-slate-900 no-underline transition hover:border-emerald-700 hover:bg-emerald-50"
                          href={track.external_urls.spotify}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <span className="text-sm font-bold text-slate-500">
                            {track.track_number ?? index + 1}
                          </span>
                          <div>
                            <p className="m-0 font-extrabold">{track.name}</p>
                            <p className="m-0 text-sm text-slate-500">
                              {track.artists?.map((artist) => artist.name).join(", ")}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800">
                            {formatDuration(track.duration_ms)}
                            <ExternalLink size={14} />
                          </span>
                        </a>
                      ) : (
                        <div className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-md border border-slate-200 p-3">
                          <span className="text-sm font-bold text-slate-500">
                            {track.track_number ?? index + 1}
                          </span>
                          <div>
                            <p className="m-0 font-extrabold">{track.name}</p>
                            <p className="m-0 text-sm text-slate-500">
                              {track.artists?.map((artist) => artist.name).join(", ")}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-slate-500">
                            {formatDuration(track.duration_ms)}
                          </span>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function AiPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  function chooseFile(nextFile: File | null) {
    if (!nextFile) {
      return;
    }

    setFile(nextFile);
    setResult("");
    setRevealed(false);
    setPreview(nextFile ? URL.createObjectURL(nextFile) : "");
    void identifyPokemon(nextFile);
  }

  function clearPokemon() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setFile(null);
    setPreview("");
    setResult("");
    setRevealed(false);
  }

  function handleDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    chooseFile(event.dataTransfer.files?.[0] ?? null);
  }

  async function identifyPokemon(nextFile: File) {
    const formData = new FormData();
    formData.append("photo", nextFile);
    setResult("Identifying Pokemon...");
    setLoading(true);

    try {
      const payload = await api<AiPhotoResponse>("/api/ai/photo", {
        method: "POST",
        body: formData
      });
      setResult(payload.description);
      setRevealed(true);
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Image analysis failed.");
      setRevealed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        eyebrow="Page 3"
        title="Who's That Pokemon?"
        description="Drag a Pokemon image onto the scene. The backend immediately asks AI to identify it, then reveals the answer."
      />

      <section className="grid gap-4">
        <div className="grid gap-4">
          <label
            className={`relative block aspect-video cursor-pointer overflow-hidden rounded-lg border-4 bg-slate-900 shadow-xl shadow-slate-900/20 transition ${
              isDragging ? "border-amber-300 ring-8 ring-amber-300/40" : "border-slate-900"
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <img
              className="absolute inset-0 h-full w-full object-cover"
              src="/images/whose-that-pokemon.webp"
              alt="Who's That Pokemon background"
            />
            <input
              ref={fileInputRef}
              className="hidden"
              type="file"
              accept="image/*"
              onClick={(event) => {
                event.currentTarget.value = "";
              }}
              onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
            />
            <div className="absolute left-[7%] top-[8%] grid h-[78%] w-[47%] place-items-center">
              {preview ? (
                <img
                  className={`max-h-full max-w-full object-contain drop-shadow-2xl transition duration-500 ${
                    revealed
                      ? "brightness-100 contrast-100 saturate-100"
                      : "brightness-0 contrast-200 saturate-0"
                  }`}
                  src={preview}
                  alt={revealed ? "Uploaded Pokemon" : "Hidden Pokemon silhouette"}
                />
              ) : (
                <div className="rounded-lg bg-white/85 px-4 py-3 text-center text-sm font-extrabold text-slate-900 shadow-lg md:text-base">
                  Drop Pokemon here or click to choose
                </div>
              )}
            </div>
            {isDragging && (
              <div className="absolute inset-0 grid place-items-center bg-slate-950/45 text-2xl font-extrabold text-white">
                Drop to load Pokemon
              </div>
            )}
            {loading && (
              <div className="absolute bottom-4 left-4 rounded-md bg-slate-950/80 px-4 py-2 font-extrabold text-white">
                Identifying...
              </div>
            )}
          </label>

          <div className="flex justify-center">
            <button
              className={secondaryButton}
              type="button"
              onClick={clearPokemon}
              disabled={!file}
            >
              Choose Another Pokemon
            </button>
          </div>

          <pre className="m-0 min-h-32 overflow-auto whitespace-pre-wrap rounded-md bg-slate-900 p-4 leading-relaxed text-white">
            {result || "Drop or choose a Pokemon image to identify it."}
          </pre>
        </div>
      </section>
    </div>
  );
}

function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <header className="grid gap-2">
      <p className="m-0 text-xs font-extrabold uppercase text-orange-500">{eyebrow}</p>
      <h2 className="m-0 text-4xl font-extrabold leading-none md:text-6xl">{title}</h2>
      <p className="m-0 max-w-3xl text-lg leading-relaxed text-slate-600">{description}</p>
    </header>
  );
}
