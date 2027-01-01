"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Flower2,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Music,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Calendar from "@/components/Calendar";
import ImageAdjustEditor from "@/components/admin/ImageAdjustEditor";
import {
  DEFAULT_BOUQUET_ADJUSTMENTS,
  DEFAULT_IMAGE_ADJUSTMENTS,
  MONTH_NAMES,
  getImageStyle,
  toPublicContent,
  type GalleryItem,
  type SiteContent,
} from "@/lib/content-types";

type TabId = "overview" | "calendar" | "note" | "gallery" | "music" | "theme" | "settings";

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
  { id: "calendar", label: "Calendar Challenge", icon: CalendarDays },
  { id: "note", label: "Personal Note", icon: Mail },
  { id: "gallery", label: "Bouquet Gallery", icon: Flower2 },
  { id: "music", label: "Music", icon: Music },
  { id: "theme", label: "Background & Theme", icon: Palette },
  { id: "settings", label: "Website Settings", icon: Settings },
];

const STYLE_LABELS = ["Roses (Burgundy)", "Tulips (Blush)", "Daisies (Cream)", "Lavender (Violet)", "Sunny (Gold)", "Bluebells (Blue)"];

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-ink/85">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/35 focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/15";

export default function AdminDashboard({
  initialContent,
  username,
}: {
  initialContent: SiteContent;
  username: string;
}) {
  const router = useRouter();
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(JSON.stringify(initialContent));
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const isDirty = useMemo(() => JSON.stringify(content) !== savedSnapshot, [content, savedSnapshot]);
  const publicPreview = useMemo(() => toPublicContent(content), [content]);

  const showSuccess = (text: string) => {
    setBanner({ kind: "success", text });
  };
  const showError = (text: string) => {
    setBanner({ kind: "error", text });
  };

  const handleSave = async () => {
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const data = (await res.json()) as { ok?: boolean; content?: SiteContent; error?: string; errors?: string[] };
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok || !data.content) {
        showError(data.errors?.join(" ") || data.error || "Could not save changes.");
        return;
      }
      setContent(data.content);
      setSavedSnapshot(JSON.stringify(data.content));
      showSuccess("Changes saved and published to the live scrapbook!");
    } catch {
      showError("Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm("Reset all website text, bouquets, music, and theme colors back to defaults?")) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/reset", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; content?: SiteContent; error?: string };
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok || !data.content) {
        showError(data.error || "Could not reset content.");
        return;
      }
      setContent(data.content);
      setSavedSnapshot(JSON.stringify(data.content));
      showSuccess("Website content restored to defaults.");
    } catch {
      showError("Network error while resetting content.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const uploadFile = async (
    file: File,
    kind: "image" | "audio",
    key: string,
    onDone: (url: string) => void
  ) => {
    setUploadingKey(key);
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok || !data.url) {
        showError(data.error || "File upload failed.");
        return;
      }
      onDone(data.url);
      showSuccess("File uploaded! Click Save & Publish to make it live.");
    } catch {
      showError("Network error while uploading file.");
    } finally {
      setUploadingKey(null);
    }
  };

  const updateCalendar = (patch: Partial<SiteContent["calendar"]>) =>
    setContent((c) => ({ ...c, calendar: { ...c.calendar, ...patch } }));

  const updateNote = (patch: Partial<SiteContent["note"]>) =>
    setContent((c) => ({ ...c, note: { ...c.note, ...patch } }));

  const updateGallery = (patch: Partial<SiteContent["gallery"]>) =>
    setContent((c) => ({ ...c, gallery: { ...c.gallery, ...patch } }));

  const updateGalleryItem = (index: number, patch: Partial<GalleryItem>) =>
    setContent((c) => {
      const items = c.gallery.items.map((item, i) => (i === index ? { ...item, ...patch } : item));
      return { ...c, gallery: { ...c.gallery, items } };
    });

  const moveGalleryItem = (index: number, dir: -1 | 1) =>
    setContent((c) => {
      const target = index + dir;
      if (target < 0 || target >= c.gallery.items.length) return c;
      const items = [...c.gallery.items];
      const [moved] = items.splice(index, 1);
      items.splice(target, 0, moved);
      return { ...c, gallery: { ...c.gallery, items } };
    });

  const addGalleryItem = () =>
    setContent((c) => ({
      ...c,
      gallery: {
        ...c.gallery,
        items: [
          ...c.gallery.items,
          {
            id: `bouquet-${Date.now()}`,
            name: "New Bouquet",
            imageUrl: c.gallery.items[0]?.imageUrl || "/photos/1.svg",
            description: "A favorite memory together.",
            styleIndex: c.gallery.items.length % 6,
          },
        ],
      },
    }));

  const removeGalleryItem = (index: number) =>
    setContent((c) => {
      if (c.gallery.items.length <= 1) {
        showError("At least one bouquet must stay in the gallery.");
        return c;
      }
      return {
        ...c,
        gallery: {
          ...c.gallery,
          items: c.gallery.items.filter((_, i) => i !== index),
        },
      };
    });

  const updateMusic = (patch: Partial<SiteContent["music"]>) =>
    setContent((c) => ({ ...c, music: { ...c.music, ...patch } }));

  const updateTheme = (patch: Partial<SiteContent["theme"]>) =>
    setContent((c) => ({ ...c, theme: { ...c.theme, ...patch } }));

  const updateSettings = (patch: Partial<SiteContent["settings"]>) =>
    setContent((c) => ({ ...c, settings: { ...c.settings, ...patch } }));

  const formattedUpdated =
    content.updatedAt && !content.updatedAt.startsWith("1970-01-01")
      ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(
          new Date(content.updatedAt)
        )
      : "Default content (not yet saved)";

  return (
    <div className="flex min-h-screen bg-[#f4f6f4] text-ink">
      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-ink/10 bg-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <div>
            <p className="font-hand text-2xl font-bold leading-none text-ink">Scrapbook Admin</p>
            <p className="mt-0.5 text-xs text-ink/55">Signed in as {username}</p>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-ink/60 hover:bg-ink/5 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin sections">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active ? "bg-ink text-white shadow-sm" : "text-ink/75 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                <Icon size={17} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-ink/10 p-3">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink/20 px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-ink/5"
          >
            <ExternalLink size={14} />
            View Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-tomato transition hover:bg-tomato/10"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              className="rounded-lg border border-ink/15 p-2 text-ink lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="text-lg font-bold text-ink">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-xs text-ink/55" suppressHydrationWarning>
                Last published: {formattedUpdated}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="rounded-full bg-butter/70 px-3 py-1 text-xs font-semibold text-ink">
                Unsaved changes
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-ink/90 disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? "Saving..." : "Save & Publish"}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-6">
          {banner && (
            <div
              role={banner.kind === "error" ? "alert" : "status"}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
                banner.kind === "success"
                  ? "border-mint bg-mint/30 text-ink"
                  : "border-tomato/40 bg-tomato/10 text-ink"
              }`}
            >
              <span className="flex items-center gap-2">
                {banner.kind === "success" && <CheckCircle2 size={18} />}
                {banner.text}
              </span>
              <button type="button" onClick={() => setBanner(null)} className="text-ink/60 hover:text-ink">
                <X size={16} />
              </button>
            </div>
          )}

          {/* ---------- OVERVIEW ---------- */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Calendar Answer", value: content.calendar.correctMonth, tab: "calendar" as TabId },
                  { label: "Note Paragraphs", value: `${content.note.paragraphs.length} lines`, tab: "note" as TabId },
                  { label: "Bouquet Photos", value: `${content.gallery.items.length} items`, tab: "gallery" as TabId },
                  {
                    label: "Music Mode",
                    value: content.music.type === "spotify" ? "Spotify Embed" : "Uploaded Audio",
                    tab: "music" as TabId,
                  },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setActiveTab(stat.tab)}
                    className="rounded-2xl border border-ink/10 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{stat.label}</p>
                    <p className="mt-2 font-hand text-3xl font-bold text-ink">{stat.value}</p>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-ink">Quick Manage</h2>
                <p className="mt-1 text-sm text-ink/65">
                  Edit any section below, check the live preview, and click <strong>Save &amp; Publish</strong> to
                  update the public friendship scrapbook instantly.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {NAV_ITEMS.filter((n) => n.id !== "overview").map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className="flex items-center gap-3 rounded-xl border border-ink/15 bg-[#fafbfa] p-3.5 text-left text-sm font-semibold text-ink transition hover:border-ink/35 hover:bg-butter/25"
                    >
                      <Icon size={18} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------- CALENDAR CHALLENGE ---------- */}
          {activeTab === "calendar" && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="space-y-4 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-ink">Challenge Settings</h2>

                <Field label="Main Heading">
                  <input
                    className={inputCls}
                    value={content.calendar.heading}
                    onChange={(e) => updateCalendar({ heading: e.target.value })}
                  />
                </Field>

                <Field label="Question Heading">
                  <input
                    className={inputCls}
                    value={content.calendar.question}
                    onChange={(e) => updateCalendar({ question: e.target.value })}
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={content.calendar.description ?? ""}
                    onChange={(e) => updateCalendar({ description: e.target.value })}
                  />
                </Field>

                <Field label="Curious Teaser Text">
                  <input
                    className={inputCls}
                    value={content.calendar.teaser ?? ""}
                    onChange={(e) => updateCalendar({ teaser: e.target.value })}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Correct Month" hint="Case-insensitive when visitors answer.">
                    <select
                      className={inputCls}
                      value={content.calendar.correctMonth}
                      onChange={(e) => updateCalendar({ correctMonth: e.target.value })}
                    >
                      {MONTH_NAMES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Optional Exact Date" hint="Highlights this day on the calendar once solved.">
                    <input
                      type="date"
                      className={inputCls}
                      value={content.calendar.exactDate}
                      onChange={(e) => updateCalendar({ exactDate: e.target.value })}
                    />
                  </Field>
                </div>

                <Field label="Personalised Hint" hint="Shown after an incorrect guess.">
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={content.calendar.hint}
                    onChange={(e) => updateCalendar({ hint: e.target.value })}
                  />
                </Field>

                <Field label="Correct-Answer Success Message">
                  <input
                    className={inputCls}
                    value={content.calendar.successMessage}
                    onChange={(e) => updateCalendar({ successMessage: e.target.value })}
                  />
                </Field>

                <Field label="Incorrect-Answer Message">
                  <input
                    className={inputCls}
                    value={content.calendar.incorrectMessage}
                    onChange={(e) => updateCalendar({ incorrectMessage: e.target.value })}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Submit Button Text">
                    <input
                      className={inputCls}
                      value={content.calendar.buttonText}
                      onChange={(e) => updateCalendar({ buttonText: e.target.value })}
                    />
                  </Field>
                  <Field label="Input Placeholder">
                    <input
                      className={inputCls}
                      value={content.calendar.inputPlaceholder}
                      onChange={(e) => updateCalendar({ inputPlaceholder: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-2 border-t border-ink/10 pt-3">
                  <span className="block text-sm font-semibold text-ink/85">Optional Calendar Image</span>
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      value={content.calendar.imageUrl ?? ""}
                      placeholder="https://... or upload an image"
                      onChange={(e) => updateCalendar({ imageUrl: e.target.value })}
                    />
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/20 bg-[#fafbfa] px-3 py-2 text-xs font-semibold hover:bg-ink/5">
                      {uploadingKey === "cal-img" ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Upload size={14} />
                      )}
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            uploadFile(file, "image", "cal-img", (url) => updateCalendar({ imageUrl: url }));
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <ImageAdjustEditor
                    src={content.calendar.imageUrl ?? ""}
                    alt="Calendar photo"
                    value={content.calendar.imageAdjust}
                    aspectClass="h-36"
                    onChange={(imageAdjust) => updateCalendar({ imageAdjust })}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-ink/10 bg-[#e9f0ea] p-6 shadow-sm">
                <p className="mb-4 text-center text-xs font-bold uppercase tracking-widest text-ink/55">
                  Live Preview (revealed calendar state)
                </p>
                <div className="flex flex-col items-center gap-6 scale-[0.88] origin-top">
                  <Calendar content={publicPreview.calendar} previewMode onNext={() => {}} />
                </div>
              </div>
            </div>
          )}

          {/* ---------- PERSONAL NOTE ---------- */}
          {activeTab === "note" && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
              <div className="space-y-4 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-ink">Envelope &amp; Letter Text</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Closed Greeting">
                    <input
                      className={inputCls}
                      value={content.note.closedTitle}
                      onChange={(e) => updateNote({ closedTitle: e.target.value })}
                    />
                  </Field>
                  <Field label="Envelope Button Text">
                    <input
                      className={inputCls}
                      value={content.note.envelopeButtonText}
                      onChange={(e) => updateNote({ envelopeButtonText: e.target.value })}
                    />
                  </Field>
                </div>

                <Field label="Closed Subtitle">
                  <input
                    className={inputCls}
                    value={content.note.closedSubtitle}
                    onChange={(e) => updateNote({ closedSubtitle: e.target.value })}
                  />
                </Field>

                <Field label="Letter Heading">
                  <input
                    className={inputCls}
                    value={content.note.heading}
                    onChange={(e) => updateNote({ heading: e.target.value })}
                  />
                </Field>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink/85">Letter Paragraphs</span>
                    <button
                      type="button"
                      onClick={() => updateNote({ paragraphs: [...content.note.paragraphs, ""] })}
                      className="inline-flex items-center gap-1 rounded-lg border border-ink/20 px-2.5 py-1 text-xs font-semibold hover:bg-ink/5"
                    >
                      <Plus size={14} /> Add Line
                    </button>
                  </div>

                  {content.note.paragraphs.map((line, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={line}
                        onChange={(e) => {
                          const next = [...content.note.paragraphs];
                          next[i] = e.target.value;
                          updateNote({ paragraphs: next });
                        }}
                      />
                      <button
                        type="button"
                        aria-label={`Delete paragraph ${i + 1}`}
                        onClick={() => {
                          if (content.note.paragraphs.length <= 1) return;
                          updateNote({ paragraphs: content.note.paragraphs.filter((_, idx) => idx !== i) });
                        }}
                        className="mt-2 rounded-lg p-2 text-tomato hover:bg-tomato/10"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Closing Message (optional)">
                    <input
                      className={inputCls}
                      value={content.note.closingMessage}
                      onChange={(e) => updateNote({ closingMessage: e.target.value })}
                      placeholder="e.g. Always cheering for you!"
                    />
                  </Field>
                  <Field label="Next Button Label">
                    <input
                      className={inputCls}
                      value={content.note.openButtonText}
                      onChange={(e) => updateNote({ openButtonText: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-2 border-t border-ink/10 pt-3">
                  <span className="block text-sm font-semibold text-ink/85">Optional Personal Note Image</span>
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      value={content.note.imageUrl ?? ""}
                      placeholder="https://... or upload an image"
                      onChange={(e) => updateNote({ imageUrl: e.target.value })}
                    />
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/20 bg-[#fafbfa] px-3 py-2 text-xs font-semibold hover:bg-ink/5">
                      {uploadingKey === "note-img" ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Upload size={14} />
                      )}
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            uploadFile(file, "image", "note-img", (url) => updateNote({ imageUrl: url }));
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <ImageAdjustEditor
                    src={content.note.imageUrl ?? ""}
                    alt="Personal note photo"
                    value={content.note.imageAdjust}
                    aspectClass="h-44"
                    onChange={(imageAdjust) => updateNote({ imageAdjust })}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-ink/10 bg-[#e9f0ea] p-6 shadow-sm">
                <p className="mb-4 text-center text-xs font-bold uppercase tracking-widest text-ink/55">
                  Letter Preview
                </p>
                <div className="space-y-4">
                  <h3 className="heading-halo text-center font-hand text-3xl font-bold text-ink">
                    {content.note.heading}
                  </h3>
                  <div className="paper mx-auto w-full max-w-sm rotate-1 border border-ink/10 px-6 py-7 font-hand text-2xl leading-9 shadow-xl">
                    {content.note.paragraphs.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                    {content.note.closingMessage.trim() && (
                      <p className="mt-4 border-t border-dashed border-ink/25 pt-3 text-right font-bold text-tomato">
                        {content.note.closingMessage}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------- BOUQUET GALLERY ---------- */}
          {activeTab === "gallery" && (
            <div className="space-y-6">
              <div className="grid gap-4 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm md:grid-cols-3">
                <Field label="Selection Screen Heading">
                  <input
                    className={inputCls}
                    value={content.gallery.heading}
                    onChange={(e) => updateGallery({ heading: e.target.value })}
                  />
                </Field>
                <Field label="All Photos Button Text">
                  <input
                    className={inputCls}
                    value={content.gallery.allPhotosButtonText}
                    onChange={(e) => updateGallery({ allPhotosButtonText: e.target.value })}
                  />
                </Field>
                <Field label="Play Song Button Text">
                  <input
                    className={inputCls}
                    value={content.gallery.playSongButtonText}
                    onChange={(e) => updateGallery({ playSongButtonText: e.target.value })}
                  />
                </Field>
              </div>

              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">
                  Bouquets ({content.gallery.items.length})
                </h2>
                <button
                  type="button"
                  onClick={addGalleryItem}
                  className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink/90"
                >
                  <Plus size={16} /> Add Bouquet
                </button>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {content.gallery.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f7f2e2]">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          style={getImageStyle(item.imageAdjust, DEFAULT_BOUQUET_ADJUSTMENTS)}
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-ink/35">
                          <ImageIcon size={40} />
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-0.5 text-xs font-bold text-white">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="space-y-3 p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Bouquet Name">
                          <input
                            className={inputCls}
                            value={item.name}
                            onChange={(e) => updateGalleryItem(idx, { name: e.target.value })}
                          />
                        </Field>
                        <Field label="Animation Theme">
                          <select
                            className={inputCls}
                            value={item.styleIndex ?? idx % 6}
                            onChange={(e) => updateGalleryItem(idx, { styleIndex: Number(e.target.value) })}
                          >
                            {STYLE_LABELS.map((label, sIdx) => (
                              <option key={label} value={sIdx}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>

                      <Field label="Short Description / Memory">
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={item.description}
                          onChange={(e) => updateGalleryItem(idx, { description: e.target.value })}
                        />
                      </Field>

                      <div className="space-y-1.5">
                        <span className="block text-sm font-semibold text-ink/85">Bouquet Photograph</span>
                        <div className="flex gap-2">
                          <input
                            className={inputCls}
                            value={item.imageUrl}
                            placeholder="https://... or upload a file"
                            onChange={(e) => updateGalleryItem(idx, { imageUrl: e.target.value })}
                          />
                          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/20 bg-[#fafbfa] px-3 py-2 text-xs font-semibold hover:bg-ink/5">
                            {uploadingKey === `g-${idx}` ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Upload size={14} />
                            )}
                            Upload
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  uploadFile(file, "image", `g-${idx}`, (url) =>
                                    updateGalleryItem(idx, { imageUrl: url })
                                  );
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                        <ImageAdjustEditor
                          src={item.imageUrl}
                          alt={item.name}
                          value={item.imageAdjust}
                          defaults={DEFAULT_BOUQUET_ADJUSTMENTS}
                          label="Adjust Bouquet Image"
                          onChange={(imageAdjust) => updateGalleryItem(idx, { imageAdjust })}
                        />
                      </div>

                      <div className="space-y-1.5 border-t border-ink/10 pt-2.5">
                        <span className="block text-xs font-semibold text-ink/70">Optional Lightbox Thumbnail</span>
                        <div className="flex gap-2">
                          <input
                            className={inputCls}
                            value={item.memoryUrl ?? ""}
                            placeholder="/photos/... or upload"
                            onChange={(e) => updateGalleryItem(idx, { memoryUrl: e.target.value })}
                          />
                          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/20 bg-[#fafbfa] px-3 py-2 text-xs font-semibold hover:bg-ink/5">
                            {uploadingKey === `gm-${idx}` ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Upload size={14} />
                            )}
                            Upload
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  uploadFile(file, "image", `gm-${idx}`, (url) =>
                                    updateGalleryItem(idx, { memoryUrl: url })
                                  );
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                        <ImageAdjustEditor
                          src={item.memoryUrl ?? ""}
                          alt={`${item.name} memory`}
                          value={item.memoryAdjust}
                          defaults={{ ...DEFAULT_IMAGE_ADJUSTMENTS, fit: "contain" }}
                          label="Adjust Thumbnail"
                          aspectClass="h-32"
                          onChange={(memoryAdjust) => updateGalleryItem(idx, { memoryAdjust })}
                        />
                      </div>

                      <div className="flex items-center justify-between border-t border-ink/10 pt-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveGalleryItem(idx, -1)}
                            className="rounded-lg border border-ink/15 p-2 hover:bg-ink/5 disabled:opacity-35"
                            aria-label={`Move ${item.name} up`}
                          >
                            <ArrowUp size={15} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === content.gallery.items.length - 1}
                            onClick={() => moveGalleryItem(idx, 1)}
                            className="rounded-lg border border-ink/15 p-2 hover:bg-ink/5 disabled:opacity-35"
                            aria-label={`Move ${item.name} down`}
                          >
                            <ArrowDown size={15} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeGalleryItem(idx)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-tomato hover:bg-tomato/10"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------- MUSIC ---------- */}
          {activeTab === "music" && (
            <div className="max-w-3xl space-y-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Music Section Heading">
                  <input
                    className={inputCls}
                    value={content.music.heading}
                    onChange={(e) => updateMusic({ heading: e.target.value })}
                  />
                </Field>
                <Field label="Play Your Song Button Text">
                  <input
                    className={inputCls}
                    value={content.music.playButtonText}
                    onChange={(e) => {
                      updateMusic({ playButtonText: e.target.value });
                      updateGallery({ playSongButtonText: e.target.value });
                    }}
                  />
                </Field>
              </div>

              <div className="flex gap-2 rounded-xl bg-[#f4f6f4] p-1">
                {(["spotify", "audio"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateMusic({ type: mode })}
                    className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                      content.music.type === mode ? "bg-ink text-white shadow-sm" : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    {mode === "spotify" ? "Spotify Track Link" : "Uploaded Audio File"}
                  </button>
                ))}
              </div>

              {content.music.type === "spotify" ? (
                <Field
                  label="Spotify Track URL or URI"
                  hint="Paste a link from Share > Copy Song Link (e.g. https://open.spotify.com/track/...)."
                >
                  <input
                    className={inputCls}
                    value={content.music.spotifyUrl}
                    onChange={(e) => updateMusic({ spotifyUrl: e.target.value })}
                  />
                </Field>
              ) : (
                <div className="space-y-1.5">
                  <span className="block text-sm font-semibold text-ink/85">Audio File (MP3, WAV, OGG, M4A)</span>
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      value={content.music.audioUrl}
                      placeholder="/api/uploads/... or https://..."
                      onChange={(e) => updateMusic({ audioUrl: e.target.value })}
                    />
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/20 bg-[#fafbfa] px-3.5 py-2 text-xs font-semibold hover:bg-ink/5">
                      {uploadingKey === "music" ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Upload size={14} />
                      )}
                      Upload Song
                      <input
                        type="file"
                        accept=".mp3,.wav,.ogg,.m4a,audio/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            uploadFile(file, "audio", "music", (url) => updateMusic({ audioUrl: url }));
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Song Title">
                  <input
                    className={inputCls}
                    value={content.music.title}
                    onChange={(e) => updateMusic({ title: e.target.value })}
                    placeholder="e.g. Our Song"
                  />
                </Field>
                <Field label="Artist (optional)">
                  <input
                    className={inputCls}
                    value={content.music.artist}
                    onChange={(e) => updateMusic({ artist: e.target.value })}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Clip Start (optional)" hint='Use "m:ss" (e.g. 1:40) or seconds.'>
                  <input
                    className={inputCls}
                    value={content.music.clipStart}
                    onChange={(e) => updateMusic({ clipStart: e.target.value })}
                    placeholder="1:40"
                  />
                </Field>
                <Field label="Clip End (optional)" hint='Use "m:ss" (e.g. 2:10) or seconds.'>
                  <input
                    className={inputCls}
                    value={content.music.clipEnd}
                    onChange={(e) => updateMusic({ clipEnd: e.target.value })}
                    placeholder="2:10"
                  />
                </Field>
              </div>

              <Field label="Music Note / Description">
                <textarea
                  rows={2}
                  className={inputCls}
                  value={content.music.description}
                  onChange={(e) => updateMusic({ description: e.target.value })}
                />
              </Field>
            </div>
          )}

          {/* ---------- BACKGROUND & THEME ---------- */}
          {activeTab === "theme" && (
            <div className="max-w-3xl space-y-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-ink/85">Custom Background Image</span>
                <p className="text-xs text-ink/55">
                  Leave empty to keep the original looping greenhouse video background.
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    className={`${inputCls} min-w-[220px] flex-1`}
                    value={content.theme.backgroundImageUrl}
                    placeholder="Leave blank for original greenhouse background"
                    onChange={(e) => updateTheme({ backgroundImageUrl: e.target.value })}
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/20 bg-[#fafbfa] px-3.5 py-2 text-xs font-semibold hover:bg-ink/5">
                    {uploadingKey === "bg" ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    Upload
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          uploadFile(file, "image", "bg", (url) => updateTheme({ backgroundImageUrl: url }));
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {content.theme.backgroundImageUrl && (
                    <button
                      type="button"
                      onClick={() => updateTheme({ backgroundImageUrl: "" })}
                      className="rounded-xl border border-ink/20 px-3 py-2 text-xs font-semibold hover:bg-ink/5"
                    >
                      Use Default
                    </button>
                  )}
                </div>
                <ImageAdjustEditor
                  src={content.theme.backgroundImageUrl}
                  alt="Custom background"
                  value={content.theme.backgroundImageAdjust}
                  aspectClass="aspect-[16/9]"
                  label="Adjust Background Image"
                  onChange={(backgroundImageAdjust) => updateTheme({ backgroundImageAdjust })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    ["backgroundColor", "Base Background"],
                    ["primaryColor", "Primary (Butter)"],
                    ["accentColor", "Accent (Tomato)"],
                    ["paperColor", "Paper Surface"],
                    ["textColor", "Text Color"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={content.theme[key]}
                        onChange={(e) => updateTheme({ [key]: e.target.value })}
                        className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-ink/20"
                      />
                      <input
                        className={inputCls}
                        value={content.theme[key]}
                        onChange={(e) => updateTheme({ [key]: e.target.value })}
                      />
                    </div>
                  </Field>
                ))}
              </div>

              <div className="border-t border-ink/10 pt-4">
                <p className="mb-3 text-sm font-semibold text-ink/85">
                  Section-Specific Backgrounds (optional)
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["calendarBg", "Calendar Section"],
                      ["noteBg", "Personal Note Section"],
                      ["galleryBg", "Gallery Section"],
                      ["songBg", "Music Section"],
                    ] as const
                  ).map(([key, label]) => (
                    <Field key={key} label={label} hint="Leave empty to show the shared background.">
                      <div className="flex items-center gap-2">
                        <input
                          className={inputCls}
                          value={content.theme[key]}
                          placeholder="#e9f0ea (optional)"
                          onChange={(e) => updateTheme({ [key]: e.target.value })}
                        />
                        {content.theme[key] && (
                          <button
                            type="button"
                            onClick={() => updateTheme({ [key]: "" })}
                            className="rounded-lg border border-ink/15 px-2.5 py-2 text-xs hover:bg-ink/5"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </Field>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------- SETTINGS ---------- */}
          {activeTab === "settings" && (
            <div className="max-w-2xl space-y-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
              <Field label="Website Title" hint="Shown in the browser tab.">
                <input
                  className={inputCls}
                  value={content.settings.siteTitle}
                  onChange={(e) => updateSettings({ siteTitle: e.target.value })}
                />
              </Field>

              <Field label="Friend's Name" hint="Used on the envelope and vinyl record label.">
                <input
                  className={inputCls}
                  value={content.settings.friendName}
                  onChange={(e) => updateSettings({ friendName: e.target.value })}
                />
              </Field>

              <div className="border-t border-ink/10 pt-4">
                <h3 className="text-sm font-bold text-ink">Danger Zone</h3>
                <p className="mt-1 text-xs text-ink/60">
                  Restore all text, bouquet items, music, and colors back to the original scrapbook defaults.
                </p>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  disabled={saving}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-tomato/40 px-4 py-2 text-sm font-semibold text-tomato hover:bg-tomato/10 disabled:opacity-60"
                >
                  <RotateCcw size={15} />
                  Reset All Content to Defaults
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
