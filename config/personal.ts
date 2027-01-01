import type { MusicConfig } from "@/lib/music";

// Edit everything here. No other file needs changing.
export const personal: {
  friendName: string;
  met: { year: number; month: number; day: number };
  intro: string;
  note: string[];
  photos: { src: string; caption: string }[];
  music: MusicConfig;
  songMessage: string;
} = {
  friendName: "Bestie",
  met: { year: 2024, month: 8, day: 12 }, // month is 1-12
  intro: "Every great story has a starting point. Ours started in...",
  note: [
    "Hey you,",
    "Thanks for laughing at my worst jokes.",
    "Thanks for the random 1 a.m. conversations.",
    "You make ordinary days much better.",
    "Don't let this go to your head.",
  ],
  // Put your images in public/photos and change the file names
  photos: [
    { src: "/photos/1.svg", caption: "What even was this day?" },
    { src: "/photos/2.svg", caption: "Never letting you forget this." },
    { src: "/photos/3.svg", caption: "The most random picture ever." },
    { src: "/photos/4.svg", caption: "We really thought this was a good idea." },
    { src: "/photos/5.svg", caption: "One for the memories." },
  ],
  // Choose ONE mode for this friend: "spotify" OR "audio"
  //
  // Option A — Spotify (Share > Copy Song Link, or spotify:track:ID URI):
  music: {
    type: "spotify",
    spotifyUrl: "https://open.spotify.com/track/0sMveuaRdkEHZpCHpCAhvt?si=3d5cea96226541e7",
    // Only play this favorite section (seconds or "m:ss"):
    clip: { start: "1:40", end: "2:10" },
    // title: "Optional custom title", // optional — Spotify shows the real track name too
  },
  //
  // Option B — Uploaded audio file (put MP3/WAV/OGG/M4A inside public/music/):
  // music: {
  //   type: "audio",
  //   audioUrl: "/music/my-song.mp3",
  //   title: "Our Song",
  //   artist: "Optional Artist Name",
  //   clip: { start: "1:40", end: "2:10" }, // optional — plays only this section
  // },
  songMessage: "The moment this plays, I think of your questionable singing.",
};
