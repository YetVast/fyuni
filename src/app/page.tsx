import { AboutSection } from "@/components/sections/AboutSection";
import { ExploreGamesSection } from "@/components/sections/ExploreGamesSection";
import { FeaturedFyugosSection } from "@/components/sections/FeaturedFyugosSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { getAllFyugos, getFeaturedFyugos, getFyugoCategories } from "@/data/fyugos";

export default function HomePage() {
  const fyugos = getAllFyugos();
  const featuredFyugos = getFeaturedFyugos();
  const categories = getFyugoCategories();

  return (
    <>
      <HeroSection fyugos={fyugos} />
      <FeaturedFyugosSection fyugos={featuredFyugos} />
      <ExploreGamesSection fyugos={fyugos} categories={categories} />
      <AboutSection />
    </>
  );
}
