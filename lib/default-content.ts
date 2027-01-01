import { personal } from "@/config/personal";
import { MONTH_NAMES, type SiteContent } from "./content-types";

export const DEFAULT_BOUQUET_IMAGES = {
  rose: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_421649b1-a9ad-4cfa-a2c7-94474fb7b47e.png&w=1100&q=85",
  tulip:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_c542117f-f914-430e-9d66-11600656d5b5.png&w=1100&q=85",
  daisy:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_1c513949-f2c8-4fa0-9a41-434263dfff57.png&w=1100&q=85",
  lavender:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064050_33fee120-0ace-4779-87b0-54b09fe7222e.png&w=1100&q=85",
  sunflower:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064053_f629d2e0-9eb5-4076-8485-8118281f1414.png&w=1100&q=85",
  bluebell:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064052_72fc4098-edd5-480d-a1ca-a060ea8e29c0.png&w=1100&q=85",
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function getDefaultContent(): SiteContent {
  const { year, month, day } = personal.met;
  const monthName = MONTH_NAMES[Math.max(0, Math.min(11, month - 1))];
  const music = personal.music;

  return {
    settings: {
      siteTitle: "The Little World of You",
      friendName: personal.friendName,
    },
    calendar: {
      heading: "Well, look who made it here! 👀",
      question: "Let's see how good your memory really is...",
      description: "Do you remember the month we first talked? Come on, this should be easy! 😉",
      teaser: "Get this right to unlock the next little surprise. There's more magic waiting for you! 💌",
      correctMonth: "December",
      exactDate: "",
      hint: "Oops! Not quite. Dig a little deeper into those memories. You might need another clue! 🤭",
      successMessage: "Okayyy, you do remember! Looks like your memory isn't that bad after all. ✨",
      incorrectMessage: "Not quite that month — give it another guess!",
      buttonText: "Let's see if you remember!",
      inputPlaceholder: "Enter the month...",
    },
    note: {
      heading: "Things I probably don't say enough...",
      closedTitle: "Hey you! 👀",
      closedSubtitle: "There's a little something waiting for you...",
      envelopeButtonText: "Open your postcard ✨",
      openButtonText: "Open the camera roll",
      paragraphs: [...personal.note],
      closingMessage: "",
    },
    gallery: {
      heading: "CLICK THE BOUQUET TO VIEW THE IMAGE",
      allPhotosButtonText: "See All Photos ✨",
      playSongButtonText: "Play your song",
      items: [
        {
          id: "rose",
          name: "Roses",
          imageUrl: DEFAULT_BOUQUET_IMAGES.rose,
          memoryUrl: personal.photos[0]?.src,
          description: personal.photos[0]?.caption || "What even was this day?",
          styleIndex: 0,
        },
        {
          id: "tulip",
          name: "Tulips",
          imageUrl: DEFAULT_BOUQUET_IMAGES.tulip,
          memoryUrl: personal.photos[1]?.src,
          description: personal.photos[1]?.caption || "Never letting you forget this.",
          styleIndex: 1,
        },
        {
          id: "daisy",
          name: "Daisies",
          imageUrl: DEFAULT_BOUQUET_IMAGES.daisy,
          memoryUrl: personal.photos[2]?.src,
          description: personal.photos[2]?.caption || "The most random picture ever.",
          styleIndex: 2,
        },
        {
          id: "lavender",
          name: "Lavender",
          imageUrl: DEFAULT_BOUQUET_IMAGES.lavender,
          memoryUrl: personal.photos[3]?.src,
          description: personal.photos[3]?.caption || "We really thought this was a good idea.",
          styleIndex: 3,
        },
        {
          id: "sunflower",
          name: "Sunny",
          imageUrl: DEFAULT_BOUQUET_IMAGES.sunflower,
          memoryUrl: personal.photos[4]?.src,
          description: personal.photos[4]?.caption || "One for the memories.",
          styleIndex: 4,
        },
        {
          id: "bluebell",
          name: "Bluebells",
          imageUrl: DEFAULT_BOUQUET_IMAGES.bluebell,
          description: "Small bells from a shaded path.",
          styleIndex: 5,
        },
      ],
    },
    music: {
      heading: "Somehow, this reminds me of you.",
      type: music.type,
      spotifyUrl: music.type === "spotify" ? music.spotifyUrl : "",
      audioUrl: music.type === "audio" ? music.audioUrl : "",
      title: music.title ?? "",
      artist: music.type === "audio" ? (music.artist ?? "") : "",
      clipStart: music.clip?.start !== undefined ? String(music.clip.start) : "",
      clipEnd: music.clip?.end !== undefined ? String(music.clip.end) : "",
      description: music.message?.trim() || personal.songMessage,
      playButtonText: "Play your song",
    },
    theme: {
      backgroundImageUrl: "",
      backgroundColor: "#e9f0ea",
      primaryColor: "#ffd84d",
      accentColor: "#ff5a3c",
      paperColor: "#fdfcf5",
      textColor: "#1d2140",
      calendarBg: "",
      noteBg: "",
      galleryBg: "",
      songBg: "",
    },
    updatedAt: new Date(0).toISOString(),
  };
}
