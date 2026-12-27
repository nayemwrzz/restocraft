import Header from "@/components/Header";
import Tour from "@/components/Tour";
import Windows from "@/components/Windows";
import Process from "@/components/Process";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Effects from "@/components/Effects";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Tour />
        <Windows />
        <Process />
        <Contact />
      </main>
      <Footer />
      <Effects />
    </>
  );
}
