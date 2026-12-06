"use client";

import { courseTracks } from "@software-learning/learning-content";
import type { ExportDocument } from "@/lib/document-export";
import { createDocx, createPdf, downloadFile, fileSlug, MIME, toPlainText } from "@/lib/document-export";
import { getAllNotes, getNote, toModuleKey } from "@/lib/notes";

const APP_NAME = "Software Learning Platform";

function savedLabel(updatedAt: string): string {
  return `Last edited ${new Date(updatedAt).toLocaleString()}`;
}

/** Every module that has notes, in curriculum order. */
export function notedModules() {
  const notes = getAllNotes();

  return courseTracks.flatMap((track) =>
    track.modules.flatMap((learningModule) => {
      const note = notes[toModuleKey(track.slug, learningModule.slug)];
      return note ? [{ module: learningModule, note, track }] : [];
    }),
  );
}

function moduleDocument(trackTitle: string, moduleTitle: string, text: string, updatedAt: string): ExportDocument {
  return {
    sections: [{ body: text, heading: moduleTitle }],
    subtitle: `${trackTitle} · ${APP_NAME} · ${savedLabel(updatedAt)}`,
    title: `Notes: ${moduleTitle}`,
  };
}

export function downloadModuleNotes(
  format: "txt" | "docx",
  trackSlug: string,
  trackTitle: string,
  moduleSlug: string,
  moduleTitle: string,
) {
  const note = getNote(toModuleKey(trackSlug, moduleSlug));
  const doc = moduleDocument(trackTitle, moduleTitle, note?.text ?? "", note?.updatedAt ?? new Date().toISOString());
  const name = `notes-${fileSlug(trackTitle)}-${fileSlug(moduleTitle)}`;

  if (format === "txt") {
    downloadFile(`${name}.txt`, toPlainText(doc), MIME.txt);
  } else {
    downloadFile(`${name}.docx`, createDocx(doc), MIME.docx);
  }
}

/** All module notes, one section per module in curriculum order, as a single PDF. */
export function downloadAllNotesPdf(): boolean {
  const modules = notedModules();

  if (modules.length === 0) {
    return false;
  }

  const doc: ExportDocument = {
    sections: modules.map(({ module: learningModule, note, track }) => ({
      body: `${savedLabel(note.updatedAt)}\n\n${note.text}`,
      heading: `${track.title} · ${learningModule.title}`,
    })),
    subtitle: `${APP_NAME} · ${modules.length} ${modules.length === 1 ? "module" : "modules"} · exported ${new Date().toLocaleString()}`,
    title: "My learning notes",
  };

  downloadFile(`learning-notes-${new Date().toISOString().slice(0, 10)}.pdf`, createPdf(doc), MIME.pdf);
  return true;
}
