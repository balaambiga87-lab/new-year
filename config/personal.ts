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
  music: {
    type: "audio",
    audioUrl: "/music/our-song.mp3",
    title: "Our Song",
    clip: { start: "2:48", end: "3:18" },
  },
  songMessage: "The moment this plays, I think of your questionable singing.",
};
