import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { adminResourcesQuery, api } from "@/lib/api";
import { CATEGORIES, resourceSchema, type Resource } from "@/lib/campus";
import { LoadError } from "./ui-bits";

type Draft = Omit<Resource, "id"> & { id?: number };
const blank: Draft = {
  name: "",
  category: CATEGORIES[0],
  location: "",
  capacity: 0,
  is_active: true,
};

export function ResourceManager() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const { data, error, refetch } = useQuery(adminResourcesQuery);
  const save = useMutation({
    mutationFn: ({ id, ...resource }: Draft) =>
      id
        ? api<Resource>(`/admin/resources/${id}`, "PATCH", resource)
        : api<Resource>("/admin/resources", "POST", resource),
    onSuccess: (resource) => {
      toast.success(`${resource.name} saved.`);
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["resources"] });
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      return queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (failure) => toast.error(failure.message),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const parsed = resourceSchema.safeParse(draft);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    save.mutate({ ...parsed.data, ...(draft.id ? { id: draft.id } : {}) });
  }

  if (error) return <LoadError error={error} retry={() => refetch()} />;
  if (!data) return <Skeleton className="mt-4 h-48" />;

  return (
    <div className="pt-4">
      <Button className="mb-4" onClick={() => setDraft(blank)}>
        Add resource
      </Button>
      <ul className="divide-y border-y">
        {data.map((resource) => (
          <li key={resource.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
            <div className="min-w-0 flex-1 basis-64">
              <h2 className="text-lg">{resource.name}</h2>
              <p className="text-sm text-muted-foreground">
                {resource.category}, {resource.location}
                {resource.capacity > 0 && `, ${resource.capacity} seats`}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={resource.is_active}
                disabled={save.isPending}
                aria-label={`${resource.name} can be booked`}
                onCheckedChange={(is_active) => save.mutate({ ...resource, is_active })}
              />
              {resource.is_active ? "Active" : "Inactive"}
            </label>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Edit ${resource.name}`}
              onClick={() => setDraft(resource)}
            >
              Edit
            </Button>
          </li>
        ))}
      </ul>
      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit resource" : "Add resource"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="resource-name">Name</Label>
                <Input
                  id="resource-name"
                  required
                  maxLength={100}
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resource-type">Type</Label>
                <Select
                  value={draft.category}
                  onValueChange={(category) => setDraft({ ...draft, category })}
                >
                  <SelectTrigger id="resource-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resource-location">Location</Label>
                <Input
                  id="resource-location"
                  required
                  maxLength={100}
                  value={draft.location}
                  onChange={(event) => setDraft({ ...draft, location: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resource-capacity">Seats (0 for equipment)</Label>
                <Input
                  id="resource-capacity"
                  type="number"
                  min={0}
                  required
                  value={draft.capacity}
                  onChange={(event) =>
                    setDraft({ ...draft, capacity: event.target.valueAsNumber || 0 })
                  }
                />
              </div>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save resource"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
