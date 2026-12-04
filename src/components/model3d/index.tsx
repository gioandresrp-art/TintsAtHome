"use client";

import { motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { FormattedMessage } from "react-intl";
import { CustomButton } from "../customButton";
import { scrollToView } from "@/utils/scrollToView";
import { HeroSectionProps } from "@/types/globalTypes";

const ModelViewer = dynamic(() => import("../modelViewer"), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-[400px] w-full items-center justify-center px-4">
      <FormattedMessage id="modelViewer.loading" />
    </div>
  ),
});

export function Model3d({
  titleId,
  buttonId,
  modelSrc,
  fallbackImage,
  tintName,
  children,
}: HeroSectionProps) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="w-full h-fit flex justify-center py-[80px] bg-[var(--site-surface)]">
      <div className="w-[90%] max-w-[74rem] grid gap-8 items-center xl:grid-cols-2">
        {/* Left side */}
        <motion.div
          initial={reduceMotion ? false : { y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
          className="min-w-0 w-full flex flex-col gap-5">
          <h2 className="text-2xl font-bold text-center xl:text-5xl">
            <FormattedMessage id={titleId} />
          </h2>
          <div className="h-fit w-[100%] flex flex-col gap-[30px] text-sm xl:text-lg">
            {children} {/* Accordion */}
          </div>
          <CustomButton
            classes="w-full lg:w-fit"
            id={buttonId}
            onClick={() => scrollToView("#contact")}
          />
        </motion.div>

        {/* Right side */}
        <motion.div
          initial={reduceMotion ? false : { y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }} className="min-w-0 w-full order-first xl:order-none">
          <div className="relative bg-[#F2F2F2] h-[400px] rounded-lg overflow-hidden flex items-center lg:h-[500px] shadow-xl">
            {tintName && (
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2">
                <p className="text-sm font-semibold text-[#111111]">
                  <FormattedMessage id={tintName} />
                </p>
              </div>
            )}
            <ModelViewer
              src={modelSrc}
              fallbackImage={fallbackImage}
              alt="3D Model"
              className="h-full w-full"
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
