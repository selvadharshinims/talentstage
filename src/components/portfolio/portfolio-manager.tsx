'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, ExternalLink, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { PortfolioProjectRow } from '@/types/database';

export function PortfolioManager({ initial }: { initial: PortfolioProjectRow[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [techInput, setTechInput] = useState('');
  const [liveLink, setLiveLink] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const signRes = await fetch('/api/uploads/portfolio', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ filename: file.name, content_type: file.type }),
      });
      if (!signRes.ok) throw new Error('Could not get signed URL');
      const { path, token, public_url } = await signRes.json();
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.storage.from('portfolio').uploadToSignedUrl(path, token, file);
      if (error) throw error;
      setMediaUrls((u) => [...u, public_url]);
      toast.success('Uploaded');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    const techStack = techInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch('/api/portfolio', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        tech_stack: techStack,
        live_link: liveLink || undefined,
        media_urls: mediaUrls,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? 'Save failed');
      return;
    }
    const { project } = await res.json();
    setItems([project, ...items]);
    setOpen(false);
    setTitle('');
    setDescription('');
    setTechInput('');
    setLiveLink('');
    setMediaUrls([]);
    router.refresh();
  }

  async function remove(id: string) {
    const res = await fetch(`/api/portfolio/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setItems(items.filter((i) => i.id !== id));
      toast.success('Deleted');
    } else {
      toast.error('Delete failed');
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Add project
      </Button>

      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No projects yet. Add your first portfolio item.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between items-start">
                  <h3 className="font-semibold">{p.title}</h3>
                  <Button variant="ghost" size="icon" onClick={() => remove(p.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                {p.description && <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>}
                <div className="flex flex-wrap gap-1">
                  {p.tech_stack.map((t) => (
                    <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                  ))}
                </div>
                {p.live_link && (
                  <a href={p.live_link} target="_blank" rel="noopener" className="inline-flex items-center text-sm text-primary hover:underline">
                    <ExternalLink className="mr-1 h-3 w-3" />
                    View
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a portfolio project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Description (case-study style — include outcomes)</Label>
              <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Tech stack (comma-separated)</Label>
              <Input value={techInput} onChange={(e) => setTechInput(e.target.value)} placeholder="React, Node.js, Postgres" />
            </div>
            <div className="space-y-2">
              <Label>Live link</Label>
              <Input value={liveLink} onChange={(e) => setLiveLink(e.target.value)} placeholder="https://…" />
            </div>
            <div className="space-y-2">
              <Label>Media</Label>
              <Input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadFile(f);
                }}
              />
              {mediaUrls.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {mediaUrls.map((u) => (
                    <img key={u} src={u} alt="" className="h-16 w-16 rounded object-cover" />
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !title}>{saving ? 'Saving…' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
