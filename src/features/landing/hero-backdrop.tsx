import Image from "next/image";

/**
 * Foto kampus hero dengan parallax (kelas `parallax-hero-bg`, CSS scroll-driven): bergerak 40%
 * kecepatan scroll dan sedikit membesar, sehingga terasa jauh di belakang teks.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden className="parallax-hero-bg absolute inset-x-0 -top-36 -bottom-8">
      <Image
        src="/images/campus/hero-siang-2560.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[60%_40%]"
      />
    </div>
  );
}
