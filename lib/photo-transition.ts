"use client";

import { useState } from "react";

/**
 * Opening a project grows its photo into the top of the project's page. React
 * joins the two photos by name, and every name on a page must be unique. A
 * project can appear more than once on a page (in the walk and on the wall),
 * so each copy's name includes its place. The project page then uses the name
 * of whichever copy was opened. The sliding rows on the wall repeat their
 * photos, so each copy there has a place of its own (`wall-<filter>-<row>-<slot>`).
 */
export type PhotoPlace = "opening" | "walk" | "wall" | "services" | `wall-${string}`;

let openedFrom: PhotoPlace = "wall";

/** Call when a project link is followed, with the place its photo is in. */
export function rememberPhotoPlace(place: PhotoPlace) {
  openedFrom = place;
}

export function photoName(place: PhotoPlace, projectId: string) {
  return `photo-${place}-${projectId}`;
}

/** The name for the photo at the top of a project's page. */
export function useOpenedPhotoName(projectId: string) {
  const [place] = useState(() => openedFrom);
  return photoName(place, projectId);
}
