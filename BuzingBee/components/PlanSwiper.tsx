"use client";

import { Children, type ReactNode } from "react";
import { A11y, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";

/** Pricing cards: swipe on phones and tablets, three in a row from lg up. Widths are in globals.css
 *  (.plan-swiper). The section around it needs overflow-x-clip, as the other cards sit past the edge. */
export default function PlanSwiper({ children }: { children: ReactNode }) {
  return (
    <Swiper
      modules={[A11y, Pagination]}
      wrapperTag="ul"
      a11y={{ slideRole: "listitem", wrapperLiveRegion: false }}
      slidesPerView="auto"
      spaceBetween={12}
      centeredSlides
      centeredSlidesBounds
      pagination={{ clickable: true }}
      breakpoints={{ 640: { spaceBetween: 16 }, 1024: { enabled: false, centeredSlides: false, spaceBetween: 24 } }}
      className="plan-swiper"
    >
      {Children.map(children, (card) => (
        <SwiperSlide tag="li">{card}</SwiperSlide>
      ))}
    </Swiper>
  );
}
