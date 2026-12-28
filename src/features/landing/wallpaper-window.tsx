import Image from "next/image";

/** Foto latar hero — dipakai ulang agar kartu tampak "bolong" menembus ke wallpaper yang sama. */
const WALLPAPER = "/images/campus/hero-siang-2560.webp";

/** Kelas untuk kartu induk jendela: `clip-path` (bukan overflow) yang memotong anak `fixed`. */
export const WALLPAPER_WINDOW_CLIP = "[clip-path:inset(0_round_24px)]";

/**
 * Latar kartu berupa "jendela" ke wallpaper kampus yang diam terhadap layar: foto `position:
 * fixed` seukuran viewport, dipotong bentuk kartu lewat `clip-path` pada induknya
 * ({@link WALLPAPER_WINDOW_CLIP}). Murni CSS sehingga digerakkan compositor — mulus, tanpa getar.
 * Syarat: tidak ada leluhur ber-`transform` (pakai `<Reveal fadeOnly>`), karena transform
 * menjadikan elemen fixed menempel ke leluhur itu.
 */
export function WallpaperWindow() {
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh">
        <Image src={WALLPAPER} alt="" fill sizes="100vw" className="object-cover object-[60%_40%]" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 m-0 bg-[linear-gradient(180deg,rgba(12,13,16,0.38)_0%,rgba(12,13,16,0.78)_100%)]"
      />
    </>
  );
}
