import * as React from "react";
import { ArrowUpRight, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShiningText } from "@/components/ui/shining-text";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import type { ReactNode } from "react";
import template3Image from "../../../template3.png";
import template1Image from "../../../template1.png";
import template2Image from "../../../template2.png";
import template4Image from "../../../template4.png";
import template5Image from "../../../template5.png";
import template6Image from "../../../template6.png";

interface CardItem {
  id: string;
  category: string;
  title: ReactNode;
  src: string;
  alt?: string;
}

interface AppleCardCarouselProps {
  onTemplate3Select: () => void;
  onTemplate1Select: () => void;
  onTemplate2Select: () => void;
  onTemplate4Select: () => void;
  onTemplate5Select: () => void;
  onTemplate6Select: () => void;
}

const cards: CardItem[] = [
  {
    id: "0",
    category: "Template 3",
    title: <></>,
    src: template3Image,
    alt: "Template 3",
  },
  {
    id: "1",
    category: "Template 1",
    title: <></>,
    src: template1Image,
    alt: "Template 1",
  },
  {
    id: "2",
    category: "Template 2",
    title: <></>,
    src: template2Image,
    alt: "Template 2",
  },
  {
    id: "3",
    category: "Template 4",
    title: <></>,
    src: template4Image,
    alt: "Template 4",
  },
  {
    id: "4",
    category: "Template 5",
    title: <></>,
    src: template5Image,
    alt: "Template 5",
  },
  {
    id: "5",
    category: "Template 6",
    title: <></>,
    src: template6Image,
    alt: "Template 6",
  },
];

const AppleCardCarousel = ({
  onTemplate3Select,
  onTemplate1Select,
  onTemplate2Select,
  onTemplate4Select,
  onTemplate5Select,
  onTemplate6Select,
}: AppleCardCarouselProps) => {
  const [api, setApi] = React.useState<CarouselApi>();
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(true);

  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      setCanScrollPrev(api.canScrollPrev());
      setCanScrollNext(api.canScrollNext());
    };
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <div className="w-full py-2 flex flex-col justify-center h-[600px]">
      {/* Header */}
      <div className="px-4 sm:px-8 mb-4">
        <ShiningText
          text="Choose your customizable template"
          className="text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight"
        />
      </div>

      {/* Card Strip */}
      <Carousel
        setApi={setApi}
        opts={{ align: "start", dragFree: true, loop: true }}
        className="w-full"
      >
        <CarouselContent className="-ml-6 px-4 sm:px-8 py-2">
          {cards.map((card) => (
            <CarouselItem key={card.id} className="pl-6 basis-auto">
              <div className="group relative w-[240px] h-[340px] sm:w-[280px] sm:h-[380px] lg:w-[300px] lg:h-[400px] border border-border overflow-hidden flex flex-col justify-between p-5 sm:p-6 rounded-2xl hover:scale-[1.02] transition-transform duration-300 cursor-pointer" style={{ border: card.id === "0" ? "none" : undefined, background: card.id === "0" ? "#06131a" : undefined }}>
                <img
                  src={card.src}
                  alt={card.alt || card.category}
                  className={`absolute inset-0 w-full h-full ${
                    card.id === "1" || card.id === "2"
                      ? "object-cover"
                      : "object-cover"
                  }`}
                  style={card.id === "0" ? { objectFit: "cover", objectPosition: "center" } : undefined}
                />

                {/* Only show overlays and text if it's not the first "template" card */}
                {card.id !== "0" && card.id !== "1" && card.id !== "2" && card.id !== "3" && card.id !== "4" && card.id !== "5" && (
                  <>
                    {/* Dark gradient overlay for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />

                    <div className="relative z-10 flex flex-col gap-2 sm:gap-3 text-white">
                      <p className="text-xs sm:text-sm font-medium">
                        {card.category}
                      </p>
                      <p className="text-lg sm:text-xl lg:text-2xl font-medium tracking-tight leading-tight">
                        {card.title}
                      </p>
                    </div>

                  </>
                )}

                <div className="relative z-10 flex justify-end mt-auto">
                  <Button
                    size="icon"
                    onClick={
                      card.id === "0"
                        ? onTemplate3Select
                        : card.id === "1"
                        ? onTemplate1Select
                        : card.id === "2"
                          ? onTemplate2Select
                          : card.id === "3"
                            ? onTemplate4Select
                          : card.id === "4"
                            ? onTemplate5Select
                          : card.id === "5"
                            ? onTemplate6Select
                          : undefined
                    }
                    className="h-8 w-8 sm:h-10 sm:w-10 rounded-full shadow-xs bg-white hover:bg-white/80 cursor-pointer flex items-center justify-center"
                  >
                    <ArrowUpRight className="h-4 w-4 text-black transition-transform duration-300 group-hover:rotate-45 will-change-transform" />
                  </Button>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* Bottom-right controls */}
      <div className="flex justify-end gap-2 px-4 sm:px-8 mt-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => api?.scrollPrev()}
          disabled={!canScrollPrev}
          className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-background shadow-xs"
        >
          <ArrowLeft className="h-4 w-4 text-white" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => api?.scrollNext()}
          disabled={!canScrollNext}
          className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-background shadow-xs"
        >
          <ArrowRight className="h-4 w-4 text-white" />
        </Button>
      </div>
    </div>
  );
};

export default AppleCardCarousel;
