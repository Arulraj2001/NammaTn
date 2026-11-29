"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  adminListTnToday, adminGetTnTodayById, createTnToday,
  updateTnToday, deleteTnToday, generateSlug, estimateReadingTime,
  countTnTodayByStatus
} from "@/services/tnToday";
import RichEditor from "@/components/tntoday/RichEditor";
import ImportTnToday from "@/components/tntoday/ImportTnToday";
import TnTodayImageCropModal from "@/components/tntoday/TnTodayImageCropModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  Plus, Edit, Trash2, Eye, Save, Send, Archive, Star, StarOff,
  Clock, Calendar, Tag, FileText, Globe, Search, X, ArrowLeft,
  CheckCircle2, AlertCircle, BookOpen, ChevronDown, Image, Link2,
  List, RefreshCw, FileJson, Loader2, Upload, Crop, Share2
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { cn } from "@/lib/utils";

import { translateTextToTamil, translateHtmlToTamil } from "@/services/translate";
import { generateTnTodayPoster, generateTnTodayPosterAsync, fetchAiPhotoFromPrompt } from "@/lib/tntodayPosterGenerator";

const CATEGORIES = [
  { value: "infrastructure", label: "🏗️ Infrastructure", color: "bg-blue-100 text-blue-700" },
  { value: "education",      label: "🎓 Education",      color: "bg-green-100 text-green-700" },
  { value: "healthcare",     label: "🏥 Healthcare",     color: "bg-red-100 text-red-700" },
  { value: "environment",    label: "🌿 Environment",    color: "bg-emerald-100 text-emerald-700" },
  { value: "economy",        label: "💰 Economy",        color: "bg-yellow-100 text-yellow-700" },
  { value: "governance",     label: "🏛️ Governance",    color: "bg-purple-100 text-purple-700" },
  { value: "transport",      label: "🚌 Transport",      color: "bg-orange-100 text-orange-700" },
  { value: "agriculture",    label: "🌾 Agriculture",    color: "bg-lime-100 text-lime-700" },
  { value: "technology",     label: "💻 Technology",     color: "bg-cyan-100 text-cyan-700" },
  { value: "social",         label: "👥 Social",         color: "bg-pink-100 text-pink-700" },
  { value: "india",          label: "🇮🇳 India & Union",  color: "bg-indigo-100 text-indigo-700" },
  { value: "world",          label: "🌐 World & Global",  color: "bg-teal-100 text-teal-700" },
  { value: "general",        label: "📰 General",        color: "bg-slate-100 text-slate-700" },
];

const STATUS_COLORS = {
  draft:     "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
  scheduled: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  published: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  archived:  "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
};

const EMPTY_FORM = {
  title: "", title_ta: "", slug: "", subtitle: "", subtitle_ta: "", featured_image: "", category: "general",
  author_name: "VizhiTN Editorial Team", publish_date: "", status: "draft",
  reading_time: 5, content: "", content_ta: "", summary: "", summary_ta: "", why_it_matters: "", why_it_matters_ta: "",
  key_facts: "", timeline: "", official_sources: "", related_civic_links: "",
  seo_title: "", seo_title_ta: "", seo_description: "", seo_description_ta: "", seo_keywords: "", seo_keywords_ta: "",
  social_image: "", is_featured: false,
};

function sanitizeArticleForForm(article) {
  if (!article) return { ...EMPTY_FORM };
  const res = { ...EMPTY_FORM };
  for (const key of Object.keys(EMPTY_FORM)) {
    if (article[key] !== undefined && article[key] !== null) {
      res[key] = article[key];
    }
  }
  if (article.publish_date) {
    try {
      res.publish_date = new Date(article.publish_date).toISOString().slice(0, 16);
    } catch {
      res.publish_date = String(article.publish_date).slice(0, 16);
    }
  }
  return res;
}

// ─── Section accordion ────────────────────────────────────────────────────────
function Accordion({ title, icon: Icon, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-800/60 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        {Icon && <Icon className="w-4 h-4 text-blue-600 flex-shrink-0" />}
        <span className="font-semibold text-slate-800 dark:text-white text-sm flex-1">{title}</span>
        <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="p-4 space-y-3">{children}</div>}
    </div>
  );
}

// ─── Field helpers ────────────────────────────────────────────────────────────
function Field({ label, hint, children, required }) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-slate-400 mb-1">{hint}</p>}
      {children}
    </div>
  );
}

// ─── Article list row ─────────────────────────────────────────────────────────
function ArticleRow({ article, onEdit, onDelete, onToggleFeatured, onBroadcastWhatsApp, broadcastingId }) {
  const cat = CATEGORIES.find(c => c.value === article.category);
  return (
    <div className="flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-b-0">
      {article.featured_image ? (
        <img src={article.featured_image} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
      ) : (
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-900/60 flex items-center justify-center flex-shrink-0">
          <FileText className="w-5 h-5 text-blue-500" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <p className="font-semibold text-slate-900 dark:text-white text-sm truncate">{article.title}</p>
          {article.is_featured && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 flex-shrink-0" title="Featured" />}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_COLORS[article.status])}>
            {article.status}
          </span>
          {cat && <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", cat.color)}>{cat.label}</span>}
          <span className="text-xs text-slate-400 flex items-center gap-0.5">
            <Clock className="w-3 h-3" />{article.reading_time || 5}m
          </span>
          {article.publish_date && (
            <span suppressHydrationWarning className="text-xs text-slate-400 flex items-center gap-0.5">
              <Calendar className="w-3 h-3" />
              {format(new Date(article.publish_date), "dd MMM yyyy")}
            </span>
          )}
        </div>
        {article.subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{article.subtitle}</p>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => onToggleFeatured(article)}
          className={cn("p-1.5 rounded-lg transition-colors", article.is_featured ? "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700")}
          title={article.is_featured ? "Unpin from homepage" : "Pin to homepage"}
        >
          {article.is_featured ? <Star className="w-4 h-4 fill-current" /> : <StarOff className="w-4 h-4" />}
        </button>
        {article.status === "published" && (
          <a href={`/tn-today/${article.slug}`} target="_blank" rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
            title="View live">
            <Eye className="w-4 h-4" />
          </a>
        )}
        {article.status === "published" && (
          <button
            onClick={() => onBroadcastWhatsApp(article)}
            disabled={broadcastingId === article.id}
            className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
            title="Broadcast to WhatsApp Channel"
          >
            {broadcastingId === article.id ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
        )}
        <button onClick={() => onEdit(article)} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Edit">
          <Edit className="w-4 h-4" />
        </button>
        <button onClick={() => onDelete(article.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminTnToday() {
  const [view, setView] = useState("list"); // "list" | "editor"
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filterStatus, setFilterStatus] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [activeEditorTab, setActiveEditorTab] = useState("content"); // "content" | "seo" | "structure"
  const [importOpen, setImportOpen] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const fileInputRef = React.useRef(null);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ["admin-tn-today", filterStatus],
    queryFn: () => adminListTnToday({ status: filterStatus || null }),
    staleTime: 30_000,
  });

  const { data: statusCounts = { all: 0, draft: 0, published: 0, scheduled: 0, archived: 0 } } = useQuery({
    queryKey: ["admin-tn-today-counts"],
    queryFn: countTnTodayByStatus,
    staleTime: 30_000,
  });

  const filtered = articles.filter(a =>
    !searchQ || a.title.toLowerCase().includes(searchQ.toLowerCase())
  );

  const [langSubTab, setLangSubTab] = useState("en");
  const [translating, setTranslating] = useState(false);
  const [seoLangTab, setSeoLangTab] = useState("en");
  const [translatingSeo, setTranslatingSeo] = useState(false);

  const handleAutoTranslate = async () => {
    if (!form.title && !form.content) {
      toast({ description: "Please enter English title or content first.", variant: "destructive" });
      return;
    }
    setTranslating(true);
    try {
      console.log("[TRANSLATE] Starting translation...");
      console.log("[TRANSLATE] form.title:", JSON.stringify(form.title?.slice(0, 80)));
      console.log("[TRANSLATE] form.subtitle:", JSON.stringify(form.subtitle?.slice(0, 80)));
      console.log("[TRANSLATE] form.content length:", form.content?.length, "chars");

      const title_ta = await translateTextToTamil(form.title);
      console.log("[TRANSLATE] title_ta result:", JSON.stringify(title_ta?.slice(0, 80)));

      const subtitle_ta = await translateTextToTamil(form.subtitle);
      console.log("[TRANSLATE] subtitle_ta result:", JSON.stringify(subtitle_ta?.slice(0, 80)));

      const summary_ta = await translateTextToTamil(form.summary);
      console.log("[TRANSLATE] summary_ta result:", JSON.stringify(summary_ta?.slice(0, 80)));

      const why_it_matters_ta = await translateTextToTamil(form.why_it_matters);
      console.log("[TRANSLATE] why_it_matters_ta result:", JSON.stringify(why_it_matters_ta?.slice(0, 80)));

      const content_ta = await translateHtmlToTamil(form.content);
      console.log("[TRANSLATE] content_ta result length:", content_ta?.length, "chars");
      console.log("[TRANSLATE] content_ta first 200 chars:", JSON.stringify(content_ta?.slice(0, 200)));

      const isSameAsEnglish = title_ta === form.title;
      console.log("[TRANSLATE] title_ta === form.title (UNCHANGED)?", isSameAsEnglish);

      // Also translate SEO fields if empty
      const seo_title_source = form.seo_title || form.title;
      const seo_desc_source = form.seo_description || form.subtitle || form.summary;
      const seo_kw_source = form.seo_keywords;

      const seo_title_ta = form.seo_title_ta || (seo_title_source ? await translateTextToTamil(seo_title_source) : "");
      const seo_description_ta = form.seo_description_ta || (seo_desc_source ? await translateTextToTamil(seo_desc_source) : "");
      const seo_keywords_ta = form.seo_keywords_ta || (seo_kw_source ? await translateTextToTamil(seo_kw_source) : "");

      setForm(prev => ({
        ...prev,
        title_ta,
        subtitle_ta,
        summary_ta,
        why_it_matters_ta,
        content_ta,
        seo_title_ta: prev.seo_title_ta || seo_title_ta,
        seo_description_ta: prev.seo_description_ta || seo_description_ta,
        seo_keywords_ta: prev.seo_keywords_ta || seo_keywords_ta,
      }));
      setLangSubTab("ta");
      toast({ description: isSameAsEnglish
        ? "⚠️ Translation API may not be reachable. Check browser console (F12) for details."
        : "⚡ Auto-translated to Tamil (including Tamil SEO)! Review or edit below."
      });
    } catch (err) {
      console.error("[TRANSLATE] ERROR:", err);
      toast({ description: `Translation failed: ${err.message}`, variant: "destructive" });
    } finally {
      setTranslating(false);
    }
  };

  const handleAutoTranslateSeo = async () => {
    const seo_title_source = form.seo_title || form.title;
    const seo_desc_source = form.seo_description || form.subtitle || form.summary;
    const seo_kw_source = form.seo_keywords;

    if (!seo_title_source && !seo_desc_source) {
      toast({ description: "Please enter English Title or SEO fields first.", variant: "destructive" });
      return;
    }

    setTranslatingSeo(true);
    try {
      const seo_title_ta = seo_title_source ? await translateTextToTamil(seo_title_source) : "";
      const seo_description_ta = seo_desc_source ? await translateTextToTamil(seo_desc_source) : "";
      const seo_keywords_ta = seo_kw_source ? await translateTextToTamil(seo_kw_source) : "";

      setForm(prev => ({
        ...prev,
        seo_title_ta,
        seo_description_ta,
        seo_keywords_ta,
      }));
      setSeoLangTab("ta");
      toast({ description: "⚡ Tamil SEO fields auto-generated! You can edit or refine them below." });
    } catch (err) {
      toast({ description: `SEO translation failed: ${err.message}`, variant: "destructive" });
    } finally {
      setTranslatingSeo(false);
    }
  };

  const setField = useCallback((key, val) => setForm(f => ({ ...f, [key]: val })), []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImageFile(file);
      setCropModalOpen(true);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUploadComplete = ({ url, size, originalSize }) => {
    setField("featured_image", url);
    setField("social_image", url);
    const savedPct = originalSize ? Math.round((1 - size / originalSize) * 100) : null;
    toast({
      title: "Image Uploaded Successfully",
      description: `Optimized to 1200×675 WebP (${(size / 1024).toFixed(1)} KB)${savedPct ? ` · Saved ${savedPct}%` : ""}. Fitted to card!`,
    });
  };

  // Auto-generate slug from title
  useEffect(() => {
    if (!editingId && form.title && !form.slug) {
      setField("slug", generateSlug(form.title));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.title]);

  // Auto reading time from content
  useEffect(() => {
    if (form.content) {
      const rt = estimateReadingTime(form.content);
      setField("reading_time", rt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.content]);

  const handleNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, publish_date: new Date().toISOString().slice(0, 16) });
    setLangSubTab("en");
    setView("editor");
    setActiveEditorTab("content");
  };

  const handleEdit = async (article) => {
    setEditingId(article.id);
    setForm(sanitizeArticleForForm(article));
    setLangSubTab("en");
    setView("editor");
    setActiveEditorTab("content");

    try {
      setLoadingArticle(true);
      const fullArticle = await adminGetTnTodayById(article.id);
      if (fullArticle) {
        setForm(sanitizeArticleForForm(fullArticle));
      }
    } catch (err) {
      console.error("Failed to load full article content:", err);
      toast({
        description: "Failed to load full article details from database. Please check connection.",
        variant: "destructive",
      });
    } finally {
      setLoadingArticle(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this article permanently?")) return;
    await deleteTnToday(id);
    qc.removeQueries({ queryKey: ["tn-today-articles"], exact: false });
    qc.removeQueries({ queryKey: ["tn-today-featured"], exact: false });
    qc.invalidateQueries({ queryKey: ["admin-tn-today"] });
    toast({ description: "Article deleted." });
  };

  const handleToggleFeatured = async (article) => {
    await updateTnToday(article.id, { is_featured: !article.is_featured });
    qc.removeQueries({ queryKey: ["tn-today-articles"], exact: false });
    qc.removeQueries({ queryKey: ["tn-today-featured"], exact: false });
    qc.invalidateQueries({ queryKey: ["admin-tn-today"] });
    toast({ description: article.is_featured ? "Removed from homepage." : "Pinned to homepage!" });
  };

  const handleSave = async (statusOverride = null) => {
    if (!form.title.trim()) { toast({ description: "Title is required.", variant: "destructive" }); return; }
    if (!form.slug.trim()) { toast({ description: "Slug is required.", variant: "destructive" }); return; }

    try {
      setSaving(true);

      const rawCat = (form.category || "general").toLowerCase().trim();
      const validCat = ["infrastructure", "education", "healthcare", "environment", "economy", "governance", "transport", "agriculture", "technology", "social", "general"].includes(rawCat)
        ? rawCat
        : (rawCat === "india" ? "governance" : "general");

      const finalStatus = statusOverride || form.status;

      const payload = {
        ...form,
        category: validCat,
        status: finalStatus,
        publish_date: form.publish_date ? new Date(form.publish_date).toISOString() : null,
        seo_title: form.seo_title || form.title,
        seo_description: form.seo_description || form.subtitle || "",
      };

      if (editingId) {
        await updateTnToday(editingId, payload);
        setForm(prev => ({ ...prev, status: finalStatus }));
        toast({ description: "Article updated!" });
      } else {
        const created = await createTnToday(payload);
        setEditingId(created.id);
        setForm(prev => ({ ...prev, status: finalStatus }));
        toast({ description: "Article created!" });
      }

      qc.removeQueries({ queryKey: ["tn-today-articles"], exact: false });
      qc.removeQueries({ queryKey: ["tn-today-featured"], exact: false });
      qc.invalidateQueries({ queryKey: ["admin-tn-today"] });
    } catch (err) {
      toast({ description: `Error: ${err.message}`, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const [broadcastingId, setBroadcastingId] = useState(null);

  const handleBroadcastWhatsApp = async (article) => {
    if (!article) return;
    setBroadcastingId(article.id);
    try {
      const siteUrl = typeof window !== 'undefined' ? window.location.origin : 'https://vizhitn.in';
      const pageUrl = `${siteUrl}/tn-today/${article.slug}`;
      const { getAdminAuthHeaders } = await import('@/lib/adminFetch');
      const res = await fetch('/api/admin/broadcast-whatsapp', {
        method: 'POST',
        headers: await getAdminAuthHeaders(),
        body: JSON.stringify({
          title: article.title_ta || article.title,
          summary: article.subtitle_ta || article.summary_ta || article.subtitle || article.summary || '',
          url: pageUrl,
          category: article.category || 'general',
          urgency: 'normal',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to broadcast');
      }

      toast({
        title: "✅ WhatsApp Channel-ல் பகிரப்பட்டது!",
        description: `"${article.title}" successfully broadcasted to official channel.`,
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Broadcast Failed",
        description: err.message,
      });
    } finally {
      setBroadcastingId(null);
    }
  };

  const handlePublish = () => handleSave("published");
  const handleDraft = () => handleSave("draft");
  const handleArchive = () => handleSave("archived");
  const handleSchedule = () => handleSave("scheduled");

  // ─── LIST VIEW ─────────────────────────────────────────────────────────────

  if (view === "list") {
    return (
      <div className="p-4 sm:p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="text-2xl">📰</span> TN Today CMS
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">Manage daily Tamil Nadu headlines</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              onClick={() => setImportOpen(o => !o)}
              variant="outline"
              className={cn(
                "flex items-center gap-2 border-2 transition-all",
                importOpen
                  ? "border-blue-500 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30"
                  : "border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-blue-500"
              )}
            >
              <FileJson className="w-4 h-4" />
              {importOpen ? "Close Import" : "Import JSON"}
            </Button>
            <Button onClick={handleNew} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4" /> New Article
            </Button>
          </div>
        </div>

        {/* Import Panel */}
        {importOpen && (
          <div className="mb-6 bg-white dark:bg-slate-900 border-2 border-blue-200 dark:border-blue-800 rounded-2xl p-5 shadow-sm">
            <ImportTnToday onDone={() => setImportOpen(false)} />
          </div>
        )}


        {/* Stats bar */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {["all", "draft", "published", "archived"].map(s => {
            const count = statusCounts[s] ?? 0;
            return (
              <button key={s} onClick={() => setFilterStatus(s === "all" ? "" : s)}
                className={cn("rounded-xl border p-3 text-left transition-all",
                  (filterStatus === s || (s === "all" && !filterStatus))
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-300"
                )}>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{count}</p>
                <p className="text-xs text-slate-500 capitalize">{s === "all" ? "Total" : s}</p>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={searchQ} onChange={e => setSearchQ(e.target.value)}
            placeholder="Search articles..." className="pl-9 text-sm" />
          {searchQ && <button onClick={() => setSearchQ("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-slate-400" /></button>}
        </div>

        {/* Articles list */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-slate-400 text-sm">Loading articles…</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">No articles yet</p>
              <p className="text-slate-400 text-sm mt-1">Create your first TN Today headline</p>
              <Button onClick={handleNew} size="sm" className="mt-4 bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="w-3.5 h-3.5 mr-1.5" /> Create First Article
              </Button>
            </div>
          ) : (
            filtered.map(a => (
              <ArticleRow
                key={a.id}
                article={a}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onToggleFeatured={handleToggleFeatured}
                onBroadcastWhatsApp={handleBroadcastWhatsApp}
                broadcastingId={broadcastingId}
              />
            ))
          )}
        </div>
      </div>
    );
  }

  // ─── EDITOR VIEW ───────────────────────────────────────────────────────────

  const EDITOR_TABS = [
    { id: "content", label: "✍️ Content" },
    { id: "structure", label: "📋 Sections" },
    { id: "seo", label: "🔍 SEO & Publish" },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Top bar */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <button onClick={() => setView("list")} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Articles
        </button>
        <span className="text-slate-300 dark:text-slate-600">/</span>
        <h1 className="font-bold text-slate-900 dark:text-white text-sm flex-1">
          {editingId ? "Edit Article" : "New Article"}
        </h1>
        {/* Status badge */}
        <span className={cn("text-xs px-2 py-1 rounded-full font-medium", STATUS_COLORS[form.status])}>
          {form.status}
        </span>
        {/* Action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button size="sm" variant="outline" onClick={handleDraft} disabled={saving || loadingArticle}>
            <Save className="w-3.5 h-3.5 mr-1" /> Save Draft
          </Button>
          <Button size="sm" variant="outline" onClick={handleSchedule} disabled={saving || loadingArticle}>
            <Calendar className="w-3.5 h-3.5 mr-1" /> Schedule
          </Button>
          <Button size="sm" onClick={handlePublish} disabled={saving || loadingArticle} className="bg-green-600 hover:bg-green-700 text-white">
            <Send className="w-3.5 h-3.5 mr-1" /> {saving ? "Saving…" : "Publish"}
          </Button>
          {form.status === "published" && editingId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBroadcastWhatsApp({ ...form, id: editingId })}
              disabled={broadcastingId === editingId}
              className="text-emerald-700 border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 font-semibold"
            >
              {broadcastingId === editingId ? (
                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin text-emerald-600" />
              ) : (
                <Share2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              )}
              WhatsApp-ல் பகிர்க
            </Button>
          )}
          {form.status === "published" && (
            <Button size="sm" variant="outline" onClick={handleArchive} disabled={saving || loadingArticle} className="text-rose-600 border-rose-200 hover:bg-rose-50">
              <Archive className="w-3.5 h-3.5 mr-1" /> Archive
            </Button>
          )}
        </div>
      </div>

      {/* Loading Full Content Banner */}
      {loadingArticle && (
        <div className="mb-5 flex items-center gap-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-4 py-3 rounded-2xl text-xs font-semibold shadow-xs animate-pulse">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600 flex-shrink-0" />
          <span>Loading full article content, sections, and SEO fields from database…</span>
        </div>
      )}

      {/* Editor tabs */}
      <div className="flex gap-1 mb-5 border-b border-slate-200 dark:border-slate-700 pb-0">
        {EDITOR_TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveEditorTab(tab.id)}
            className={cn("px-4 py-2 text-sm font-medium rounded-t-lg transition-all -mb-px border-b-2",
              activeEditorTab === tab.id
                ? "border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/20"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white"
            )}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB: CONTENT ── */}
      {activeEditorTab === "content" && (
        <div className="space-y-5">
          {/* Language Switcher Sub-bar & Auto-Translate Action */}
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800/80 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 flex-wrap gap-2">
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setLangSubTab("en")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
                  langSubTab === "en"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span>🇬🇧</span> English Content
              </button>
              <button
                type="button"
                onClick={() => setLangSubTab("ta")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
                  langSubTab === "ta"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span>🇮🇳</span> தமிழ் (Tamil Version)
                {form.title_ta && <span className="w-2 h-2 rounded-full bg-green-400 inline-block" title="Tamil content available" />}
              </button>
            </div>

            <Button
              type="button"
              onClick={handleAutoTranslate}
              disabled={translating}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5"
            >
              {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>⚡</span>}
              {translating ? "Translating to Tamil…" : "Auto-Translate to Tamil (தானியங்கி தமிழாக்கம்)"}
            </Button>
          </div>

          {/* Core fields */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
            {langSubTab === "en" ? (
              <>
                <Field label="Headline / Title (English)" required>
                  <Input value={form.title} onChange={e => setField("title", e.target.value)}
                    placeholder="Chennai Metro Phase 2 Construction Reaches New Milestone"
                    className="text-base font-semibold" />
                </Field>

                <Field label="Subtitle / Summary (English)" hint="Shown under the headline">
                  <Input value={form.subtitle} onChange={e => setField("subtitle", e.target.value)}
                    placeholder="Brief intro that appears under the headline" />
                </Field>
              </>
            ) : (
              <>
                <Field label="Headline / Title (தமிழ் தலைப்பு)" hint="Tamil version of headline">
                  <Input value={form.title_ta || ""} onChange={e => setField("title_ta", e.target.value)}
                    placeholder="சென்னை மெட்ரோ கட்டம் 2 கட்டுமானம் புதிய மைல்கல்லை எட்டியது"
                    className="text-base font-semibold" />
                </Field>

                <Field label="Subtitle / Summary (தமிழ் துணைத் தலைப்பு)" hint="Tamil version of subtitle">
                  <Input value={form.subtitle_ta || ""} onChange={e => setField("subtitle_ta", e.target.value)}
                    placeholder="தலைப்பின் கீழ் தோன்றும் சுருக்கமான அறிமுகம்" />
                </Field>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Slug (URL)" required hint="Auto-generated from title">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 whitespace-nowrap">/tn-today/</span>
                  <Input value={form.slug} onChange={e => setField("slug", generateSlug(e.target.value))}
                    placeholder="article-slug" className="font-mono text-xs flex-1" />
                  <button type="button" onClick={() => setField("slug", generateSlug(form.title))}
                    className="p-1.5 rounded text-slate-400 hover:text-blue-600 flex-shrink-0" title="Regenerate from title">
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Field>
              <Field label="Category">
                <select value={form.category} onChange={e => setField("category", e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Author Name">
                <Input value={form.author_name} onChange={e => setField("author_name", e.target.value)}
                  placeholder="VizhiTN Editorial Team" />
              </Field>
              <Field label="Reading Time (min)">
                <Input type="number" min={1} value={form.reading_time}
                  onChange={e => setField("reading_time", parseInt(e.target.value) || 1)} />
              </Field>
              <Field label="Publish Date">
                <Input type="datetime-local" value={form.publish_date}
                  onChange={e => setField("publish_date", e.target.value)} />
              </Field>
            </div>

            <Field label="Featured Image (16:9 Article Card)">
              {/* Hidden file picker input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <Input
                  value={form.featured_image}
                  onChange={e => {
                    setField("featured_image", e.target.value);
                    if (!form.social_image) setField("social_image", e.target.value);
                  }}
                  placeholder="https://... or click Upload to crop"
                  className="flex-1"
                />

                {/* Main Upload & Crop Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 text-xs font-extrabold bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm transition-colors cursor-pointer"
                  title="Upload image, interactive crop, zoom (0.4x-3.0x), and auto-compress to 16:9 card size"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload & Crop</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const poster = await generateTnTodayPosterAsync({
                      title: form.title || "TNToday Article",
                      category: form.category || "general",
                      subtitle: form.subtitle || form.summary || "",
                      promptText: form.featured_image || form.title,
                      layoutStyle: "banner",
                    });
                    setField("featured_image", poster);
                    setField("social_image", poster);
                  }}
                  className="px-3 py-2 text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm transition-colors"
                  title="Generate Clean Full-Banner TNToday News Poster (Without Square Box)"
                >
                  🎨 Full-Banner
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const poster = await generateTnTodayPosterAsync({
                      title: form.title || "TNToday Article",
                      category: form.category || "general",
                      subtitle: form.subtitle || form.summary || "",
                      promptText: form.featured_image || form.title,
                      layoutStyle: "square_box",
                    });
                    setField("featured_image", poster);
                    setField("social_image", poster);
                  }}
                  className="px-3 py-2 text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm transition-colors"
                  title="Generate TNToday News Poster with Bottom-Right Square Topic Photo Inset"
                >
                  🖼️ Square Box
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!form.title) return;
                    const aiPhoto = await fetchAiPhotoFromPrompt(form.featured_image || form.title);
                    setField("featured_image", aiPhoto);
                    setField("social_image", aiPhoto);
                  }}
                  className="px-3 py-2 text-xs font-extrabold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm transition-colors"
                  title="Fetch AI Photo from Prompt/Title"
                >
                  ⚡ AI Photo
                </button>
              </div>

              {/* Image Preview or Dropzone */}
              {form.featured_image ? (
                <div className="mt-2.5 relative rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 group bg-slate-950 shadow-md">
                  <img src={form.featured_image} alt="Article Card Preview" className="h-44 sm:h-52 w-full object-cover" />
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2.5 backdrop-blur-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedImageFile(form.featured_image);
                        setCropModalOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg transition-transform hover:scale-105"
                    >
                      <Crop className="w-3.5 h-3.5" /> Re-crop / Adjust (16:9)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const imgTag = `<p><img src="${form.featured_image}" alt="${form.title || 'TN Today Article'}" class="w-full rounded-2xl my-4" /></p>`;
                        setField("content", (form.content || "") + imgTag);
                        toast({ description: "Image inserted into article content body!" });
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg border border-emerald-500 transition-transform hover:scale-105"
                      title="Insert this image directly inside the article content body"
                    >
                      <Plus className="w-3.5 h-3.5" /> Insert in Body
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg border border-slate-600 transition-transform hover:scale-105"
                    >
                      <Upload className="w-3.5 h-3.5" /> Replace Photo
                    </button>
                  </div>
                  <div className="absolute top-2.5 left-2.5 pointer-events-none">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-black/70 text-white backdrop-blur-xs border border-white/10 shadow-sm">
                      16:9 Card Preview
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); }}
                  onDrop={e => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      setSelectedImageFile(file);
                      setCropModalOpen(true);
                    }
                  }}
                  className="mt-2.5 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/30 transition-all group"
                >
                  <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-0.5">
                    Click to upload or drag & drop article card image
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Supports JPG, PNG, WEBP • Auto-fits 16:9 card & compresses to &lt;85 KB
                  </p>
                </div>
              )}
            </Field>

            {/* Feature toggle */}
            <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <input type="checkbox" checked={form.is_featured} onChange={e => setField("is_featured", e.target.checked)} className="accent-amber-500 w-4 h-4" />
              <div>
                <p className="text-sm font-medium text-amber-900 dark:text-amber-200">📌 Pin to Homepage</p>
                <p className="text-xs text-amber-700 dark:text-amber-400">Show this article as the featured card on the VizhiTN homepage</p>
              </div>
            </label>
          </div>

          {/* Main content editor */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Edit className="w-4 h-4 text-blue-600" />
                {langSubTab === "en" ? "Main Article Content (English)" : "Main Article Content (தமிழ் உள்ளடக்கம்)"}
              </span>
              <span className="text-xs font-normal text-slate-500">
                {langSubTab === "en" ? "Editing English Version" : "Editing Tamil Version"}
              </span>
            </h3>
            {langSubTab === "en" ? (
              <RichEditor
                key="editor-en"
                value={form.content}
                onChange={v => setField("content", v)}
                placeholder="Write the full article body here in English..."
                minHeight="min-h-[400px]"
              />
            ) : (
              <RichEditor
                key="editor-ta"
                value={form.content_ta || ""}
                onChange={v => setField("content_ta", v)}
                placeholder="தமிழ் கட்டுரை உள்ளடக்கத்தை இங்கே எழுதவும் அல்லது 'Auto-Translate' பொத்தானை பயன்படுத்தவும்..."
                minHeight="min-h-[400px]"
              />
            )}
          </div>
        </div>
      )}

      {/* ── TAB: SECTIONS ── */}
      {activeEditorTab === "structure" && (
        <div className="space-y-3">
          <Accordion title="Why it Matters to Tamil Nadu" icon={AlertCircle} defaultOpen>
            <Field label="Why This Story Matters" hint="Practical impact on TN citizens (1–2 paragraphs)">
              <textarea value={form.why_it_matters} onChange={e => setField("why_it_matters", e.target.value)}
                rows={4} placeholder="Explain why this story is important for citizens of Tamil Nadu..."
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </Field>
          </Accordion>

          <Accordion title="Short Summary Block" icon={FileText}>
            <Field label="Article Summary" hint="Shown at the top of the article as intro context">
              <textarea value={form.summary} onChange={e => setField("summary", e.target.value)}
                rows={3} placeholder="A short 2–3 sentence summary of the story..."
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </Field>
          </Accordion>

          <Accordion title="Key Facts (Bullet Points)" icon={List}>
            <Field label="Key Facts" hint='One fact per line, e.g.: "Tunneling: 50% complete"'>
              <textarea value={form.key_facts} onChange={e => setField("key_facts", e.target.value)}
                rows={6} placeholder={"Project: Chennai Metro Phase 2\nTotal Corridors: 3\nExpected Completion: 2027\nTunneling: 50% complete"}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm font-mono bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </Field>
            <p className="text-xs text-slate-400">One fact per line. Format: <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">Label: Value</code></p>
          </Accordion>

          <Accordion title="Timeline" icon={Clock}>
            <Field label="Timeline Events" hint='Format: "Date | Event description", one per line'>
              <textarea value={form.timeline} onChange={e => setField("timeline", e.target.value)}
                rows={6} placeholder={"Jan 2023 | Full-scale construction began\nSep 2023 | Tunneling started in Corridor 3\nMar 2025 | 35% tunneling milestone achieved\nJun 2026 | 50% tunneling milestone reached\n2027 (Planned) | Phase-wise operational launch"}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm font-mono bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </Field>
            <p className="text-xs text-slate-400">Format: <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">Date | Event</code>, one per line</p>
          </Accordion>

          <Accordion title="Official Sources" icon={Link2}>
            <Field label="Source Links" hint='Format: "Label | URL", one per line'>
              <textarea value={form.official_sources} onChange={e => setField("official_sources", e.target.value)}
                rows={4} placeholder={"CMRL Official Statement | https://chennaimetrorail.org/press\nGovernment of Tamil Nadu | https://tn.gov.in"}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm font-mono bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </Field>
            <p className="text-xs text-slate-400">Format: <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">Label | URL</code>, one per line</p>
          </Accordion>

          <Accordion title="Related Civic Activity" icon={Globe}>
            <Field label="Related Links on VizhiTN" hint="Link to related discussions, areas, or alerts">
              <textarea value={form.related_civic_links} onChange={e => setField("related_civic_links", e.target.value)}
                rows={4} placeholder={"Power Cut Advisories | /power-cuts-today-tamil-nadu\nHoliday Alerts | /school-college-holiday-alerts\nChennai Area Updates | /area/chennai"}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm font-mono bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </Field>
          </Accordion>
        </div>
      )}

      {/* ── TAB: SEO & PUBLISH ── */}
      {activeEditorTab === "seo" && (
        <div className="space-y-5">
          {/* SEO Language Switcher & Quick Auto-Generate Button */}
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800/80 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 flex-wrap gap-2">
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setSeoLangTab("en")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
                  seoLangTab === "en"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span>🇬🇧</span> English SEO
              </button>
              <button
                type="button"
                onClick={() => setSeoLangTab("ta")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
                  seoLangTab === "ta"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span>🇮🇳</span> தமிழ் SEO (Tamil)
                {form.seo_title_ta && <span className="w-2 h-2 rounded-full bg-green-400 inline-block" title="Tamil SEO available" />}
              </button>
            </div>

            <Button
              type="button"
              onClick={handleAutoTranslateSeo}
              disabled={translatingSeo}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5"
            >
              {translatingSeo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>⚡</span>}
              {translatingSeo ? "Generating Tamil SEO…" : "Auto-Generate Tamil SEO (தானியங்கி தமிழ் எஸ்சிஓ)"}
            </Button>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-green-600" />
              {seoLangTab === "en" ? "English SEO Settings" : "தமிழ் எஸ்சிஓ அமைப்புகள் (Tamil SEO Settings)"}
            </h3>

            {seoLangTab === "en" ? (
              <>
                <Field label="SEO Title (English)" hint="Defaults to the article title if left blank">
                  <Input value={form.seo_title} onChange={e => setField("seo_title", e.target.value)}
                    placeholder={form.title || "SEO title..."} />
                  <p className="text-xs text-slate-400 mt-0.5">{(form.seo_title || form.title || "").length}/60 chars</p>
                </Field>

                <Field label="SEO Description (English)">
                  <textarea value={form.seo_description} onChange={e => setField("seo_description", e.target.value)}
                    rows={2} placeholder="Compelling description for Google search results (150–160 chars)"
                    className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  <p className="text-xs text-slate-400 mt-0.5">{(form.seo_description).length}/160 chars</p>
                </Field>

                <Field label="SEO Keywords (English)" hint="Comma-separated keywords">
                  <Input value={form.seo_keywords} onChange={e => setField("seo_keywords", e.target.value)}
                    placeholder="Chennai Metro, Tamil Nadu, public transport, infrastructure" />
                </Field>
              </>
            ) : (
              <>
                <Field label="SEO Title (தமிழ் தலைப்பு)" hint="Google-ல் தமிழ் தேடல் முடிவுகளுக்கான தலைப்பு (காலி என்றால் தமிழ் தலைப்பு பயன்படுத்தப்படும்)">
                  <Input value={form.seo_title_ta} onChange={e => setField("seo_title_ta", e.target.value)}
                    placeholder={form.title_ta || form.seo_title || form.title || "தமிழ் எஸ்சிஓ தலைப்பு..."} />
                  <p className="text-xs text-slate-400 mt-0.5">{(form.seo_title_ta || form.title_ta || "").length}/60 chars</p>
                </Field>

                <Field label="SEO Description (தமிழ் விளக்கம்)" hint="Google தேடலில் கீழ் தோன்றும் தமிழ் சுருக்கம் (150–160 எழுத்துக்கள்)">
                  <textarea value={form.seo_description_ta} onChange={e => setField("seo_description_ta", e.target.value)}
                    rows={2} placeholder="கூகிள் தேடல் முடிவுக்கான கவர்ச்சிகரமான தமிழ் விளக்கம் (150–160 எழுத்துக்கள்)..."
                    className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  <p className="text-xs text-slate-400 mt-0.5">{(form.seo_description_ta || form.subtitle_ta || form.summary_ta || "").length}/160 chars</p>
                </Field>

                <Field label="SEO Keywords (தமிழ் முக்கிய வார்த்தைகள்)" hint="கால்புள்ளி கொண்டு பிரிக்கப்பட்ட தமிழ் தேடல் சொற்கள்">
                  <Input value={form.seo_keywords_ta} onChange={e => setField("seo_keywords_ta", e.target.value)}
                    placeholder="சென்னை மெட்ரோ, தமிழ்நாடு அரசு, பொது போக்குவரத்து, புதிய அறிவிப்பு" />
                </Field>
              </>
            )}

            <Field label="Social Share Image URL" hint="Fallback to featured image if blank">
              <Input value={form.social_image} onChange={e => setField("social_image", e.target.value)}
                placeholder="https://..." />
            </Field>
          </div>

          {/* Dual Google Search Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* English Google Preview */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
              <p className="text-xs font-bold text-slate-500 mb-3 flex items-center gap-1.5">
                <span>🇬🇧</span> GOOGLE SEARCH PREVIEW (ENGLISH)
              </p>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4 bg-white dark:bg-slate-900">
                <p className="text-[13px] text-slate-500 truncate">vizhitn.in › tn-today › {form.slug}</p>
                <p className="text-blue-700 dark:text-blue-400 text-base font-medium leading-tight mt-0.5 truncate">
                  {form.seo_title || form.title || "Headline will appear here"} | VizhiTN
                </p>
                <p className="text-slate-600 dark:text-slate-300 text-xs mt-1 line-clamp-2">
                  {form.seo_description || form.subtitle || form.summary || "Article description will appear here on Google search..."}
                </p>
              </div>
            </div>

            {/* Tamil Google Preview */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
              <p className="text-xs font-bold text-slate-500 mb-3 flex items-center gap-1.5">
                <span>🇮🇳</span> GOOGLE SEARCH PREVIEW (தமிழ்)
              </p>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4 bg-white dark:bg-slate-900">
                <p className="text-[13px] text-slate-500 truncate">vizhitn.in › tn-today › {form.slug}</p>
                <p className="text-blue-700 dark:text-blue-400 text-base font-medium leading-tight mt-0.5 truncate">
                  {form.seo_title_ta || form.title_ta || form.seo_title || form.title || "தமிழ் தலைப்பு இங்கே தோன்றும்"} | VizhiTN
                </p>
                <p className="text-slate-600 dark:text-slate-300 text-xs mt-1 line-clamp-2">
                  {form.seo_description_ta || form.subtitle_ta || form.summary_ta || form.seo_description || form.subtitle || "கட்டுரையின் தமிழ் விளக்கம் கூகிள் தேடலில் இங்கே தோன்றும்..."}
                </p>
              </div>
            </div>
          </div>

          {/* Article status control */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">📤 Publish Controls</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {["draft", "scheduled", "published", "archived"].map(s => (
                <button key={s} onClick={() => setField("status", s)}
                  className={cn("rounded-xl border p-3 text-center transition-all text-sm font-medium capitalize",
                    form.status === s
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-blue-300"
                  )}>
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-2 flex-wrap pt-2">
              <Button onClick={handleDraft} variant="outline" size="sm" disabled={saving}>
                <Save className="w-3.5 h-3.5 mr-1" /> Save Draft
              </Button>
              <Button onClick={handleSchedule} variant="outline" size="sm" disabled={saving}>
                <Calendar className="w-3.5 h-3.5 mr-1" /> Save Scheduled
              </Button>
              <Button onClick={handlePublish} size="sm" disabled={saving} className="bg-green-600 hover:bg-green-700 text-white">
                <Send className="w-3.5 h-3.5 mr-1" /> {saving ? "Publishing…" : "Publish Now"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* TN Today Image Crop & Studio Modal */}
      <TnTodayImageCropModal
        isOpen={cropModalOpen}
        imageFile={selectedImageFile}
        onClose={() => setCropModalOpen(false)}
        onUploadComplete={handleUploadComplete}
        articleSlug={form.slug || generateSlug(form.title) || "tn-today"}
      />
    </div>
  );
}
