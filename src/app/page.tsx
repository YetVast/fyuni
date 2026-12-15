import { AboutSection } from "@/components/sections/AboutSection";
import { ExploreFyugosSection } from "@/components/sections/ExploreFyugosSection";
import { FeaturedFyugosSection } from "@/components/sections/FeaturedFyugosSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { getAllFyugos, getFeaturedFyugos } from "@/data/fyugos";

export default function HomePage() {
  const fyugos = getAllFyugos();
  const featuredFyugos = getFeaturedFyugos();

  return (
    <>
      <HeroSection fyugos={fyugos} />
      <FeaturedFyugosSection fyugos={featuredFyugos} />
      <ExploreFyugosSection fyugos={fyugos} />
      <AboutSection />
    </>
  );
}
