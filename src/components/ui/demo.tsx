import { PopButton } from "@/components/ui/pop-button";
import { Bell, Heart, Send, Sparkles } from "lucide-react";

export default function Demo() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-6 p-8 bg-neutral-900/40 rounded-2xl border border-neutral-800">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <PopButton color="default">Subscribe</PopButton>
        <PopButton color="emerald" className="gap-2">
          <Sparkles className="w-4 h-4" />
          Get Started
        </PopButton>
        <PopButton color="rose" className="gap-2">
          <Heart className="w-4 h-4 fill-white" />
          Favorite
        </PopButton>
        <PopButton color="blue" size="sm" className="gap-1.5">
          <Bell className="w-3.5 h-3.5" />
          Alerts
        </PopButton>
        <PopButton color="amber" size="lg" className="gap-2">
          <Send className="w-5 h-5" />
          Deploy
        </PopButton>
      </div>

      <div className="flex items-center gap-3">
        <img
          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"
          alt="User Avatar"
          className="w-10 h-10 rounded-full border-2 border-emerald-500 object-cover shadow-md"
        />
        <div className="text-left">
          <div className="text-sm font-bold text-neutral-100">Interactive 3D Pop Button</div>
          <div className="text-xs text-neutral-400">Tactile press effect for high-intent actions</div>
        </div>
      </div>
    </div>
  );
}

export { Demo };
