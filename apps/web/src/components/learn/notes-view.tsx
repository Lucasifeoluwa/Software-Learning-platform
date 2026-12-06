"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DocHeader } from "@/components/learn/doc-header";
import { IconDownload } from "@/components/learn/icons";
import { chapterNumber, trackPart } from "@/lib/numbering";
import { NOTES_EVENT } from "@/lib/notes";
import { downloadAllNotesPdf, downloadModuleNotes, notedModules } from "@/lib/notes-export";

type NotedModule = ReturnType<typeof notedModules>[number];

/** Every chapter's notes in one place, with per-chapter and all-in-one downloads. */
export function NotesView() {
  const [modules, setModules] = useState<NotedModule[]>([]);

  useEffect(() => {
    function refresh() {
      setModules(notedModules());
    }

    refresh();
    window.addEventListener(NOTES_EVENT, refresh);
    return () => window.removeEventListener(NOTES_EVENT, refresh);
  }, []);

  return (
    <>
      <DocHeader
        actions={
          <button className="action-primary" disabled={modules.length === 0} onClick={() => downloadAllNotesPdf()} type="button">
            <IconDownload /> Download all notes as PDF
          </button>
        }
        lede={
          <p>
            Notes are kept per chapter, in this browser. Write them in the Notes panel on any chapter or section page;
            download one chapter as text or Word, or everything as a single PDF.
          </p>
        }
        title="Notes"
      />

      {modules.length === 0 ? (
        <p className="empty-note">
          No notes yet. <Link href="/learn">Open a chapter</Link> and use the Notes tab on the right edge.
        </p>
      ) : (
        <div className="notes-list">
          {modules.map(({ module: learningModule, note, track }) => (
            <article aria-labelledby={`note-${track.slug}-${learningModule.slug}`} className="note-entry" key={`${track.slug}:${learningModule.slug}`}>
              <header className="note-entry-head">
                <h2 id={`note-${track.slug}-${learningModule.slug}`}>
                  <Link href={`/learn/${track.slug}/${learningModule.slug}`}>
                    <span className="table-num">
                      Part {trackPart(track.slug)} · Chapter {chapterNumber(track.slug, learningModule.slug)}
                    </span>
                    {learningModule.title}
                  </Link>
                </h2>
                <span className="note-entry-meta">Last edited {new Date(note.updatedAt).toLocaleString()}</span>
                <span className="notes-actions">
                  <button
                    className="action-secondary"
                    onClick={() => downloadModuleNotes("txt", track.slug, track.title, learningModule.slug, learningModule.title)}
                    type="button"
                  >
                    <IconDownload /> .txt
                  </button>
                  <button
                    className="action-secondary"
                    onClick={() => downloadModuleNotes("docx", track.slug, track.title, learningModule.slug, learningModule.title)}
                    type="button"
                  >
                    <IconDownload /> Word
                  </button>
                </span>
              </header>
              <div className="note-entry-body">{note.text}</div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
