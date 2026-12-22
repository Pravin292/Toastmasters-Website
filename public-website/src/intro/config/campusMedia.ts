/**
 * Official Rathinam media for the end of the journey: aerial footage or photographs of the campus, then the
 * auditorium where the club meets. Nothing is listed yet, so the film ends on the verified satellite view.
 *
 * To add media (with written permission from Rathinam), put the files in public/media/campus/ and list them here
 * in order. Each item plays for T.campusMediaEach seconds with a slow push-in; videos play muted.
 *
 *   { kind: 'image', src: '/media/campus/aerial-main-block.jpg', caption: 'Rathinam Technical Campus',
 *     credit: 'Rathinam Group of Institutions', permission: 'Written permission, <date>, <name>' },
 *   { kind: 'video', src: '/media/campus/auditorium-approach.mp4', caption: '<Auditorium name>', ... },
 */
export interface CampusMediaItem {
  kind: 'image' | 'video';
  src: string;
  caption: string;
  credit: string;
  /** Who granted permission, and when. Required: unverified media must not be listed. */
  permission: string;
}

export const CAMPUS_MEDIA: CampusMediaItem[] = [];
