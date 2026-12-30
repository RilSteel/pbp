import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BottomNav from "@/components/layout/BottomNav";
import ChatWidget from "@/components/chat/ChatWidget";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <div className="pb-[var(--bottom-chrome-offset)] md:pb-0">
        {children}
        <Footer />
      </div>
      <BottomNav />
      <ChatWidget />
    </>
  );
}