import farCry3 from "@/assets/favorites/far-cry-3.svg";
import gtaSanAndreas from "@/assets/favorites/gta-san-andreas.svg";
import justCause2 from "@/assets/favorites/just-cause-2.svg";
import ankitShrestha from "@/assets/favorites/ankit-shrestha.webp";
import macbookAir from "@/assets/favorites/macbook-air.webp";
import macbookPro from "@/assets/favorites/macbook-pro-14.webp";

export const games = [
  { name: "Just Cause 2", Logo: justCause2, size: "h-4" },
  { name: "Far Cry 3", Logo: farCry3, size: "h-5" },
  { name: "Grand Theft Auto: San Andreas", Logo: gtaSanAndreas, size: "h-10" },
];

export const artists = [
  {
    name: "Ankit Shrestha",
    href: "https://open.spotify.com/artist/3CKS9fPsTBBcQoneFUkPu5",
    photo: ankitShrestha,
    photoAlt: "Ankit Shrestha sitting on a doorstep beside a brick wall, his acoustic guitar leaning next to him",
    about:
      "Nepali singer-songwriter with quiet, melancholic songs in Nepali and English. Start with Eutai Aakash.",
  },
];

export const admired = [
  {
    name: "MacBook Air / Pro 14-inch",
    about: "Never owned one, but always a fan of the minimal design and clean UI.",
    images: [
      { src: macbookAir, label: "MacBook Air", alt: "An open MacBook Air in sky blue resting on the back of a grey sofa, its black keyboard in full view" },
      { src: macbookPro, label: "MacBook Pro 14-inch", alt: "An open 14-inch MacBook Pro in silver on a white desk beside its charger and cable" },
    ],
  },
];
