import { AtomBlock } from "@/components/atom-block";
import { Header } from "@/components/header";
import { MotionProvider } from "@/components/motion";
import { About, Backstage, Classes, Course, FinalCta, Footer, Hero, Results } from "@/components/sections";
import { Toaster } from "@/components/toast";

export default function Home() {
  return (
    <MotionProvider>
      <Header />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        {/* 2, 3 e 4 rolam ao lado do átomo */}
        <AtomBlock>
          <Hero />
          <About />
          <Classes />
        </AtomBlock>

        {/* Daqui em diante, largura total */}
        <Backstage />
        <Course />
        <Results />
        <FinalCta />
      </main>
      <Footer />
      <Toaster />
    </MotionProvider>
  );
}
