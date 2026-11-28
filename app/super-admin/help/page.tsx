"use client";

import { useEffect, useState } from "react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Panel, StatusBadge } from "@/components/console/page";
import { slugifyHelpTitle } from "@/lib/help-starter";

type Article = {
  id: string;
  title: string;
  slug: string;
  category: string;
  body: string;
  published: boolean;
  sortOrder: number;
  updatedAt: string;
};

const emptyForm = { title: "", slug: "", category: "", body: "", published: false, sortOrder: 0 };

export default function SuperAdminHelpPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);

  const load = async () => {
    const res = await fetch("/api/super-admin/help");
    if (!res.ok) {
      setError("Could not load articles.");
      setLoading(false);
      return;
    }
    setArticles(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const startNew = () => {
    setEditingId(null);
    setSlugTouched(false);
    setForm(emptyForm);
    setError("");
  };

  const startEdit = (article: Article) => {
    setEditingId(article.id);
    setSlugTouched(true);
    setForm({
      title: article.title,
      slug: article.slug,
      category: article.category,
      body: article.body,
      published: article.published,
      sortOrder: article.sortOrder,
    });
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    const payload = { ...form, slug: form.slug || slugifyHelpTitle(form.title) };
    const res = await fetch(editingId ? `/api/super-admin/help/${editingId}` : "/api/super-admin/help", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Save failed.");
      return;
    }
    startNew();
    await load();
  };

  const setPublished = async (article: Article, published: boolean) => {
    await fetch(`/api/super-admin/help/${article.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published }),
    });
    await load();
  };

  const loadStarters = async () => {
    setSaving(true);
    const res = await fetch("/api/super-admin/help", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seed: true }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Could not add the starter articles.");
      return;
    }
    await load();
  };

  return (
    <SuperAdminLayout
      title="Help center"
      description="Public articles at /help. Unpublished articles stay off the site."
      actions={
        <Button variant="outline" onClick={loadStarters} disabled={saving}>
          Add starter articles
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel title="Articles" flush>
          {loading ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">Loading…</p>
          ) : articles.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">No articles yet. Add the starter set or write one.</p>
          ) : (
            <ul className="divide-y divide-border">
              {articles.map((article) => (
                <li key={article.id} className="flex items-center gap-3 px-4 py-3">
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => startEdit(article)}>
                    <p className="truncate font-medium">{article.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {article.category} · /help/{article.slug}
                    </p>
                  </button>
                  <StatusBadge status={article.published ? "ACTIVE" : "DRAFT"} label={article.published ? "Published" : "Draft"} />
                  <Button size="sm" variant="outline" onClick={() => setPublished(article, !article.published)}>
                    {article.published ? "Unpublish" : "Publish"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={editingId ? "Edit article" : "New article"}
          footer={
            <div className="flex items-center justify-end gap-2">
              {error ? <p className="mr-auto text-sm text-destructive">{error}</p> : null}
              {editingId ? (
                <Button variant="outline" onClick={startNew}>
                  New article
                </Button>
              ) : null}
              <Button onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            <Field label="Title" htmlFor="help-title">
              <Input
                id="help-title"
                value={form.title}
                onChange={(event) => {
                  const title = event.target.value;
                  setForm((current) => ({
                    ...current,
                    title,
                    slug: slugTouched ? current.slug : slugifyHelpTitle(title),
                  }));
                }}
              />
            </Field>
            <Field label="Slug" htmlFor="help-slug" hint="Public URL: /help/this-slug">
              <Input
                id="help-slug"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setForm({ ...form, slug: event.target.value });
                }}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="help-category">
                <Input
                  id="help-category"
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                />
              </Field>
              <Field label="Order" htmlFor="help-order" hint="Lower numbers come first.">
                <Input
                  id="help-order"
                  type="number"
                  value={form.sortOrder}
                  onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(event) => setForm({ ...form, published: event.target.checked })}
              />
              Published
            </label>
            <Field label="Body" htmlFor="help-body" hint="Markdown: headings, lists, bold, and links.">
              <Textarea
                id="help-body"
                rows={14}
                value={form.body}
                onChange={(event) => setForm({ ...form, body: event.target.value })}
              />
            </Field>
          </div>
        </Panel>
      </div>
    </SuperAdminLayout>
  );
}
