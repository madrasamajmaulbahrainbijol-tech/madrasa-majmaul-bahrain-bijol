import Navbar from "./components/Navbar";
import HomeClient from "./components/HomeClient";
import Footer from "./components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F6F8F6] text-slate-900">
      <Navbar />
      <main>
        <HomeClient />
      </main>
      <Footer />
    </div>
  );
}
