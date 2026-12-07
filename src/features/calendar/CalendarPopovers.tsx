import { useState, type FormEvent, type ReactNode } from "react";
import { AlignLeft, MapPin, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { eventsRepo } from "@/data/repositories/eventsRepo";
import type { CalendarEvent } from "@/data/schema";
import { projectColorStyles } from "@/features/projects/colors";
import { untitled, type Anchor } from "./anchors";
import { fieldsFromTimes, formatTimes, type EventTimes } from "./eventTimes";

function AnchoredPopover({
  anchor,
  onClose,
  label,
  children,
}: {
  anchor: Anchor;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <Popover open onOpenChange={(open) => !open && onClose()}>
      <PopoverAnchor virtualRef={{ current: anchor }} />
      <PopoverContent
        side="right"
        align="start"
        collisionPadding={12}
        aria-label={label}
        className="w-80 p-3"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

interface QuickCreateProps {
  times: EventTimes;
  anchor: Anchor;
  onClose: () => void;
  onMoreOptions: (title: string) => void;
}

export function QuickCreatePopover({ times, anchor, onClose, onMoreOptions }: QuickCreateProps) {
  const [title, setTitle] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await eventsRepo.create({ title: title.trim(), ...fieldsFromTimes(times) });
    onClose();
  }

  return (
    <AnchoredPopover anchor={anchor} onClose={onClose} label="New event">
      <div className="-mt-1 -mr-1 -mb-1.5 flex justify-end">
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>
      <form onSubmit={handleSubmit} className="grid gap-3">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add title"
          aria-label="Title"
          autoFocus
        />
        <p className="text-sm text-muted-foreground">{formatTimes(times)}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => onMoreOptions(title)}>
            More options
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </AnchoredPopover>
  );
}

interface EventDetailsProps {
  event: CalendarEvent;
  times: EventTimes;
  repeatText?: string;
  anchor: Anchor;
  onClose: () => void;
  onEdit: () => void;
  onDeleteRepeating?: () => void;
}

export function EventDetailsPopover({
  event,
  times,
  repeatText,
  anchor,
  onClose,
  onEdit,
  onDeleteRepeating,
}: EventDetailsProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function handleDelete() {
    await eventsRepo.remove(event.id);
    onClose();
  }

  return (
    <AnchoredPopover anchor={anchor} onClose={onClose} label={event.title || untitled}>
      <div className="-mt-1 -mr-1 flex justify-end">
        <Button variant="ghost" size="icon-sm" aria-label="Edit event" onClick={onEdit}>
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Delete event"
          onClick={() => (onDeleteRepeating ? onDeleteRepeating() : setConfirmingDelete(true))}
        >
          <Trash2 />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="grid grid-cols-[1rem_1fr] items-start gap-x-3 gap-y-2">
        <span
          className="mt-1.5 size-3 rounded-sm"
          style={{ backgroundColor: projectColorStyles[event.color ?? "blue"].hex }}
          aria-hidden="true"
        />
        <div>
          <div className="text-base font-medium break-words">{event.title || untitled}</div>
          <div className="text-sm text-muted-foreground">{formatTimes(times)}</div>
          {repeatText && <div className="text-sm text-muted-foreground">{repeatText}</div>}
        </div>

        {event.location && (
          <>
            <MapPin className="mt-0.5 size-4 text-muted-foreground" aria-label="Location" />
            <div className="text-sm break-words">{event.location}</div>
          </>
        )}

        {event.description && (
          <>
            <AlignLeft className="mt-0.5 size-4 text-muted-foreground" aria-label="Description" />
            <div className="text-sm break-words whitespace-pre-wrap">{event.description}</div>
          </>
        )}
      </div>

      {confirmingDelete && (
        <div className="flex items-center justify-end gap-2 border-t pt-2.5">
          <span className="mr-auto text-sm">Delete this event?</span>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            Delete
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
            Keep
          </Button>
        </div>
      )}
    </AnchoredPopover>
  );
}
